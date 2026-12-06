'use client'

import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import TaskForm from '@/components/TaskForm'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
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
      <Card size="sm" className="ring-2 ring-ring/40">
        <CardContent>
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
        </CardContent>
      </Card>
    )
  }

  return (
    <Card
      size="sm"
      className="group/task transition-shadow hover:shadow-md hover:ring-foreground/20"
    >
      <CardContent>
        <article className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="font-medium break-words">{task.title}</h3>
            {task.description && (
              <p className="mt-1 text-sm whitespace-pre-wrap break-words text-muted-foreground">
                {task.description}
              </p>
            )}
          </div>
          {/* マウス操作では hover 時に目立たせ、キーボード操作でも常に押せるようにする */}
          <div className="-mt-1 -mr-1 flex shrink-0 gap-0.5 opacity-60 transition-opacity group-hover/task:opacity-100 focus-within:opacity-100">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`「${task.title}」を編集`}
              title="編集"
              onClick={() => setIsEditing(true)}
            >
              <Pencil />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`「${task.title}」を削除`}
              title="削除"
              onClick={() => onRequestDelete(task)}
              className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 />
            </Button>
          </div>
        </article>
      </CardContent>
    </Card>
  )
}
