"use client";
import { useRef, useState } from "react";
import { Calendar, CheckCircle2, CheckSquare, FileText, Paperclip, PencilLine, Play, SquarePen, Trash2, X, Zap } from "lucide-react";
import { useFocus } from "@/components/focus-drawer";
import { PALETTE, type ColorKey } from "@/lib/colors";
import { isImage } from "@/lib/attachments";
import { useMembers } from "@/components/members-context";
import { memberName } from "@/lib/board-stats";
import { stripMarkdown } from "@/lib/markdown";
import { useBoardUi } from "@/components/board-ui-context";
import { CardTagPills } from "@/components/tags-context";
import { Avatar, PriorityIcon } from "@/components/ui";
import { dueClass, formatDate } from "@/lib/format-date";
import { toISO } from "@/lib/board-utils";
import type { Attachment, Card } from "@/lib/types";

// The date on the card (or a calendar button in the toolbar when there is none) opens the native picker.
function DueDate({ value, done, onChange, stop, asButton = false }: {
  value: string | null; done: boolean; onChange: (due: string | null) => void; stop: { onPointerDown: (e: React.PointerEvent) => void }; asButton?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const open = () => { try { input.current?.showPicker(); } catch { input.current?.focus(); input.current?.click(); } };
  const today = toISO(new Date());
  return (
    <span className="group/due relative inline-flex items-center">
      <button type="button" {...stop} onClick={(e) => { e.stopPropagation(); open(); }}
        title={value ? `Due ${value}. Click to change` : "Add due date"} aria-label={value ? `Due ${value}, change` : "Add due date"}
        className={asButton ? "rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-100" : `flex items-center gap-1 underline-offset-2 hover:underline ${dueClass(value!, today, done)}`}>
        <Calendar className={asButton ? "h-3.5 w-3.5" : "h-3 w-3"} />
        {!asButton && <span suppressHydrationWarning>{formatDate(value!, today)}</span>}
      </button>
      <input ref={input} type="date" value={value ?? ""} tabIndex={-1} aria-hidden {...stop}
        onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}
        onChange={(e) => { if (e.target.value !== (value ?? "")) onChange(e.target.value || null); }}
        className="pointer-events-none absolute bottom-0 left-0 h-0 w-0 opacity-0" />
      {value && !asButton && (
        <button type="button" {...stop} onClick={(e) => { e.stopPropagation(); onChange(null); }} title="Clear due date" aria-label="Clear due date"
          className="invisible absolute left-full top-1/2 z-10 ml-0.5 -translate-y-1/2 rounded bg-zinc-900 p-0.5 text-zinc-400 hover:text-rose-400 group-hover/due:visible focus-visible:visible"><X className="h-3 w-3" /></button>
      )}
    </span>
  );
}

export function CardView({ card, colorKey, done = false, overlay, attachments = [], showPreviews = true, canEdit = true, onEdit, onDelete, onRename, onDueDate }: {
  card: Card; colorKey: ColorKey; done?: boolean; overlay?: boolean; attachments?: Attachment[]; showPreviews?: boolean; canEdit?: boolean;
  onEdit?: () => void; onDelete?: () => void; onRename?: (title: string) => void; onDueDate?: (due: string | null) => void;
}) {
  const { startFocus } = useFocus();
  const assignee = useMembers().find((m) => m.id === card.assignee_id);
  const ui = useBoardUi();
  const [localRenaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(card.title);
  const [prevTitle, setPrevTitle] = useState(card.title);
  if (prevTitle !== card.title) { setPrevTitle(card.title); setDraft(card.title); } // follow edits made elsewhere
  const cancel = useRef(false);
  const renaming = localRenaming || (!overlay && ui.renameId === card.id); // E hotkey sets renameId
  const selected = !overlay && ui.selectedIds.has(card.id);
  const focused = !overlay && ui.focusedId === card.id;
  const subs = card.subtasks ?? [];
  const subsDone = subs.filter((s) => s.done).length;
  const painted = !!card.color && card.color in PALETTE; // only a colour someone picked gets an edge; the column already has its own
  const hasMeta = !!(card.archived_at || card.due_date || subs.length || attachments.length || card.energy_level !== "medium" || assignee);

  const commit = () => {
    setRenaming(false);
    ui.clearRename();
    if (cancel.current) { cancel.current = false; return; }
    const t = draft.trim();
    if (t && t !== card.title) onRename?.(t);
  };

  // Keep toolbar buttons / the rename input from starting a drag or opening the editor
  const stop = { onPointerDown: (e: React.PointerEvent) => e.stopPropagation() };
  const tool = "rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-100";

  return (
    <div className={`rounded-lg ${overlay ? "rotate-2 shadow-2xl shadow-black/40" : ""}`}>
      <div id={overlay ? undefined : `card-${card.id}`} aria-selected={selected || undefined}
        onClick={(e) => {
          if (ui.selectMode || e.shiftKey || e.ctrlKey || e.metaKey) { e.preventDefault(); ui.toggleSelect(card.id); } else onEdit?.();
        }}
        className={`group relative cursor-pointer rounded-lg border bg-zinc-900 p-3 text-[13px] shadow-sm transition-colors ${
          overlay ? "border-accent-500" : "border-zinc-800 hover:border-zinc-700"} ${
          selected ? "ring-2 ring-accent-400" : focused ? "ring-2 ring-sky-400/80" : ""} ${card.archived_at ? "opacity-60" : ""}`}>
        {painted && <span aria-hidden className={`absolute inset-y-2 left-0 w-[3px] rounded-r-full ${PALETTE[colorKey].dot}`} />}
        {(ui.selectMode || selected) && !overlay && (
          <input type="checkbox" checked={selected} onChange={() => ui.toggleSelect(card.id)} onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()} aria-label={`Select ${card.title}`} className="absolute right-2 top-2 z-10 h-4 w-4 accent-accent-500" />
        )}
        {showPreviews && attachments.length > 0 && <AttachmentPreview attachments={attachments} />}

        <div className="flex items-start gap-2">
          {done
            ? <CheckCircle2 aria-label="Done" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
            : <PriorityIcon value={card.priority} className="mt-0.5 h-3.5 w-3.5" />}
          {renaming ? (
            <input autoFocus value={draft} maxLength={200} onChange={(e) => setDraft(e.target.value)} onBlur={commit}
              onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}
              onKeyDown={(e) => {
                e.stopPropagation(); // stops dnd-kit's keyboard drag from reacting to Space/Enter
                if (e.key === "Enter") e.currentTarget.blur();
                if (e.key === "Escape") { cancel.current = true; e.currentTarget.blur(); }
              }}
              className="min-w-0 flex-1 rounded border border-accent-500 bg-zinc-950 px-1.5 py-0.5 outline-none" />
          ) : (
            <p className={`min-w-0 flex-1 break-words font-medium leading-snug [overflow-wrap:anywhere] ${done ? "text-zinc-400" : "text-zinc-100"}`}>{card.title}</p>
          )}
        </div>

        {card.description && <p className="ml-[22px] mt-1 line-clamp-1 break-words text-xs text-zinc-500 [overflow-wrap:anywhere]">{stripMarkdown(card.description)}</p>}

        <CardTagPills cardId={card.id} />

        {hasMeta && (
          <div className="mt-2.5 flex items-end gap-2 text-[11px] text-zinc-500">
            <div className="flex min-h-5 min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1">
            {card.archived_at && <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-300">Archived</span>}
            {card.due_date && (canEdit && !overlay && onDueDate
              ? <DueDate value={card.due_date} done={done} onChange={onDueDate} stop={stop} />
              : <span suppressHydrationWarning className={`flex items-center gap-1 ${dueClass(card.due_date, toISO(new Date()), done)}`}><Calendar className="h-3 w-3" />{formatDate(card.due_date, toISO(new Date()))}</span>)}
            {subs.length > 0 && <span title="Subtasks done" className="flex items-center gap-1"><CheckSquare className="h-3 w-3" />{subsDone}/{subs.length}</span>}
            {attachments.length > 0 && <span title="Attachments" className="flex items-center gap-1"><Paperclip className="h-3 w-3" />{attachments.length}</span>}
            {card.energy_level !== "medium" && (
              <span title={`Energy: ${card.energy_level}`} className="flex items-center gap-0.5 capitalize"><Zap className="h-3 w-3" />{card.energy_level}</span>
            )}
            </div>
            {assignee && <Avatar name={memberName(assignee)} url={assignee.avatar_url} seed={assignee.id} />}
          </div>
        )}

        {!overlay && !renaming && !ui.selectMode && !selected && (
          <div className="fd-card-actions">
            <button {...stop} onClick={(e) => { e.stopPropagation(); startFocus({ id: card.id, title: card.title, boardId: card.board_id }); }}
              title="Start focus (Pomodoro)" aria-label="Start focus" className={tool}><Play className="h-3.5 w-3.5" /></button>
            {canEdit && <>
              {!card.due_date && onDueDate && <span data-hover-only><DueDate asButton value={null} done={done} onChange={onDueDate} stop={stop} /></span>}
              <button data-hover-only {...stop} onClick={(e) => { e.stopPropagation(); setDraft(card.title); setRenaming(true); }}
                title="Quick rename" aria-label="Quick rename" className={tool}><PencilLine className="h-3.5 w-3.5" /></button>
              <button data-hover-only {...stop} onClick={(e) => { e.stopPropagation(); onEdit?.(); }}
                title="Edit details" aria-label="Edit details" className={tool}><SquarePen className="h-3.5 w-3.5" /></button>
              <button data-hover-only {...stop} onClick={(e) => { e.stopPropagation(); onDelete?.(); }}
                title="Delete card" aria-label="Delete card" className={`${tool} hover:text-rose-400`}><Trash2 className="h-3.5 w-3.5" /></button>
            </>}
          </div>
        )}
      </div>
    </div>
  );
}

// Fixed-height frame: wide banners fill it (cover); screenshots / tall images are letterboxed (contain).
function CoverImage({ a }: { a: Attachment }) {
  const [fit, setFit] = useState<"cover" | "contain">("cover");
  return (
    <div className="relative h-32 w-full overflow-hidden rounded-md bg-zinc-900">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={a.url!} alt={a.name} draggable={false} loading="lazy"
        onLoad={(e) => {
          const r = e.currentTarget.naturalWidth / e.currentTarget.naturalHeight;
          setFit(r >= 1.2 && r <= 2.4 ? "cover" : "contain");
        }}
        className={`h-full w-full ${fit === "cover" ? "object-cover" : "object-contain"}`} />
      {/* subtle border + bottom fade so white screenshots don't bleed into light cards */}
      <div className="pointer-events-none absolute inset-0 rounded-md ring-1 ring-inset ring-zinc-500/30" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10"
        style={{ background: "linear-gradient(to top, rgba(0,0,0,0.28), transparent)" }} />
    </div>
  );
}

function AttachmentPreview({ attachments }: { attachments: Attachment[] }) {
  const images = attachments.filter((a) => isImage(a.mime_type) && a.url);
  const files = attachments.filter((a) => !(isImage(a.mime_type) && a.url));
  const [cover, ...rest] = images;
  const thumbs = rest.slice(0, 3);
  const moreImages = rest.length - thumbs.length;
  const chip = "flex max-w-full items-center gap-1 rounded bg-zinc-800/80 px-1.5 py-0.5 text-[11px] text-zinc-400";

  return (
    <div className="mb-2 space-y-1.5">
      {cover && <CoverImage a={cover} />}
      {thumbs.length > 0 && (
        <div className="grid grid-cols-3 gap-1.5">
          {thumbs.map((t) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={t.id} src={t.url!} alt={t.name} draggable={false} loading="lazy"
              className="h-10 w-full rounded object-cover ring-1 ring-inset ring-zinc-500/30" />
          ))}
        </div>
      )}
      {(files.length > 0 || moreImages > 0) && (
        <div className="flex flex-wrap gap-1">
          {files.slice(0, 2).map((f) => (
            <span key={f.id} className={chip}><FileText className="h-3 w-3 shrink-0" /><span className="truncate">{f.name}</span></span>
          ))}
          {files.length > 2 && <span className={chip}>+{files.length - 2} files</span>}
          {moreImages > 0 && <span className={chip}>+{moreImages} images</span>}
        </div>
      )}
    </div>
  );
}
