"use client";
import Link from "next/link";
import { ExternalLink, Pause, Play, Square, Timer } from "lucide-react";
import { useFocus } from "@/components/focus-drawer";

export function FocusWidget() {
  const { card, left, running, toggle, stop, open } = useFocus();
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");

  return (
    <section>
      <h2 className="fd-section-title mb-2">Focus timer</h2>
      {!card ? (
        <p className="flex items-center gap-2 rounded-lg border border-dashed border-zinc-800 px-3 py-3 text-[13px] text-zinc-500">
          <Timer className="h-4 w-4 shrink-0" />Press ▶ on any card for a 25-minute session.
        </p>
      ) : (
        <div className="fd-panel p-3">
          <p className="truncate text-[13px] font-medium">{card.title}</p>
          <p className="my-1.5 font-mono text-3xl tabular-nums">{mm}:{ss}</p>
          <p className="mb-3 text-xs text-zinc-500">{left === 0 ? "Session complete. Take a break." : running ? "Running" : "Paused"}</p>
          <div className="flex flex-wrap gap-1.5">
            <button onClick={toggle} className="fd-btn fd-btn-primary">
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{running ? "Pause" : "Resume"}
            </button>
            <button onClick={stop} className="fd-btn fd-btn-secondary"><Square className="h-3.5 w-3.5" />Stop</button>
            <button onClick={open} className="fd-btn fd-btn-ghost">Open timer</button>
            {card.boardId && (
              <Link href={`/board/${card.boardId}?card=${card.id}`} className="fd-btn fd-btn-ghost"><ExternalLink className="h-4 w-4" />Go to card</Link>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
