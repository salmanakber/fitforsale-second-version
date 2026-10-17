'use client'

import React, { useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Loader2, Mail, Lock, ArrowRight } from 'lucide-react'

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.6h5.1c-.2 1.2-.9 2.2-1.9 2.9l3.1 2.4c1.8-1.7 2.9-4.1 2.9-7 0-.7-.1-1.3-.2-1.9H12z"
      />
      <path
        fill="#34A853"
        d="M6.6 14.3l-.5.4-2.2 1.7C5.5 19.2 8.5 21 12 21c2.4 0 4.4-.8 5.9-2.1l-3.1-2.4c-.8.6-1.9.9-2.8.9-2.2 0-4-1.5-4.7-3.5z"
      />
      <path
        fill="#4A90E2"
        d="M3.9 7.6C3.3 8.8 3 10.1 3 11.5s.3 2.7.9 3.9c0 .1 2.7-2.1 2.7-2.1-.2-.5-.3-1-.3-1.8 0-.7.1-1.3.3-1.8L3.9 7.6z"
      />
      <path
        fill="#FBBC05"
        d="M12 6.2c1.3 0 2.5.5 3.4 1.3l2.6-2.6C16.4 3.5 14.4 2.5 12 2.5 8.5 2.5 5.5 4.3 3.9 7.6l2.7 2.1C7.9 7.7 9.8 6.2 12 6.2z"
      />
    </svg>
  )
}

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const returnTo = searchParams.get('returnTo') || '/'
  const urlError = searchParams.get('error')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [generalError, setGeneralError] = useState(urlError || '')
  const [isLoading, setIsLoading] = useState(false)

  const validateForm = () => {
    const next: typeof errors = {}
    if (!email.trim()) next.email = 'E-Mail ist erforderlich'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'Ungültige E-Mail'
    if (!password) next.password = 'Passwort ist erforderlich'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setGeneralError('')
    if (!validateForm()) return

    setIsLoading(true)
    try {
      const response = await fetch('/api/customer/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await response.json()
      if (!response.ok) {
        setGeneralError(data.error || 'Anmeldung fehlgeschlagen')
        return
      }
      router.push(returnTo)
      router.refresh()
    } catch {
      setGeneralError('Ein Fehler ist aufgetreten. Bitte erneut versuchen.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-8">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-blue-950">Anmelden</h1>
        <p className="text-slate-500">
          Melden Sie sich an, um den Sales-Check abzuschicken.
        </p>
      </div>

      {generalError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {generalError}
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        className="h-12 w-full gap-3 rounded-xl border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
        onClick={() => {
          window.location.href = `/api/auth/google?returnTo=${encodeURIComponent(returnTo)}`
        }}
      >
        <GoogleIcon className="h-5 w-5" />
        Mit Google anmelden
      </Button>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-slate-200" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-[#f5f8fb] px-3 text-slate-400">oder mit E-Mail</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email">E-Mail</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-12 rounded-xl pl-10"
              placeholder="name@beispiel.de"
              autoComplete="email"
            />
          </div>
          {errors.email && <p className="text-xs text-red-500">{errors.email}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Passwort</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-12 rounded-xl pl-10"
              placeholder="••••••••"
              autoComplete="current-password"
            />
          </div>
          {errors.password && <p className="text-xs text-red-500">{errors.password}</p>}
        </div>

        <Button
          type="submit"
          disabled={isLoading}
          className="h-12 w-full rounded-xl bg-blue-900 text-base font-semibold hover:bg-blue-800"
        >
          {isLoading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <>
              Anmelden <ArrowRight className="ml-2 h-4 w-4" />
            </>
          )}
        </Button>
      </form>

      <p className="text-center text-sm text-slate-500">
        Noch kein Konto?{' '}
        <Link
          href={`/signup?returnTo=${encodeURIComponent(returnTo)}`}
          className="font-semibold text-blue-700 hover:underline"
        >
          Jetzt registrieren
        </Link>
      </p>
    </div>
  )
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f8fb] px-4 py-12">
      <Suspense
        fallback={
          <div className="flex items-center gap-2 text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin" /> Laden...
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </main>
  )
}
