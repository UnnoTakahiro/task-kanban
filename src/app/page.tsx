import { KanbanSquare } from 'lucide-react'
import TaskBoard from '@/components/TaskBoard'

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-linear-to-b from-muted/70 to-background font-sans text-foreground">
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:py-12">
        <header className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <KanbanSquare className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">タスク管理カンバン</h1>
            <p className="text-sm text-muted-foreground">
              Todo / In Progress / Done でタスクの進み具合を管理します
            </p>
          </div>
        </header>
        <TaskBoard />
      </main>
    </div>
  )
}
