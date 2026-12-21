import Link from "next/link";
import { AppLogo } from "@/components/app-logo";

export function AuthCard({ title, subtitle, children, footer }:
  { title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="w-full max-w-sm rounded-xl border border-zinc-800 bg-zinc-900 p-7 shadow-2xl shadow-black/30">
      <Link href="/" className="mb-6 flex items-center gap-3 text-sm font-semibold text-zinc-100">
        <AppLogo className="h-7 w-7" />
        <span>FlowDeck</span>
      </Link>
      <h1 className="text-xl font-semibold">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-[#9CA3AF]">{subtitle}</p>}
      <div className="mt-6">{children}</div>
      {footer && <div className="mt-8 text-center text-sm text-[#9CA3AF]">{footer}</div>}
    </div>
  );
}

export const inputCls =
  "h-10 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 text-sm text-zinc-100 placeholder:text-zinc-400 outline-none transition-colors focus-visible:border-accent-400 focus-visible:ring-2 focus-visible:ring-accent-400/40";
export const btnCls =
  "h-10 w-full rounded-md bg-accent-600 text-sm font-medium text-white transition-colors hover:bg-accent-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-300 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900 disabled:opacity-60";
