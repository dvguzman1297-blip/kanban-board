// Loading placeholders. No "use client": these render on the server for loading.tsx.
// Colours come from the zinc scale, which theme.css inverts in light mode, so one set of classes covers both themes.

/** A single pulsing block; size and shape come from the className. */
export function Bone({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded-md bg-zinc-800/80 ${className}`} />;
}

/** Wrap a skeleton so screen readers hear "Loading" once instead of nothing. */
function Region({ label, className = "", children }: { label: string; className?: string; children: React.ReactNode }) {
  return <div role="status" aria-busy="true" aria-label={label} className={className}>{children}</div>;
}

export function KanbanCardSkeleton({ cover = false }: { cover?: boolean }) {
  return (
    <div aria-hidden className="rounded-lg border border-zinc-800 bg-zinc-900 p-3">
      {cover && <Bone className="mb-3 h-24 w-full" />}
      <Bone className="h-3.5 w-4/5" />
      <div className="mt-3 flex items-center justify-between">
        <Bone className="h-3 w-20" />
        <Bone className="h-5 w-5 rounded-full" />
      </div>
    </div>
  );
}

export function KanbanColumnSkeleton({ cards = 3 }: { cards?: number }) {
  return (
    <section aria-hidden className="flex w-[82vw] max-w-xs shrink-0 flex-col rounded-lg bg-zinc-800/25 md:w-auto md:max-w-none md:min-w-[13rem] md:flex-1">
      <div className="flex h-9 items-center gap-2 px-2">
        <Bone className="h-2 w-2 rounded-full" />
        <Bone className="h-3.5 w-24" />
      </div>
      <div className="flex flex-col gap-1.5 px-1.5 pb-1.5 pt-3">
        {Array.from({ length: cards }, (_, i) => <KanbanCardSkeleton key={i} cover={i === 0} />)}
      </div>
    </section>
  );
}

export function BoardViewSkeleton({ columns = 5 }: { columns?: number }) {
  return (
    <Region label="Loading board" className="flex h-full flex-col">
      <div className="border-b border-zinc-800 px-3 md:px-4">
        <div className="flex items-center gap-3 pl-1 pt-2.5">
          <Bone className="h-6 w-40" />
          <div className="ml-auto flex gap-1"><Bone className="h-8 w-20" /><Bone className="h-8 w-8" /></div>
        </div>
        <div className="mt-1 flex gap-4 py-2.5">
          {Array.from({ length: 5 }, (_, i) => <Bone key={i} className="h-3.5 w-14" />)}
        </div>
      </div>
      <div className="flex gap-1.5 px-3 py-2 md:px-4"><Bone className="h-8 w-52" /><Bone className="h-8 w-20" /></div>
      <div className="flex flex-1 gap-2.5 overflow-hidden px-3 pb-3 md:px-4">
        {Array.from({ length: columns }, (_, i) => <KanbanColumnSkeleton key={i} cards={i % 3 === 1 ? 2 : 3} />)}
      </div>
    </Region>
  );
}

export function DashboardSkeleton() {
  return (
    <Region label="Loading dashboard" className="h-full overflow-hidden px-4 py-5 md:px-8 md:py-7">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="space-y-2"><Bone className="h-6 w-56" /><Bone className="h-3 w-40" /></div>
        <div aria-hidden className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-zinc-800 bg-zinc-800 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="space-y-2 bg-zinc-900 px-4 py-3"><Bone className="h-3 w-20" /><Bone className="h-6 w-10" /><Bone className="h-3 w-24" /></div>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="space-y-6">
            <div className="space-y-2"><Bone className="h-4 w-28" /><Bone className="h-40 w-full rounded-lg" /></div>
            <div className="grid gap-2.5 sm:grid-cols-2">{Array.from({ length: 4 }, (_, i) => <Bone key={i} className="h-24 rounded-lg" />)}</div>
          </div>
          <ListRowsSkeleton rows={6} avatar={false} />
        </div>
      </div>
    </Region>
  );
}

/** Generic page body: a heading and a few stacked cards (settings, notifications). */
export function PageSkeleton({ label = "Loading" }: { label?: string }) {
  return (
    <Region label={label} className="h-full overflow-hidden p-4 md:p-6">
      <div className="mx-auto max-w-3xl space-y-4">
        <Bone className="h-7 w-48" />
        <Bone className="h-4 w-72" />
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} aria-hidden className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
            <Bone className="h-4 w-40" /><Bone className="h-9 w-full" /><Bone className="h-9 w-2/3" />
          </div>
        ))}
      </div>
    </Region>
  );
}

/** Rows for lists that load after a modal opens (activity feed, members). */
export function ListRowsSkeleton({ rows = 3, avatar = true }: { rows?: number; avatar?: boolean }) {
  return (
    <div role="status" aria-busy="true" aria-label="Loading" className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} aria-hidden className="flex items-center gap-2.5">
          {avatar && <Bone className="h-6 w-6 shrink-0 rounded-full" />}
          <div className="flex-1 space-y-1.5"><Bone className="h-3 w-3/4" /><Bone className="h-2.5 w-1/3" /></div>
        </div>
      ))}
    </div>
  );
}
