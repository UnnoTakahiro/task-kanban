import TaskBoard from '@/components/TaskBoard'

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-zinc-50 font-sans text-zinc-900 dark:bg-black dark:text-zinc-100">
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8">
        <h1 className="text-2xl font-bold">タスク管理カンバン</h1>
        <TaskBoard />
      </main>
    </div>
  )
}
