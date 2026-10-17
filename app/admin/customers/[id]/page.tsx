'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  ArrowLeft,
  Loader2,
  Save,
  Trash2,
  Link2,
  FileText,
  BarChart3,
  Mail,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface CustomerDetail {
  id: string
  email: string
  title: string | null
  first_name: string | null
  last_name: string | null
  full_name: string | null
  auth_provider: string
  is_active: boolean
  created_at: string
}

export default function CustomerDetailPage() {
  const params = useParams()
  const router = useRouter()
  const customerId = params.id as string

  const [customer, setCustomer] = useState<CustomerDetail | null>(null)
  const [submissions, setSubmissions] = useState<any[]>([])
  const [evaluations, setEvaluations] = useState<any[]>([])
  const [unlinked, setUnlinked] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [linking, setLinking] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [title, setTitle] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isActive, setIsActive] = useState(true)

  const load = async () => {
    try {
      const response = await fetch(`/api/admin/customers/${customerId}`, {
        credentials: 'include',
      })
      if (response.status === 401) {
        router.push('/admin/login')
        return
      }
      if (!response.ok) {
        setError('Kunde nicht gefunden')
        return
      }
      const data = await response.json()
      setCustomer(data.customer)
      setSubmissions(data.submissions || [])
      setEvaluations(data.evaluations || [])
      setUnlinked(data.unlinkedSubmissions || [])
      setTitle(data.customer.title || '')
      setFirstName(data.customer.first_name || '')
      setLastName(data.customer.last_name || '')
      setEmail(data.customer.email || '')
      setIsActive(data.customer.is_active)
    } catch {
      setError('Laden fehlgeschlagen')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (customerId) load()
  }, [customerId])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setSaving(true)
    try {
      const response = await fetch(`/api/admin/customers/${customerId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email,
          title: title || null,
          first_name: firstName || null,
          last_name: lastName || null,
          is_active: isActive,
          password: password || undefined,
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        setError(data.error || 'Speichern fehlgeschlagen')
        return
      }
      setCustomer(data.customer)
      setPassword('')
      setSuccess('Kunde gespeichert')
    } catch {
      setError('Speichern fehlgeschlagen')
    } finally {
      setSaving(false)
    }
  }

  const handleLink = async () => {
    setLinking(true)
    setError('')
    setSuccess('')
    try {
      const response = await fetch(
        `/api/admin/customers/${customerId}/link-submissions`,
        { method: 'POST', credentials: 'include' },
      )
      const data = await response.json()
      if (!response.ok) {
        setError(data.error || 'Verknüpfung fehlgeschlagen')
        return
      }
      setSuccess(
        `${data.linkedSubmissions} Eingabe(n) und ${data.linkedEvaluations} Auswertung(en) verknüpft`,
      )
      await load()
    } catch {
      setError('Verknüpfung fehlgeschlagen')
    } finally {
      setLinking(false)
    }
  }

  const handleDelete = async () => {
    if (!customer || !confirm(`Kunde „${customer.email}“ wirklich löschen?`)) return
    const response = await fetch(`/api/admin/customers/${customerId}`, {
      method: 'DELETE',
      credentials: 'include',
    })
    if (response.ok) router.push('/admin/customers')
    else alert('Löschen fehlgeschlagen')
  }

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-900" />
      </div>
    )
  }

  if (!customer) {
    return (
      <div className="space-y-4">
        <p className="text-red-600">{error || 'Kunde nicht gefunden'}</p>
        <Button asChild variant="outline">
          <Link href="/admin/customers">Zurück</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon">
            <Link href="/admin/customers">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-blue-950">
              {customer.full_name || customer.email}
            </h1>
            <p className="flex items-center gap-1.5 text-sm text-slate-500">
              <Mail className="h-3.5 w-3.5" />
              {customer.email} · {customer.auth_provider === 'google' ? 'Google' : 'E-Mail'}
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          className="border-red-200 text-red-600 hover:bg-red-50"
          onClick={handleDelete}
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Löschen
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-lg font-semibold text-blue-950">Stammdaten</h2>

        <div>
          <Label className="mb-2 block">Anrede</Label>
          <div className="grid max-w-xs grid-cols-2 gap-3">
            {(['Herr', 'Frau'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setTitle(option)}
                className={cn(
                  'rounded-xl border-2 py-2 text-sm font-medium',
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

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Vorname</Label>
            <Input
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label>Nachname</Label>
            <Input
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>E-Mail</Label>
          <Input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-11 rounded-xl"
          />
        </div>

        <div className="space-y-2">
          <Label>Neues Passwort (optional)</Label>
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-11 rounded-xl"
            placeholder="Leer lassen = unverändert"
          />
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded"
          />
          Konto aktiv
        </label>

        <Button type="submit" disabled={saving} className="rounded-xl bg-blue-900 hover:bg-blue-800">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Speichern
        </Button>
      </form>

      {(unlinked.length > 0) && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold text-amber-900">
                {unlinked.length} unverknüpfte Eingabe(n) mit gleicher E-Mail
              </p>
              <p className="text-sm text-amber-800">
                Alte Quiz-Eingaben können diesem Kunden zugeordnet werden.
              </p>
            </div>
            <Button
              onClick={handleLink}
              disabled={linking}
              className="rounded-xl bg-amber-700 hover:bg-amber-800"
            >
              {linking ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Link2 className="mr-2 h-4 w-4" />
              )}
              Verknüpfen
            </Button>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 flex items-center gap-2 font-semibold text-blue-950">
            <FileText className="h-5 w-5" />
            Eingaben ({submissions.length})
          </h3>
          {submissions.length === 0 ? (
            <p className="text-sm text-slate-500">Keine verknüpften Eingaben</p>
          ) : (
            <ul className="space-y-2">
              {submissions.map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/admin/submissions/${s.id}`}
                    className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-sm hover:bg-blue-50"
                  >
                    <span className="font-medium text-slate-800">
                      {s.patient_name || s.participant_email || s.id.slice(0, 8)}
                    </span>
                    <span className="text-xs text-slate-400">
                      {s.submitted_at
                        ? new Date(s.submitted_at).toLocaleDateString('de-CH')
                        : '—'}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 flex items-center gap-2 font-semibold text-blue-950">
            <BarChart3 className="h-5 w-5" />
            Auswertungen ({evaluations.length})
          </h3>
          {evaluations.length === 0 ? (
            <p className="text-sm text-slate-500">Keine verknüpften Auswertungen</p>
          ) : (
            <ul className="space-y-2">
              {evaluations.map((e) => (
                <li key={e.id}>
                  <Link
                    href={`/admin/evaluations/${e.id}`}
                    className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-sm hover:bg-blue-50"
                  >
                    <span className="font-medium text-slate-800">
                      {e.recommended_program || 'Auswertung'}
                    </span>
                    <span className="text-xs text-slate-400">
                      Score: {e.fitness_level_score ?? '—'}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
