import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/database.types'

// DB の CHECK 制約と同じ上限値
export const titleMaxLength = 100
export const descriptionMaxLength = 1000

export const taskStatuses = ['todo', 'in_progress', 'done'] as const
export type TaskStatus = (typeof taskStatuses)[number]

export const taskStatusLabels: Record<TaskStatus, string> = {
  todo: 'Todo',
  in_progress: 'In Progress',
  done: 'Done',
}

export type Task = {
  id: string
  title: string
  description: string
  status: TaskStatus
}

export type TaskInput = {
  title: string
  description: string
}

export type TaskFormValues = TaskInput & { status: TaskStatus }

type TasksClient = SupabaseClient<Database>
type TaskRow = Pick<
  Database['public']['Tables']['tasks']['Row'],
  'id' | 'title' | 'description' | 'status'
>

const taskColumns = 'id, title, description, status'

function isTaskStatus(value: string): value is TaskStatus {
  return (taskStatuses as readonly string[]).includes(value)
}

function toTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    // DB の CHECK 制約で3値に限定しているが、型上は string なので念のため確認する
    status: isTaskStatus(row.status) ? row.status : 'todo',
  }
}

function toRowValues(values: TaskFormValues) {
  return {
    title: values.title.trim(),
    description: values.description,
    status: values.status,
  }
}

export async function fetchTasks(supabase: TasksClient): Promise<Task[]> {
  const { data, error } = await supabase
    .from('tasks')
    .select(taskColumns)
    .order('created_at', { ascending: true })
  if (error) throw new Error(error.message)
  return (data ?? []).map(toTask)
}

export async function createTask(
  supabase: TasksClient,
  values: TaskFormValues,
): Promise<Task> {
  const { data, error } = await supabase
    .from('tasks')
    .insert(toRowValues(values))
    .select(taskColumns)
    .single()
  if (error) throw new Error(error.message)
  return toTask(data)
}

export async function updateTask(
  supabase: TasksClient,
  id: string,
  values: TaskFormValues,
): Promise<Task> {
  const { data, error } = await supabase
    .from('tasks')
    .update(toRowValues(values))
    .eq('id', id)
    .select(taskColumns)
    .single()
  if (error) throw new Error(error.message)
  return toTask(data)
}

export async function deleteTask(supabase: TasksClient, id: string): Promise<void> {
  const { error } = await supabase.from('tasks').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

export type TaskInputErrors = Partial<Record<keyof TaskInput, string>>

// 入力に問題がなければ空オブジェクトを返す
export function validateTaskInput(input: TaskInput): TaskInputErrors {
  const errors: TaskInputErrors = {}
  const title = input.title.trim()

  if (title.length === 0) {
    errors.title = 'タイトルを入力してください'
  } else if (title.length > titleMaxLength) {
    errors.title = `タイトルは${titleMaxLength}文字以内で入力してください`
  }

  if (input.description.length > descriptionMaxLength) {
    errors.description = `説明は${descriptionMaxLength}文字以内で入力してください`
  }

  return errors
}
