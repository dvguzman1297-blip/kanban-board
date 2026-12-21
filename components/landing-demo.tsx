"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { PALETTE, type ColorKey } from "@/lib/colors";
import { PriorityIcon } from "@/components/ui";
import type { Card } from "@/lib/types";

// A playable slice of the real board: visitors hit the WIP limit before they sign up.
// Nothing is saved. The warning wording matches the one on the real board.

const LIMIT = 3;
const COLUMNS: { name: string; color: ColorKey }[] = [
  { name: "Up Next", color: "sky" },
  { name: "In Progress", color: "amber" },
  { name: "Done", color: "emerald" },
];

type DemoCard = { id: number; title: string; priority: Card["priority"]; column: number };

const START: DemoCard[] = [
  { id: 1, title: "Fix checkout bug on mobile", priority: "urgent", column: 0 },
  { id: 2, title: "Write the launch email", priority: "medium", column: 0 },
  { id: 3, title: "Call the venue", priority: "low", column: 0 },
  { id: 4, title: "Redesign the pricing page", priority: "high", column: 1 },
  { id: 5, title: "Interview two candidates", priority: "medium", column: 1 },
  { id: 6, title: "Set up the team board", priority: "low", column: 2 },
];

export function LandingDemo() {
  const [cards, setCards] = useState(START);
  const [dragId, setDragId] = useState<number | null>(null);

  const inProgress = cards.filter((c) => c.column === 1).length;
  const over = inProgress - LIMIT;

  const move = (id: number, column: number) =>
    setCards((list) => {
      const card = list.find((c) => c.id === id);
      if (!card || card.column === column) return list;
      return [...list.filter((c) => c.id !== id), { ...card, column }];
    });

  const status = over > 0
    ? { text: `WIP limit exceeded by ${over} — finish something before pulling more.`, cls: "text-rose-300" }
    : over === 0
      ? { text: `At WIP limit (${LIMIT}) — finish something before pulling more.`, cls: "text-amber-300" }
      : { text: "Try it: pull two cards into In Progress.", cls: "text-zinc-400" };

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 text-left shadow-2xl shadow-black/40 sm:p-3">
      <div className="mb-3 flex min-h-8 flex-wrap items-center justify-between gap-2">
        <p aria-live="polite" className={`text-sm font-medium ${status.cls}`}>{status.text}</p>
        <div className="flex items-center gap-2">
          {over > 0 && (
            <Link href="/auth/register" className="fd-fade-in rounded-lg bg-accent-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-500">
              Get this on your board
            </Link>
          )}
          <button type="button" onClick={() => setCards(START)} aria-label="Reset demo"
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-100">
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {COLUMNS.map((col, index) => {
          const list = cards.filter((c) => c.column === index);
          const limited = index === 1;
          const tone = limited && over > 0 ? "border-rose-500/50 bg-rose-500/5" : "border-transparent bg-zinc-800/25";
          return (
            <div key={col.name} className={`rounded-lg border p-1.5 transition-colors sm:min-h-64 ${tone}`}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); if (dragId !== null) move(dragId, index); setDragId(null); }}>
              <div className="mb-1.5 flex h-7 items-center gap-2 px-1.5 text-[13px] font-medium">
                <span className={`h-2 w-2 rounded-full ${PALETTE[col.color].dot}`} />
                <span className="text-zinc-200">{col.name}</span>
                <span className={`rounded px-1.5 tabular-nums ${limited && over > 0 ? "bg-rose-500/20 text-rose-300" : limited && over === 0 ? "bg-amber-500/15 text-amber-300" : "text-zinc-500"}`}>{list.length}{limited && `/${LIMIT}`}</span>
              </div>
              <ul className="space-y-1.5">
                {list.map((card) => {
                  const next = index === 2 ? 0 : index + 1;
                  return (
                    <li key={card.id} draggable
                      onDragStart={(e) => { e.dataTransfer.setData("text/plain", String(card.id)); setDragId(card.id); }}
                      onDragEnd={() => setDragId(null)}
                      className="flex cursor-grab items-start gap-2 rounded-lg border border-zinc-800 bg-zinc-900 p-3 shadow-sm transition-colors hover:border-zinc-700 active:cursor-grabbing">
                      <PriorityIcon value={card.priority} className="mt-0.5 h-3.5 w-3.5" />
                      <p className="min-w-0 flex-1 text-[13px] font-medium leading-snug text-zinc-100">{card.title}</p>
                      <button type="button" onClick={() => move(card.id, next)} aria-label={`Move “${card.title}” to ${COLUMNS[next].name}`}
                        className="-m-1 shrink-0 rounded-md p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-100">
                        {index === 2 ? <RotateCcw className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
