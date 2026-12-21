"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Archive, ChevronRight, House, Menu, MoreHorizontal, PanelLeftClose, PanelLeftOpen, Pin, PinOff, Settings, X } from "lucide-react";
import { togglePin, archiveBoard } from "@/app/actions";
import { AccountMenu } from "@/components/account-menu";
import { AppLogo } from "@/components/app-logo";
import { NewBoardButton } from "@/components/new-board-button";
import { BoardTile } from "@/components/ui";
import type { ThemePref } from "@/lib/theme";

type B = { id: string; user_id: string; name: string; is_pinned: boolean; is_archived: boolean };
const MENU_H = 112;

export function Sidebar({ boards, wip, email, userId, displayName, avatarUrl, theme }: {
  boards: B[]; wip: Record<string, { used: number; limit: number }>; email: string; userId: string; displayName: string; avatarUrl: string | null; theme?: ThemePref;
}) {
  const path = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);   // desktop: icon-only rail
  const [mobileOpen, setMobileOpen] = useState(false); // mobile: off-canvas drawer
  const [menu, setMenu] = useState<{ id: string; top: number; left: number } | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    try { setCollapsed(localStorage.getItem("sidebar-collapsed") === "1"); } catch {}
  }, []);
  useEffect(() => { setMobileOpen(false); setMenu(null); }, [path]); // close drawer after navigating
  useEffect(() => {
    if (!menu) return;
    const away = (e: PointerEvent) => { if (!(e.target as HTMLElement).closest("[data-board-menu]")) setMenu(null); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(null);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [menu]);

  const toggleCollapsed = () =>
    setCollapsed((c) => {
      const next = !c;
      try { localStorage.setItem("sidebar-collapsed", next ? "1" : "0"); } catch {}
      return next;
    });

  const slim = collapsed && !mobileOpen; // the drawer is always full width

  const active = boards.filter((b) => !b.is_archived);
  const pinned = active.filter((b) => b.is_pinned);
  const others = active.filter((b) => !b.is_pinned);
  const archivedCount = boards.filter((b) => b.is_archived).length;
  const menuBoard = menu ? boards.find((b) => b.id === menu.id) : null;

  const item = (on: boolean) =>
    `flex h-8 items-center gap-2.5 rounded-md text-[13px] transition-colors ${slim ? "justify-center" : "px-2"} ${
      on ? "bg-zinc-800 font-medium text-zinc-100" : "text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-100"}`;

  const row = (b: B) => {
    const w = wip[b.id];
    const owner = b.user_id === userId;
    return (
      <li key={b.id} className="group relative">
        <Link href={`/board/${b.id}`} title={b.name} aria-current={path === `/board/${b.id}` ? "page" : undefined}
          className={item(path === `/board/${b.id}`)}>
          <BoardTile id={b.id} name={b.name} />
          {!slim && (
            <>
              <span className="min-w-0 flex-1 truncate">{b.name}</span>
              {/* Only speak up when a limit is reached. */}
              {w && w.used >= w.limit && (
                <span title={`Work in progress ${w.used} of ${w.limit}`} className={`shrink-0 text-[11px] tabular-nums ${w.used > w.limit ? "text-rose-400" : "text-amber-300"} ${owner ? "group-hover:invisible max-md:mr-6" : ""}`}>{w.used}/{w.limit}</span>
              )}
              {owner && <span aria-hidden className="w-0 group-hover:w-5 max-md:w-5" />}
            </>
          )}
        </Link>
        {!slim && owner && (
          <button data-board-menu aria-label={`Options for ${b.name}`} aria-haspopup="menu" aria-expanded={menu?.id === b.id}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setMenu(menu?.id === b.id ? null : { id: b.id, left: r.left, top: Math.min(r.bottom + 4, window.innerHeight - MENU_H - 8) });
            }}
            className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded text-zinc-400 hover:bg-zinc-700 hover:text-zinc-100 md:opacity-0 md:focus-visible:opacity-100 md:group-hover:opacity-100 md:aria-expanded:opacity-100">
            <MoreHorizontal className="h-4 w-4" />
          </button>
        )}
      </li>
    );
  };

  const heading = "flex h-7 items-center px-2 text-xs font-medium text-zinc-500";

  return (
    <>
      {/* Mobile hamburger */}
      <button onClick={() => setMobileOpen(true)} aria-label="Open menu" className="fd-icon-btn fixed left-2.5 top-2 z-30 md:hidden">
        <Menu className="h-5 w-5" />
      </button>
      {mobileOpen && <div onClick={() => setMobileOpen(false)} className="fixed inset-0 z-40 bg-black/60 md:hidden" />}

      <aside className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-zinc-800 bg-zinc-950 transition-all duration-200 md:static md:translate-x-0 ${
        mobileOpen ? "translate-x-0" : "-translate-x-full max-md:invisible"} ${slim ? "md:w-14" : "md:w-60"}`}>

        <div className={`flex h-12 shrink-0 items-center ${slim ? "justify-center" : "justify-between pl-4 pr-2"}`}>
          {!slim && (
            <Link href="/dashboard?view=all" className="flex items-center gap-2 text-sm font-semibold tracking-tight">
              <AppLogo className="h-6 w-6" /> FlowDeck
            </Link>
          )}
          <button onClick={toggleCollapsed} title={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-label="Toggle sidebar" className="fd-icon-btn hidden md:inline-flex">
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
          <button onClick={() => setMobileOpen(false)} aria-label="Close menu" className="fd-icon-btn md:hidden"><X className="h-4 w-4" /></button>
        </div>

        <nav onScroll={() => setMenu(null)} className={`flex-1 space-y-4 overflow-y-auto px-2 pb-3 pt-1 ${pending ? "opacity-70" : ""}`}>
          <Link href="/dashboard?view=all" title="Home" aria-current={path === "/dashboard" ? "page" : undefined} className={item(path === "/dashboard")}>
            <House className="h-4 w-4 shrink-0" />{!slim && "Home"}
          </Link>

          {pinned.length > 0 && (
            <div>
              {!slim && <p className={heading}>Pinned</p>}
              <ul className="space-y-0.5">{pinned.map(row)}</ul>
            </div>
          )}

          <div>
            {!slim && (
              <div className="flex items-center justify-between">
                <p className={heading}>Boards</p>
                <NewBoardButton iconOnly className="fd-icon-btn h-6 w-6" />
              </div>
            )}
            {slim && <NewBoardButton iconOnly className={`${item(false)} w-full`} />}
            <ul className="space-y-0.5">{others.map(row)}</ul>
            {archivedCount > 0 && !slim && (
              <Link href="/settings?tab=boards" onClick={() => setMobileOpen(false)} className={`${item(false)} mt-0.5 !text-zinc-500`}>
                <Archive className="h-4 w-4 shrink-0" />
                <span className="flex-1">Archived</span>
                <span className="text-[11px] tabular-nums">{archivedCount}</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </nav>

        <AccountMenu email={email} userId={userId} displayName={displayName} avatarUrl={avatarUrl} theme={theme} slim={slim} onNavigate={() => setMobileOpen(false)} />
      </aside>

      {menu && menuBoard && (
        <div data-board-menu role="menu" style={{ top: menu.top, left: menu.left }} className="fd-menu fixed z-[60] w-44">
          <button role="menuitem" className="fd-menu-item" onClick={() => { setMenu(null); start(() => togglePin(menuBoard.id, !menuBoard.is_pinned)); }}>
            {menuBoard.is_pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}{menuBoard.is_pinned ? "Unpin" : "Pin"}
          </button>
          <button role="menuitem" className="fd-menu-item" onClick={() => { setMenu(null); setMobileOpen(false); router.push(`/board/${menuBoard.id}?settings=general`); }}>
            <Settings className="h-4 w-4" />Board settings
          </button>
          {/* Reversible, so it's one click here. Deleting lives in Board settings. */}
          <button role="menuitem" className="fd-menu-item" onClick={() => { setMenu(null); start(() => archiveBoard(menuBoard.id, true, path !== `/board/${menuBoard.id}`)); }}>
            <Archive className="h-4 w-4" />Archive
          </button>
        </div>
      )}
    </>
  );
}
