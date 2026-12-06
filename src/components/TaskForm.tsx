'use client'

import { useId, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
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

  return (
    // 置かれた場所の幅に合わせて、広いときはタイトルとステータスを横に並べる
    <form
      aria-label={label}
      onSubmit={handleSubmit}
      noValidate
      className="@container flex flex-col gap-4"
    >
      <div className="grid gap-4 @lg:grid-cols-[1fr_12rem]">
        <Field data-invalid={errors.title ? true : undefined}>
          <FieldLabel htmlFor={`${id}-title`}>タイトル</FieldLabel>
          <Input
            id={`${id}-title`}
            type="text"
            value={values.title}
            placeholder="例：議事録をまとめる"
            aria-invalid={errors.title ? true : undefined}
            aria-describedby={errors.title ? `${id}-title-error` : undefined}
            onChange={(e) => setValues({ ...values, title: e.target.value })}
          />
          {errors.title && <FieldError id={`${id}-title-error`}>{errors.title}</FieldError>}
        </Field>

        <Field>
          <FieldLabel htmlFor={`${id}-status`}>ステータス</FieldLabel>
          <NativeSelect
            id={`${id}-status`}
            value={values.status}
            onChange={(e) => setValues({ ...values, status: e.target.value as TaskStatus })}
            className="w-full"
          >
            {taskStatuses.map((status) => (
              <NativeSelectOption key={status} value={status}>
                {taskStatusLabels[status]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
      </div>

      <Field data-invalid={errors.description ? true : undefined}>
        <FieldLabel htmlFor={`${id}-description`}>説明</FieldLabel>
        <Textarea
          id={`${id}-description`}
          value={values.description}
          rows={2}
          placeholder="補足があれば入力（任意）"
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={errors.description ? `${id}-description-error` : undefined}
          onChange={(e) => setValues({ ...values, description: e.target.value })}
        />
        {errors.description && (
          <FieldError id={`${id}-description-error`}>{errors.description}</FieldError>
        )}
        <FieldDescription className="text-right text-xs tabular-nums">
          {values.description.length} / {descriptionMaxLength}
        </FieldDescription>
      </Field>

      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            キャンセル
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
