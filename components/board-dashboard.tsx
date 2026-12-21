"use client";
import { useMemo } from "react";
import { computeBoardStats, type Slice } from "@/lib/board-stats";
import { PALETTE, columnColor } from "@/lib/colors";
import { Avatar, PriorityIcon, StatStrip } from "@/components/ui";
import type { Card, Column, Member } from "@/lib/types";

// Amounts share one hue. Only states that carry a meaning get their own colour, and each row is labelled.
const BAR = { overdue: "bg-rose-500", today: "bg-amber-500", done: "bg-emerald-500", none: "bg-zinc-600" } as Record<string, string>;

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
      <h3 className="fd-section-title mb-3">{title}</h3>
      {children}
    </section>
  );
}

function Bars({ data, empty, mark }: { data: Slice[]; empty: string; mark?: (s: Slice) => React.ReactNode }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  if (!data.some((d) => d.count > 0)) return <p className="py-6 text-center text-[13px] text-zinc-500">{empty}</p>;
  return (
    <ul>
      {data.map((d) => (
        <li key={d.key} title={`${d.label}: ${d.count}`} className="-mx-1.5 grid grid-cols-[7.5rem_1fr_2rem] items-center gap-3 rounded px-1.5 py-1 text-xs hover:bg-zinc-800/50 sm:grid-cols-[9rem_1fr_2rem]">
          <span className="flex min-w-0 items-center gap-2 text-zinc-400">{mark?.(d)}<span className="truncate">{d.label}</span></span>
          <span className="h-2 border-l border-zinc-700">
            <span className={`block h-full rounded-r ${BAR[d.key] ?? "bg-accent-500"}`} style={{ width: `${(d.count / max) * 100}%` }} />
          </span>
          <span className="text-right tabular-nums text-zinc-300">{d.count}</span>
        </li>
      ))}
    </ul>
  );
}

export function BoardDashboard({ cards, columns, members, commentAuthors, today }: {
  cards: Card[]; columns: Column[]; members: Member[]; commentAuthors: string[]; today: string;
}) {
  const s = useMemo(() => computeBoardStats(cards, columns, members, commentAuthors, today), [cards, columns, members, commentAuthors, today]);
  const memberBars: Slice[] = s.perMember.map((m) => ({ key: m.id ?? "none", label: m.name, count: m.assigned }));

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-6 md:px-4">
      <div className="mx-auto max-w-6xl space-y-2.5">
        <StatStrip items={[
          { label: "Total cards", value: s.total },
          { label: "Completed", value: s.completed },
          { label: "Overdue", value: s.overdue, tone: s.overdue ? "danger" : undefined },
          { label: "Unassigned open", value: s.unassigned, tone: s.unassigned ? "warn" : undefined },
        ]} />

        <div className="grid gap-2.5 md:grid-cols-2">
          <Panel title="Cards per list">
            <Bars data={s.perList} empty="No cards on this board yet." mark={(d) => {
              const i = columns.findIndex((c) => c.id === d.key);
              return <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${PALETTE[columnColor(columns[i]?.name ?? "", i, columns[i]?.color)].dot}`} />;
            }} />
          </Panel>
          <Panel title="Cards per due date"><Bars data={s.perDue} empty="No cards with due dates yet." /></Panel>
          <Panel title="Cards per member"><Bars data={memberBars} empty="No cards are assigned yet. Assign one from the card editor." /></Panel>
          <Panel title="Cards per priority"><Bars data={s.perPriority} empty="No cards on this board yet." mark={(d) => <PriorityIcon value={d.key as Card["priority"]} />} /></Panel>
        </div>

        <Panel title="Contribution per collaborator">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left text-[13px]">
              <thead className="text-xs text-zinc-500">
                <tr>
                  <th scope="col" className="pb-2 pr-3 font-medium">Member</th>
                  {["Assigned", "Open", "Completed", "Overdue", "Created", "Comments"].map((h) => <th key={h} scope="col" className="pb-2 px-2 text-right font-medium">{h}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {s.perMember.map((m) => (
                  <tr key={m.id ?? "none"}>
                    <th scope="row" className="py-2 pr-3 font-normal">
                      <span className="flex items-center gap-2">
                        {m.id === null
                          ? <span aria-hidden className="h-5 w-5 shrink-0 rounded-full border border-dashed border-zinc-700" />
                          : <Avatar name={m.name} url={m.avatar_url} seed={m.id} />}
                        <span className="truncate">{m.name}</span>
                      </span>
                    </th>
                    <td className="px-2 text-right tabular-nums">{m.assigned}</td>
                    <td className="px-2 text-right tabular-nums">{m.open}</td>
                    <td className="px-2 text-right tabular-nums">{m.completed}</td>
                    <td className={`px-2 text-right tabular-nums ${m.overdue ? "text-rose-300" : ""}`}>{m.overdue}</td>
                    <td className="px-2 text-right tabular-nums">{m.id ? m.created : "–"}</td>
                    <td className="px-2 text-right tabular-nums">{m.id ? m.comments : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-zinc-500">Created = cards a member added. Completed counts cards currently in Done, credited to the assignee, whoever moved it. New cards default to their creator.</p>
        </Panel>
      </div>
    </div>
  );
}
