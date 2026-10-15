'use client'

import React, { useEffect, useState, useRef } from 'react'
import {
  Upload, Save, Loader2, Smartphone, Monitor, X,
  Image as ImageIcon, Type, FileText, Palette,
  RefreshCw, Mail, CheckCircle2, ChevronDown, Trash2, CloudUpload
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from '@/lib/utils'

// --- Types ---
interface EmailTemplate {
  id: string
  name: string
  enabled: boolean
  subject: string
  preheader: string
  logo?: string
  companyName: string
  primaryColor: string
  headerTitle: string
  headerSubtitle: string
  greeting: string
  bodyIntro: string
  bodyContent: string
  closingText: string
  signature: string
  updatedAt: string
}

// --- Helper: Generate HTML ---
const generateEmailHtml = (data: EmailTemplate) => {
  return `
    <!DOCTYPE html>
    <html dir="ltr" lang="de">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f8fafc; }
        .wrapper { width: 100%; background-color: #f8fafc; padding: 40px 0; }
        .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); }
        .header { background: ${data.primaryColor}; color: white; padding: 48px 32px; text-align: center; }
        .logo-container { margin-bottom: 24px; }
        .logo-container img { max-width: 160px; height: auto; border-radius: 8px; background: rgba(255,255,255,0.95); padding: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
        .header h1 { margin: 10px 0; font-size: 28px; font-weight: 800; letter-spacing: -0.5px; line-height: 1.2; }
        .header p { margin: 12px 0 0 0; opacity: 0.95; font-size: 17px; font-weight: 400; }
        .content { padding: 48px 32px; }
        .content p { margin: 0 0 20px 0; font-size: 16px; color: #334155; line-height: 1.7; }
        .divider { height: 1px; background-color: #e2e8f0; margin: 30px 0; }
        .footer { background: #f8fafc; padding: 32px; text-align: center; font-size: 13px; color: #64748b; border-top: 1px solid #e2e8f0; }
        
        @media only screen and (max-width: 600px) {
          .content { padding: 30px 20px; }
          .header { padding: 40px 20px; }
          .header h1 { font-size: 24px; }
        }
      </style>
    </head>
    <body>
      <div class="wrapper">
        <div class="container">
          <div class="header">
            ${data.logo ? `<div class="logo-container"><img src="${data.logo}" alt="Logo" /></div>` : ''}
            <h1>${data.headerTitle}</h1>
            <p>${data.headerSubtitle}</p>
          </div>
          <div class="content">
            <p><strong>${data.greeting},</strong></p>
            <p>${data.bodyIntro}</p>
            <div style="white-space: pre-wrap; margin-bottom: 25px; color: #475569;">${data.bodyContent}</div>
            <div class="divider"></div>
            <p>${data.closingText}</p>
            <div style="margin-top: 20px;">
              <p style="margin: 0; font-weight: bold; color: #0f172a; font-size: 18px;">${data.signature}</p>
              <p style="margin: 0; font-size: 14px; color: #64748b;">${data.companyName}</p>
            </div>
          </div>
          <div class="footer">
            <p>© ${new Date().getFullYear()} ${data.companyName}. Alle Rechte vorbehalten.</p>
            <p style="margin-top: 12px;"><a href="#" style="color: #94a3b8; text-decoration: none;">Abmelden</a></p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `
}

export default function EmailDesigner() {
  const [isLoading, setIsLoading] = useState(true)
  const [formData, setFormData] = useState<EmailTemplate>({
    id: 'partial-evaluation-email',
    name: 'Partial Evaluation Email',
    enabled: true,
    subject: 'Ihr Quiz-Ergebnis ist da! 🚀',
    preheader: 'Danke für Ihre Teilnahme. Hier ist Ihre Auswertung...',
    logo: '', // Start empty to test uploader
    companyName: 'FIT4SALE',
    primaryColor: '#4f46e5',
    headerTitle: 'Willkommen an Bord!',
    headerSubtitle: 'Wir freuen uns, dass Sie dabei sind.',
    greeting: 'Hallo {Name}',
    bodyIntro: 'Vielen Dank für Ihr Vertrauen in unser Team.',
    bodyContent: `Wir haben Ihre Anfrage erhalten und werden diese so schnell wie möglich bearbeiten. In der Zwischenzeit können Sie sich gerne auf unserer Webseite umsehen.\n\n• Exklusive Angebote\n• Persönliche Beratung\n• Schneller Support`,
    closingText: 'Beste Grüße,',
    signature: 'Ihr Support Team',
    updatedAt: new Date().toISOString(),
  })

  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop')
  const [isSaving, setIsSaving] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Evaluation texts state
  const [evaluationTexts, setEvaluationTexts] = useState({
    recommendationHigh: 'Sehr gute Verkaufs-Readiness: Sie sind gut positioniert – nächste Optimierungen bringen schnell messbare Effekte.',
    recommendationMediumHigh: 'Gute Verkaufs-Readiness: Solide Basis – mit gezielten Anpassungen lässt sich der Abschluss- und Lead-Flow verbessern.',
    recommendationMedium: 'Mittlere Verkaufs-Readiness: Es gibt klare Hebel – strukturierte Maßnahmen erhöhen Conversion und Konsistenz.',
    recommendationLow: 'Niedrige Verkaufs-Readiness: Wir empfehlen, die Grundlagen (Angebot, Zielgruppe, Prozess) zuerst sauber zu definieren.',
    programPremium: 'Premium Verkaufsstrategie',
    programOptimized: 'Optimierte Verkaufsstrategie',
    programBasic: 'Grundlegende Verkaufsstrategie',
    programFoundation: 'Basis Verkaufsstrategie',
    intensityHigh: 'Hoch',
    intensityModerate: 'Moderat',
    intensityLowModerate: 'Niedrig-Moderat',
    intensityLow: 'Niedrig',
    duration16Weeks: '16 Wochen',
    duration12Weeks: '12 Wochen',
    duration8Weeks: '8 Wochen',
    safetyConcernsLow: 'Empfehlung: Grundlagen zuerst definieren (Angebot, Zielgruppe, Prozess)',
    benchmarkTextHigh: 'Die Grafik zeigt, wo Sie bereits stark sind – und wo sich mit kleinen Optimierungen schnell zusätzlicher Impact erzielen lässt.',
    benchmarkTextMedium: 'Die Grafik zeigt Ihren aktuellen Status (IST) im Vergleich zum Marktstandard (Potential). Nutzen Sie die Abstände (Delta) als Priorisierung für die nächsten Hebel.',
    benchmarkTextLow: 'Die Grafik hilft Ihnen, die größten Lücken (Delta) zum Marktstandard zu erkennen. Starten Sie mit den 1–2 Bereichen mit dem größten Abstand.',
    nextStepsHtml: '<li>Überprüfen Sie die grafische Analyse in der Anlage</li><li>Priorisieren Sie 1-2 Hebel mit dem größten Effekt</li><li>Setzen Sie die Empfehlungen um und messen Sie die Wirkung</li><li>Bei Rückfragen: Kontaktieren Sie unser Team</li>',
    nextStepsText: '1. Überprüfen Sie die grafische Analyse in der Anlage\\n2. Priorisieren Sie 1-2 Hebel mit dem größten Effekt\\n3. Setzen Sie die Empfehlungen um und messen Sie die Wirkung\\n4. Bei Rückfragen: Kontaktieren Sie unser Team',
    scoreThresholdHigh: 80,
    scoreThresholdMediumHigh: 60,
    scoreThresholdMedium: 40,
  })

  // Load saved template from backend
  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/admin/email-templates', { method: 'GET', credentials: 'include' })
        if (!res.ok) throw new Error(`Failed to load email template (${res.status})`)
        const data = await res.json()
        const p = data?.partial
        const e = data?.evaluation
        if (p) {
          setFormData(prev => ({
            ...prev,
            enabled: Boolean(p.enabled),
            subject: p.subject ?? prev.subject,
            preheader: p.preheader ?? prev.preheader,
            logo: p.logoUrl ?? prev.logo,
            companyName: p.companyName ?? prev.companyName,
            primaryColor: p.primaryColor ?? prev.primaryColor,
            headerTitle: p.headerTitle ?? prev.headerTitle,
            headerSubtitle: p.headerSubtitle ?? prev.headerSubtitle,
            greeting: p.greeting ?? prev.greeting,
            bodyIntro: p.bodyIntro ?? prev.bodyIntro,
            bodyContent: p.bodyContent ?? prev.bodyContent,
            closingText: p.closingText ?? prev.closingText,
            signature: p.signature ?? prev.signature,
            updatedAt: data.updatedAt ?? prev.updatedAt,
          }))
        }
        if (e) {
          setEvaluationTexts(prev => ({
            recommendationHigh: e.recommendationHigh ?? prev.recommendationHigh,
            recommendationMediumHigh: e.recommendationMediumHigh ?? prev.recommendationMediumHigh,
            recommendationMedium: e.recommendationMedium ?? prev.recommendationMedium,
            recommendationLow: e.recommendationLow ?? prev.recommendationLow,
            programPremium: e.programPremium ?? prev.programPremium,
            programOptimized: e.programOptimized ?? prev.programOptimized,
            programBasic: e.programBasic ?? prev.programBasic,
            programFoundation: e.programFoundation ?? prev.programFoundation,
            intensityHigh: e.intensityHigh ?? prev.intensityHigh,
            intensityModerate: e.intensityModerate ?? prev.intensityModerate,
            intensityLowModerate: e.intensityLowModerate ?? prev.intensityLowModerate,
            intensityLow: e.intensityLow ?? prev.intensityLow,
            duration16Weeks: e.duration16Weeks ?? prev.duration16Weeks,
            duration12Weeks: e.duration12Weeks ?? prev.duration12Weeks,
            duration8Weeks: e.duration8Weeks ?? prev.duration8Weeks,
            safetyConcernsLow: e.safetyConcernsLow ?? prev.safetyConcernsLow,
            benchmarkTextHigh: e.benchmarkTextHigh ?? prev.benchmarkTextHigh,
            benchmarkTextMedium: e.benchmarkTextMedium ?? prev.benchmarkTextMedium,
            benchmarkTextLow: e.benchmarkTextLow ?? prev.benchmarkTextLow,
            nextStepsHtml: e.nextStepsHtml ?? prev.nextStepsHtml,
            nextStepsText: e.nextStepsText ?? prev.nextStepsText,
            scoreThresholdHigh: e.scoreThresholdHigh ?? prev.scoreThresholdHigh,
            scoreThresholdMediumHigh: e.scoreThresholdMediumHigh ?? prev.scoreThresholdMediumHigh,
            scoreThresholdMedium: e.scoreThresholdMedium ?? prev.scoreThresholdMedium,
          }))
        }
      } catch (err) {
        console.error(err)
      } finally {
        setIsLoading(false)
      }
    }

    load()
  }, [])

  // --- Handlers ---
  const handleInputChange = (field: keyof EmailTemplate, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value, updatedAt: new Date().toISOString() }))
  }

  const insertVariable = (field: keyof EmailTemplate, variable: string) => {
    setFormData(prev => ({ ...prev, [field]: prev[field] + ` ${variable}` }))
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const res = await fetch('/api/admin/email-templates', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          partial: {
            enabled: formData.enabled,
            subject: formData.subject,
            preheader: formData.preheader,
            logoUrl: formData.logo || null,
            companyName: formData.companyName,
            primaryColor: formData.primaryColor,
            headerTitle: formData.headerTitle,
            headerSubtitle: formData.headerSubtitle,
            greeting: formData.greeting,
            bodyIntro: formData.bodyIntro,
            bodyContent: formData.bodyContent,
            closingText: formData.closingText,
            signature: formData.signature,
          },
          evaluation: evaluationTexts,
        }),
      })

      if (!res.ok) {
        const payload = await res.json().catch(() => null)
        throw new Error(payload?.error || `Failed to save (${res.status})`)
      }

      const payload = await res.json().catch(() => null)
      setFormData(prev => ({ ...prev, updatedAt: payload?.data?.updated_at || new Date().toISOString() }))
    } catch (err) {
      console.error(err)
      alert('Fehler beim Speichern der E-Mail Vorlage')
    } finally {
      setIsSaving(false)
    }
  }

  // --- File Upload Logic ---
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleLogoUpload(e.dataTransfer.files[0])
    }
  }

  const handleLogoUpload = async (file: File) => {
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/admin/upload-logo', {
        method: 'POST',
        body: fd,
        credentials: 'include',
      })
      if (!res.ok) {
        const payload = await res.json().catch(() => null)
        throw new Error(payload?.error || `Upload failed (${res.status})`)
      }
      const payload = await res.json()
      if (!payload?.url) throw new Error('Upload succeeded but no URL returned')
      handleInputChange('logo', payload.url)
    } catch (err) {
      console.error(err)
      alert('Logo Upload fehlgeschlagen')
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    )
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-100 font-sans text-slate-900">

      {/* 1. CENTER: WORKSPACE / PREVIEW */}
      <div className="flex-1 flex flex-col h-full relative z-0">

        {/* Workspace Header */}
        <header className="h-16 px-8 flex items-center justify-between bg-transparent pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm border border-slate-200 text-indigo-600">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-bold text-slate-800">Welcome Automation</h1>
              <p className="text-xs text-slate-500 font-medium">Last edited just now</p>
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-3">
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="rounded-full shadow-lg shadow-indigo-500/20 bg-indigo-600 hover:bg-indigo-700 text-white px-6 transition-all"
            >
              {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Publish Changes
            </Button>
          </div>
        </header>

        {/* Canvas Background with Dot Pattern */}
        <div className="flex-1 overflow-hidden relative flex items-center justify-center p-8 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:20px_20px]">

          {/* Device Preview Container */}
          <div className={cn(
            "relative transition-all duration-500 ease-[cubic-bezier(0.25,0.8,0.25,1)] shadow-2xl flex flex-col bg-white",
            previewDevice === 'mobile'
              ? "w-[375px] h-[750px] rounded-[3rem] border-[12px] border-slate-800"
              : "w-[800px] h-[90%] rounded-xl border border-slate-200/60"
          )}>

            {/* Desktop Window Controls */}
            {previewDevice === 'desktop' && (
              <div className="h-10 bg-slate-50 border-b flex items-center px-4 rounded-t-xl gap-2">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-red-400/80" />
                  <div className="w-3 h-3 rounded-full bg-amber-400/80" />
                  <div className="w-3 h-3 rounded-full bg-green-400/80" />
                </div>
                <div className="mx-auto w-1/3 h-5 bg-slate-200/50 rounded-md text-[10px] flex items-center justify-center text-slate-400">
                  Subject: {formData.subject}
                </div>
              </div>
            )}

            {/* Mobile Notch */}
            {previewDevice === 'mobile' && (
              <div className="absolute top-0 left-1/2 -translate-x-1/2 h-7 w-32 bg-slate-800 rounded-b-2xl z-20" />
            )}

            {/* Email Iframe */}
            <iframe
              srcDoc={generateEmailHtml(formData)}
              className={cn(
                "w-full flex-1 bg-white",
                previewDevice === 'desktop' ? "rounded-b-xl" : "rounded-[2.2rem]"
              )}
              title="Preview"
            />
          </div>

          {/* Floating Device Toggle (Dynamic Island Style) */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-slate-900/90 backdrop-blur-md text-white p-1.5 rounded-full shadow-2xl border border-white/10 flex gap-1 z-30 transform hover:-translate-y-1 transition-transform duration-300">
            <button
              onClick={() => setPreviewDevice('desktop')}
              className={cn("p-2.5 rounded-full transition-all", previewDevice === 'desktop' ? "bg-white/20 text-white" : "text-slate-400 hover:text-white")}
            >
              <Monitor className="h-5 w-5" />
            </button>
            <button
              onClick={() => setPreviewDevice('mobile')}
              className={cn("p-2.5 rounded-full transition-all", previewDevice === 'mobile' ? "bg-white/20 text-white" : "text-slate-400 hover:text-white")}
            >
              <Smartphone className="h-5 w-5" />
            </button>
          </div>

        </div>
      </div>

      {/* 2. RIGHT: INSPECTOR PANEL (Design Tool Style) */}
      <div className="w-[420px] bg-white border-l shadow-[-4px_0_24px_-12px_rgba(0,0,0,0.1)] flex flex-col z-10">

        <Tabs defaultValue="content" className="flex flex-col flex-1 h-full">

          <div className="px-6 pt-6 pb-2">
            <h2 className="text-lg font-bold tracking-tight mb-1">Inspector</h2>
            <p className="text-xs text-slate-500 mb-4">Customize the properties of your email.</p>
            <TabsList className="w-full h-10 bg-slate-100 p-1 rounded-lg grid grid-cols-3">
              <TabsTrigger value="content" className="text-xs font-medium data-[state=active]:bg-white data-[state=active]:shadow-sm">Content</TabsTrigger>
              <TabsTrigger value="design" className="text-xs font-medium data-[state=active]:bg-white data-[state=active]:shadow-sm">Design & Brand</TabsTrigger>
              <TabsTrigger value="evaluation" className="text-xs font-medium data-[state=active]:bg-white data-[state=active]:shadow-sm">Evaluation</TabsTrigger>
            </TabsList>
          </div>

          <Separator className="opacity-50" />

          <ScrollArea className="flex-1">

            {/* --- CONTENT TAB --- */}
            <TabsContent value="content" className="p-6 space-y-8 mt-0 h-full">

              {/* Subject Section */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 bg-blue-50 text-blue-600 rounded-md"><Mail className="w-4 h-4" /></div>
                  <Label className="font-semibold text-sm">Envelope</Label>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <Label className="text-xs text-slate-500 uppercase font-semibold">Subject Line</Label>
                      <span className="text-[10px] text-slate-400">{formData.subject.length}/60</span>
                    </div>
                    <Input
                      value={formData.subject}
                      onChange={(e) => handleInputChange('subject', e.target.value)}
                      className="bg-slate-50 border-slate-200 focus:bg-white transition-colors"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-slate-500 uppercase font-semibold">Preheader Text</Label>
                    <Textarea
                      value={formData.preheader}
                      onChange={(e) => handleInputChange('preheader', e.target.value)}
                      className="bg-slate-50 border-slate-200 focus:bg-white min-h-[60px] resize-none"
                    />
                  </div>
                </div>
              </div>

              <Separator />

              {/* Text Section */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-md"><Type className="w-4 h-4" /></div>
                  <Label className="font-semibold text-sm">Text Body</Label>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-slate-500 uppercase font-semibold">Header (H1)</Label>
                    <Input
                      value={formData.headerTitle}
                      onChange={(e) => handleInputChange('headerTitle', e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-slate-500 uppercase font-semibold">Subtitle</Label>
                    <Input
                      value={formData.headerSubtitle}
                      onChange={(e) => handleInputChange('headerSubtitle', e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <Label className="text-xs text-slate-500 uppercase font-semibold">Greeting</Label>
                      <button onClick={() => insertVariable('greeting', '{Name}')} className="text-[10px] text-indigo-600 font-bold hover:underline">+ Name Var</button>
                    </div>
                    <Input
                      value={formData.greeting}
                      onChange={(e) => handleInputChange('greeting', e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-slate-500 uppercase font-semibold">Main Content</Label>
                    <Textarea
                      value={formData.bodyContent}
                      onChange={(e) => handleInputChange('bodyContent', e.target.value)}
                      className="min-h-[150px] font-mono text-sm leading-relaxed"
                    />
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* --- DESIGN TAB --- */}
            <TabsContent value="design" className="p-6 space-y-8 mt-0 h-full">

              {/* Branding Section */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 bg-purple-50 text-purple-600 rounded-md"><Palette className="w-4 h-4" /></div>
                  <Label className="font-semibold text-sm">Global Styles</Label>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5 col-span-2">
                    <Label className="text-xs text-slate-500 uppercase font-semibold">Company Name</Label>
                    <Input
                      value={formData.companyName}
                      onChange={(e) => handleInputChange('companyName', e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-slate-500 uppercase font-semibold">Primary Color</Label>
                    <div className="flex items-center gap-2 border rounded-md p-1 pl-2">
                      <div className="w-6 h-6 rounded-full border shadow-sm" style={{ backgroundColor: formData.primaryColor }} />
                      <input
                        type="color"
                        className="absolute opacity-0 w-8 h-8 cursor-pointer"
                        value={formData.primaryColor}
                        onChange={(e) => handleInputChange('primaryColor', e.target.value)}
                      />
                      <input
                        type="text"
                        className="w-full border-none text-xs focus:ring-0 p-0 uppercase font-mono"
                        value={formData.primaryColor}
                        onChange={(e) => handleInputChange('primaryColor', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Logo Uploader (DRAG & DROP) */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 bg-orange-50 text-orange-600 rounded-md"><ImageIcon className="w-4 h-4" /></div>
                  <Label className="font-semibold text-sm">Logo Asset</Label>
                </div>

                <div
                  className={cn(
                    "relative group flex flex-col items-center justify-center w-full h-40 rounded-xl border-2 border-dashed transition-all duration-200 ease-in-out cursor-pointer overflow-hidden",
                    dragActive ? "border-indigo-500 bg-indigo-50" : "border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300"
                  )}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) handleLogoUpload(e.target.files[0])
                    }}
                  />

                  {formData.logo ? (
                    <div className="relative w-full h-full p-4 flex items-center justify-center bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]">
                      <img src={formData.logo} alt="Uploaded logo" className="max-w-full max-h-full object-contain shadow-sm" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <Button variant="secondary" size="sm" className="h-8 text-xs">Replace</Button>
                        <Button
                          variant="destructive" size="icon" className="h-8 w-8"
                          onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
                            e.stopPropagation()
                            handleInputChange('logo', '')
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center p-4">
                      <div className="w-10 h-10 bg-white rounded-full shadow-sm flex items-center justify-center mx-auto mb-3 text-slate-400">
                        <CloudUpload className="w-5 h-5" />
                      </div>
                      <p className="text-sm font-medium text-slate-700">Click to upload</p>
                      <p className="text-xs text-slate-400 mt-1">or drag and drop SVG, PNG, JPG</p>
                    </div>
                  )}
                </div>
              </div>

            </TabsContent>

            {/* --- EVALUATION TAB --- */}
            <TabsContent value="evaluation" className="p-6 space-y-8 mt-0 h-full">

              {/* Recommendations Section */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 bg-green-50 text-green-600 rounded-md"><FileText className="w-4 h-4" /></div>
                  <Label className="font-semibold text-sm">Recommendation Texts</Label>
                </div>

                <div className="space-y-3">
                  <div>
                    <Label className="text-xs text-slate-600 mb-1 block">High Score (≥{evaluationTexts.scoreThresholdHigh})</Label>
                    <Textarea
                      value={evaluationTexts.recommendationHigh}
                      onChange={(e) => setEvaluationTexts(prev => ({ ...prev, recommendationHigh: e.target.value }))}
                      className="min-h-[80px] text-sm"
                      placeholder="Recommendation text for high scores"
                    />
                  </div>

                  <div>
                    <Label className="text-xs text-slate-600 mb-1 block">Medium-High Score ({evaluationTexts.scoreThresholdMediumHigh}-{evaluationTexts.scoreThresholdHigh - 1})</Label>
                    <Textarea
                      value={evaluationTexts.recommendationMediumHigh}
                      onChange={(e) => setEvaluationTexts(prev => ({ ...prev, recommendationMediumHigh: e.target.value }))}
                      className="min-h-[80px] text-sm"
                      placeholder="Recommendation text for medium-high scores"
                    />
                  </div>

                  <div>
                    <Label className="text-xs text-slate-600 mb-1 block">Medium Score ({evaluationTexts.scoreThresholdMedium}-{evaluationTexts.scoreThresholdMediumHigh - 1})</Label>
                    <Textarea
                      value={evaluationTexts.recommendationMedium}
                      onChange={(e) => setEvaluationTexts(prev => ({ ...prev, recommendationMedium: e.target.value }))}
                      className="min-h-[80px] text-sm"
                      placeholder="Recommendation text for medium scores"
                    />
                  </div>

                  <div>
                    <Label className="text-xs text-slate-600 mb-1 block">Low Score (&lt;{evaluationTexts.scoreThresholdMedium})</Label>
                    <Textarea
                      value={evaluationTexts.recommendationLow}
                      onChange={(e) => setEvaluationTexts(prev => ({ ...prev, recommendationLow: e.target.value }))}
                      className="min-h-[80px] text-sm"
                      placeholder="Recommendation text for low scores"
                    />
                  </div>
                </div>
              </div>

              <Separator />

              {/* Program Names Section */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 bg-blue-50 text-blue-600 rounded-md"><Type className="w-4 h-4" /></div>
                  <Label className="font-semibold text-sm">Program Names</Label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs text-slate-600 mb-1 block">Premium</Label>
                    <Input
                      value={evaluationTexts.programPremium}
                      onChange={(e) => setEvaluationTexts(prev => ({ ...prev, programPremium: e.target.value }))}
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-slate-600 mb-1 block">Optimized</Label>
                    <Input
                      value={evaluationTexts.programOptimized}
                      onChange={(e) => setEvaluationTexts(prev => ({ ...prev, programOptimized: e.target.value }))}
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-slate-600 mb-1 block">Basic</Label>
                    <Input
                      value={evaluationTexts.programBasic}
                      onChange={(e) => setEvaluationTexts(prev => ({ ...prev, programBasic: e.target.value }))}
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-slate-600 mb-1 block">Foundation</Label>
                    <Input
                      value={evaluationTexts.programFoundation}
                      onChange={(e) => setEvaluationTexts(prev => ({ ...prev, programFoundation: e.target.value }))}
                      className="text-sm"
                    />
                  </div>
                </div>
              </div>

              <Separator />

              {/* Intensity Levels Section */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 bg-purple-50 text-purple-600 rounded-md"><Type className="w-4 h-4" /></div>
                  <Label className="font-semibold text-sm">Intensity Levels</Label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs text-slate-600 mb-1 block">High</Label>
                    <Input
                      value={evaluationTexts.intensityHigh}
                      onChange={(e) => setEvaluationTexts(prev => ({ ...prev, intensityHigh: e.target.value }))}
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-slate-600 mb-1 block">Moderate</Label>
                    <Input
                      value={evaluationTexts.intensityModerate}
                      onChange={(e) => setEvaluationTexts(prev => ({ ...prev, intensityModerate: e.target.value }))}
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-slate-600 mb-1 block">Low-Moderate</Label>
                    <Input
                      value={evaluationTexts.intensityLowModerate}
                      onChange={(e) => setEvaluationTexts(prev => ({ ...prev, intensityLowModerate: e.target.value }))}
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-slate-600 mb-1 block">Low</Label>
                    <Input
                      value={evaluationTexts.intensityLow}
                      onChange={(e) => setEvaluationTexts(prev => ({ ...prev, intensityLow: e.target.value }))}
                      className="text-sm"
                    />
                  </div>
                </div>
              </div>

              <Separator />

              {/* Duration Section */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 bg-amber-50 text-amber-600 rounded-md"><Type className="w-4 h-4" /></div>
                  <Label className="font-semibold text-sm">Program Durations</Label>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label className="text-xs text-slate-600 mb-1 block">16 Weeks</Label>
                    <Input
                      value={evaluationTexts.duration16Weeks}
                      onChange={(e) => setEvaluationTexts(prev => ({ ...prev, duration16Weeks: e.target.value }))}
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-slate-600 mb-1 block">12 Weeks</Label>
                    <Input
                      value={evaluationTexts.duration12Weeks}
                      onChange={(e) => setEvaluationTexts(prev => ({ ...prev, duration12Weeks: e.target.value }))}
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-slate-600 mb-1 block">8 Weeks</Label>
                    <Input
                      value={evaluationTexts.duration8Weeks}
                      onChange={(e) => setEvaluationTexts(prev => ({ ...prev, duration8Weeks: e.target.value }))}
                      className="text-sm"
                    />
                  </div>
                </div>
              </div>

              <Separator />

              {/* Safety Concerns Section */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 bg-red-50 text-red-600 rounded-md"><FileText className="w-4 h-4" /></div>
                  <Label className="font-semibold text-sm">Safety Concerns</Label>
                </div>

                <div>
                  <Label className="text-xs text-slate-600 mb-1 block">Low Score Safety Message</Label>
                  <Textarea
                    value={evaluationTexts.safetyConcernsLow}
                    onChange={(e) => setEvaluationTexts(prev => ({ ...prev, safetyConcernsLow: e.target.value }))}
                    className="min-h-[80px] text-sm"
                    placeholder="Safety concerns text for low scores"
                  />
                </div>
              </div>

              <Separator />

              {/* Benchmark Explanation Section */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-md"><FileText className="w-4 h-4" /></div>
                  <Label className="font-semibold text-sm">Benchmark Text (Grafische Analyse)</Label>
                </div>

                <div className="space-y-3">
                  <div>
                    <Label className="text-xs text-slate-600 mb-1 block">High Score (≥{evaluationTexts.scoreThresholdHigh})</Label>
                    <Textarea
                      value={evaluationTexts.benchmarkTextHigh}
                      onChange={(e) => setEvaluationTexts(prev => ({ ...prev, benchmarkTextHigh: e.target.value }))}
                      className="min-h-[80px] text-sm"
                      placeholder="Benchmark explanation for high scores"
                    />
                  </div>

                  <div>
                    <Label className="text-xs text-slate-600 mb-1 block">Medium Score ({evaluationTexts.scoreThresholdMedium}-{evaluationTexts.scoreThresholdHigh - 1})</Label>
                    <Textarea
                      value={evaluationTexts.benchmarkTextMedium}
                      onChange={(e) => setEvaluationTexts(prev => ({ ...prev, benchmarkTextMedium: e.target.value }))}
                      className="min-h-[80px] text-sm"
                      placeholder="Benchmark explanation for medium scores"
                    />
                  </div>

                  <div>
                    <Label className="text-xs text-slate-600 mb-1 block">Low Score (&lt;{evaluationTexts.scoreThresholdMedium})</Label>
                    <Textarea
                      value={evaluationTexts.benchmarkTextLow}
                      onChange={(e) => setEvaluationTexts(prev => ({ ...prev, benchmarkTextLow: e.target.value }))}
                      className="min-h-[80px] text-sm"
                      placeholder="Benchmark explanation for low scores"
                    />
                  </div>
                </div>
              </div>

              <Separator />

              {/* Next Steps Section */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 bg-slate-50 text-slate-700 rounded-md"><FileText className="w-4 h-4" /></div>
                  <Label className="font-semibold text-sm">Next Steps (Nächste Schritte)</Label>
                </div>

                <div>
                  <Label className="text-xs text-slate-600 mb-1 block">HTML List Items (will be injected inside &lt;ol&gt;)</Label>
                  <Textarea
                    value={evaluationTexts.nextStepsHtml}
                    onChange={(e) => setEvaluationTexts(prev => ({ ...prev, nextStepsHtml: e.target.value }))}
                    className="min-h-[100px] font-mono text-xs leading-relaxed"
                    placeholder="<li>Step 1</li><li>Step 2</li>..."
                  />
                </div>

                <div>
                  <Label className="text-xs text-slate-600 mb-1 block">Plain Text (for email text version)</Label>
                  <Textarea
                    value={evaluationTexts.nextStepsText}
                    onChange={(e) => setEvaluationTexts(prev => ({ ...prev, nextStepsText: e.target.value }))}
                    className="min-h-[100px] font-mono text-xs leading-relaxed"
                    placeholder={"1. Step one\\n2. Step two\\n3. Step three"}
                  />
                </div>
              </div>

              <Separator />

              {/* Score Thresholds Section */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-md"><Type className="w-4 h-4" /></div>
                  <Label className="font-semibold text-sm">Score Thresholds</Label>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label className="text-xs text-slate-600 mb-1 block">High Threshold</Label>
                    <Input
                      type="number"
                      value={evaluationTexts.scoreThresholdHigh}
                      onChange={(e) => setEvaluationTexts(prev => ({ ...prev, scoreThresholdHigh: parseInt(e.target.value) || 80 }))}
                      className="text-sm"
                      min="0"
                      max="100"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-slate-600 mb-1 block">Medium-High Threshold</Label>
                    <Input
                      type="number"
                      value={evaluationTexts.scoreThresholdMediumHigh}
                      onChange={(e) => setEvaluationTexts(prev => ({ ...prev, scoreThresholdMediumHigh: parseInt(e.target.value) || 60 }))}
                      className="text-sm"
                      min="0"
                      max="100"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-slate-600 mb-1 block">Medium Threshold</Label>
                    <Input
                      type="number"
                      value={evaluationTexts.scoreThresholdMedium}
                      onChange={(e) => setEvaluationTexts(prev => ({ ...prev, scoreThresholdMedium: parseInt(e.target.value) || 40 }))}
                      className="text-sm"
                      min="0"
                      max="100"
                    />
                  </div>
                </div>
              </div>

            </TabsContent>
          </ScrollArea>
        </Tabs>

        {/* Footer of Inspector */}
        <div className="p-4 border-t bg-slate-50 text-center">
          <p className="text-[10px] text-slate-400">Pro Tip: Use <span className="font-mono bg-slate-200 rounded px-1">{'{Name}'}</span> variables to personalize your content.</p>
        </div>
      </div>
    </div>
  )
}