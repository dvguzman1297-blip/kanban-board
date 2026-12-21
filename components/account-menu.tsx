"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronsUpDown, LogOut, Settings } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ThemeSwitch } from "@/components/theme-toggle";
import { Avatar } from "@/components/ui";
import type { ThemePref } from "@/lib/theme";

/** The one home for everything about the signed-in person: settings, theme, sign out. */
export function AccountMenu({ email, userId, displayName, avatarUrl, theme, slim, onNavigate }: {
  email: string; userId: string; displayName: string; avatarUrl: string | null; theme?: ThemePref; slim: boolean; onNavigate: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  const name = displayName || email.split("@")[0];
  const signOut = async () => { await createClient().auth.signOut(); location.href = "/auth/login"; };

  return (
    <div ref={ref} className="relative shrink-0 border-t border-zinc-800 p-2">
      {open && (
        <div className="fd-menu absolute bottom-full left-2 z-10 mb-1 w-56">
          <p className="truncate px-2.5 py-1.5 text-xs text-zinc-500">{email}</p>
          <Link href="/settings" onClick={() => { setOpen(false); onNavigate(); }} className="fd-menu-item"><Settings className="h-4 w-4" />Settings</Link>
          <div className="my-1 border-t border-zinc-800" />
          <div className="px-1 py-1"><ThemeSwitch saved={theme} /></div>
          <div className="my-1 border-t border-zinc-800" />
          <button type="button" onClick={signOut} className="fd-menu-item"><LogOut className="h-4 w-4" />Sign out</button>
        </div>
      )}
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="true" aria-expanded={open} aria-label="Account" title={email}
        className={`flex w-full items-center gap-2.5 rounded-md p-1.5 text-left hover:bg-zinc-800/60 ${open ? "bg-zinc-800/60" : ""} ${slim ? "justify-center" : ""}`}>
        <Avatar name={displayName || email} url={avatarUrl} seed={userId} className="h-7 w-7 text-[11px]" />
        {!slim && (
          <>
            <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{name}</span>
            <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
          </>
        )}
      </button>
    </div>
  );
}
