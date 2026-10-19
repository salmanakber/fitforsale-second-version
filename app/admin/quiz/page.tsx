'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  GripVertical,
  Plus,
  Pencil,
  Trash2,
  Settings,
  ListChecks,
  CheckSquare,
  CircleDot,
  Loader2,
  FileQuestion,
  FolderPlus,
  ChevronUp,
  ChevronDown,
  X,
  Check,
  ArrowRightLeft,
  AlignLeft,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface Question {
  id: string
  question_text: string
  question_type: 'radio' | 'checkbox' | 'textarea'
  order_index: number
  group_code?: string | null
  group_name?: string | null
  subgroup_name?: string | null
  quiz_answer_options: any[]
}

interface QuizGroup {
  id: string
  code: string
  name: string
  order_index: number
  question_count: number
}

type DragPayload =
  | { type: 'question'; questionId: string; fromGroup: string | null }
  | { type: 'group'; code: string }

export default function QuizAdminPage() {
  const [questions, setQuestions] = useState<Question[]>([])
  const [groups, setGroups] = useState<QuizGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [drag, setDrag] = useState<DragPayload | null>(null)
  const [dropTarget, setDropTarget] = useState<string | null>(null)

  // Group create/edit dialog
  const [groupDialog, setGroupDialog] = useState<
    null | { mode: 'create' } | { mode: 'edit'; code: string; name: string }
  >(null)
  const [groupFormCode, setGroupFormCode] = useState('')
  const [groupFormName, setGroupFormName] = useState('')
  const [groupFormError, setGroupFormError] = useState('')

  const loadAll = useCallback(async () => {
    try {
      const [qRes, gRes] = await Promise.all([
        fetch('/api/admin/quiz/questions', { credentials: 'include' }),
        fetch('/api/admin/quiz/groups', { credentials: 'include' }),
      ])
      if (qRes.ok) {
        const data = await qRes.json()
        setQuestions(Array.isArray(data) ? data : data.questions || [])
      }
      if (gRes.ok) {
        const data = await gRes.json()
        setGroups(data.groups || [])
      }
    } catch (error) {
      console.error('Error loading quiz admin:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const questionsByGroup = useMemo(() => {
    const map = new Map<string | null, Question[]>()
    for (const g of groups) map.set(g.code, [])
    map.set(null, [])

    const sorted = [...questions].sort((a, b) => a.order_index - b.order_index)
    for (const q of sorted) {
      const code = q.group_code?.trim() || null
      if (!map.has(code)) map.set(code, [])
      map.get(code)!.push(q)
    }
    return map
  }, [questions, groups])

  const openCreateGroup = () => {
    setGroupFormCode('')
    setGroupFormName('')
    setGroupFormError('')
    setGroupDialog({ mode: 'create' })
  }

  const openEditGroup = (group: QuizGroup) => {
    setGroupFormCode(group.code)
    setGroupFormName(group.name)
    setGroupFormError('')
    setGroupDialog({ mode: 'edit', code: group.code, name: group.name })
  }

  const saveGroupDialog = async () => {
    setGroupFormError('')
    if (!groupFormName.trim()) {
      setGroupFormError('Name ist erforderlich')
      return
    }
    setSaving(true)
    try {
      if (groupDialog?.mode === 'create') {
        const res = await fetch('/api/admin/quiz/groups', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            name: groupFormName.trim(),
            code: groupFormCode.trim() || undefined,
          }),
        })
        const data = await res.json()
        if (!res.ok) {
          setGroupFormError(data.error || 'Speichern fehlgeschlagen')
          return
        }
      } else if (groupDialog?.mode === 'edit') {
        const res = await fetch(
          `/api/admin/quiz/groups/${encodeURIComponent(groupDialog.code)}`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              name: groupFormName.trim(),
              code: groupFormCode.trim() || groupDialog.code,
            }),
          },
        )
        const data = await res.json()
        if (!res.ok) {
          setGroupFormError(data.error || 'Speichern fehlgeschlagen')
          return
        }
      }
      setGroupDialog(null)
      await loadAll()
    } catch {
      setGroupFormError('Speichern fehlgeschlagen')
    } finally {
      setSaving(false)
    }
  }

  const deleteGroup = async (group: QuizGroup) => {
    const count = questionsByGroup.get(group.code)?.length || 0
    const msg =
      count > 0
        ? `Gruppe „${group.name}“ löschen?\n\nOK = Fragen behalten (ohne Gruppe)\nAbbrechen = nichts tun\n\n(Fragen löschen: danach nochmal bestätigen)`
        : `Gruppe „${group.name}“ wirklich löschen?`

    if (!confirm(msg)) return

    let mode = 'ungroup'
    if (count > 0) {
      const deleteQs = confirm(
        `${count} Frage(n) in dieser Gruppe ebenfalls löschen?\n\nOK = Fragen löschen\nAbbrechen = Fragen behalten (ohne Gruppe)`,
      )
      if (deleteQs) mode = 'delete-questions'
    }

    setSaving(true)
    try {
      const res = await fetch(
        `/api/admin/quiz/groups/${encodeURIComponent(group.code)}?mode=${mode}`,
        { method: 'DELETE', credentials: 'include' },
      )
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        alert(data.error || 'Löschen fehlgeschlagen')
        return
      }
      await loadAll()
    } finally {
      setSaving(false)
    }
  }

  const moveGroup = async (code: string, direction: 'up' | 'down') => {
    const index = groups.findIndex((g) => g.code === code)
    if (index < 0) return
    const next = direction === 'up' ? index - 1 : index + 1
    if (next < 0 || next >= groups.length) return

    const reordered = [...groups]
    const [item] = reordered.splice(index, 1)
    reordered.splice(next, 0, item)
    setGroups(reordered)

    setSaving(true)
    try {
      await fetch('/api/admin/quiz/groups/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ groups: reordered.map((g) => g.code) }),
      })
      await loadAll()
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteQuestion = async (id: string) => {
    if (!confirm('Frage wirklich löschen?')) return
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/quiz/questions/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      })
      if (!res.ok) throw new Error('delete failed')
      await loadAll()
    } catch {
      alert('Löschen fehlgeschlagen')
    } finally {
      setSaving(false)
    }
  }

  const persistQuestionOrder = async (orderedIds: string[]) => {
    setSaving(true)
    try {
      const res = await fetch('/api/admin/quiz/questions/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ questions: orderedIds }),
      })
      if (!res.ok) throw new Error('reorder failed')
    } catch {
      await loadAll()
    } finally {
      setSaving(false)
    }
  }

  const moveQuestionToGroup = async (
    questionId: string,
    groupCode: string | null,
    targetIndex: number,
  ) => {
    setSaving(true)
    try {
      const res = await fetch('/api/admin/quiz/questions/move', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ questionId, groupCode, targetIndex }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        alert(data.error || 'Verschieben fehlgeschlagen')
        await loadAll()
        return
      }
      await loadAll()
    } finally {
      setSaving(false)
    }
  }

  const onDropQuestion = async (
    targetGroup: string | null,
    targetQuestionId: string | null,
  ) => {
    if (!drag || drag.type !== 'question') return

    const list = [...(questionsByGroup.get(targetGroup) || [])]
    let targetIndex = list.length

    if (targetQuestionId) {
      const idx = list.findIndex((q) => q.id === targetQuestionId)
      if (idx >= 0) targetIndex = idx
    }

    // Same group reorder via flat order if staying in group
    if (drag.fromGroup === targetGroup) {
      const fromList = [...list]
      const fromIdx = fromList.findIndex((q) => q.id === drag.questionId)
      if (fromIdx < 0) return
      const [item] = fromList.splice(fromIdx, 1)
      const insertAt = targetIndex > fromIdx ? targetIndex - 1 : targetIndex
      fromList.splice(Math.max(0, insertAt), 0, item)

      // Build full order across all groups
      const orderedIds: string[] = []
      for (const g of groups) {
        if (g.code === targetGroup) orderedIds.push(...fromList.map((q) => q.id))
        else orderedIds.push(...(questionsByGroup.get(g.code) || []).map((q) => q.id))
      }
      if (targetGroup === null) {
        // rebuild with ungrouped replaced
        const ids: string[] = []
        for (const g of groups) {
          ids.push(...(questionsByGroup.get(g.code) || []).map((q) => q.id))
        }
        ids.push(...fromList.map((q) => q.id))
        await persistQuestionOrder(ids)
      } else {
        // include ungrouped at end
        orderedIds.push(...(questionsByGroup.get(null) || []).map((q) => q.id))
        await persistQuestionOrder(orderedIds)
      }
    } else {
      await moveQuestionToGroup(drag.questionId, targetGroup, targetIndex)
    }

    setDrag(null)
    setDropTarget(null)
  }

  const typeBadge = (type: Question['question_type']) => {
    if (type === 'textarea') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-100 bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700">
          <AlignLeft className="h-3 w-3" /> Freitext
        </span>
      )
    }
    if (type === 'radio') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-sky-100 bg-sky-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-sky-700">
          <CircleDot className="h-3 w-3" /> Einzelwahl
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-indigo-100 bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-indigo-700">
        <CheckSquare className="h-3 w-3" /> Mehrfach
      </span>
    )
  }

  const renderQuestionCard = (question: Question, groupCode: string | null, indexInGroup: number) => (
    <div
      key={question.id}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move'
        setDrag({ type: 'question', questionId: question.id, fromGroup: groupCode })
      }}
      onDragEnd={() => {
        setDrag(null)
        setDropTarget(null)
      }}
      onDragOver={(e) => {
        e.preventDefault()
        e.stopPropagation()
        setDropTarget(`q:${question.id}`)
      }}
      onDrop={(e) => {
        e.preventDefault()
        e.stopPropagation()
        onDropQuestion(groupCode, question.id)
      }}
      className={cn(
        'group flex items-center gap-3 rounded-xl border bg-white p-2.5 pr-3 shadow-sm transition-all',
        drag?.type === 'question' && drag.questionId === question.id
          ? 'opacity-40 border-blue-300'
          : 'border-slate-200 hover:border-blue-300 hover:shadow-md',
        dropTarget === `q:${question.id}` && 'ring-2 ring-blue-400 border-blue-400',
      )}
    >
      <div className="cursor-grab p-1.5 text-slate-300 hover:text-blue-600 active:cursor-grabbing">
        <GripVertical className="h-5 w-5" />
      </div>
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600">
        {indexInGroup + 1}
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          {typeBadge(question.question_type)}
          {question.subgroup_name && (
            <span className="text-[11px] font-medium text-slate-400">
              {question.subgroup_name}
            </span>
          )}
        </div>
        <p className="truncate text-sm font-semibold text-slate-800">
          {question.question_text}
        </p>
        <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
          <ListChecks className="h-3 w-3" />
          {(question.quiz_answer_options || []).length} Optionen
        </p>
      </div>
      <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
        <Link href={`/admin/quiz/questions/${question.id}/edit`}>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-blue-600">
            <Pencil className="h-4 w-4" />
          </Button>
        </Link>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-slate-400 hover:text-red-600"
          onClick={() => handleDeleteQuestion(question.id)}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )

  const renderGroupColumn = (
    key: string,
    title: string,
    code: string | null,
    badge: string,
    qs: Question[],
    groupMeta?: QuizGroup,
    groupIndex?: number,
  ) => (
    <section
      key={key}
      onDragOver={(e) => {
        e.preventDefault()
        setDropTarget(`g:${key}`)
      }}
      onDrop={(e) => {
        e.preventDefault()
        onDropQuestion(code, null)
      }}
      className={cn(
        'rounded-2xl border bg-slate-50/80 p-4 transition-all',
        dropTarget === `g:${key}` && drag?.type === 'question'
          ? 'border-blue-400 bg-blue-50/50 ring-2 ring-blue-200'
          : 'border-slate-200',
      )}
    >
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-900 text-xs font-black text-white shadow">
          {badge}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-600">
            Themenbereich
          </p>
          <h2 className="truncate text-lg font-bold text-blue-950">{title}</h2>
        </div>
        <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
          {qs.length} Frage{qs.length === 1 ? '' : 'n'}
        </span>

        {groupMeta && (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              disabled={groupIndex === 0 || saving}
              onClick={() => moveGroup(groupMeta.code, 'up')}
              title="Gruppe nach oben"
            >
              <ChevronUp className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              disabled={groupIndex === (groups.length - 1) || saving}
              onClick={() => moveGroup(groupMeta.code, 'down')}
              title="Gruppe nach unten"
            >
              <ChevronDown className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-slate-500 hover:text-blue-700"
              onClick={() => openEditGroup(groupMeta)}
              title="Gruppe bearbeiten"
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-slate-500 hover:text-red-600"
              onClick={() => deleteGroup(groupMeta)}
              title="Gruppe löschen"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      <div className="space-y-2 min-h-[48px]">
        {qs.length === 0 ? (
          <div className="flex items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-white/60 px-4 py-8 text-center text-sm text-slate-400">
            <ArrowRightLeft className="mr-2 h-4 w-4" />
            Frage hierher ziehen
          </div>
        ) : (
          qs.map((q, i) => renderQuestionCard(q, code, i))
        )}
      </div>

      <div className="mt-3 flex justify-end">
        <Button asChild variant="outline" size="sm" className="rounded-lg">
          <Link
            href={
              code
                ? `/admin/quiz/questions/create?group=${encodeURIComponent(code)}`
                : '/admin/quiz/questions/create'
            }
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Frage in dieser Gruppe
          </Link>
        </Button>
      </div>
    </section>
  )

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-16">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-blue-950">Quiz-Verwaltung</h1>
          <p className="mt-2 text-slate-500">
            Themenbereiche verwalten und Fragen per Drag &amp; Drop verschieben.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {saving && (
            <span className="flex items-center gap-1.5 text-xs text-slate-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Speichern…
            </span>
          )}
          <Link href="/admin/quiz/intro">
            <Button variant="outline" className="border-slate-300">
              <Settings className="mr-2 h-4 w-4" />
              Intro
            </Button>
          </Link>
          <Button
            variant="outline"
            className="border-blue-200 text-blue-800 hover:bg-blue-50"
            onClick={openCreateGroup}
          >
            <FolderPlus className="mr-2 h-4 w-4" />
            Gruppe hinzufügen
          </Button>
          <Link href="/admin/quiz/questions/create">
            <Button className="bg-blue-900 text-white hover:bg-blue-800 shadow-lg shadow-blue-900/20">
              <Plus className="mr-2 h-4 w-4" />
              Frage hinzufügen
            </Button>
          </Link>
        </div>
      </div>

      {/* Tip */}
      <div className="rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-sm text-blue-900">
        <strong>Tipp:</strong> Ziehen Sie eine Frage am Griff-Symbol in eine andere Gruppe.
        Gruppenreihenfolge mit ↑↓ ändern. Bearbeiten/Löschen über die Gruppen-Buttons.
      </div>

      {loading ? (
        <div className="flex h-64 flex-col items-center justify-center gap-3 text-slate-400">
          <Loader2 className="h-8 w-8 animate-spin text-blue-900" />
          <p>Lade Quiz-Struktur…</p>
        </div>
      ) : questions.length === 0 && groups.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-12 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-slate-200">
            <FileQuestion className="h-8 w-8 text-slate-400" />
          </div>
          <h3 className="text-lg font-semibold text-blue-950">Noch keine Gruppen oder Fragen</h3>
          <p className="mx-auto mb-6 max-w-sm text-slate-500">
            Legen Sie zuerst einen Themenbereich an, dann fügen Sie Fragen hinzu.
          </p>
          <div className="flex justify-center gap-3">
            <Button onClick={openCreateGroup} variant="outline">
              <FolderPlus className="mr-2 h-4 w-4" /> Gruppe anlegen
            </Button>
            <Link href="/admin/quiz/questions/create">
              <Button className="bg-blue-900 hover:bg-blue-800">Erste Frage</Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {groups.map((group, index) =>
            renderGroupColumn(
              group.code,
              group.name,
              group.code,
              group.code.slice(0, 3),
              questionsByGroup.get(group.code) || [],
              group,
              index,
            ),
          )}

          {renderGroupColumn(
            '__ungrouped__',
            'Ohne Themenbereich',
            null,
            '—',
            questionsByGroup.get(null) || [],
          )}
        </div>
      )}

      {/* Group dialog */}
      {groupDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-bold text-blue-950">
                {groupDialog.mode === 'create' ? 'Neue Gruppe' : 'Gruppe bearbeiten'}
              </h3>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setGroupDialog(null)}
                className="h-8 w-8"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {groupFormError && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {groupFormError}
              </div>
            )}

            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Name (sichtbar für Teilnehmer)</Label>
                <Input
                  value={groupFormName}
                  onChange={(e) => setGroupFormName(e.target.value)}
                  placeholder="z.B. Emotionale Bereitschaft"
                  className="h-11 rounded-xl"
                  autoFocus
                />
              </div>
              <div className="space-y-2">
                <Label>Kurzcode (optional)</Label>
                <Input
                  value={groupFormCode}
                  onChange={(e) => setGroupFormCode(e.target.value.toUpperCase())}
                  placeholder="z.B. A oder EMO"
                  className="h-11 rounded-xl font-mono"
                />
                <p className="text-xs text-slate-400">
                  Wird automatisch aus dem Namen erzeugt, wenn leer.
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setGroupDialog(null)} className="rounded-xl">
                Abbrechen
              </Button>
              <Button
                onClick={saveGroupDialog}
                disabled={saving}
                className="rounded-xl bg-blue-900 hover:bg-blue-800"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Check className="mr-2 h-4 w-4" /> Speichern
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
