import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppLogo } from "@/components/app-logo";
import { LandingDemo } from "@/components/landing-demo";
import { BOARD_TEMPLATES } from "@/lib/board-templates";
import { createClient } from "@/lib/supabase/server";

const title = "FlowDeck — the Kanban board that tells you to finish something first";
const description =
  "A Kanban board with work-in-progress limits, timeline and calendar views, a focus timer and an assistant that drafts your standup. Start free, no credit card.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website", siteName: "FlowDeck" },
};

// Every line here maps to something the app does today. Keep it that way.
const FEATURES: [string, string][] = [
  ["Five ways to look at it", "Board, list, calendar, timeline and a per-board dashboard. Same cards, no syncing."],
  ["A Gantt chart your boss can open", "Export the whole board from the timeline view as an Excel Gantt chart."],
  ["One card, 25 minutes", "Start a focus timer on any card. It keeps running while you switch boards."],
  ["Jump with Ctrl K", "Find any board or card, or create a task, from anywhere. ⌘K on a Mac."],
  ["Cards that move themselves", "Tick the last subtask and the card goes to Done."],
  ["Ask your board", "Get a summary, what's overdue or a standup draft. The assistant reads your cards and can't change them."],
  ["Bring the team", "Invite by email as editor or viewer. Comment on cards, assign owners, get notified."],
];

const cta =
  "inline-flex items-center justify-center rounded-lg bg-accent-600 font-medium text-white transition-colors hover:bg-accent-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-300 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950";

function StartButton() {
  return <Link href="/auth/register" className={`${cta} h-12 w-full px-8 text-base sm:w-auto`}>Start free</Link>;
}

export default async function Home() {
  const { data: { user } } = await (await createClient()).auth.getUser();
  if (user) redirect("/dashboard");

  return (
    <div className="min-h-dvh bg-zinc-950 text-zinc-100">
      <header className="sticky top-0 z-20 border-b border-zinc-800/70 bg-zinc-950/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2 text-sm font-semibold">
            <AppLogo className="h-7 w-7" />
            FlowDeck
          </Link>
          <nav className="flex items-center gap-1">
            <Link href="/auth/login" className="rounded-lg px-3 py-1.5 text-sm text-zinc-400 hover:text-zinc-100">Sign in</Link>
            <Link href="/auth/register" className={`${cta} px-3 py-1.5 text-sm`}>Start free</Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4">
        <section className="pb-20 pt-14 text-center sm:pt-20">
          <h1 className="mx-auto max-w-3xl text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
            The board that tells you to finish something first.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-pretty text-base text-zinc-400 sm:text-lg">
            FlowDeck is Kanban with work-in-progress limits. Pull in too much and the column turns red, before your week does.
          </p>
          <div className="mt-8">
            <StartButton />
            <p className="mt-3 text-xs text-zinc-500">No credit card. Your first board is already set up.</p>
          </div>
          <div className="mt-12">
            <LandingDemo />
          </div>
        </section>

        <section className="border-t border-zinc-800 py-16">
          <h2 className="text-2xl font-semibold tracking-tight">The rest of it, on the same board</h2>
          <dl className="mt-8 divide-y divide-zinc-800 border-y border-zinc-800">
            {FEATURES.map(([term, detail]) => (
              <div key={term} className="grid gap-1 py-4 sm:grid-cols-[18rem_1fr] sm:gap-6">
                <dt className="text-sm font-medium">{term}</dt>
                <dd className="text-sm text-zinc-400">{detail}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="border-t border-zinc-800 py-16">
          <h2 className="text-2xl font-semibold tracking-tight">Don&apos;t start from a blank board</h2>
          <p className="mt-2 text-sm text-zinc-400">{BOARD_TEMPLATES.length} templates, most with optional example cards to get you moving.</p>
          <ul className="mt-6 flex flex-wrap gap-2">
            {BOARD_TEMPLATES.map((t) => (
              <li key={t.id} title={t.description} className="rounded-full border border-zinc-800 px-3 py-1.5 text-sm text-zinc-300">{t.name}</li>
            ))}
          </ul>
        </section>

        <section className="border-t border-zinc-800 py-20 text-center">
          <h2 className="mx-auto max-w-xl text-balance text-3xl font-semibold tracking-tight">Put your work on it. Finish one thing today.</h2>
          <div className="mt-7">
            <StartButton />
            <p className="mt-3 text-xs text-zinc-500">No credit card.</p>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-800 py-6 text-center text-xs text-zinc-500">FlowDeck</footer>
    </div>
  );
}
