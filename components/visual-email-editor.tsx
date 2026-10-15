'use client'

import React, { useState, useEffect } from 'react'
import { createPortal } from 'react-dom' // Imported for full-screen overlay
import {
  X,
  Send,
  Palette,
  Type,
  Eye,
  Smartphone,
  Monitor,
  RefreshCcw,
  Check,
  Upload,
  Sparkles
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface VisualEmailEditorProps {
  evaluationData: any
  onClose: () => void
  onSave: (data: any) => void
  isSending: boolean
}

// --- Helper: Generate HTML for the Preview ---
const generateEmailPreview = (config: any, data: any) => {
  const primaryColor = config.primaryColor || '#2563EB';
  const logoHtml = config.logo
    ? `<img src="${config.logo}" alt="Company Logo" style="max-height: 60px; max-width: 200px; display: block; margin: 0 auto 20px auto;">`
    : `<div style="font-size: 24px; font-weight: 800; color: #ffffff; text-align: center; margin-bottom: 10px;">${config.companyName}</div>`;

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body { margin: 0; padding: 0; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #f1f5f9; }
        .wrapper { width: 100%; table-layout: fixed; background-color: #f1f5f9; padding-bottom: 40px; }
        .main-table { background-color: #ffffff; margin: 0 auto; width: 100%; max-width: 600px; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
        .header { background-color: ${primaryColor}; padding: 40px 30px; text-align: center; }
        .content { padding: 40px 40px 20px 40px; }
        .stats-box { background-color: #f8fafc; border-left: 5px solid ${primaryColor}; padding: 20px; border-radius: 4px; margin: 25px 0; }
        .cta-button { background-color: ${primaryColor}; color: #ffffff; padding: 16px 36px; border-radius: 50px; text-decoration: none; font-weight: 700; display: inline-block; margin: 30px 0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2); }
        .footer { background-color: #f8fafc; padding: 30px; text-align: center; border-top: 1px solid #e2e8f0; color: #94a3b8; font-size: 12px; line-height: 1.5; }
        h1 { margin: 0; color: #ffffff; font-size: 26px; font-weight: 700; letter-spacing: 0.5px; }
        h2 { color: #1e293b; margin-top: 0; font-size: 22px; margin-bottom: 15px; }
        p { color: #475569; line-height: 1.7; font-size: 16px; margin-bottom: 20px; }
      </style>
    </head>
    <body>
      <div class="wrapper">
        <br/>
        <table class="main-table" align="center" cellspacing="0" cellpadding="0" border="0">
          <!-- Header -->
          <tr>
            <td class="header">
              ${logoHtml}
              ${config.logo ? '' : ''} 
              <p style="color: rgba(255,255,255,0.9); margin: 0; font-size: 14px; font-weight: 500; text-transform: uppercase; letter-spacing: 1px;">
                ${config.headerSubtitle}
              </p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td class="content">
              <h2>${config.headerTitle}</h2>
              
              <p>
                ${config.greetingText.replace(/\n/g, '<br/>')}
              </p>

              <div class="stats-box">
                <p style="margin: 0; font-weight: 700; color: #334155; font-size: 16px;">
                  Ergebnis: ${data.fitness_level_score}/100 Performance
                </p>
                <p style="margin: 5px 0 0 0; font-size: 14px; color: #64748b;">
                  Strategie: ${data.recommended_program}
                </p>
              </div>

              <p>
                ${config.bodyIntro.replace(/\n/g, '<br/>')}
              </p>

              <div style="text-align: center;">
                <a href="#" class="cta-button">${config.ctaText}</a>
              </div>

              <p>
                ${config.closingText}
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td class="footer">
              <strong>${config.signatureText}</strong><br/>
              &copy; ${new Date().getFullYear()} ${config.companyName}. Alle Rechte vorbehalten.<br/>
              <span style="opacity: 0.7; font-size: 11px;">Automatisch generierter Report</span>
            </td>
          </tr>
        </table>
        <br/><br/>
      </div>
    </body>
    </html>
  `
}

export function VisualEmailEditor({ evaluationData, onClose, onSave, isSending }: VisualEmailEditorProps) {
  const [activeTab, setActiveTab] = useState<'content' | 'design'>('content')
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop')
  const [isUploading, setIsUploading] = useState(false)

  // State for Portal mounting
  const [mounted, setMounted] = useState(false)

  // Configuration State
  const [config, setConfig] = useState({
    subject: `Deine Analyse-Ergebnisse: ${evaluationData.recommended_program}`,
    companyName: 'NextGen Fitness',
    logo: null as string | null,
    primaryColor: '#2563EB', // Default Blue
    headerTitle: 'Deine Auswertung ist fertig',
    headerSubtitle: 'Persönlicher Strategie-Report',
    greetingText: `Hallo ${evaluationData.quiz_submissions.patient_name || 'Teilnehmer'},`,
    bodyIntro: 'Vielen Dank für deine Teilnahme. Basierend auf deinen Antworten haben wir eine individuelle Strategie entwickelt. Deine Ergebnisse zeigen hohes Potenzial, erfordern aber gezielte Anpassungen in der Struktur.',
    ctaText: 'Vollständigen Bericht ansehen',
    closingText: 'Wir freuen uns darauf, diese Ergebnisse gemeinsam mit dir umzusetzen.\n\nBeste Grüße,',
    signatureText: 'Dein Coaching Team',
  })

  // Handle Input Changes
  const handleChange = (key: string, value: any) => {
    setConfig(prev => ({ ...prev, [key]: value }))
  }

  // Handle Logo Upload Mock
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const response = await fetch('/api/admin/upload-logo', { method: 'POST', body: formData })

      if (!response.ok) {
        // Fallback
        const reader = new FileReader();
        reader.onloadend = () => {
          setConfig(prev => ({ ...prev, logo: reader.result as string }))
          setIsUploading(false)
        };
        reader.readAsDataURL(file);
        return
      }

      const data = await response.json()
      setConfig(prev => ({ ...prev, logo: data.url }))
    } catch (error) {
      console.error("Upload error", error)
    } finally {
      setIsUploading(false)
    }
  }

  const brandColors = [
    { name: 'Ocean Blue', value: '#2563EB' },
    { name: 'Emerald', value: '#10b981' },
    { name: 'Royal Purple', value: '#7c3aed' },
    { name: 'Sunset', value: '#ea580c' },
    { name: 'Dark Slate', value: '#1e293b' },
  ]

  // --- EFFECT: Lock Body Scroll & Handle Portal Mount ---
  useEffect(() => {
    setMounted(true)
    // Prevent scrolling on the main page while modal is open
    document.body.style.overflow = 'hidden'
    return () => {
      // Re-enable scrolling when modal closes
      document.body.style.overflow = 'unset'
    }
  }, [])

  // If not mounted (SSR), return null
  if (!mounted) return null;

  // Render using Portal to escape parent containers (Sidebar/Layout)
  return createPortal(
    <div className="fixed inset-0 z-[9999] flex flex-col bg-white animate-in fade-in duration-300 w-screen h-screen overflow-hidden">

      <div className="w-full h-full flex flex-col md:flex-row overflow-hidden">

        {/* ================= LEFT COLUMN: EDITOR CONTROLS ================= */}
        <div className="w-full md:w-[420px] bg-white border-r border-slate-200 flex flex-col h-full shrink-0 z-20 shadow-xl">

          {/* Header */}
          <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-blue-500" /> Editor
              </h2>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400 hover:text-red-500">
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-slate-200 shrink-0">
            <button
              onClick={() => setActiveTab('content')}
              className={cn("flex-1 py-3 text-sm font-medium border-b-2 transition-colors flex items-center justify-center gap-2", activeTab === 'content' ? "border-blue-600 text-blue-600 bg-blue-50/30" : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50")}
            >
              <Type className="h-4 w-4" /> Inhalt
            </button>
            <button
              onClick={() => setActiveTab('design')}
              className={cn("flex-1 py-3 text-sm font-medium border-b-2 transition-colors flex items-center justify-center gap-2", activeTab === 'design' ? "border-blue-600 text-blue-600 bg-blue-50/30" : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50")}
            >
              <Palette className="h-4 w-4" /> Branding
            </button>
          </div>

          {/* Scrollable Form Area - Added custom scrollbar styling */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-white scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">

            {/* --- CONTENT TAB --- */}
            {activeTab === 'content' && (
              <div className="space-y-5 animate-in slide-in-from-left-2 duration-300">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase text-slate-400 tracking-wider">Betreffzeile</label>
                  <input
                    value={config.subject}
                    onChange={(e) => handleChange('subject', e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-slate-700"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase text-slate-400 tracking-wider">Überschrift (Header)</label>
                  <input
                    value={config.headerTitle}
                    onChange={(e) => handleChange('headerTitle', e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase text-slate-400 tracking-wider">Untertitel</label>
                  <input
                    value={config.headerSubtitle}
                    onChange={(e) => handleChange('headerSubtitle', e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase text-slate-400 tracking-wider">Begrüßung</label>
                  <input
                    value={config.greetingText}
                    onChange={(e) => handleChange('greetingText', e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase text-slate-400 tracking-wider">Einleitung</label>
                  <textarea
                    value={config.bodyIntro}
                    onChange={(e) => handleChange('bodyIntro', e.target.value)}
                    className="w-full h-28 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-none leading-relaxed"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold uppercase text-slate-400 tracking-wider">Button Text</label>
                    <input
                      value={config.ctaText}
                      onChange={(e) => handleChange('ctaText', e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold uppercase text-slate-400 tracking-wider">Absender</label>
                    <input
                      value={config.signatureText}
                      onChange={(e) => handleChange('signatureText', e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase text-slate-400 tracking-wider">Schlusstext</label>
                  <textarea
                    value={config.closingText}
                    onChange={(e) => handleChange('closingText', e.target.value)}
                    className="w-full h-20 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-none"
                  />
                </div>
              </div>
            )}

            {/* --- DESIGN TAB --- */}
            {activeTab === 'design' && (
              <div className="space-y-6 animate-in slide-in-from-right-2 duration-300">
                {/* Logo Section */}
                <div className="space-y-3">
                  <label className="text-[11px] font-bold uppercase text-slate-400 tracking-wider">Firmen Logo</label>
                  <div className="flex items-start gap-4">
                    <div className="flex-1">
                      <label
                        className={cn(
                          "relative flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-xl cursor-pointer hover:bg-slate-50 transition-all group overflow-hidden",
                          config.logo ? "border-blue-200 bg-blue-50/10" : "border-slate-200"
                        )}
                      >
                        {config.logo ? (
                          <div className="relative w-full h-full flex items-center justify-center p-4">
                            <img src={config.logo} alt="Logo" className="max-h-full object-contain" />
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                              <p className="text-white text-xs font-medium">Ändern</p>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center pt-5 pb-6">
                            <div className="p-3 bg-slate-100 rounded-full mb-2 group-hover:scale-110 transition-transform">
                              {isUploading ? <RefreshCcw className="h-5 w-5 text-slate-400 animate-spin" /> : <Upload className="h-5 w-5 text-slate-400" />}
                            </div>
                            <p className="text-xs text-slate-500">Klicken zum Hochladen</p>
                          </div>
                        )}
                        <input type="file" className="hidden" accept="image/*" onChange={handleLogoUpload} disabled={isUploading} />
                      </label>
                    </div>
                  </div>
                  {config.logo && (
                    <button
                      onClick={() => handleChange('logo', null)}
                      className="text-xs text-red-500 hover:underline flex items-center gap-1"
                    >
                      <X className="h-3 w-3" /> Logo entfernen
                    </button>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase text-slate-400 tracking-wider">Firmenname</label>
                  <input
                    value={config.companyName}
                    onChange={(e) => handleChange('companyName', e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>

                {/* Color Picker */}
                <div className="space-y-3">
                  <label className="text-[11px] font-bold uppercase text-slate-400 tracking-wider">Markenfarbe (Primary)</label>
                  <div className="grid grid-cols-5 gap-3">
                    {brandColors.map((color) => (
                      <button
                        key={color.value}
                        onClick={() => handleChange('primaryColor', color.value)}
                        className={cn(
                          "w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all shadow-sm",
                          config.primaryColor === color.value ? "border-slate-800 scale-110 shadow-md" : "border-transparent opacity-70 hover:opacity-100"
                        )}
                        style={{ backgroundColor: color.value }}
                        title={color.name}
                      >
                        {config.primaryColor === color.value && <Check className="h-4 w-4 text-white drop-shadow-md" />}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <div className="h-8 w-8 rounded border border-slate-200 overflow-hidden shrink-0">
                      <input
                        type="color"
                        value={config.primaryColor}
                        onChange={(e) => handleChange('primaryColor', e.target.value)}
                        className="h-10 w-10 -m-1 cursor-pointer"
                      />
                    </div>
                    <span className="text-xs text-slate-500 font-mono">{config.primaryColor}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Action Footer */}
          <div className="p-5 border-t border-slate-200 bg-slate-50 space-y-3 z-10 shrink-0">
            <Button
              onClick={() => onSave(config)}
              disabled={isSending}
              className="w-full h-11 bg-blue-600 hover:bg-blue-500 text-white font-medium shadow-lg shadow-blue-900/10 transition-all"
            >
              {isSending ? (
                <RefreshCcw className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-2 h-4 w-4" />
              )}
              {isSending ? 'Wird gesendet...' : 'E-Mail Senden'}
            </Button>
            <p className="text-[10px] text-center text-slate-400">
              Der Empfänger erhält einen sicheren Link zum Report.
            </p>
          </div>
        </div>

        {/* ================= RIGHT COLUMN: LIVE PREVIEW ================= */}
        <div className="flex-1 bg-slate-100 flex flex-col relative overflow-hidden h-full">

          {/* Preview Toolbar */}
          <div className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0 z-10">
            <div className="flex items-center gap-2 text-slate-500">
              <Eye className="h-4 w-4" />
              <span className="text-xs font-bold uppercase tracking-wider">Live Vorschau</span>
            </div>

            {/* Device Toggle */}
            <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
              <button
                onClick={() => setPreviewMode('desktop')}
                className={cn("p-1.5 rounded-md transition-all", previewMode === 'desktop' ? "bg-white shadow-sm text-slate-900" : "text-slate-400 hover:text-slate-600")}
                title="Desktop View"
              >
                <Monitor className="h-4 w-4" />
              </button>
              <button
                onClick={() => setPreviewMode('mobile')}
                className={cn("p-1.5 rounded-md transition-all", previewMode === 'mobile' ? "bg-white shadow-sm text-slate-900" : "text-slate-400 hover:text-slate-600")}
                title="Mobile View"
              >
                <Smartphone className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Device Frame Area */}
          <div className="flex-1 overflow-y-auto p-8 flex justify-center bg-[url('https://grainy-gradients.vercel.app/noise.svg')] bg-slate-100 h-full">
            <div className={cn(
              "transition-all duration-500 ease-in-out bg-white shadow-2xl overflow-hidden flex flex-col shrink-0",
              previewMode === 'mobile'
                ? "w-[375px] rounded-[30px] border-[8px] border-slate-800 h-[720px] my-auto"
                : "w-full max-w-2xl rounded-xl border border-slate-200 h-full min-h-[600px]"
            )}>
              {/* Fake Browser Header (Desktop only) */}
              {previewMode === 'desktop' && (
                <div className="bg-slate-50 border-b border-slate-100 p-3 flex items-center gap-2 shrink-0">
                  <div className="flex gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-400/80"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-400/80"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-400/80"></div>
                  </div>
                  <div className="ml-4 flex-1 bg-white h-6 rounded border border-slate-200 flex items-center px-3 text-[10px] text-slate-400 truncate shadow-sm">
                    Betreff: <span className="text-slate-700 font-medium ml-1 truncate">{config.subject}</span>
                  </div>
                </div>
              )}

              {/* Fake Phone Header (Mobile only) */}
              {previewMode === 'mobile' && (
                <div className="bg-slate-800 h-7 w-full flex justify-between items-center px-6 shrink-0">
                  <div className="text-[10px] text-white font-medium">9:41</div>
                  <div className="flex gap-1">
                    <div className="w-3 h-3 rounded-full bg-transparent border border-white/30"></div>
                    <div className="w-3 h-3 rounded-full bg-white/90"></div>
                  </div>
                </div>
              )}

              {/* The Actual HTML Content */}
              <iframe
                className="w-full h-full bg-white flex-1"
                srcDoc={generateEmailPreview(config, evaluationData)}
                title="Email Preview"
                sandbox="allow-same-origin"
              />
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body // This renders the modal directly into the body tag
  )
}