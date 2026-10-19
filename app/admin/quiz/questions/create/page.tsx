'use client'

import { useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { QuestionForm } from '@/components/question-form'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ArrowLeft, PlusCircle, HelpCircle, Lightbulb, Loader2 } from 'lucide-react'

function CreateQuestionForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const defaultGroupCode = searchParams.get('group') || undefined
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (data: {
    question_text: string
    question_type: 'radio' | 'checkbox' | 'textarea'
    options: any[]
    group_code?: string
    group_name?: string
    subgroup_code?: string
    subgroup_name?: string
  }) => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/admin/quiz/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(data),
      })

      if (!response.ok) throw new Error('Failed to create question')

      router.push('/admin/quiz')
    } catch (error) {
      console.error('Error creating question:', error)
      alert('Frage konnte nicht erstellt werden')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-12">
      <div className="flex flex-col gap-4">
        <Link
          href="/admin/quiz"
          className="group flex w-fit items-center text-sm font-medium text-slate-500 transition-colors hover:text-blue-900"
        >
          <ArrowLeft className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1" />
          Zurück zur Übersicht
        </Link>

        <div>
          <h1 className="flex items-center gap-3 text-3xl font-bold text-blue-950">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
              <PlusCircle className="h-6 w-6" />
            </span>
            Neue Frage erstellen
          </h1>
          <p className="mt-2 text-lg text-slate-500">
            Fügen Sie eine neue Frage zum Fit4Sale Bewertungsbogen hinzu.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
            <QuestionForm
              onSubmit={handleSubmit}
              isLoading={isLoading}
              submitButtonText="Frage Speichern"
              defaultGroupCode={defaultGroupCode}
            />
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-6">
            <h3 className="mb-3 flex items-center text-sm font-bold uppercase tracking-wide text-blue-800">
              <Lightbulb className="mr-2 h-4 w-4" />
              Tipps
            </h3>
            <ul className="list-disc space-y-2 pl-4 text-sm text-blue-900/70">
              <li>Themenbereiche verwalten Sie in der Quiz-Übersicht.</li>
              <li>Fragen können später per Drag &amp; Drop umgruppiert werden.</li>
              <li>Halten Sie den Fragetext kurz und klar.</li>
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="mb-3 flex items-center text-sm font-bold uppercase tracking-wide text-slate-500">
              <HelpCircle className="mr-2 h-4 w-4" />
              Fragetypen
            </h3>
            <div className="space-y-4">
              <div>
                <span className="rounded bg-sky-50 px-2 py-1 text-xs font-semibold text-sky-600">
                  Single Choice
                </span>
                <p className="mt-1 text-xs text-slate-500">Genau eine Option.</p>
              </div>
              <div className="border-t border-slate-100 pt-3">
                <span className="rounded bg-indigo-50 px-2 py-1 text-xs font-semibold text-indigo-600">
                  Multiple Choice
                </span>
                <p className="mt-1 text-xs text-slate-500">Mehrere Optionen möglich.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function CreateQuestionPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-64 items-center justify-center gap-2 text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin" /> Laden…
        </div>
      }
    >
      <CreateQuestionForm />
    </Suspense>
  )
}
