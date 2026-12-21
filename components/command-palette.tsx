"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CornerDownLeft, FileText, House, Plus, Search, Settings, Sparkles, SunMoon } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BoardTile } from "@/components/ui";
import { saveTheme } from "@/components/theme-toggle";

type Board = { id: string; name: string; is_archived: boolean };
type Hit = { id: string; title: string; board_id: string; priority: string; energy_level: string };
type Item = { key: string; group: "Actions" | "Boards" | "Cards"; label: string; sub?: string; icon: React.ReactNode; run: () => void };

const PRIORITIES = ["low", "medium", "high", "urgent"];
const ENERGIES = ["low", "medium", "high"];

export function CommandPalette({ boards, onClose, onNewTask }: { boards: Board[]; onClose: () => void; onNewTask: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [loading, setLoading] = useState(false);
  const [index, setIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const boardName = useMemo(() => Object.fromEntries(boards.map((b) => [b.id, b.name])), [boards]);

  // Search card titles, descriptions and tags (priority / energy) across every board (RLS keeps it to your own)
  useEffect(() => {
    const term = q.trim().replace(/[,()%*\\]/g, " ").trim();
    if (term.length < 2) { setHits([]); setLoading(false); return; }
    setLoading(true);
    const t = setTimeout(async () => {
      const ors = [`title.ilike.%${term}%`, `description.ilike.%${term}%`];
      const lower = term.toLowerCase();
      if (PRIORITIES.includes(lower)) ors.push(`priority.eq.${lower}`);
      if (ENERGIES.includes(lower)) ors.push(`energy_level.eq.${lower}`);
      const { data } = await createClient().from("cards")
        .select("id, title, board_id, priority, energy_level").or(ors.join(",")).limit(20);
      setHits((data ?? []) as Hit[]);
      setLoading(false);
    }, 200);
    return () => clearTimeout(t);
  }, [q]);

  const items: Item[] = useMemo(() => {
    const ql = q.trim().toLowerCase();
    const open = (href: string) => () => router.push(href);
    const icon = "h-4 w-4 shrink-0 text-zinc-500";
    const hasBoards = boards.some((b) => !b.is_archived);
    const actions: Item[] = [
      ...(hasBoards ? [
        { key: "a-new", group: "Actions" as const, label: "New task", icon: <Plus className={icon} />, run: onNewTask },
        { key: "a-ai", group: "Actions" as const, label: "Ask AI", icon: <Sparkles className={icon} />, run: () => { window.dispatchEvent(new Event("flowdeck:ask-ai")); } },
      ] : []),
      { key: "a-home", group: "Actions", label: "Go to Home", icon: <House className={icon} />, run: open("/dashboard?view=all") },
      { key: "a-notes", group: "Actions", label: "Go to Notifications", icon: <Bell className={icon} />, run: open("/notifications") },
      { key: "a-settings", group: "Actions", label: "Go to Settings", icon: <Settings className={icon} />, run: open("/settings") },
      { key: "a-theme", group: "Actions", label: "Switch theme", icon: <SunMoon className={icon} />, run: () => saveTheme(document.documentElement.classList.contains("light") ? "dark" : "light") },
    ].filter((a) => !ql || a.label.toLowerCase().includes(ql)) as Item[];
    const bs = boards.filter((b) => !b.is_archived && (!ql || b.name.toLowerCase().includes(ql))).slice(0, ql ? 5 : 6)
      .map<Item>((b) => ({ key: `b-${b.id}`, group: "Boards", label: b.name, icon: <BoardTile id={b.id} name={b.name} className="h-4 w-4 text-[9px]" />, run: open(`/board/${b.id}`) }));
    const cs = hits.map<Item>((h) => ({
      key: `c-${h.id}`, group: "Cards", label: h.title,
      sub: `${boardName[h.board_id] ?? "Board"} · ${h.priority} priority`,
      icon: <FileText className={icon} />, run: open(`/board/${h.board_id}?card=${h.id}`),
    }));
    // Browsing: boards first. Typing: what you typed for, then matching actions.
    return ql ? [...bs, ...cs, ...actions] : [...bs, ...actions];
  }, [q, boards, hits, boardName, router, onNewTask]);

  useEffect(() => setIndex(0), [q, hits]);
  useEffect(() => { listRef.current?.querySelector<HTMLElement>(`[data-i="${index}"]`)?.scrollIntoView({ block: "nearest" }); }, [index]);

  const go = (it?: Item) => { if (!it) return; onClose(); it.run(); };

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center bg-black/60 p-4 pt-[12vh]"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Search and commands" className="w-full max-w-xl overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 shadow-2xl shadow-black/50">
        <div className="flex items-center gap-2.5 border-b border-zinc-800 px-4">
          <Search className="h-4 w-4 text-zinc-500" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search cards, boards or commands…" aria-label="Search"
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (e.key === "ArrowDown") { e.preventDefault(); setIndex((i) => Math.min(i + 1, items.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setIndex((i) => Math.max(i - 1, 0)); }
              if (e.key === "Enter") go(items[index]);
            }}
            className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-zinc-500" />
        </div>
        <div ref={listRef} className="max-h-[50vh] overflow-y-auto p-1.5">
          {items.length === 0 && <p className="px-3 py-8 text-center text-[13px] text-zinc-500">{loading ? "Searching…" : "No matches."}</p>}
          {items.map((it, i) => (
            <div key={it.key}>
              {items[i - 1]?.group !== it.group && <p className="px-2.5 pb-1 pt-2 text-xs text-zinc-500">{it.group}</p>}
              <button data-i={i} onClick={() => go(it)} onMouseMove={() => setIndex(i)}
                className={`flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-[13px] ${i === index ? "bg-zinc-800 text-zinc-100" : "text-zinc-300"}`}>
                {it.icon}
                <span className="min-w-0 flex-1 truncate">{it.label}</span>
                {it.sub && <span className="max-w-[45%] shrink-0 truncate text-xs text-zinc-500">{it.sub}</span>}
                {i === index && <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-zinc-500" />}
              </button>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-4 border-t border-zinc-800 px-4 py-2 text-xs text-zinc-500">
          <span className="flex items-center gap-1"><kbd className="fd-kbd">↑</kbd><kbd className="fd-kbd">↓</kbd>Move</span>
          <span className="flex items-center gap-1"><kbd className="fd-kbd">↵</kbd>Open</span>
          <span className="flex items-center gap-1"><kbd className="fd-kbd">Esc</kbd>Close</span>
        </div>
      </div>
    </div>
  );
}
