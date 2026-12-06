'use client'

import { useEffect, useRef, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { CircleAlert, Loader2, Plus } from 'lucide-react'
import ConfirmDialog from '@/components/ConfirmDialog'
import TaskCard from '@/components/TaskCard'
import TaskForm from '@/components/TaskForm'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Database } from '@/lib/database.types'
import { createSupabaseClient } from '@/lib/supabase'
import {
  createTask,
  deleteTask,
  fetchTasks,
  taskStatusLabels,
  taskStatuses,
  updateTask,
  type Task,
  type TaskFormValues,
  type TaskStatus,
} from '@/lib/tasks'

type LoadState = 'loading' | 'loaded' | 'failed'

// 列見出しのドットの色（ステータスを見分けやすくするための装飾）
const statusDotClasses: Record<TaskStatus, string> = {
  todo: 'bg-slate-400',
  in_progress: 'bg-blue-500',
  done: 'bg-emerald-500',
}

export default function TaskBoard() {
  const clientRef = useRef<SupabaseClient<Database> | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [loadState, setLoadState] = useState<LoadState>('loading')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [deletingTask, setDeletingTask] = useState<Task | null>(null)

  // クライアントは最初に必要になったときに1つだけ作る
  function getClient(): SupabaseClient<Database> {
    clientRef.current ??= createSupabaseClient()
    return clientRef.current
  }

  useEffect(() => {
    let ignore = false
    async function load() {
      try {
        const loaded = await fetchTasks(getClient())
        if (ignore) return
        setTasks(loaded)
        setLoadState('loaded')
      } catch {
        if (ignore) return
        setErrorMessage('タスクの取得に失敗しました。時間をおいて再読み込みしてください')
        setLoadState('failed')
      }
    }
    load()
    return () => {
      ignore = true
    }
  }, [])

  async function handleCreate(values: TaskFormValues): Promise<boolean> {
    try {
      const created = await createTask(getClient(), values)
      setTasks((current) => [...current, created])
      setErrorMessage(null)
      return true
    } catch {
      setErrorMessage('タスクの追加に失敗しました')
      return false
    }
  }

  async function handleUpdate(id: string, values: TaskFormValues): Promise<boolean> {
    try {
      const updated = await updateTask(getClient(), id, values)
      setTasks((current) => current.map((task) => (task.id === id ? updated : task)))
      setErrorMessage(null)
      return true
    } catch {
      setErrorMessage('タスクの更新に失敗しました')
      return false
    }
  }

  async function handleConfirmDelete() {
    if (!deletingTask) return
    const target = deletingTask
    setDeletingTask(null)
    try {
      await deleteTask(getClient(), target.id)
      setTasks((current) => current.filter((task) => task.id !== target.id))
      setErrorMessage(null)
    } catch {
      setErrorMessage('タスクの削除に失敗しました')
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {errorMessage && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}

      {loadState === 'loading' && (
        <p
          role="status"
          className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground"
        >
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          読み込み中...
        </p>
      )}

      {loadState === 'loaded' && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>
                <h2 className="flex items-center gap-2">
                  <Plus className="size-4 text-muted-foreground" aria-hidden="true" />
                  タスクを追加
                </h2>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <TaskForm
                label="タスクを追加"
                submitLabel="追加"
                onSubmit={handleCreate}
                resetOnSuccess
              />
            </CardContent>
          </Card>

          <div className="grid items-start gap-4 md:grid-cols-3">
            {taskStatuses.map((status) => {
              const label = taskStatusLabels[status]
              const columnTasks = tasks.filter((task) => task.status === status)
              return (
                <section
                  key={status}
                  aria-label={label}
                  className="flex flex-col gap-3 rounded-xl bg-muted/60 p-3 ring-1 ring-foreground/5"
                >
                  <h2 className="flex items-center gap-2 px-1 text-sm font-semibold">
                    <span
                      className={`size-2 rounded-full ${statusDotClasses[status]}`}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                    <Badge variant="secondary" className="ml-auto tabular-nums">
                      {columnTasks.length}件
                    </Badge>
                  </h2>
                  {columnTasks.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-foreground/15 py-8 text-center text-sm text-muted-foreground">
                      タスクはありません
                    </p>
                  ) : (
                    <ul className="flex flex-col gap-2">
                      {columnTasks.map((task) => (
                        <li key={task.id}>
                          <TaskCard
                            task={task}
                            onUpdate={handleUpdate}
                            onRequestDelete={setDeletingTask}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )
            })}
          </div>
        </>
      )}

      {deletingTask && (
        <ConfirmDialog
          title="タスクの削除"
          message={`「${deletingTask.title}」を削除しますか？`}
          confirmLabel="削除する"
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeletingTask(null)}
        />
      )}
    </div>
  )
}
