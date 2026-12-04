import { afterEach, expect, test } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import Page from '@/app/page'

afterEach(() => {
  cleanup()
})

test('ホームページに見出しが表示される', () => {
  render(<Page />)
  expect(
    screen.getByRole('heading', { level: 1, name: /to get started/i }),
  ).toBeDefined()
})

test('Documentation リンクが Next.js ドキュメントを指している', () => {
  render(<Page />)
  const link = screen.getByRole('link', { name: 'Documentation' })
  expect(link.getAttribute('href')).toMatch(/^https:\/\/nextjs\.org\/docs/)
})
