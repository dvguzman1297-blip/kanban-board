"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bell, Plus, Search, Sparkles } from "lucide-react";
import { CommandPalette } from "@/components/command-palette";
import { QuickTaskModal } from "@/components/quick-task-modal";
import { NotificationList, useNotifications } from "@/components/notifications";
import type { AppNotification } from "@/lib/notifications";

type Board = { id: string; name: string; is_archived: boolean };
export type Alert = { text: string; href: string; tone: "rose" | "amber"; kind?: "overdue" };

function Popover({ button, children }: { button: (toggle: () => void) => React.ReactNode; children: (close: () => void) => React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      {button(() => setOpen((o) => !o))}
      {open && (
        <div className="fd-menu absolute right-0 top-10 z-50 w-[24rem] max-w-[calc(100vw-1rem)] max-sm:fixed max-sm:right-2 max-sm:top-12">
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export function TopBar({ boards, alerts, userId, initialNotifications, overdueNotes }: { boards: Board[]; alerts: Alert[]; userId: string; initialNotifications: AppNotification[]; overdueNotes: AppNotification[] }) {
  const { items: notes, unread, patch, markRead, markAllRead } = useNotifications(userId, initialNotifications, overdueNotes);
  // Overdue cards are counted individually (they are listed above), so their summary alert is not counted again.
  const badge = unread + overdueNotes.length + alerts.filter((a) => a.kind !== "overdue").length;
  // The overdue summary is only useful when the list below is too short to show every overdue card.
  const shownAlerts = notes.length > 8 ? alerts : alerts.filter((a) => a.kind !== "overdue");
  const [palette, setPalette] = useState(false);
  const [quick, setQuick] = useState(false);
  const active = boards.filter((b) => !b.is_archived);

  // Ctrl/Cmd + K opens the search palette from anywhere
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((p) => !p); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  return (
    <>
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-zinc-800 bg-zinc-950 pl-14 pr-2 md:pl-3 md:pr-3">
        <button onClick={() => setPalette(true)}
          className="flex h-8 min-w-0 max-w-xs flex-1 items-center gap-2 rounded-md border border-zinc-800 px-2.5 text-[13px] text-zinc-500 transition-colors hover:border-zinc-700 hover:text-zinc-300">
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="flex-1 truncate text-left">Search or jump to…</span>
          <kbd className="fd-kbd hidden sm:block">Ctrl K</kbd>
        </button>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          {active.length > 0 && (
            <button data-ai-toggle onClick={() => window.dispatchEvent(new Event("flowdeck:ask-ai"))} title="Ask AI about your boards" aria-label="Ask AI" className="fd-btn fd-btn-ghost">
              <Sparkles className="h-4 w-4" /><span className="hidden sm:inline">Ask AI</span>
            </button>
          )}

          <Popover button={(toggle) => (
            <button onClick={toggle} title="Notifications" aria-label={`Notifications${badge ? `, ${badge} unread` : ""}`} className="fd-icon-btn relative">
              <Bell className="h-4 w-4" />
              {badge > 0 && <span className="absolute right-0.5 top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-semibold text-white">{badge > 99 ? "99+" : badge}</span>}
            </button>
          )}>
            {(close) => (
              <div className="max-h-[70dvh] overflow-y-auto">
                <div className="flex items-center justify-between px-3 py-2">
                  <h2 className="text-sm font-semibold">Notifications</h2>
                  <div className="flex items-center gap-3 text-xs">
                    {unread > 0 && <button onClick={markAllRead} className="text-accent-300 hover:text-accent-200">Mark all read</button>}
                    <Link href="/notifications" onClick={close} className="text-zinc-400 hover:text-zinc-200">View all</Link>
                  </div>
                </div>
                <NotificationList items={notes.slice(0, 8)} onRead={markRead} onPatch={patch} onNavigate={close} empty="No notifications yet." />
                {shownAlerts.length > 0 && (
                  <>
                    <h3 className="mt-2 border-t border-zinc-800 px-3 pb-1 pt-3 text-xs text-zinc-500">Board alerts</h3>
                    <ul>
                      {shownAlerts.map((a, i) => (
                        <li key={i}>
                          <Link href={a.href} onClick={close} className="flex items-start gap-2 rounded-md px-3 py-2 text-[13px] hover:bg-zinc-800">
                            <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${a.tone === "rose" ? "bg-rose-500" : "bg-amber-500"}`} />{a.text}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
          </Popover>

          <button onClick={() => setQuick(true)} disabled={active.length === 0} aria-label="New task" className="fd-btn fd-btn-primary ml-1">
            <Plus className="h-4 w-4" /><span className="hidden sm:inline">New task</span>
          </button>

        </div>
      </header>

      {palette && <CommandPalette boards={boards} onClose={() => setPalette(false)} onNewTask={() => setQuick(true)} />}
      {quick && <QuickTaskModal boards={active} onClose={() => setQuick(false)} />}
    </>
  );
}
