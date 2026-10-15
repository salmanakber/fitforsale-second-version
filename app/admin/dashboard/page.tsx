'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Users,
  FileText,
  BarChart3,
  Clock,
  CheckCircle2,
  ArrowRight,
  Settings,
  TrendingUp,
  TrendingDown,
  Mail,
  Loader2
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Switch } from '@/components/ui/switch'

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalSubmissions: 0,
    pendingApprovals: 0,
    totalEvaluations: 0,
    partialEmailsSent: 0,
    fullEmailsSent: 0,
    trends: {
      totalSubmissions: 0,
      pendingApprovals: 0,
      totalEvaluations: 0,
      partialEmailsSent: 0,
      fullEmailsSent: 0,
    },
  })
  const [isLoading, setIsLoading] = useState(true)
  const [partialEmailEnabled, setPartialEmailEnabled] = useState(true)
  const [isToggling, setIsToggling] = useState(false)

  // Fetch stats and email settings
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, emailRes] = await Promise.all([
          fetch('/api/admin/stats'),
          fetch('/api/admin/email-templates')
        ])

        if (statsRes.ok) {
          const statsData = await statsRes.json()
          setStats(statsData.stats)
        }

        if (emailRes.ok) {
          const emailData = await emailRes.json()
          setPartialEmailEnabled(emailData.partial?.enabled ?? true)
        }
      } catch (error) {
        console.error('Failed to fetch data')
      } finally {
        setIsLoading(false)
      }
    }
    fetchData()
  }, [])

  const handleTogglePartialEmail = async (enabled: boolean) => {
    setIsToggling(true)
    try {
      // Only send the enabled field when toggling (API will preserve other settings)
      const res = await fetch('/api/admin/email-templates', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          partial: {
            enabled,
          }
        })
      })

      if (res.ok) {
        setPartialEmailEnabled(enabled)
      } else {
        console.error('Failed to update setting')
      }
    } catch (error) {
      console.error('Error toggling partial email:', error)
    } finally {
      setIsToggling(false)
    }
  }

  // Component for the Top Stats Cards
  const StatCard = ({ title, value, icon: Icon, colorClass, trendPercent }: any) => {
    const isPositive = trendPercent >= 0
    const trendValue = Math.abs(trendPercent)
    const hasTrend = trendPercent !== 0 || trendPercent === 0 // Show trend even if 0

    return (
      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-200 hover:shadow-md">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">{title}</p>
            <div className="mt-2 flex items-baseline gap-2">
              {isLoading ? (
                <div className="h-8 w-16 animate-pulse rounded bg-slate-100"></div>
              ) : (
                <span className="text-3xl font-bold text-blue-950">{value}</span>
              )}
            </div>
          </div>
          <div className={cn("rounded-lg p-3", colorClass)}>
            <Icon className="h-6 w-6 text-white" />
          </div>
        </div>
        {/* Dynamic Trend Line */}
        {!isLoading && (
          <div className="mt-4 flex items-center gap-1 text-xs">
            {trendPercent > 0 ? (
              <>
                <TrendingUp className="h-3 w-3 text-emerald-500" />
                <span className="text-emerald-600 font-medium">+{trendValue}%</span>
                <span className="text-slate-400">seit letztem Monat</span>
              </>
            ) : trendPercent < 0 ? (
              <>
                <TrendingDown className="h-3 w-3 text-red-500" />
                <span className="text-red-600 font-medium">-{trendValue}%</span>
                <span className="text-slate-400">seit letztem Monat</span>
              </>
            ) : (
              <span className="text-slate-400">Keine Änderung seit letztem Monat</span>
            )}
          </div>
        )}
      </div>
    )
  }

  // Component for Quick Action Cards
  const ActionCard = ({ title, description, icon: Icon, href, color }: any) => (
    <Link href={href} className="group relative block h-full">
      <div className="flex h-full flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 group-hover:-translate-y-1 group-hover:border-blue-200 group-hover:shadow-lg">
        <div>
          <div className={cn("mb-4 inline-flex rounded-lg p-3 transition-colors", color)}>
            <Icon className="h-6 w-6 text-white" />
          </div>
          <h3 className="mb-2 text-lg font-bold text-slate-800 group-hover:text-blue-700">
            {title}
          </h3>
          <p className="text-sm text-slate-500 leading-relaxed">
            {description}
          </p>
        </div>
        <div className="mt-6 flex items-center text-sm font-semibold text-blue-600 opacity-0 transition-opacity group-hover:opacity-100">
          Öffnen <ArrowRight className="ml-2 h-4 w-4" />
        </div>
      </div>
    </Link>
  )

  return (
    <div className="space-y-8 pb-12">

      {/* Header Section */}
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-blue-950">Dashboard</h1>
        <p className="text-slate-500">
          Willkommen zurück. Hier ist der aktuelle Status Ihrer Fit4Sale-Auswertungen.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-6 md:grid-cols-3">
        <StatCard
          title="Eingaben Total"
          value={stats.totalSubmissions}
          icon={Users}
          colorClass="bg-blue-600"
          trendPercent={stats.trends?.totalSubmissions ?? 0}
        />
        <StatCard
          title="Offene Freigaben"
          value={stats.pendingApprovals}
          icon={Clock}
          colorClass="bg-amber-500"
          trendPercent={stats.trends?.pendingApprovals ?? 0}
        />
        <StatCard
          title="Auswertungen"
          value={stats.totalEvaluations}
          icon={CheckCircle2}
          colorClass="bg-emerald-500"
          trendPercent={stats.trends?.totalEvaluations ?? 0}
        />
      </div>

      {/* Quick Actions Grid */}
      <div>
        <h2 className="mb-6 text-lg font-bold text-blue-950 flex items-center gap-2">
          <Settings className="h-5 w-5 text-slate-400" />
          Verwaltung & Aktionen
        </h2>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">

          <ActionCard
            title="Eingaben prüfen"
            description="Sehen Sie sich neue Antworten der Teilnehmenden an und starten Sie den Bewertungsprozess."
            icon={Users}
            href="/admin/submissions"
            color="bg-indigo-600 group-hover:bg-indigo-700"
          />

          <ActionCard
            title="Auswertungen"
            description="Erstellen Sie Auswertungen, geben Sie diese frei und versenden Sie E-Mails."
            icon={BarChart3}
            href="/admin/evaluations"
            color="bg-emerald-600 group-hover:bg-emerald-700"
          />

          <ActionCard
            title="Quiz Konfiguration"
            description="Bearbeiten Sie Fragen, Antwortoptionen und passen Sie den Intro-Text an."
            icon={FileText}
            href="/admin/quiz"
            color="bg-slate-700 group-hover:bg-slate-800"
          />
        </div>
      </div>


      {/* Email Settings Section */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-2">
              <Mail className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800">E-Mail Einstellungen</h3>
              <p className="text-xs text-slate-500">Steuern Sie den automatischen E-Mail-Versand</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {isToggling ? (
              <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
            ) : (
              <>
                <span className={cn(
                  "text-sm font-medium",
                  partialEmailEnabled ? "text-slate-600" : "text-emerald-600"
                )}>
                  {partialEmailEnabled ? 'Vorläufige E-Mails' : 'Vollständige E-Mails'}
                </span>
                <Switch
                  checked={partialEmailEnabled}
                  onCheckedChange={handleTogglePartialEmail}
                  disabled={isToggling}
                />
              </>
            )}
          </div>
        </div>
        <div className="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
          <p className="text-sm text-slate-600 mb-2">
            <strong className="text-slate-800">Aktueller Modus:</strong>{' '}
            {partialEmailEnabled ? (
              <>Vorläufige Auswertungen werden automatisch per E-Mail versendet. Vollständige Auswertungen erfordern manuelle Freigabe.</>
            ) : (
              <>Vollständige Auswertungen werden automatisch erstellt und per E-Mail versendet. Keine manuelle Freigabe erforderlich.</>
            )}
          </p>
          <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
            <span>Vorläufige E-Mails: <strong className="text-slate-700">{stats.partialEmailsSent}</strong></span>
            <span>·</span>
            <span>Vollständige E-Mails: <strong className="text-slate-700">{stats.fullEmailsSent}</strong></span>
          </div>
        </div>
      </div>

    </div>
  );
}
