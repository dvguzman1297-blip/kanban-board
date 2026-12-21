// Small presentational pieces shared by server and client components. No hooks, so no "use client".
import type { Card } from "@/lib/types";

// A stable colour per id, so people and boards can be told apart at a glance.
const TONES = ["bg-sky-700", "bg-violet-700", "bg-rose-700", "bg-amber-700", "bg-emerald-700", "bg-slate-600", "bg-fuchsia-800", "bg-teal-700"];
const toneFor = (seed: string) => TONES[[...seed].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0) % TONES.length];

export function Avatar({ name, url, seed, className = "h-5 w-5 text-[9px]" }: { name: string; url?: string | null; seed?: string; className?: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
  return (
    <span title={name} className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold text-white ${toneFor(seed ?? name)} ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : initials}
    </span>
  );
}

export function BoardTile({ id, name, className = "h-[18px] w-[18px] text-[10px]" }: { id: string; name: string; className?: string }) {
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center rounded font-semibold text-white ${toneFor(id)} ${className}`}>
      {name.trim()[0]?.toUpperCase() ?? "?"}
    </span>
  );
}

/** Priority as a compact glyph: one to three bars, and a filled "!" for urgent. */
export function PriorityIcon({ value, className = "h-3.5 w-3.5" }: { value: Card["priority"]; className?: string }) {
  const label = `${value[0].toUpperCase()}${value.slice(1)} priority`;
  if (value === "urgent") {
    return (
      <span role="img" aria-label={label} title={label} className={`inline-flex shrink-0 items-center justify-center rounded-[3px] bg-orange-500 text-[10px] font-bold leading-none text-white ${className}`}>!</span>
    );
  }
  const bars = value === "high" ? 3 : value === "medium" ? 2 : 1;
  return (
    <svg role="img" aria-label={label} viewBox="0 0 14 14" className={`shrink-0 text-zinc-400 ${className}`}>
      <title>{label}</title>
      {[0, 1, 2].map((i) => <rect key={i} x={1 + i * 4.5} y={8.5 - i * 3.25} width="3" height={4.5 + i * 3.25} rx="1" fill="currentColor" opacity={i < bars ? 1 : 0.25} />)}
    </svg>
  );
}

export type Stat = { label: string; value: React.ReactNode; hint?: string; tone?: "danger" | "warn" };

/** Headline numbers in one hairline-divided strip. Colour appears only when a number needs attention. */
export function StatStrip({ items }: { items: Stat[] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-zinc-800 bg-zinc-800 lg:grid-cols-4">
      {items.map((s) => (
        <div key={s.label} className="min-w-0 bg-zinc-900 px-4 py-3">
          <dt className="text-xs text-zinc-500">{s.label}</dt>
          <dd className={`mt-0.5 text-2xl font-semibold tracking-tight ${s.tone === "danger" ? "text-rose-300" : s.tone === "warn" ? "text-amber-300" : ""}`}>{s.value}</dd>
          {s.hint && <dd className="truncate text-xs text-zinc-500" title={s.hint}>{s.hint}</dd>}
        </div>
      ))}
    </dl>
  );
}
