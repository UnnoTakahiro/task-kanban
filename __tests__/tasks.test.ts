import { describe, expect, test } from 'vitest'
import {
  descriptionMaxLength,
  titleMaxLength,
  validateTaskInput,
} from '@/lib/tasks'

describe('validateTaskInput: タイトル', () => {
  test('タイトルが空文字の場合はタイトル必須のエラーを返す', () => {
    expect(validateTaskInput({ title: '', description: '' })).toEqual({
      title: 'タイトルを入力してください',
    })
  })

  test('タイトルが空白だけの場合はタイトル必須のエラーを返す', () => {
    expect(validateTaskInput({ title: '   ', description: '' })).toEqual({
      title: 'タイトルを入力してください',
    })
  })

  test('タイトルが1文字の場合はエラーを返さない', () => {
    expect(validateTaskInput({ title: 'a', description: '' })).toEqual({})
  })

  test('タイトルが上限の100文字ちょうどの場合はエラーを返さない', () => {
    expect(titleMaxLength).toBe(100)
    expect(
      validateTaskInput({ title: 'a'.repeat(100), description: '' }),
    ).toEqual({})
  })

  test('タイトルが101文字の場合は文字数超過のエラーを返す', () => {
    expect(
      validateTaskInput({ title: 'a'.repeat(101), description: '' }),
    ).toEqual({ title: 'タイトルは100文字以内で入力してください' })
  })

  test('前後の空白を除いて100文字以内ならエラーを返さない', () => {
    expect(
      validateTaskInput({ title: `  ${'a'.repeat(100)}  `, description: '' }),
    ).toEqual({})
  })
})

describe('validateTaskInput: 説明', () => {
  test('説明が空の場合はエラーを返さない', () => {
    expect(validateTaskInput({ title: 'タスク', description: '' })).toEqual({})
  })

  test('説明が上限の1000文字ちょうどの場合はエラーを返さない', () => {
    expect(descriptionMaxLength).toBe(1000)
    expect(
      validateTaskInput({ title: 'タスク', description: 'a'.repeat(1000) }),
    ).toEqual({})
  })

  test('説明が1001文字の場合は文字数超過のエラーを返す', () => {
    expect(
      validateTaskInput({ title: 'タスク', description: 'a'.repeat(1001) }),
    ).toEqual({ description: '説明は1000文字以内で入力してください' })
  })

  test('タイトルと説明の両方が不正な場合は両方のエラーを返す', () => {
    expect(
      validateTaskInput({ title: '', description: 'a'.repeat(1001) }),
    ).toEqual({
      title: 'タイトルを入力してください',
      description: '説明は1000文字以内で入力してください',
    })
  })
})
