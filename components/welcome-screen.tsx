'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { MessageCircle, Users, Zap } from 'lucide-react'

interface WelcomeScreenProps {
  onJoin: (nickname: string) => void
  isConnecting: boolean
}

export function WelcomeScreen({ onJoin, isConnecting }: WelcomeScreenProps) {
  const [nickname, setNickname] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (nickname.trim()) {
      onJoin(nickname.trim())
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-8">
        {/* Logo e título */}
        <div className="text-center space-y-4">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-primary">
            <MessageCircle className="h-10 w-10 text-primary-foreground" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-foreground">
            RandomChat
          </h1>
          <p className="text-muted-foreground">
            Converse com pessoas aleatórias de forma anônima
          </p>
        </div>

        {/* Features */}
        <div className="grid grid-cols-3 gap-4 py-6">
          <div className="flex flex-col items-center space-y-2 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
              <Users className="h-5 w-5 text-secondary-foreground" />
            </div>
            <span className="text-xs text-muted-foreground">Anônimo</span>
          </div>
          <div className="flex flex-col items-center space-y-2 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
              <Zap className="h-5 w-5 text-secondary-foreground" />
            </div>
            <span className="text-xs text-muted-foreground">Instantâneo</span>
          </div>
          <div className="flex flex-col items-center space-y-2 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
              <MessageCircle className="h-5 w-5 text-secondary-foreground" />
            </div>
            <span className="text-xs text-muted-foreground">Sem cadastro</span>
          </div>
        </div>

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Input
              type="text"
              placeholder="Digite seu nickname..."
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={20}
              className="h-12 text-center text-lg"
              disabled={isConnecting}
            />
            <p className="text-center text-xs text-muted-foreground">
              {nickname.length}/20 caracteres
            </p>
          </div>
          <Button
            type="submit"
            className="w-full h-12 text-lg font-semibold"
            disabled={!nickname.trim() || isConnecting}
          >
            {isConnecting ? 'Conectando...' : 'Entrar'}
          </Button>
        </form>

        {/* Aviso */}
        <p className="text-center text-xs text-muted-foreground">
          Ao entrar, você concorda em manter uma conversa respeitosa.
          <br />
          Não compartilhe informações pessoais.
        </p>
      </div>
    </div>
  )
}
