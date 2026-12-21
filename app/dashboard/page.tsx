import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Ban, CheckCircle2, LayoutDashboard, Pencil, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isBlockedLike, isDoneName, toISO } from "@/lib/board-utils";
import { timeAgo } from "@/lib/time";
import { describeEvent } from "@/lib/card-events";
import { dueClass, formatDate } from "@/lib/format-date";
import { PinButton } from "@/components/pin-button";
import { NewBoardButton } from "@/components/new-board-button";
import { FocusWidget } from "@/components/focus-widget";
import { InviteMembersButton } from "@/components/invite-members-button";
import { BoardTile, PriorityIcon, StatStrip } from "@/components/ui";
import type { Card, Column } from "@/lib/types";

type Board = { id: string; name: string; user_id: string; is_pinned: boolean; is_archived: boolean; created_at: string };
type Act = {
  id: string; board_id: string | null; card_id: string | null; card_title: string | null;
  kind: string; from_column: string | null; to_column: string | null; created_at: string;
};

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [{ data: boardsRaw }, { data: colsRaw }, { data: cardsRaw }, { data: actsRaw }, { data: eventsRaw }, { data: profile }] = await Promise.all([
    supabase.from("boards").select("*").order("created_at"),
    supabase.from("columns").select("*").order("order_index"),
    supabase.from("cards").select("*"),
    supabase.from("activity").select("*").order("created_at", { ascending: false }).limit(200),
    // Edits (due date, assignee, priority, tags, subtasks) live in the card audit trail; moves/creations come from `activity`.
    supabase.from("card_events").select("id, card_id, board_id, kind, detail, created_at").not("kind", "in", "(created,moved)").order("created_at", { ascending: false }).limit(100),
    user ? supabase.from("profiles").select("first_name, full_name, default_board_id").eq("id", user.id).maybeSingle() : Promise.resolve({ data: null }),
  ]);

  const allBoards = (boardsRaw ?? []) as Board[];

  // Honour the default board from Settings; "Home" in the sidebar links here with ?view=all to bypass it.
  const preferred = profile?.default_board_id as string | null | undefined;
  if (view !== "all" && preferred && allBoards.some((b) => b.id === preferred && !b.is_archived)) redirect(`/board/${preferred}`);

  const boards = allBoards.filter((b) => !b.is_archived)
    .sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned) || a.created_at.localeCompare(b.created_at));
  const boardById = new Map(allBoards.map((b) => [b.id, b]));
  const activeIds = new Set(boards.map((b) => b.id));
  const columns = ((colsRaw ?? []) as Column[]).filter((c) => activeIds.has(c.board_id));
  const colById = new Map(columns.map((c) => [c.id, c]));
  const cards = ((cardsRaw ?? []) as Card[]).filter((c) => colById.has(c.column_id) && !c.archived_at);
  const cardTitleById = new Map(((cardsRaw ?? []) as Card[]).map((c) => [c.id, c.title]));
  const edits: Act[] = ((eventsRaw ?? []) as { id: string; card_id: string; board_id: string; kind: string; detail: Record<string, string | null>; created_at: string }[])
    .map((e) => ({ id: `ev:${e.id}`, board_id: e.board_id, card_id: e.card_id, card_title: cardTitleById.get(e.card_id) ?? null,
      kind: `edit:${e.kind}`, from_column: null, to_column: describeEvent(e.kind, e.detail), created_at: e.created_at }));
  const acts = [...((actsRaw ?? []) as Act[]), ...edits] // activity is empty until migration 005 has been run
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  const today = toISO(new Date());
  const weekAgo = Date.now() - 7 * 864e5;
  const colName = (c: Card) => colById.get(c.column_id)?.name ?? "";
  const isDone = (c: Card) => isDoneName(colName(c));
  const isBlocked = (c: Card) => isBlockedLike(colName(c));

  /* ---- headline stats ---- */
  const activeCards = cards.filter((c) => !isDone(c)).length;
  const velocity = cards.filter((c) => c.completed_at && new Date(c.completed_at).getTime() >= weekAgo).length;
  const blocked = cards.filter(isBlocked).length;
  const wipCols = columns.filter((c) => c.wip_limit !== null)
    .map((col) => ({ col, used: cards.filter((c) => c.column_id === col.id).length }));
  const over = wipCols.filter((x) => x.used > x.col.wip_limit!);
  const full = wipCols.filter((x) => x.used === x.col.wip_limit);
  const wipFocus = over[0] ?? full[0];
  const wipSub = wipFocus
    ? `${boardById.get(wipFocus.col.board_id)?.name}: ${wipFocus.col.name} ${wipFocus.used}/${wipFocus.col.wip_limit}`
    : wipCols.length ? "All columns within limits" : "No WIP limits set";

  /* ---- per-board overview ---- */
  const lastByBoard = new Map<string, string>();
  for (const a of acts) if (a.board_id && !lastByBoard.has(a.board_id)) lastByBoard.set(a.board_id, a.created_at);

  const boardCards = boards.map((b) => {
    const cols = columns.filter((c) => c.board_id === b.id);
    const mine = cards.filter((c) => c.board_id === b.id);
    const limited = cols.filter((c) => c.wip_limit !== null);
    const used = limited.reduce((s, c) => s + cards.filter((k) => k.column_id === c.id).length, 0);
    const limit = limited.reduce((s, c) => s + (c.wip_limit as number), 0);
    return { b, total: mine.length, done: mine.filter(isDone).length, used, limit, hasLimit: limited.length > 0, last: lastByBoard.get(b.id) ?? b.created_at };
  });

  /* ---- urgent & due today ---- */
  // Blocked, then overdue (oldest first), due today, urgent, and the rest by date, so the date column reads in order.
  const rank = (c: Card) => (isBlocked(c) ? 0 : c.due_date && c.due_date < today ? 1 : c.due_date === today ? 2 : c.priority === "urgent" ? 3 : 4);
  const weight = { urgent: 0, high: 1, medium: 2, low: 3 };
  const urgent = cards
    .filter((c) => !isDone(c) && (isBlocked(c) || c.priority === "urgent" || c.priority === "high" || (c.due_date && c.due_date <= today)))
    .sort((a, b) => rank(a) - rank(b) || (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999") || weight[a.priority] - weight[b.priority])
    .slice(0, 8);

  /* ---- activity stream ---- */
  const feed = acts.filter((a) => a.board_id && activeIds.has(a.board_id)).slice(0, 12);
  const describe = (a: Act) => {
    const board = boardById.get(a.board_id!)?.name ?? "a board";
    const title = `“${a.card_title ?? "Untitled"}”`;
    if (a.kind.startsWith("edit:")) return { Icon: Pencil, text: `Updated ${title} on ${board}: ${a.to_column}` };
    switch (a.kind) {
      case "card_completed": return { Icon: CheckCircle2, text: `Completed ${title} on ${board}` };
      case "card_moved": return { Icon: ArrowRight, text: `Moved ${title} from ${a.from_column} to ${a.to_column} on ${board}` };
      case "board_created": return { Icon: LayoutDashboard, text: `Created board ${board}` };
      default: return { Icon: Plus, text: `Added ${title} to ${a.to_column ?? "a column"} on ${board}` };
    }
  };

  const fullName = String(user?.user_metadata?.full_name || profile?.full_name || "").trim();
  const first = String(user?.user_metadata?.first_name || profile?.first_name || fullName.split(/\s+/)[0] || "").trim();

  // First run: no card has ever been created, so point at the one action that makes the app useful.
  const isNew = (cardsRaw ?? []).length === 0;
  const startBoard = isNew ? boards.find((b) => b.user_id === user?.id) : undefined;

  const open = cards.filter((c) => !isDone(c));
  const overdueCount = open.filter((c) => c.due_date && c.due_date < today).length;
  const todayCount = open.filter((c) => c.due_date === today).length;
  const summary = [
    overdueCount > 0 && `${overdueCount} overdue`,
    todayCount > 0 && `${todayCount} due today`,
    blocked > 0 && `${blocked} blocked`,
  ].filter(Boolean).join(" · ") || "Nothing overdue or blocked.";

  return (
    <div className="fd-fade-in h-full overflow-y-auto px-4 py-5 md:px-8 md:py-7">
      <div className="mx-auto max-w-6xl space-y-6">
        <header>
          <h1 className="text-xl font-semibold tracking-tight">{isNew ? "Welcome" : "Welcome back"}{first ? `, ${first}` : ""}</h1>
          <p className="mt-0.5 text-[13px] text-zinc-500">{summary}</p>
        </header>

        {startBoard && (
          <Link href={`/board/${startBoard.id}`} className="flex items-center justify-between gap-3 rounded-lg border border-accent-500/50 bg-accent-500/10 p-4 hover:bg-accent-500/15">
            <span>
              <span className="block text-sm font-medium">Your board is ready. Add the first thing on your mind.</span>
              <span className="mt-0.5 block text-xs text-zinc-400">Open {startBoard.name} and create a card.</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-accent-300" />
          </Link>
        )}

        <StatStrip items={[
          { label: "Open cards", value: activeCards, hint: `Across ${boards.length} board${boards.length === 1 ? "" : "s"}` },
          { label: "Done this week", value: velocity, hint: "Last 7 days" },
          { label: "Blocked", value: blocked, hint: blocked ? "Needs attention" : "Nothing blocked", tone: blocked ? "danger" : undefined },
          { label: "Over WIP limit", value: over.length, hint: wipSub, tone: over.length ? "danger" : undefined },
        ]} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="min-w-0 space-y-6">
            <section>
              <h2 className="fd-section-title mb-2">Needs attention</h2>
              {urgent.length === 0 ? (
                <p className="rounded-lg border border-dashed border-zinc-800 px-4 py-6 text-center text-[13px] text-zinc-500">Nothing urgent. You&apos;re clear.</p>
              ) : (
                <ul className="fd-panel divide-y divide-zinc-800">
                  {urgent.map((c) => (
                    <li key={c.id}>
                      <Link href={`/board/${c.board_id}?card=${c.id}`} className="flex items-center gap-3 px-3 py-2 text-[13px] hover:bg-zinc-800/50">
                        {isBlocked(c) ? <Ban aria-label="Blocked" className="h-3.5 w-3.5 shrink-0 text-rose-400" /> : <PriorityIcon value={c.priority} />}
                        <span className="min-w-0 flex-1 truncate font-medium">{c.title}</span>
                        <span className="hidden max-w-52 shrink-0 truncate text-xs text-zinc-500 sm:block">{boardById.get(c.board_id)?.name} · {colName(c)}</span>
                        <span className={`w-16 shrink-0 text-right text-xs ${c.due_date ? dueClass(c.due_date, today) : "text-zinc-500"}`}>{c.due_date ? formatDate(c.due_date, today) : "—"}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="fd-section-title">Boards</h2>
                <NewBoardButton />
              </div>
              {boardCards.length === 0 ? (
                <p className="rounded-lg border border-dashed border-zinc-800 p-8 text-center text-[13px] text-zinc-500">No boards yet. Create your first one.</p>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {boardCards.map(({ b, total, done, used, limit, hasLimit, last }) => (
                    <div key={b.id} className="group relative min-w-0 rounded-lg border border-zinc-800 bg-zinc-900 p-3.5 transition-colors hover:border-zinc-700">
                      <Link href={`/board/${b.id}`} aria-label={`Open ${b.name}`} className="absolute inset-0 rounded-lg" />
                      <div className="pointer-events-none relative z-10">
                        <div className="flex items-center gap-2.5">
                          <BoardTile id={b.id} name={b.name} className="h-6 w-6 text-[11px]" />
                          <h3 className="min-w-0 flex-1 truncate text-sm font-medium">{b.name}</h3>
                          {b.user_id === user?.id && (
                            <span className="pointer-events-auto flex items-center md:opacity-0 md:focus-within:opacity-100 md:group-hover:opacity-100">
                              <InviteMembersButton boardId={b.id} boardName={b.name} />
                            </span>
                          )}
                          {b.user_id === user?.id && <PinButton id={b.id} pinned={b.is_pinned} />}
                        </div>
                        <div role="img" aria-label={`${done} of ${total} cards done`} className="mt-3.5 h-1 overflow-hidden rounded-full bg-zinc-800">
                          <div className="h-full rounded-full bg-accent-500" style={{ width: total ? `${(done / total) * 100}%` : 0 }} />
                        </div>
                        <div className="mt-2 flex items-center gap-3 text-xs text-zinc-500">
                          <span>{total ? `${done} of ${total} done` : "No cards yet"}</span>
                          {hasLimit && used >= limit && <span className={used > limit ? "text-rose-300" : "text-amber-300"}>WIP {used}/{limit}</span>}
                          <span className="ml-auto truncate">{timeAgo(last)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <div className="min-w-0 space-y-6">
            <section>
              <h2 className="fd-section-title mb-2">Activity</h2>
              {feed.length === 0 ? (
                <p className="rounded-lg border border-dashed border-zinc-800 px-4 py-6 text-center text-[13px] text-zinc-500">No activity yet. Add or move a card to get started.</p>
              ) : (
                <ul className="space-y-0.5">
                  {feed.map((a) => {
                    const { Icon, text } = describe(a);
                    return (
                      <li key={a.id}>
                        <Link href={a.card_id ? `/board/${a.board_id}?card=${a.card_id}` : `/board/${a.board_id}`} className="-mx-2 flex gap-2.5 rounded-md px-2 py-1.5 hover:bg-zinc-800/50">
                          <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
                          <span className="min-w-0 flex-1">
                            <span className="line-clamp-2 break-words text-[13px] leading-snug text-zinc-300">{text}</span>
                            <span className="text-[11px] text-zinc-500">{timeAgo(a.created_at)}</span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
            <FocusWidget />
          </div>
        </div>
      </div>
    </div>
  );
}
