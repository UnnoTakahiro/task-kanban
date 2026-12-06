import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { createClient } from '@supabase/supabase-js'
import TaskBoard from '@/components/TaskBoard'
import {
  createFakeSupabase,
  makeTaskRow,
  type FakeSupabase,
  type TaskRow,
} from './helpers/fakeSupabase'

// 外部依存の Supabase だけをインメモリの偽物に置き換える
vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(),
}))

function renderBoard(rows: TaskRow[] = []): FakeSupabase {
  const fake = createFakeSupabase(rows)
  vi.mocked(createClient).mockReturnValue(
    fake.client as unknown as ReturnType<typeof createClient>,
  )
  render(<TaskBoard />)
  return fake
}

function findColumn(name: 'Todo' | 'In Progress' | 'Done') {
  return screen.findByRole('region', { name })
}

function getAddForm() {
  return screen.getByRole('form', { name: 'タスクを追加' })
}

async function openEditForm(title: string) {
  fireEvent.click(await screen.findByRole('button', { name: `「${title}」を編集` }))
  return screen.getByRole('form', { name: 'タスクを編集' })
}

async function changeStatus(title: string, statusLabel: string) {
  const form = await openEditForm(title)
  fireEvent.change(within(form).getByLabelText('ステータス'), {
    target: { value: statusLabel },
  })
  fireEvent.click(within(form).getByRole('button', { name: '保存' }))
  await waitFor(() => {
    expect(screen.queryByRole('form', { name: 'タスクを編集' })).toBeNull()
  })
}

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co')
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test')
})

afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
  vi.resetAllMocks()
})

describe('一覧表示', () => {
  test('タスクがステータスごとの列に件数付きで表示される', async () => {
    renderBoard([
      makeTaskRow({ title: '設計する', status: 'todo' }),
      makeTaskRow({ title: '実装する', status: 'in_progress' }),
      makeTaskRow({ title: 'テストする', status: 'in_progress' }),
      makeTaskRow({ title: '要件を決める', status: 'done' }),
    ])

    const todo = await findColumn('Todo')
    const inProgress = await findColumn('In Progress')
    const done = await findColumn('Done')

    expect(within(todo).getByText('設計する')).toBeDefined()
    expect(within(inProgress).getByText('実装する')).toBeDefined()
    expect(within(inProgress).getByText('テストする')).toBeDefined()
    expect(within(done).getByText('要件を決める')).toBeDefined()
    expect(within(todo).queryByText('実装する')).toBeNull()

    expect(within(todo).getByText('1件')).toBeDefined()
    expect(within(inProgress).getByText('2件')).toBeDefined()
    expect(within(done).getByText('1件')).toBeDefined()
  })

  test('タスクの説明が表示される', async () => {
    renderBoard([makeTaskRow({ title: '設計する', description: '画面設計書を書く' })])
    expect(await screen.findByText('画面設計書を書く')).toBeDefined()
  })

  test('タスクが0件の場合はすべての列に空の状態を表示する', async () => {
    renderBoard([])
    for (const name of ['Todo', 'In Progress', 'Done'] as const) {
      const column = await findColumn(name)
      expect(within(column).getByText('タスクはありません')).toBeDefined()
      expect(within(column).getByText('0件')).toBeDefined()
    }
  })

  test('読み込み中は読み込み中の表示が出る', () => {
    renderBoard([])
    expect(screen.getByRole('status').textContent).toContain('読み込み中')
  })

  test('取得に失敗した場合はエラーを表示し列を表示しない', async () => {
    const fake = createFakeSupabase()
    fake.failOn('select', 'network error')
    vi.mocked(createClient).mockReturnValue(
      fake.client as unknown as ReturnType<typeof createClient>,
    )
    render(<TaskBoard />)

    expect((await screen.findByRole('alert')).textContent).toContain(
      'タスクの取得に失敗しました',
    )
    expect(screen.queryByRole('region', { name: 'Todo' })).toBeNull()
  })

  test('環境変数が未設定の場合はエラーを表示する', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '')
    render(<TaskBoard />)
    expect((await screen.findByRole('alert')).textContent).toContain(
      'タスクの取得に失敗しました',
    )
  })
})

describe('追加', () => {
  test('タイトルと説明を入力して追加するとすぐTodo列に表示されフォームが空になる', async () => {
    const fake = renderBoard([])
    await findColumn('Todo')

    const form = getAddForm()
    fireEvent.change(within(form).getByLabelText('タイトル'), {
      target: { value: '牛乳を買う' },
    })
    fireEvent.change(within(form).getByLabelText('説明'), {
      target: { value: '低脂肪のもの' },
    })
    fireEvent.click(within(form).getByRole('button', { name: '追加' }))

    const todo = await findColumn('Todo')
    expect(await within(todo).findByText('牛乳を買う')).toBeDefined()
    expect(within(todo).getByText('低脂肪のもの')).toBeDefined()
    expect(within(todo).getByText('1件')).toBeDefined()
    expect(
      (within(form).getByLabelText('タイトル') as HTMLInputElement).value,
    ).toBe('')
    expect(fake.rows).toHaveLength(1)
    expect(fake.rows[0]).toMatchObject({ title: '牛乳を買う', status: 'todo' })
  })

  test('ステータスを選んで追加するとその列に表示される', async () => {
    renderBoard([])
    await findColumn('Todo')

    const form = getAddForm()
    fireEvent.change(within(form).getByLabelText('タイトル'), {
      target: { value: '進行中の作業' },
    })
    fireEvent.change(within(form).getByLabelText('ステータス'), {
      target: { value: 'in_progress' },
    })
    fireEvent.click(within(form).getByRole('button', { name: '追加' }))

    const inProgress = await findColumn('In Progress')
    expect(await within(inProgress).findByText('進行中の作業')).toBeDefined()
  })

  test('タイトルの前後の空白は取り除いて保存される', async () => {
    const fake = renderBoard([])
    await findColumn('Todo')

    const form = getAddForm()
    fireEvent.change(within(form).getByLabelText('タイトル'), {
      target: { value: '  空白つき  ' },
    })
    fireEvent.click(within(form).getByRole('button', { name: '追加' }))

    expect(await screen.findByText('空白つき')).toBeDefined()
    expect(fake.rows[0].title).toBe('空白つき')
  })

  test('タイトルが空の場合は追加されずエラーを表示する', async () => {
    const fake = renderBoard([])
    await findColumn('Todo')

    fireEvent.click(within(getAddForm()).getByRole('button', { name: '追加' }))

    expect(await screen.findByText('タイトルを入力してください')).toBeDefined()
    expect(fake.rows).toHaveLength(0)
    expect(within(await findColumn('Todo')).getByText('タスクはありません')).toBeDefined()
  })

  test('保存に失敗した場合はエラーを表示し一覧は変わらず入力内容も残る', async () => {
    const fake = renderBoard([])
    fake.failOn('insert', 'network error')
    await findColumn('Todo')

    const form = getAddForm()
    fireEvent.change(within(form).getByLabelText('タイトル'), {
      target: { value: '牛乳を買う' },
    })
    fireEvent.click(within(form).getByRole('button', { name: '追加' }))

    expect((await screen.findByRole('alert')).textContent).toContain(
      'タスクの追加に失敗しました',
    )
    expect(within(await findColumn('Todo')).getByText('タスクはありません')).toBeDefined()
    expect(
      (within(form).getByLabelText('タイトル') as HTMLInputElement).value,
    ).toBe('牛乳を買う')
  })
})

describe('編集', () => {
  test('編集フォームで内容を変更して保存するとすぐ反映される', async () => {
    const fake = renderBoard([
      makeTaskRow({ id: 'a', title: '古いタイトル', description: '古い説明' }),
    ])

    const form = await openEditForm('古いタイトル')
    expect(
      (within(form).getByLabelText('タイトル') as HTMLInputElement).value,
    ).toBe('古いタイトル')
    fireEvent.change(within(form).getByLabelText('タイトル'), {
      target: { value: '新しいタイトル' },
    })
    fireEvent.change(within(form).getByLabelText('説明'), {
      target: { value: '新しい説明' },
    })
    fireEvent.click(within(form).getByRole('button', { name: '保存' }))

    expect(await screen.findByText('新しいタイトル')).toBeDefined()
    expect(screen.getByText('新しい説明')).toBeDefined()
    expect(screen.queryByText('古いタイトル')).toBeNull()
    expect(screen.queryByRole('form', { name: 'タスクを編集' })).toBeNull()
    expect(fake.rows[0]).toMatchObject({ title: '新しいタイトル', description: '新しい説明' })
  })

  test('ステータスを Todo → In Progress → Done と進めると列を移動する', async () => {
    renderBoard([makeTaskRow({ title: '進めるタスク', status: 'todo' })])

    await changeStatus('進めるタスク', 'in_progress')
    expect(within(await findColumn('In Progress')).getByText('進めるタスク')).toBeDefined()
    expect(within(await findColumn('Todo')).queryByText('進めるタスク')).toBeNull()

    await changeStatus('進めるタスク', 'done')
    expect(within(await findColumn('Done')).getByText('進めるタスク')).toBeDefined()
    expect(within(await findColumn('In Progress')).queryByText('進めるタスク')).toBeNull()
  })

  test('ステータスを Done → In Progress → Todo と戻すと列を移動する', async () => {
    renderBoard([makeTaskRow({ title: '戻すタスク', status: 'done' })])

    await changeStatus('戻すタスク', 'in_progress')
    expect(within(await findColumn('In Progress')).getByText('戻すタスク')).toBeDefined()
    expect(within(await findColumn('Done')).queryByText('戻すタスク')).toBeNull()

    await changeStatus('戻すタスク', 'todo')
    expect(within(await findColumn('Todo')).getByText('戻すタスク')).toBeDefined()
    expect(within(await findColumn('In Progress')).queryByText('戻すタスク')).toBeNull()
  })

  test('キャンセルすると編集フォームが閉じ内容は変更されない', async () => {
    const fake = renderBoard([makeTaskRow({ title: '元のタイトル' })])

    const form = await openEditForm('元のタイトル')
    fireEvent.change(within(form).getByLabelText('タイトル'), {
      target: { value: '変更途中' },
    })
    fireEvent.click(within(form).getByRole('button', { name: 'キャンセル' }))

    expect(screen.queryByRole('form', { name: 'タスクを編集' })).toBeNull()
    expect(screen.getByText('元のタイトル')).toBeDefined()
    expect(screen.queryByText('変更途中')).toBeNull()
    expect(fake.rows[0].title).toBe('元のタイトル')
  })

  test('キャンセル後にもう一度編集を開くと元の内容が入っている', async () => {
    renderBoard([makeTaskRow({ title: '元のタイトル' })])

    const form = await openEditForm('元のタイトル')
    fireEvent.change(within(form).getByLabelText('タイトル'), {
      target: { value: '変更途中' },
    })
    fireEvent.click(within(form).getByRole('button', { name: 'キャンセル' }))

    const reopened = await openEditForm('元のタイトル')
    expect(
      (within(reopened).getByLabelText('タイトル') as HTMLInputElement).value,
    ).toBe('元のタイトル')
  })

  test('タイトルを空にして保存するとエラーを表示し保存されない', async () => {
    const fake = renderBoard([makeTaskRow({ title: '元のタイトル' })])

    const form = await openEditForm('元のタイトル')
    fireEvent.change(within(form).getByLabelText('タイトル'), {
      target: { value: '' },
    })
    fireEvent.click(within(form).getByRole('button', { name: '保存' }))

    expect(await within(form).findByText('タイトルを入力してください')).toBeDefined()
    expect(screen.getByRole('form', { name: 'タスクを編集' })).toBeDefined()
    expect(fake.rows[0].title).toBe('元のタイトル')
  })

  test('保存に失敗した場合はエラーを表示し元の内容のまま編集フォームが残る', async () => {
    const fake = renderBoard([makeTaskRow({ title: '元のタイトル' })])
    fake.failOn('update', 'network error')

    const form = await openEditForm('元のタイトル')
    fireEvent.change(within(form).getByLabelText('タイトル'), {
      target: { value: '新しいタイトル' },
    })
    fireEvent.click(within(form).getByRole('button', { name: '保存' }))

    expect(await screen.findByText('タスクの更新に失敗しました')).toBeDefined()
    expect(screen.getByRole('form', { name: 'タスクを編集' })).toBeDefined()
    expect(fake.rows[0].title).toBe('元のタイトル')
  })
})

describe('削除', () => {
  test('削除ボタンを押すと確認ダイアログが表示されタスクはまだ消えない', async () => {
    renderBoard([makeTaskRow({ title: '消すタスク' })])

    fireEvent.click(await screen.findByRole('button', { name: '「消すタスク」を削除' }))

    const dialog = screen.getByRole('alertdialog', { name: 'タスクの削除' })
    expect(within(dialog).getByText('「消すタスク」を削除しますか？')).toBeDefined()
    // モーダル表示中は背景が aria-hidden になるため、hidden: true で背景の列を探す
    const todo = screen.getByRole('region', { name: 'Todo', hidden: true })
    expect(within(todo).getByText('消すタスク')).toBeDefined()
  })

  test('確認ダイアログで「削除する」を押すとすぐ一覧から消える', async () => {
    const fake = renderBoard([
      makeTaskRow({ title: '消すタスク' }),
      makeTaskRow({ title: '残すタスク' }),
    ])

    fireEvent.click(await screen.findByRole('button', { name: '「消すタスク」を削除' }))
    fireEvent.click(screen.getByRole('button', { name: '削除する' }))

    await waitFor(() => {
      expect(screen.queryByText('消すタスク')).toBeNull()
    })
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(screen.getByText('残すタスク')).toBeDefined()
    expect(fake.rows.map((r) => r.title)).toEqual(['残すタスク'])
  })

  test('確認ダイアログで「キャンセル」を押すとダイアログが閉じタスクは残る', async () => {
    const fake = renderBoard([makeTaskRow({ title: '消すタスク' })])

    fireEvent.click(await screen.findByRole('button', { name: '「消すタスク」を削除' }))
    fireEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'キャンセル' }),
    )

    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(screen.getByText('消すタスク')).toBeDefined()
    expect(fake.rows).toHaveLength(1)
  })

  test('確認ダイアログで Escape キーを押すとダイアログが閉じタスクは残る', async () => {
    renderBoard([makeTaskRow({ title: '消すタスク' })])

    fireEvent.click(await screen.findByRole('button', { name: '「消すタスク」を削除' }))
    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' })

    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(screen.getByText('消すタスク')).toBeDefined()
  })

  test('削除に失敗した場合はエラーを表示しタスクは残る', async () => {
    const fake = renderBoard([makeTaskRow({ title: '消すタスク' })])
    fake.failOn('delete', 'network error')

    fireEvent.click(await screen.findByRole('button', { name: '「消すタスク」を削除' }))
    fireEvent.click(screen.getByRole('button', { name: '削除する' }))

    expect((await screen.findByRole('alert')).textContent).toContain(
      'タスクの削除に失敗しました',
    )
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(screen.getByText('消すタスク')).toBeDefined()
    expect(fake.rows).toHaveLength(1)
  })
})
