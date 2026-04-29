'use client'

import { useSocket } from '@/hooks/use-socket'
import { WelcomeScreen } from '@/components/welcome-screen'
import { ChatScreen } from '@/components/chat-screen'

export default function HomePage() {
  const {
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
  } = useSocket()

  // Tela inicial - usuário não está conectado
  if (status === 'disconnected' || status === 'connecting' || status === 'connected') {
    return (
      <WelcomeScreen
        onJoin={join}
        isConnecting={status === 'connecting'}
      />
    )
  }

  // Tela de chat - usuário está na fila ou em conversa
  return (
    <ChatScreen
      nickname={nickname || 'Anônimo'}
      partnerNickname={partnerNickname}
      messages={messages}
      isPartnerTyping={isPartnerTyping}
      status={status}
      userId={userId}
      error={error}
      onSendMessage={sendMessage}
      onTyping={setTyping}
      onNext={findNext}
      onLeave={leave}
    />
  )
}
