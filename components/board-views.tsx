"use client";
import { useMemo, useState } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { PALETTE, effectiveColor, type ColorKey } from "@/lib/colors";
import { isDoneName, toISO } from "@/lib/board-utils";
import { useMembers } from "@/components/members-context";
import { useBoardUi } from "@/components/board-ui-context";
import { Avatar, PriorityIcon } from "@/components/ui";
import { memberName } from "@/lib/board-stats";
import { dueClass, formatDate } from "@/lib/format-date";
import type { Card, Column } from "@/lib/types";

type ViewProps = { columns: Column[]; cards: Card[]; colColors: Record<string, ColorKey>; onEdit: (id: string) => void };

export function ListView({ columns, cards, colColors, onEdit }: ViewProps) {
  const members = useMembers();
  const ui = useBoardUi();
  const today = toISO(new Date());
  return (
    <div className={`flex-1 space-y-4 overflow-y-auto px-3 md:px-4 ${ui.selectedIds.size ? "pb-24" : "pb-6"}`}>
      {columns.map((col) => {
        const list = cards.filter((c) => c.column_id === col.id).sort((a, b) => a.order_index - b.order_index);
        const done = isDoneName(col.name);
        return (
          <section key={col.id}>
            <h2 className="mb-1 flex h-7 items-center gap-2 px-1 text-[13px] font-medium">
              <span className={`h-2 w-2 rounded-full ${PALETTE[colColors[col.id]].dot}`} />
              {col.name}
              <span className="text-xs font-normal tabular-nums text-zinc-500">{list.length}</span>
            </h2>
            {list.length === 0 ? (
              <p className="rounded-lg border border-dashed border-zinc-800 px-3 py-2 text-[13px] text-zinc-500">Nothing here</p>
            ) : (
              <ul className="fd-panel divide-y divide-zinc-800">
                {list.map((c) => {
                  const subs = c.subtasks ?? [];
                  const who = members.find((m) => m.id === c.assignee_id);
                  const selected = ui.selectedIds.has(c.id);
                  const picking = ui.selectMode || ui.selectedIds.size > 0;
                  return (
                    <li key={c.id}>
                      <button type="button" aria-pressed={picking ? selected : undefined}
                        onClick={(e) => { if (ui.selectMode || e.shiftKey || e.ctrlKey || e.metaKey) ui.toggleSelect(c.id); else onEdit(c.id); }}
                        className={`flex w-full items-center gap-3 px-3 py-2 text-left text-[13px] ${selected ? "bg-accent-500/10" : "hover:bg-zinc-800/50"}`}>
                        {picking && (
                          <span aria-hidden className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-sm border ${selected ? "border-accent-500 bg-accent-600 text-white" : "border-zinc-600"}`}>
                            {selected && <Check className="h-3 w-3" />}
                          </span>
                        )}
                        <PriorityIcon value={c.priority} />
                        <span className={`min-w-0 flex-1 truncate ${done ? "text-zinc-500 line-through" : "font-medium"}`}>{c.title}</span>
                        <span className="hidden w-10 shrink-0 text-right text-xs tabular-nums text-zinc-500 sm:block">
                          {subs.length > 0 ? `${subs.filter((s) => s.done).length}/${subs.length}` : ""}
                        </span>
                        <span suppressHydrationWarning className={`w-20 shrink-0 text-right text-xs ${c.due_date ? dueClass(c.due_date, today, done) : "text-zinc-600"}`}>
                          {c.due_date ? formatDate(c.due_date, today) : "—"}
                        </span>
                        {who
                          ? <Avatar name={memberName(who)} url={who.avatar_url} seed={who.id} />
                          : <span aria-label="Unassigned" className="h-5 w-5 shrink-0 rounded-full border border-dashed border-zinc-700" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

export function CalendarView({ columns, cards, colColors, onEdit }: ViewProps) {
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const colById = useMemo(() => Object.fromEntries(columns.map((c) => [c.id, c])), [columns]);
  const byDay = useMemo(() => {
    const m: Record<string, Card[]> = {};
    cards.forEach((c) => { if (c.due_date) (m[c.due_date] ??= []).push(c); });
    return m;
  }, [cards]);
  const noDue = cards.filter((c) => !c.due_date).length;

  const start = new Date(month);
  start.setDate(1 - month.getDay()); // grid starts on Sunday
  const days = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  const todayISO = toISO(new Date());
  const shift = (n: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));

  return (
    <div className="flex-1 overflow-y-auto px-3 pb-6 md:px-4">
      <div className="mb-2 flex items-center gap-1">
        <h2 className="mr-auto pl-1 text-sm font-semibold">{month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h2>
        <button onClick={() => shift(-1)} aria-label="Previous month" className="fd-icon-btn"><ChevronLeft className="h-4 w-4" /></button>
        <button onClick={() => { const d = new Date(); setMonth(new Date(d.getFullYear(), d.getMonth(), 1)); }}
          className="fd-btn fd-btn-ghost">Today</button>
        <button onClick={() => shift(1)} aria-label="Next month" className="fd-icon-btn"><ChevronRight className="h-4 w-4" /></button>
      </div>

      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-zinc-800 bg-zinc-800 text-xs">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="bg-zinc-900 px-2 py-1.5 text-center font-medium text-zinc-500">{d}</div>
        ))}
        {days.map((d) => {
          const iso = toISO(d);
          const list = byDay[iso] ?? [];
          const inMonth = d.getMonth() === month.getMonth();
          return (
            <div key={iso} className={`min-h-[5.5rem] bg-zinc-950 p-1.5 ${inMonth ? "" : "opacity-40"}`}>
              <div className={`mb-1 flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${
                iso === todayISO ? "bg-accent-600 font-semibold text-white" : "text-zinc-500"}`}>{d.getDate()}</div>
              <div className="space-y-1">
                {list.slice(0, 3).map((c) => {
                  const col = colById[c.column_id];
                  const key = effectiveColor(c.color, colColors[c.column_id]);
                  return (
                    <button key={c.id} onClick={() => onEdit(c.id)} title={c.title}
                      className={`flex w-full items-center gap-1.5 rounded bg-zinc-800/70 px-1.5 py-0.5 text-left text-[11px] hover:bg-zinc-800 ${col && isDoneName(col.name) ? "line-through opacity-60" : ""}`}>
                      <span aria-hidden className={`h-1.5 w-1.5 shrink-0 rounded-full ${PALETTE[key].dot}`} /><span className="truncate">{c.title}</span>
                    </button>
                  );
                })}
                {list.length > 3 && <p className="px-1 text-[11px] text-zinc-500">+{list.length - 3} more</p>}
              </div>
            </div>
          );
        })}
      </div>
      {noDue > 0 && <p className="mt-3 text-xs text-zinc-500">{noDue} card{noDue === 1 ? "" : "s"} without a due date aren&apos;t shown here — set one in the card editor.</p>}
    </div>
  );
}
