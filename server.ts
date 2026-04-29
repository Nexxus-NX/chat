import { createServer } from 'http'
import { parse } from 'url'
import next from 'next'
import { Server as SocketIOServer } from 'socket.io'
import { v4 as uuidv4 } from 'uuid'

const dev = process.env.NODE_ENV !== 'production'
const hostname = 'localhost'
const port = parseInt(process.env.PORT || '3000', 10)

const app = next({ dev, hostname, port })
const handle = app.getRequestHandler()

interface User {
  id: string
  socketId: string
  nickname: string
  roomId: string | null
  isTyping: boolean
  lastMessageTime: number
}

interface Room {
  id: string
  users: string[]
}

interface Message {
  id: string
  senderId: string
  senderNickname: string
  content: string
  timestamp: number
}

// Palavras proibidas (filtro básico)
const bannedWords = [
  'palavrão1', 'palavrão2', // Adicione palavras reais aqui
]

function filterMessage(message: string): string {
  let filtered = message
  bannedWords.forEach(word => {
    const regex = new RegExp(word, 'gi')
    filtered = filtered.replace(regex, '*'.repeat(word.length))
  })
  return filtered
}

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url!, true)
    handle(req, res, parsedUrl)
  })

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    },
    pingTimeout: 60000,
    pingInterval: 25000
  })

  const users = new Map<string, User>()
  const rooms = new Map<string, Room>()
  const waitingQueue: string[] = []

  function findMatch(userId: string): string | null {
    const index = waitingQueue.findIndex(id => id !== userId)
    if (index !== -1) {
      return waitingQueue.splice(index, 1)[0]
    }
    return null
  }

  function createRoom(user1Id: string, user2Id: string): Room {
    const roomId = uuidv4()
    const room: Room = {
      id: roomId,
      users: [user1Id, user2Id]
    }
    rooms.set(roomId, room)

    const user1 = users.get(user1Id)
    const user2 = users.get(user2Id)

    if (user1) user1.roomId = roomId
    if (user2) user2.roomId = roomId

    return room
  }

  function leaveRoom(userId: string) {
    const user = users.get(userId)
    if (!user || !user.roomId) return

    const room = rooms.get(user.roomId)
    if (!room) return

    const partnerId = room.users.find(id => id !== userId)
    if (partnerId) {
      const partner = users.get(partnerId)
      if (partner) {
        partner.roomId = null
        io.to(partner.socketId).emit('partner-disconnected')
      }
    }

    rooms.delete(user.roomId)
    user.roomId = null
  }

  function removeFromQueue(userId: string) {
    const index = waitingQueue.indexOf(userId)
    if (index !== -1) {
      waitingQueue.splice(index, 1)
    }
  }

  io.on('connection', (socket) => {
    console.log(`[v0] Socket connected: ${socket.id}`)

    socket.on('join', (nickname: string) => {
      const userId = uuidv4()
      const user: User = {
        id: userId,
        socketId: socket.id,
        nickname: nickname.slice(0, 20) || 'Anônimo',
        roomId: null,
        isTyping: false,
        lastMessageTime: 0
      }

      users.set(userId, user)
      socket.data.userId = userId

      socket.emit('joined', { userId, nickname: user.nickname })

      // Tentar encontrar um match
      const matchId = findMatch(userId)
      
      if (matchId) {
        const matchUser = users.get(matchId)
        if (matchUser) {
          const room = createRoom(userId, matchId)
          
          socket.emit('matched', {
            roomId: room.id,
            partnerNickname: matchUser.nickname
          })
          
          io.to(matchUser.socketId).emit('matched', {
            roomId: room.id,
            partnerNickname: user.nickname
          })
        }
      } else {
        waitingQueue.push(userId)
        socket.emit('waiting')
      }
    })

    socket.on('send-message', (content: string) => {
      const userId = socket.data.userId
      if (!userId) return

      const user = users.get(userId)
      if (!user || !user.roomId) return

      // Cooldown de spam (1 segundo entre mensagens)
      const now = Date.now()
      if (now - user.lastMessageTime < 1000) {
        socket.emit('message-error', 'Aguarde um momento antes de enviar outra mensagem')
        return
      }
      user.lastMessageTime = now

      // Limitar tamanho da mensagem
      if (content.length > 500) {
        socket.emit('message-error', 'Mensagem muito longa (máximo 500 caracteres)')
        return
      }

      const room = rooms.get(user.roomId)
      if (!room) return

      const filteredContent = filterMessage(content)
      const message: Message = {
        id: uuidv4(),
        senderId: userId,
        senderNickname: user.nickname,
        content: filteredContent,
        timestamp: now
      }

      // Enviar para todos na sala
      room.users.forEach(uid => {
        const roomUser = users.get(uid)
        if (roomUser) {
          io.to(roomUser.socketId).emit('message', message)
        }
      })
    })

    socket.on('typing', (isTyping: boolean) => {
      const userId = socket.data.userId
      if (!userId) return

      const user = users.get(userId)
      if (!user || !user.roomId) return

      user.isTyping = isTyping

      const room = rooms.get(user.roomId)
      if (!room) return

      const partnerId = room.users.find(id => id !== userId)
      if (partnerId) {
        const partner = users.get(partnerId)
        if (partner) {
          io.to(partner.socketId).emit('partner-typing', isTyping)
        }
      }
    })

    socket.on('next', () => {
      const userId = socket.data.userId
      if (!userId) return

      const user = users.get(userId)
      if (!user) return

      // Sair da sala atual
      leaveRoom(userId)
      removeFromQueue(userId)

      // Tentar encontrar novo match
      const matchId = findMatch(userId)
      
      if (matchId) {
        const matchUser = users.get(matchId)
        if (matchUser) {
          const room = createRoom(userId, matchId)
          
          socket.emit('matched', {
            roomId: room.id,
            partnerNickname: matchUser.nickname
          })
          
          io.to(matchUser.socketId).emit('matched', {
            roomId: room.id,
            partnerNickname: user.nickname
          })
        }
      } else {
        waitingQueue.push(userId)
        socket.emit('waiting')
      }
    })

    socket.on('leave', () => {
      const userId = socket.data.userId
      if (!userId) return

      leaveRoom(userId)
      removeFromQueue(userId)
      users.delete(userId)

      socket.emit('left')
    })

    socket.on('disconnect', () => {
      const userId = socket.data.userId
      if (!userId) return

      console.log(`[v0] Socket disconnected: ${socket.id}`)

      leaveRoom(userId)
      removeFromQueue(userId)
      users.delete(userId)
    })
  })

  httpServer.listen(port, () => {
    console.log(`> Ready on http://${hostname}:${port}`)
  })
})
