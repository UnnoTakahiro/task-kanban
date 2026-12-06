'use client'

import { useState } from 'react'
import TaskForm from '@/components/TaskForm'
import type { Task, TaskFormValues } from '@/lib/tasks'

type TaskCardProps = {
  task: Task
  // 保存に成功したら true を返す
  onUpdate: (id: string, values: TaskFormValues) => Promise<boolean>
  onRequestDelete: (task: Task) => void
}

export default function TaskCard({ task, onUpdate, onRequestDelete }: TaskCardProps) {
  const [isEditing, setIsEditing] = useState(false)

  if (isEditing) {
    return (
      <div className="rounded-md border border-zinc-300 bg-white p-3 dark:border-zinc-700 dark:bg-zinc-900">
        <TaskForm
          label="タスクを編集"
          submitLabel="保存"
          initialValues={{
            title: task.title,
            description: task.description,
            status: task.status,
          }}
          onSubmit={async (values) => {
            const succeeded = await onUpdate(task.id, values)
            if (succeeded) setIsEditing(false)
            return succeeded
          }}
          onCancel={() => setIsEditing(false)}
        />
      </div>
    )
  }

  return (
    <article className="rounded-md border border-zinc-200 bg-white p-3 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
      <h3 className="font-medium break-words">{task.title}</h3>
      {task.description && (
        <p className="mt-1 text-sm whitespace-pre-wrap break-words text-zinc-600 dark:text-zinc-400">
          {task.description}
        </p>
      )}
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          aria-label={`「${task.title}」を編集`}
          onClick={() => setIsEditing(true)}
          className="rounded border border-zinc-300 px-2 py-0.5 text-xs dark:border-zinc-600"
        >
          編集
        </button>
        <button
          type="button"
          aria-label={`「${task.title}」を削除`}
          onClick={() => onRequestDelete(task)}
          className="rounded border border-red-300 px-2 py-0.5 text-xs text-red-600"
        >
          削除
        </button>
      </div>
    </article>
  )
}
