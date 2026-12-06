// DB の CHECK 制約と同じ上限値
export const titleMaxLength = 100
export const descriptionMaxLength = 1000

export type TaskInput = {
  title: string
  description: string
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
