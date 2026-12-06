'use client'

import { useId, useState, type FormEvent } from 'react'
import {
  descriptionMaxLength,
  taskStatusLabels,
  taskStatuses,
  validateTaskInput,
  type TaskFormValues,
  type TaskInputErrors,
  type TaskStatus,
} from '@/lib/tasks'

type TaskFormProps = {
  label: string
  submitLabel: string
  initialValues?: TaskFormValues
  // 保存に成功したら true を返す。成功時に入力欄を空にするかは resetOnSuccess で決める
  onSubmit: (values: TaskFormValues) => Promise<boolean>
  onCancel?: () => void
  resetOnSuccess?: boolean
}

const emptyValues: TaskFormValues = { title: '', description: '', status: 'todo' }

export default function TaskForm({
  label,
  submitLabel,
  initialValues = emptyValues,
  onSubmit,
  onCancel,
  resetOnSuccess = false,
}: TaskFormProps) {
  const id = useId()
  const [values, setValues] = useState<TaskFormValues>(initialValues)
  const [errors, setErrors] = useState<TaskInputErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const validationErrors = validateTaskInput(values)
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) return

    setIsSubmitting(true)
    const succeeded = await onSubmit(values)
    setIsSubmitting(false)
    if (succeeded && resetOnSuccess) {
      setValues(emptyValues)
    }
  }

  const inputClass =
    'w-full rounded border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-600 dark:bg-zinc-900'

  return (
    <form
      aria-label={label}
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-2"
    >
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-title`} className="text-sm font-medium">
          タイトル
        </label>
        <input
          id={`${id}-title`}
          type="text"
          value={values.title}
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={errors.title ? `${id}-title-error` : undefined}
          onChange={(e) => setValues({ ...values, title: e.target.value })}
          className={inputClass}
        />
        {errors.title && (
          <p id={`${id}-title-error`} role="alert" className="text-sm text-red-600">
            {errors.title}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-description`} className="text-sm font-medium">
          説明
        </label>
        <textarea
          id={`${id}-description`}
          value={values.description}
          rows={2}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={errors.description ? `${id}-description-error` : undefined}
          onChange={(e) => setValues({ ...values, description: e.target.value })}
          className={inputClass}
        />
        {errors.description && (
          <p id={`${id}-description-error`} role="alert" className="text-sm text-red-600">
            {errors.description}
          </p>
        )}
        <p className="text-xs text-zinc-500">
          {values.description.length} / {descriptionMaxLength}
        </p>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-status`} className="text-sm font-medium">
          ステータス
        </label>
        <select
          id={`${id}-status`}
          value={values.status}
          onChange={(e) => setValues({ ...values, status: e.target.value as TaskStatus })}
          className={inputClass}
        >
          {taskStatuses.map((status) => (
            <option key={status} value={status}>
              {taskStatusLabels[status]}
            </option>
          ))}
        </select>
      </div>

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded bg-zinc-900 px-3 py-1 text-sm text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
        >
          {submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="rounded border border-zinc-300 px-3 py-1 text-sm dark:border-zinc-600"
          >
            キャンセル
          </button>
        )}
      </div>
    </form>
  )
}
