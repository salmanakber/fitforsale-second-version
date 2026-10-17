'use client'

import React, { useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Loader2, Mail, Lock, User, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'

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

function SignupForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const returnTo = searchParams.get('returnTo') || '/'

  const [title, setTitle] = useState<'Herr' | 'Frau' | ''>('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [generalError, setGeneralError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const validateForm = () => {
    const next: Record<string, string> = {}
    if (!firstName.trim()) next.firstName = 'Vorname fehlt'
    if (!lastName.trim()) next.lastName = 'Nachname fehlt'
    if (!email.trim()) next.email = 'E-Mail ist erforderlich'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'Ungültige E-Mail'
    if (!password) next.password = 'Passwort ist erforderlich'
    else if (password.length < 6) next.password = 'Mindestens 6 Zeichen'
    if (password !== confirmPassword) next.confirmPassword = 'Passwörter stimmen nicht überein'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setGeneralError('')
    if (!validateForm()) return

    setIsLoading(true)
    try {
      const response = await fetch('/api/customer/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          title: title || null,
          first_name: firstName,
          last_name: lastName,
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        setGeneralError(data.error || 'Registrierung fehlgeschlagen')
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
    <div className="container relative min-h-screen flex-col items-center justify-center grid lg:max-w-none lg:grid-cols-2 lg:px-0">
      <div className="relative hidden h-full min-h-screen flex-col overflow-hidden bg-[#0B1120] p-10 text-white lg:flex">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-600/30 via-transparent to-transparent" />
        <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative z-20 flex items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-blue-600 text-sm font-black text-white shadow-lg shadow-blue-900/40">
            F4S
          </div>
          <div className="leading-none">
            <p className="text-xl font-extrabold tracking-tight">
              Fit<span className="text-blue-400">4</span>Sale
            </p>
            <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400">
              Konto erstellen
            </p>
          </div>
        </div>

        <div className="relative z-20 my-auto max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-blue-100">
            <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
            Kostenlos registrieren
          </div>
          <h2 className="text-4xl font-bold leading-tight tracking-tight">
            Erstellen Sie Ihr Kundenkonto
          </h2>
          <p className="text-base leading-relaxed text-slate-300">
            Mit einem Konto starten Sie den Sales-Check und erhalten Ihre Auswertung
            persönlich zugestellt.
          </p>
          <ul className="space-y-3 text-sm text-slate-300">
            {[
              'Schnell mit Google registrieren',
              'Oder mit E-Mail und Passwort',
              'Daten bleiben für Ihre Auswertung gespeichert',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-20 text-xs text-slate-500">
          KMU-Beratungen · Fit4Sale
        </p>
      </div>

      <div className="flex min-h-screen items-center justify-center bg-[#f5f8fb] p-6 lg:p-10">
        <div className="mx-auto w-full max-w-[440px] space-y-6">
          <div className="space-y-2 text-center lg:text-left">
            <div className="mb-5 flex items-center justify-center gap-2 lg:hidden">
              <div className="flex size-10 items-center justify-center rounded-xl bg-blue-600 text-xs font-black text-white">
                F4S
              </div>
              <p className="text-lg font-extrabold text-blue-950">
                Fit<span className="text-blue-600">4</span>Sale
              </p>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-blue-950">Registrieren</h1>
            <p className="text-slate-500">Erstellen Sie Ihr Konto, um den Sales-Check zu starten.</p>
          </div>

          {generalError && (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {generalError}
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            className="h-12 w-full gap-3 rounded-2xl border-slate-200 bg-white text-base font-semibold text-slate-800 shadow-sm hover:bg-white"
            onClick={() => {
              window.location.href = `/api/auth/google?returnTo=${encodeURIComponent(returnTo)}`
            }}
          >
            <GoogleIcon className="h-5 w-5" />
            Mit Google / Gmail registrieren
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-[#f5f8fb] px-3 font-medium tracking-wider text-slate-400">
                oder mit E-Mail
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <Label className="mb-2 block text-slate-700">Anrede</Label>
              <div className="grid grid-cols-2 gap-3">
                {(['Herr', 'Frau'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setTitle(option)}
                    className={cn(
                      'rounded-2xl border-2 py-2.5 text-sm font-medium transition-all',
                      title === option
                        ? 'border-blue-600 bg-blue-50 text-blue-900'
                        : 'border-slate-200 bg-white text-slate-500 hover:border-blue-200',
                    )}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="firstName">Vorname</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="firstName"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="h-11 rounded-2xl border-slate-200 bg-white pl-10 shadow-sm"
                    placeholder="Max"
                  />
                </div>
                {errors.firstName && <p className="text-xs text-red-500">{errors.firstName}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lastName">Nachname</Label>
                <Input
                  id="lastName"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="h-11 rounded-2xl border-slate-200 bg-white shadow-sm"
                  placeholder="Mustermann"
                />
                {errors.lastName && <p className="text-xs text-red-500">{errors.lastName}</p>}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">E-Mail</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 rounded-2xl border-slate-200 bg-white pl-10 shadow-sm"
                  placeholder="name@beispiel.de"
                  autoComplete="email"
                />
              </div>
              {errors.email && <p className="text-xs text-red-500">{errors.email}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Passwort</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 rounded-2xl border-slate-200 bg-white pl-10 shadow-sm"
                  placeholder="Mindestens 6 Zeichen"
                  autoComplete="new-password"
                />
              </div>
              {errors.password && <p className="text-xs text-red-500">{errors.password}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword">Passwort bestätigen</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="h-11 rounded-2xl border-slate-200 bg-white shadow-sm"
                placeholder="Passwort wiederholen"
                autoComplete="new-password"
              />
              {errors.confirmPassword && (
                <p className="text-xs text-red-500">{errors.confirmPassword}</p>
              )}
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="h-12 w-full rounded-2xl bg-blue-900 text-base font-semibold shadow-lg shadow-blue-900/20 hover:bg-blue-800"
            >
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  Konto erstellen <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          <p className="text-center text-sm text-slate-500">
            Bereits ein Konto?{' '}
            <Link
              href={`/login?returnTo=${encodeURIComponent(returnTo)}`}
              className="font-semibold text-blue-700 hover:underline"
            >
              Anmelden
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center gap-2 bg-[#f5f8fb] text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin" /> Laden...
        </div>
      }
    >
      <SignupForm />
    </Suspense>
  )
}
