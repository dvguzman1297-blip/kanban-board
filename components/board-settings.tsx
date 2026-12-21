"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Archive, ArchiveRestore, Trash2 } from "lucide-react";
import { setBoardAutoArchive } from "@/app/board-settings-actions";
import { archiveBoard, deleteBoard } from "@/app/actions";
import { MembersSection } from "@/components/board-members-panel";
import { TagsPanel, type TagsPanelProps } from "@/components/tag-manager";
import { useConfirm } from "@/components/confirm";
import { Modal } from "@/components/modal";

export type BoardTab = "general" | "members" | "tags";
export const isBoardTab = (v: unknown): v is BoardTab => v === "general" || v === "members" || v === "tags";

type Board = { id: string; name: string; auto_archive_days?: number | null; is_archived?: boolean };

/** Everything about one board, in one place. Tabs appear only for what this person may change. */
export function BoardSettings({ board, tab, onTab, onClose, onRename, canAdmin, isOwner, tags }: {
  board: Board; tab: BoardTab; onTab: (t: BoardTab) => void; onClose: () => void; onRename: (name: string) => void;
  canAdmin: boolean; isOwner: boolean; tags: TagsPanelProps;
}) {
  const tabs: [BoardTab, string][] = [
    ...(canAdmin ? [["general", "General"] as [BoardTab, string]] : []),
    ...(isOwner ? [["members", "Members"] as [BoardTab, string]] : []),
    ["tags", "Tags"],
  ];
  const current = tabs.some(([id]) => id === tab) ? tab : tabs[0][0];
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length][0];
    onTab(next);
    refs.current[next]?.focus();
  };

  return (
    // Fixed height so switching tabs doesn't make the dialog jump.
    <Modal title={`${board.name} settings`} onClose={onClose} className="h-[34rem] max-w-lg">
      <div role="tablist" aria-label="Board settings sections" className="flex shrink-0 gap-0.5 border-b border-zinc-800 px-3">
        {tabs.map(([id, label], i) => (
          <button key={id} ref={(el) => { refs.current[id] = el; }} type="button" role="tab" id={`board-tab-${id}`}
            aria-selected={current === id} aria-controls={`board-panel-${id}`} tabIndex={current === id ? 0 : -1}
            onClick={() => onTab(id)} onKeyDown={(e) => onKey(e, i)}
            className={`-mb-px border-b-2 px-2.5 pb-2 text-[13px] font-medium transition-colors ${
              current === id ? "border-accent-400 text-zinc-100" : "border-transparent text-zinc-500 hover:text-zinc-200"}`}>
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`board-panel-${current}`} aria-labelledby={`board-tab-${current}`} className="min-h-0 flex-1 overflow-y-auto p-5">
        {current === "general" && <General board={board} onRename={onRename} isOwner={isOwner} />}
        {current === "members" && <MembersSection boardId={board.id} />}
        {current === "tags" && <TagsPanel {...tags} />}
      </div>
    </Modal>
  );
}

const AUTO_ARCHIVE: [string, string][] = [["", "Never"], ["7", "After 7 days"], ["30", "After 30 days"]];

function General({ board, onRename, isOwner }: { board: Board; onRename: (name: string) => void; isOwner: boolean }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [name, setName] = useState(board.name);
  const days = board.auto_archive_days ?? null;
  // Keep a value that is not one of the presets (set elsewhere) selectable.
  const [value, setValue] = useState(days === null ? "" : String(days));
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const known = AUTO_ARCHIVE.some(([v]) => v === value);
  const changed = !!name.trim() && name.trim() !== board.name;

  const changeAutoArchive = (next: string) => {
    const previous = value;
    setValue(next);
    setMessage(null);
    start(async () => {
      const res = await setBoardAutoArchive(board.id, next ? Number(next) : null);
      if (!res.ok) { setValue(previous); return setMessage({ ok: false, text: res.error }); }
      setMessage({ ok: true, text: res.archived ? `Archived ${res.archived} card${res.archived === 1 ? "" : "s"}.` : "Saved." });
      router.refresh();
    });
  };
  const remove = async () => {
    if (await confirm({ title: `Delete “${board.name}”?`, body: "This removes the board and all its cards. It cannot be undone." })) {
      start(() => deleteBoard(board.id));
    }
  };

  return (
    <div className="space-y-5">
      <form onSubmit={(e) => { e.preventDefault(); if (changed) onRename(name.trim()); }}>
        <label htmlFor="board-name" className="mb-1.5 block text-xs font-medium text-zinc-300">Board name</label>
        <div className="flex gap-2">
          <input id="board-name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} className="fd-input" />
          <button disabled={!changed} className="fd-btn fd-btn-primary h-9">Save</button>
        </div>
      </form>

      <div>
        <label htmlFor="auto-archive" className="mb-1.5 block text-xs font-medium text-zinc-300">Auto-archive completed cards</label>
        <select id="auto-archive" value={value} disabled={pending} onChange={(e) => changeAutoArchive(e.target.value)} className="fd-input">
          {!known && <option value={value}>After {value} days</option>}
          {AUTO_ARCHIVE.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
        </select>
        <p className="mt-1.5 text-xs text-zinc-500">Cards that have been in Done longer than this are archived when the board is opened.</p>
        {message && <p role={message.ok ? "status" : "alert"} className={`mt-1.5 text-xs ${message.ok ? "text-emerald-300" : "text-rose-400"}`}>{message.text}</p>}
      </div>

      {isOwner && (
        <div className="divide-y divide-zinc-800 rounded-lg border border-zinc-800">
          <div className="flex items-center justify-between gap-3 p-3">
            <p className="text-xs text-zinc-500">
              <span className="block text-[13px] font-medium text-zinc-200">{board.is_archived ? "Restore board" : "Archive board"}</span>
              {board.is_archived ? "Put it back in the sidebar." : "Hide it from the sidebar. You can restore it later."}
            </p>
            <button type="button" disabled={pending} onClick={() => start(() => archiveBoard(board.id, !board.is_archived))} className="fd-btn fd-btn-secondary">
              {board.is_archived ? <><ArchiveRestore className="h-4 w-4" />Restore</> : <><Archive className="h-4 w-4" />Archive</>}
            </button>
          </div>
          <div className="flex items-center justify-between gap-3 p-3">
            <p className="text-xs text-zinc-500">
              <span className="block text-[13px] font-medium text-zinc-200">Delete board</span>
              Removes all its cards for good.
            </p>
            <button type="button" disabled={pending} onClick={remove} className="fd-btn border border-rose-500/40 text-rose-300 hover:bg-rose-500/10">
              <Trash2 className="h-4 w-4" />Delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
