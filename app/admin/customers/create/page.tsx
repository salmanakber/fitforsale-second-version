'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ArrowLeft, Loader2, Save } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function CreateCustomerPage() {
  const router = useRouter()
  const [title, setTitle] = useState<'Herr' | 'Frau' | ''>('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!email.trim()) {
      setError('E-Mail ist erforderlich')
      return
    }

    setSaving(true)
    try {
      const response = await fetch('/api/admin/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email,
          password: password || null,
          title: title || null,
          first_name: firstName || null,
          last_name: lastName || null,
          is_active: isActive,
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        setError(data.error || 'Speichern fehlgeschlagen')
        return
      }
      router.push(`/admin/customers/${data.customer.id}`)
    } catch {
      setError('Speichern fehlgeschlagen')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="icon">
          <Link href="/admin/customers">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-blue-950">Kunde hinzufügen</h1>
          <p className="text-sm text-slate-500">Neues Kundenkonto manuell anlegen</p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <Label className="mb-2 block">Anrede</Label>
          <div className="grid grid-cols-2 gap-3">
            {(['Herr', 'Frau'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setTitle(option)}
                className={cn(
                  'rounded-xl border-2 py-2.5 text-sm font-medium',
                  title === option
                    ? 'border-blue-600 bg-blue-50 text-blue-900'
                    : 'border-slate-100 text-slate-500',
                )}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="firstName">Vorname</Label>
            <Input
              id="firstName"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lastName">Nachname</Label>
            <Input
              id="lastName"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">E-Mail *</Label>
          <Input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-11 rounded-xl"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Passwort (optional)</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-11 rounded-xl"
            placeholder="Leer lassen = nur Google-Login möglich"
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300"
          />
          Konto aktiv
        </label>

        <div className="flex justify-end gap-3 pt-2">
          <Button asChild type="button" variant="outline" className="rounded-xl">
            <Link href="/admin/customers">Abbrechen</Link>
          </Button>
          <Button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-blue-900 hover:bg-blue-800"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Speichern
          </Button>
        </div>
      </form>
    </div>
  )
}
