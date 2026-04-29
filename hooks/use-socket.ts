'use client'

import { useEffect, useRef, useCallback, useState } from 'react'
import { io, Socket } from 'socket.io-client'

export interface Message {
  id: string
  senderId: string
  senderNickname: string
  content: string
  timestamp: number
}

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'waiting' | 'matched'

interface UseSocketReturn {
  status: ConnectionStatus
  userId: string | null
  nickname: string | null
  partnerNickname: string | null
  messages: Message[]
  isPartnerTyping: boolean
  error: string | null
  join: (nickname: string) => void
  sendMessage: (content: string) => void
  setTyping: (isTyping: boolean) => void
  findNext: () => void
  leave: () => void
}

export function useSocket(): UseSocketReturn {
  const socketRef = useRef<Socket | null>(null)
  const [status, setStatus] = useState<ConnectionStatus>('disconnected')
  const [userId, setUserId] = useState<string | null>(null)
  const [nickname, setNickname] = useState<string | null>(null)
  const [partnerNickname, setPartnerNickname] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [isPartnerTyping, setIsPartnerTyping] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const socket = io({
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000
    })

    socketRef.current = socket

    socket.on('connect', () => {
      console.log('[v0] Socket connected')
      setStatus('connected')
      setError(null)
    })

    socket.on('disconnect', () => {
      console.log('[v0] Socket disconnected')
      setStatus('disconnected')
    })

    socket.on('connect_error', () => {
      console.log('[v0] Socket connection error')
      setError('Erro de conexão. Tentando reconectar...')
    })

    socket.on('joined', (data: { userId: string; nickname: string }) => {
      setUserId(data.userId)
      setNickname(data.nickname)
    })

    socket.on('waiting', () => {
      setStatus('waiting')
      setPartnerNickname(null)
      setMessages([])
      setIsPartnerTyping(false)
    })

    socket.on('matched', (data: { roomId: string; partnerNickname: string }) => {
      setStatus('matched')
      setPartnerNickname(data.partnerNickname)
      setMessages([])
      setIsPartnerTyping(false)
      
      // Tocar som de notificação
      playNotificationSound()
    })

    socket.on('message', (message: Message) => {
      setMessages(prev => [...prev, message])
      
      // Tocar som se não for do próprio usuário
      const currentUserId = userId
      if (message.senderId !== currentUserId) {
        playNotificationSound()
      }
    })

    socket.on('message-error', (errorMsg: string) => {
      setError(errorMsg)
      setTimeout(() => setError(null), 3000)
    })

    socket.on('partner-typing', (isTyping: boolean) => {
      setIsPartnerTyping(isTyping)
    })

    socket.on('partner-disconnected', () => {
      setStatus('waiting')
      setPartnerNickname(null)
      setMessages([])
      setIsPartnerTyping(false)
    })

    socket.on('left', () => {
      setStatus('disconnected')
      setUserId(null)
      setNickname(null)
      setPartnerNickname(null)
      setMessages([])
      setIsPartnerTyping(false)
    })

    return () => {
      socket.disconnect()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const playNotificationSound = useCallback(() => {
    try {
      const audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()
      
      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)
      
      oscillator.frequency.value = 800
      oscillator.type = 'sine'
      
      gainNode.gain.setValueAtTime(0.1, audioContext.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2)
      
      oscillator.start(audioContext.currentTime)
      oscillator.stop(audioContext.currentTime + 0.2)
    } catch {
      // Ignorar erros de áudio
    }
  }, [])

  const join = useCallback((nick: string) => {
    if (socketRef.current) {
      setStatus('connecting')
      socketRef.current.emit('join', nick)
    }
  }, [])

  const sendMessage = useCallback((content: string) => {
    if (socketRef.current && content.trim()) {
      socketRef.current.emit('send-message', content.trim())
    }
  }, [])

  const setTyping = useCallback((isTyping: boolean) => {
    if (socketRef.current) {
      socketRef.current.emit('typing', isTyping)
    }
  }, [])

  const findNext = useCallback(() => {
    if (socketRef.current) {
      setStatus('waiting')
      socketRef.current.emit('next')
    }
  }, [])

  const leave = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.emit('leave')
    }
  }, [])

  return {
    status,
    userId,
    nickname,
    partnerNickname,
    messages,
    isPartnerTyping,
    error,
    join,
    sendMessage,
    setTyping,
    findNext,
    leave
  }
}
