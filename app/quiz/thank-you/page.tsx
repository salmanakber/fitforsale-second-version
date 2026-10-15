'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import {
  CheckCircle2,
  Mail,
  Clock,
  ArrowRight,
  Printer,
  Copy,
  Check,
  Home,
  FileText
} from 'lucide-react'
import { cn } from '@/lib/utils'

function ThankYouContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [submissionId, setSubmissionId] = useState<string | null>(null)
  const [email, setEmail] = useState<string | null>(null)
  const [countdown, setCountdown] = useState(10)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const id = searchParams.get('submissionId')
    const emailParam = searchParams.get('email')
    setSubmissionId(id)
    setEmail(emailParam)

    // Countdown timer
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          router.push('/')
          clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 4000)

    return () => clearInterval(timer)
  }, [searchParams, router])

  const handleCopyId = () => {
    if (submissionId) {
      navigator.clipboard.writeText(submissionId)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 relative overflow-hidden flex items-center justify-center font-sans selection:bg-emerald-500/30">

      {/* Background Ambience */}
      <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute -top-[20%] -left-[10%] w-[70vw] h-[70vw] bg-blue-900/20 rounded-full blur-[120px] mix-blend-screen animate-pulse duration-[4s]" />
        <div className="absolute top-[40%] -right-[10%] w-[60vw] h-[60vw] bg-emerald-900/10 rounded-full blur-[100px] mix-blend-screen animate-pulse duration-[7s]" />
      </div>

      <div className="relative z-10 w-full max-w-3xl px-4 py-8 md:py-12">

        {/* Main Card */}
        <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/10 overflow-hidden ring-1 ring-slate-900/5 animate-in fade-in slide-in-from-bottom-8 duration-700">

          {/* Progress Bar (Top) */}
          <div className="h-1.5 w-full bg-slate-100">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-blue-600 transition-all duration-1000 ease-linear"
              style={{ width: `${(countdown / 10) * 100}%` }}
            />
          </div>

          <div className="p-8 md:p-12">

            {/* Hero Section */}
            <div className="text-center space-y-6 mb-12">
              <div className="relative inline-flex items-center justify-center group">
                <div className="absolute inset-0 bg-emerald-100 rounded-full blur-xl opacity-50 group-hover:opacity-75 transition-opacity duration-500 animate-pulse"></div>
                <div className="relative bg-white p-4 rounded-full shadow-lg ring-1 ring-emerald-100">
                  <CheckCircle2 className="w-16 h-16 text-emerald-500 drop-shadow-sm" strokeWidth={2} />
                </div>
              </div>

              <div className="space-y-2">
                <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight">
                  Vielen Dank!
                </h1>
                <p className="text-lg text-slate-600 max-w-lg mx-auto leading-relaxed">
                  Ihre Analyse für <strong className="text-slate-900">FIT4SALE</strong> wurde erfolgreich übermittelt.
                </p>
              </div>
            </div>

            {/* Quick Stats / Info Grid */}
            <div className="grid md:grid-cols-2 gap-4 mb-10">

              {/* Submission ID Card */}
              <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-5 flex flex-col justify-between group hover:border-blue-200 transition-colors">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-white rounded-lg border border-slate-100 shadow-sm text-blue-600">
                    <FileText className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Referenz-ID</span>
                </div>
                <div className="flex items-center justify-between">
                  <code className="text-lg font-mono font-bold text-slate-800 tracking-tight">
                    {submissionId || '...'}
                  </code>
                  <button
                    onClick={handleCopyId}
                    className="p-2 hover:bg-white rounded-full transition-colors text-slate-400 hover:text-blue-600"
                    title="ID kopieren"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Email Card */}
              <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-5 flex flex-col justify-between group hover:border-emerald-200 transition-colors">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-white rounded-lg border border-slate-100 shadow-sm text-emerald-600">
                    <Mail className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Bestätigung an</span>
                </div>
                <div className="truncate">
                  <span className="text-base font-semibold text-slate-800">
                    {email || 'N/A'}
                  </span>
                </div>
              </div>

            </div>

            {/* Timeline Section */}
            <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm mb-10">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-6 flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-400" />
                Nächste Schritte
              </h3>

              <div className="relative space-y-0">
                {/* Connecting Line */}
                <div className="absolute top-2 bottom-6 left-[19px] w-0.5 bg-slate-100 z-0"></div>

                {[
                  { title: 'Daten empfangen', desc: 'Erfolgreich gespeichert', status: 'done' },
                  { title: 'Auswertung erstellt', desc: 'Ihr Report wurde erstellt und per E-Mail versendet', status: 'current' },
                  { title: 'Report Versand', desc: 'Per E-Mail in 5-10 Minuten', status: 'pending' },
                ].map((step, idx) => (
                  <div key={idx} className="relative z-10 flex gap-4 pb-6 last:pb-0 group">
                    <div className={cn(
                      "w-10 h-10 rounded-full flex items-center justify-center border-4 border-white shadow-sm shrink-0 transition-colors duration-500",
                      step.status === 'done' ? "bg-emerald-500 text-white" :
                        step.status === 'current' ? "bg-blue-600 text-white animate-pulse" : "bg-slate-100 text-slate-400"
                    )}>
                      {step.status === 'done' ? <Check className="w-5 h-5" /> : <span className="text-sm font-bold">{idx + 1}</span>}
                    </div>
                    <div className="pt-1">
                      <p className={cn("font-bold text-sm", step.status === 'pending' ? "text-slate-400" : "text-slate-800")}>
                        {step.title}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-6 border-t border-slate-100">
              <Button
                variant="outline"
                onClick={() => window.print()}
                className="h-12 border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              >
                <Printer className="mr-2 h-4 w-4" />
                Beleg drucken
              </Button>

              <Link href="/" className="flex-1">
                <Button className="w-full h-12 bg-slate-900 hover:bg-slate-800 text-white shadow-lg shadow-slate-900/20 group">
                  <Home className="mr-2 h-4 w-4 opacity-70 group-hover:opacity-100 transition-opacity" />
                  Zurück zur Startseite
                  <span className="ml-2 text-[10px] opacity-50 font-normal">({countdown}s)</span>
                  <ArrowRight className="ml-auto h-4 w-4 opacity-0 -translate-x-2 group-hover:translate-x-0 group-hover:opacity-100 transition-all" />
                </Button>
              </Link>
            </div>

          </div>

          {/* Footer Strip */}
          <div className="bg-slate-50 px-8 py-4 text-center border-t border-slate-100">
            <p className="text-xs text-slate-400 font-medium">
              © {new Date().getFullYear()} FIT4SALE. Alle Rechte vorbehalten.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

function ThankYouLoading() {
  return (
    <div className="min-h-screen bg-slate-950 relative flex flex-col items-center justify-center">
      <div className="w-16 h-16 border-4 border-slate-800 border-t-emerald-500 rounded-full animate-spin mb-4"></div>
      <p className="text-slate-400 text-sm font-medium animate-pulse">Lade Bestätigung...</p>
    </div>
  )
}

export default function ThankYouPage() {
  return (
    <Suspense fallback={<ThankYouLoading />}>
      <ThankYouContent />
    </Suspense>
  )
}