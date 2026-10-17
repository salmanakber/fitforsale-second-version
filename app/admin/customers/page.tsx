'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Search,
  Plus,
  Users,
  Loader2,
  Mail,
  Eye,
  Trash2,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface Customer {
  id: string
  email: string
  title: string | null
  first_name: string | null
  last_name: string | null
  full_name: string | null
  auth_provider: string
  is_active: boolean
  created_at: string
  submissions_count: number
  evaluations_count: number
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const fetchCustomers = async (q = '') => {
    try {
      const url = q
        ? `/api/admin/customers?q=${encodeURIComponent(q)}`
        : '/api/admin/customers'
      const response = await fetch(url, { credentials: 'include' })
      if (response.ok) {
        const data = await response.json()
        setCustomers(data.customers || [])
      }
    } catch (error) {
      console.error('Error fetching customers:', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchCustomers()
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(true)
      fetchCustomers(searchQuery)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchQuery])

  const handleDelete = async (id: string, email: string) => {
    if (!confirm(`Kunde „${email}“ wirklich löschen?`)) return
    setDeletingId(id)
    try {
      const response = await fetch(`/api/admin/customers/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      })
      if (response.ok) {
        setCustomers((prev) => prev.filter((c) => c.id !== id))
      } else {
        const data = await response.json().catch(() => ({}))
        alert(data.error || 'Löschen fehlgeschlagen')
      }
    } catch {
      alert('Löschen fehlgeschlagen')
    } finally {
      setDeletingId(null)
    }
  }

  const displayName = (c: Customer) =>
    c.full_name || [c.first_name, c.last_name].filter(Boolean).join(' ') || '—'

  const getInitials = (c: Customer) => {
    const name = displayName(c)
    if (name === '—') return '?'
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase()
  }

  if (isLoading && customers.length === 0) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-blue-950" />
        <p className="text-sm font-medium text-slate-500 animate-pulse">Lade Kunden...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="flex items-center gap-3 text-3xl font-bold tracking-tight text-blue-950">
            <div className="rounded-lg bg-blue-950 p-2 shadow-lg shadow-blue-900/20">
              <Users className="h-6 w-6 text-white" />
            </div>
            Kundenportal
          </h1>
          <p className="mt-2 text-base text-slate-500">
            Kunden verwalten und mit Eingaben sowie Auswertungen verknüpfen.
          </p>
        </div>
        <Button asChild className="rounded-xl bg-blue-900 hover:bg-blue-800">
          <Link href="/admin/customers/create">
            <Plus className="mr-2 h-4 w-4" />
            Kunde hinzufügen
          </Link>
        </Button>
      </div>

      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            type="search"
            placeholder="Suche nach Name oder E-Mail..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-10 border-transparent bg-slate-50 pl-10 text-sm focus-visible:bg-white"
          />
        </div>
        <span className="hidden sm:inline whitespace-nowrap px-3 text-sm text-slate-500">
          {customers.length} Kunden
        </span>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg shadow-blue-900/5">
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80">
              <tr>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-blue-950/70">
                  Kunde
                </th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-blue-950/70">
                  Auth
                </th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-blue-950/70">
                  Status
                </th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-blue-950/70">
                  Eingaben
                </th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-blue-950/70">
                  Auswertungen
                </th>
                <th className="px-6 py-4 text-right text-xs font-bold uppercase tracking-wider text-blue-950/70">
                  Aktionen
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.length > 0 ? (
                customers.map((customer) => (
                  <tr key={customer.id} className="group transition-colors hover:bg-blue-50/30">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-4">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-950 text-sm font-bold text-white">
                          {getInitials(customer)}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{displayName(customer)}</p>
                          <p className="flex items-center gap-1.5 text-xs text-slate-500">
                            <Mail className="h-3 w-3" />
                            {customer.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={cn(
                          'inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                          customer.auth_provider === 'google'
                            ? 'border-red-200 bg-red-50 text-red-700'
                            : 'border-slate-200 bg-slate-50 text-slate-600',
                        )}
                      >
                        {customer.auth_provider === 'google' ? 'Google' : 'E-Mail'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                          customer.is_active
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-amber-200 bg-amber-50 text-amber-700',
                        )}
                      >
                        {customer.is_active ? (
                          <ShieldCheck className="h-3 w-3" />
                        ) : (
                          <ShieldOff className="h-3 w-3" />
                        )}
                        {customer.is_active ? 'Aktiv' : 'Inaktiv'}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-700">
                      {customer.submissions_count}
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-700">
                      {customer.evaluations_count}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button asChild variant="ghost" size="sm" className="text-slate-500">
                          <Link href={`/admin/customers/${customer.id}`}>
                            <Eye className="mr-1 h-4 w-4" />
                            Öffnen
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-slate-400 hover:text-red-600"
                          disabled={deletingId === customer.id}
                          onClick={() => handleDelete(customer.id, customer.email)}
                        >
                          {deletingId === customer.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center">
                    <Users className="mx-auto mb-3 h-10 w-10 text-slate-300" />
                    <p className="font-semibold text-slate-800">Keine Kunden gefunden</p>
                    <p className="mt-1 text-sm text-slate-500">
                      Legen Sie den ersten Kunden an oder warten Sie auf Registrierungen.
                    </p>
                    <Button asChild className="mt-4 rounded-xl bg-blue-900 hover:bg-blue-800">
                      <Link href="/admin/customers/create">Kunde hinzufügen</Link>
                    </Button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
