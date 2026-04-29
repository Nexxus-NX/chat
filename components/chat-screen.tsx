'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Send, SkipForward, LogOut, Loader2 } from 'lucide-react'
import type { Message } from '@/hooks/use-socket'

interface ChatScreenProps {
  nickname: string
  partnerNickname: string | null
  messages: Message[]
  isPartnerTyping: boolean
  status: 'waiting' | 'matched'
  userId: string | null
  error: string | null
  onSendMessage: (content: string) => void
  onTyping: (isTyping: boolean) => void
  onNext: () => void
  onLeave: () => void
}

export function ChatScreen({
  nickname,
  partnerNickname,
  messages,
  isPartnerTyping,
  status,
  userId,
  error,
  onSendMessage,
  onTyping,
  onNext,
  onLeave
}: ChatScreenProps) {
  const [input, setInput] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  useEffect(() => {
    if (status === 'matched') {
      inputRef.current?.focus()
    }
  }, [status])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value)
    
    // Indicador de digitando
    onTyping(true)
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }
    
    typingTimeoutRef.current = setTimeout(() => {
      onTyping(false)
    }, 1500)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (input.trim() && status === 'matched') {
      onSendMessage(input.trim())
      setInput('')
      onTyping(false)
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current)
      }
    }
  }

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-border bg-card/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <div className="flex items-center space-x-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold">
              {nickname.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="font-medium text-foreground">{nickname}</p>
              <p className="text-sm text-muted-foreground">
                {status === 'waiting' ? (
                  <span className="flex items-center gap-1">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Procurando...
                  </span>
                ) : (
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-green-500" />
                    Conectado com {partnerNickname}
                  </span>
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onNext}
              className="gap-1"
            >
              <SkipForward className="h-4 w-4" />
              <span className="hidden sm:inline">Próximo</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onLeave}
              className="gap-1 text-destructive hover:text-destructive"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sair</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Área de mensagens */}
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-4 py-4">
          {/* Status de espera */}
          {status === 'waiting' && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Loader2 className="h-12 w-12 animate-spin text-muted-foreground mb-4" />
              <h2 className="text-xl font-semibold text-foreground mb-2">
                Procurando alguém...
              </h2>
              <p className="text-muted-foreground">
                Aguarde enquanto encontramos uma pessoa para conversar
              </p>
            </div>
          )}

          {/* Mensagens */}
          {status === 'matched' && (
            <div className="space-y-4">
              {/* Mensagem de início de conversa */}
              <div className="text-center py-4">
                <p className="text-sm text-muted-foreground bg-secondary/50 inline-block px-4 py-2 rounded-full">
                  Você está conectado com <strong>{partnerNickname}</strong>
                </p>
              </div>

              {messages.map((message) => {
                const isOwnMessage = message.senderId === userId
                return (
                  <div
                    key={message.id}
                    className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-2xl px-4 py-2 ${
                        isOwnMessage
                          ? 'bg-primary text-primary-foreground rounded-br-md'
                          : 'bg-secondary text-secondary-foreground rounded-bl-md'
                      }`}
                    >
                      <p className="break-words">{message.content}</p>
                      <p
                        className={`text-xs mt-1 ${
                          isOwnMessage
                            ? 'text-primary-foreground/70'
                            : 'text-muted-foreground'
                        }`}
                      >
                        {formatTime(message.timestamp)}
                      </p>
                    </div>
                  </div>
                )
              })}

              {/* Indicador de digitando */}
              {isPartnerTyping && (
                <div className="flex justify-start">
                  <div className="bg-secondary text-secondary-foreground rounded-2xl rounded-bl-md px-4 py-2">
                    <div className="flex space-x-1">
                      <span className="h-2 w-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="h-2 w-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="h-2 w-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
      </main>

      {/* Erro */}
      {error && (
        <div className="mx-auto max-w-3xl px-4">
          <div className="bg-destructive/10 text-destructive text-sm px-4 py-2 rounded-lg mb-2">
            {error}
          </div>
        </div>
      )}

      {/* Campo de input */}
      <footer className="sticky bottom-0 border-t border-border bg-card/80 backdrop-blur-sm">
        <form
          onSubmit={handleSubmit}
          className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-3"
        >
          <Input
            ref={inputRef}
            type="text"
            placeholder={
              status === 'waiting'
                ? 'Aguardando conexão...'
                : 'Digite sua mensagem...'
            }
            value={input}
            onChange={handleInputChange}
            maxLength={500}
            disabled={status === 'waiting'}
            className="flex-1"
          />
          <Button
            type="submit"
            size="icon"
            disabled={!input.trim() || status === 'waiting'}
          >
            <Send className="h-4 w-4" />
            <span className="sr-only">Enviar</span>
          </Button>
        </form>
      </footer>
    </div>
  )
}
