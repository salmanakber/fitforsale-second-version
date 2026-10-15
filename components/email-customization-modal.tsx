'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

interface EmailCustomizationModalProps {
  isOpen: boolean
  onClose: () => void
  onSend: (customData: any) => Promise<void>
  evaluationData: any
  defaultSubject?: string
  defaultSenderName?: string
}

export function EmailCustomizationModal({
  isOpen,
  onClose,
  onSend,
  evaluationData,
  defaultSubject = 'Ihre Verkaufsattraktivität Analyse',
  defaultSenderName = 'FIT4SALE Team',
}: EmailCustomizationModalProps) {
  const [logo, setLogo] = useState<string | null>(null)
  const [subject, setSubject] = useState(defaultSubject)
  const [senderName, setSenderName] = useState(defaultSenderName)
  const [senderEmail, setSenderEmail] = useState('')
  const [customMessage, setCustomMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [previewMode, setPreviewMode] = useState(false)
  const [testEmail, setTestEmail] = useState('')

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (event) => {
        setLogo(event.target?.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSend = async () => {
    setLoading(true)
    try {
      await onSend({
        logo,
        subject,
        senderName,
        senderEmail,
        customMessage,
        evaluationId: evaluationData.id,
      })
      onClose()
    } finally {
      setLoading(false)
    }
  }

  const handleTestEmail = async () => {
    if (!testEmail) {
      alert('Bitte E-Mail-Adresse eingeben')
      return
    }
    setLoading(true)
    try {
      await fetch('/api/admin/send-evaluation-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          evaluationId: evaluationData.id,
          testEmail,
          logo,
          subject,
          senderName,
          senderEmail,
          customMessage,
          isTest: true,
        }),
      })
      alert('Test-E-Mail gesendet!')
    } catch (error) {
      alert('Fehler beim Senden der Test-E-Mail')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-lg bg-white shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 border-b bg-gradient-to-r from-slate-900 to-slate-800 px-6 py-4 text-white">
          <h2 className="text-2xl font-bold">E-Mail Anpassung & Vorschau</h2>
          <p className="text-sm text-slate-300 mt-1">Passen Sie die E-Mail an, bevor Sie sie versenden</p>
        </div>

        <div className="grid grid-cols-2 gap-6 p-6 lg:grid-cols-2 md:grid-cols-1 sm:grid-cols-1">
          {/* Left Column - Customization */}
          <div className="space-y-6">
            <div>
              <Label htmlFor="logo-upload" className="mb-2 block text-sm font-semibold">
                Logo hochladen
              </Label>
              <div className="relative border-2 border-dashed border-slate-300 rounded-lg p-4 text-center cursor-pointer hover:border-slate-400 transition">
                <input
                  id="logo-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                {logo ? (
                  <div className="flex flex-col items-center">
                    <img src={logo} alt="Logo" className="h-16 w-auto mb-2" />
                    <p className="text-xs text-slate-600">Logo hochgeladen</p>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        setLogo(null)
                      }}
                      className="text-xs text-red-500 hover:text-red-700 mt-1"
                    >
                      Entfernen
                    </button>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm font-medium text-slate-700">Logo hier einfügen</p>
                    <p className="text-xs text-slate-500 mt-1">PNG, JPG (max 1MB)</p>
                  </div>
                )}
              </div>
            </div>

            <div>
              <Label htmlFor="subject" className="mb-2 block text-sm font-semibold">
                E-Mail-Betreff
              </Label>
              <Input
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Betreff eingeben"
                className="border-slate-200"
              />
            </div>

            <div>
              <Label htmlFor="sender-name" className="mb-2 block text-sm font-semibold">
                Absender Name
              </Label>
              <Input
                id="sender-name"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="z.B. FIT4SALE Team"
                className="border-slate-200"
              />
            </div>

            <div>
              <Label htmlFor="sender-email" className="mb-2 block text-sm font-semibold">
                Absender E-Mail
              </Label>
              <Input
                id="sender-email"
                type="email"
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                placeholder="support@example.com"
                className="border-slate-200"
              />
            </div>

            <div>
              <Label htmlFor="custom-message" className="mb-2 block text-sm font-semibold">
                Zusätzliche Nachricht
              </Label>
              <Textarea
                id="custom-message"
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                placeholder="Optional: Persönliche Nachricht hinzufügen"
                className="border-slate-200 resize-none"
                rows={4}
              />
            </div>

            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <p className="text-sm font-semibold text-blue-900 mb-3">Test-E-Mail senden</p>
              <Input
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="test@example.com"
                className="border-slate-200 mb-3"
              />
              <Button
                onClick={handleTestEmail}
                variant="outline"
                size="sm"
                className="w-full"
                disabled={loading}
              >
                {loading ? 'Wird gesendet...' : 'Test-E-Mail senden'}
              </Button>
            </div>
          </div>

          {/* Right Column - Preview */}
          <div>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200 sticky top-24">
              <h3 className="font-semibold text-slate-900 mb-3 flex items-center justify-between">
                Vorschau
                <button
                  onClick={() => setPreviewMode(!previewMode)}
                  className="text-xs text-slate-600 hover:text-slate-900"
                >
                  {previewMode ? 'Bearbeiten' : 'Aktualisieren'}
                </button>
              </h3>

              {/* Email Preview */}
              <div className="bg-white rounded border border-slate-300 overflow-hidden h-96 overflow-y-auto">
                <div className="p-4 text-sm text-slate-600">
                  {/* Mock Email */}
                  {logo && (
                    <div className="mb-4 text-center">
                      <img src={logo} alt="Logo" className="h-12 w-auto inline-block" />
                    </div>
                  )}

                  <div className="border-b pb-4 mb-4">
                    <p className="font-semibold text-slate-900">Von: {senderName}</p>
                    {senderEmail && <p className="text-xs text-slate-600">{senderEmail}</p>}
                    <p className="font-semibold text-slate-900 mt-2">Betreff: {subject}</p>
                  </div>

                  <div className="space-y-3 text-slate-700">
                    <p>Liebe/r {evaluationData?.patient_name || 'Teilnehmer/in'},</p>

                    <p>
                      vielen Dank für Ihre Teilnahme an unserer Verkaufsattraktivitäts-Analyse. Anbei
                      erhalten Sie eine detaillierte Auswertung Ihrer Ergebnisse.
                    </p>

                    {customMessage && (
                      <div className="bg-blue-50 p-3 rounded border-l-4 border-blue-500">
                        <p className="text-xs text-blue-900 font-semibold mb-1">Nachricht:</p>
                        <p className="text-xs text-blue-800">{customMessage}</p>
                      </div>
                    )}

                    <p className="text-xs text-slate-600 mt-4">
                      Die Grafik mit Ihrer Analyse ist als Anhang beigefügt.
                    </p>

                    <p>Mit freundlichen Grüßen,</p>
                    <p className="font-semibold">{senderName}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer - Action Buttons */}
        <div className="border-t bg-slate-50 px-6 py-4 flex justify-end gap-3">
          <Button onClick={onClose} variant="outline" disabled={loading}>
            Abbrechen
          </Button>
          <Button
            onClick={handleSend}
            className="bg-blue-950 hover:bg-blue-900 text-white"
            disabled={loading}
          >
            {loading ? 'Wird gesendet...' : 'E-Mail versenden'}
          </Button>
        </div>
      </div>
    </div>
  )
}
