'use client'

import { useEffect, useRef, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import ConfirmDialog from '@/components/ConfirmDialog'
import TaskCard from '@/components/TaskCard'
import TaskForm from '@/components/TaskForm'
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
} from '@/lib/tasks'

type LoadState = 'loading' | 'loaded' | 'failed'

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
        <p
          role="alert"
          className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-200"
        >
          {errorMessage}
        </p>
      )}

      {loadState === 'loading' && (
        <p role="status" className="text-sm text-zinc-500">
          読み込み中...
        </p>
      )}

      {loadState === 'loaded' && (
        <>
          <section className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
            <h2 className="mb-2 font-semibold">タスクを追加</h2>
            <TaskForm
              label="タスクを追加"
              submitLabel="追加"
              onSubmit={handleCreate}
              resetOnSuccess
            />
          </section>

          <div className="grid gap-4 md:grid-cols-3">
            {taskStatuses.map((status) => {
              const label = taskStatusLabels[status]
              const columnTasks = tasks.filter((task) => task.status === status)
              return (
                <section
                  key={status}
                  aria-label={label}
                  className="flex flex-col gap-3 rounded-lg bg-zinc-100 p-3 dark:bg-zinc-800"
                >
                  <h2 className="flex items-center justify-between font-semibold">
                    <span>{label}</span>
                    <span className="text-sm font-normal text-zinc-500">
                      {columnTasks.length}件
                    </span>
                  </h2>
                  {columnTasks.length === 0 ? (
                    <p className="text-sm text-zinc-500">タスクはありません</p>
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
