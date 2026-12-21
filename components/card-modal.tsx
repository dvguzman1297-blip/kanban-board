"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Check, Clock, FileText, Paperclip, Trash2, X } from "lucide-react";
import type { Attachment, Card, Subtask } from "@/lib/types";
import type { CardComment } from "@/lib/types";
import { CardComments } from "@/components/card-comments";
import { CardActivity } from "@/components/card-activity";
import { MarkdownEditor } from "@/components/markdown-editor";
import { TagSelect } from "@/components/tag-select";
import { useTags } from "@/components/tags-context";
import { formatSize, isImage } from "@/lib/attachments";
import { COLOR_KEYS, PALETTE, type ColorKey } from "@/lib/colors";
import { useMembers } from "@/components/members-context";
import { useConfirm } from "@/components/confirm";
import { Avatar, PriorityIcon } from "@/components/ui";
import { memberName } from "@/lib/board-stats";

// Properties read as plain text until hovered or focused.
const prop = "h-8 w-full min-w-0 rounded-md border border-transparent bg-transparent px-2 text-[13px] text-zinc-100 outline-none transition-colors hover:border-zinc-800 hover:bg-zinc-950 focus:border-accent-500 focus:bg-zinc-950";
const select = `${prop} fd-select capitalize [&>option]:bg-zinc-900`;

function Row({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[5rem_minmax(0,1fr)] items-center gap-2">
      <label htmlFor={htmlFor} className="text-xs text-zinc-500">{label}</label>
      <div className="flex min-w-0 items-center gap-1.5">{children}</div>
    </div>
  );
}

export function CardModal({ card, columnName, columnColor, attachments, comments, currentUser, readOnly = false, onUpload, onRemoveAttachment, onSave, onSaveTags, onManageTags, onSaveTemplate, onDelete, onClose }: {
  card: Card; columnName: string; columnColor: ColorKey; attachments: Attachment[]; comments: CardComment[]; currentUser: { id: string; name: string }; readOnly?: boolean;
  onUpload: (cardId: string, files: File[]) => Promise<string[]>; onRemoveAttachment: (a: Attachment) => void;
  onSave: (patch: Partial<Card>) => void; onSaveTags: (ids: string[]) => void; onManageTags?: () => void; onSaveTemplate?: (name: string) => Promise<string | null>; onDelete: () => void; onClose: () => void;
}) {
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description ?? "");
  const [priority, setPriority] = useState<Card["priority"]>(card.priority);
  const [energy, setEnergy] = useState<Card["energy_level"]>(card.energy_level);
  const [due, setDue] = useState(card.due_date ?? "");
  const [start, setStart] = useState(card.start_date ?? "");
  const [startTime, setStartTime] = useState(card.start_time?.slice(0, 5) ?? ""); // "" = whole days
  const [dueTime, setDueTime] = useState(card.due_time?.slice(0, 5) ?? "");
  const [showTimes, setShowTimes] = useState(!!(card.start_time || card.due_time));
  const members = useMembers();
  const confirm = useConfirm();
  const [templateName, setTemplateName] = useState<string | null>(null); // non-null while naming a template
  const [templateMsg, setTemplateMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const saveTemplate = async () => {
    const name = templateName?.trim();
    if (!name || !onSaveTemplate) return;
    const err = await onSaveTemplate(name);
    setTemplateMsg(err ? { ok: false, text: err } : { ok: true, text: "Template saved." });
    setTemplateName(null);
  };
  const { byCard } = useTags();
  const initialTagIds = byCard[card.id] ?? [];
  const [tagIds, setTagIds] = useState<string[]>(initialTagIds);
  const [assignee, setAssignee] = useState(card.assignee_id ?? "");
  const [color, setColor] = useState<string | null>(card.color ?? null); // null = Auto (column colour)
  const [subtasks, setSubtasks] = useState<Subtask[]>(card.subtasks ?? []);
  const [newSub, setNewSub] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const imgs = attachments.filter((a) => isImage(a.mime_type) && a.url);
  const others = attachments.filter((a) => !(isImage(a.mime_type) && a.url));
  const assigned = members.find((m) => m.id === assignee);
  const subsDone = subtasks.filter((s) => s.done).length;

  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector("dialog[open]") && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  const addSub = () => {
    const t = newSub.trim();
    if (!t) return;
    setSubtasks((s) => [...s, { id: crypto.randomUUID(), title: t, done: false }]);
    setNewSub("");
  };

  const handleFiles = async (list: FileList | File[] | null) => {
    const files = Array.from(list ?? []);
    if (!files.length || readOnly) return;
    setUploading(true);
    setUploadErrors([]);
    try { setUploadErrors(await onUpload(card.id, files)); } finally { setUploading(false); }
  };

  const save = () => {
    if (!title.trim()) return;
    const subs = newSub.trim() ? [...subtasks, { id: crypto.randomUUID(), title: newSub.trim(), done: false }] : subtasks;
    onSave({
      title: title.trim(), description: description.trim() || null, priority,
      energy_level: energy, due_date: due || null, start_date: start || null,
      // The Timeline's Day view places bars by these; both empty = the card covers whole days.
      start_time: startTime || null, due_time: dueTime || null, subtasks: subs, color, assignee_id: assignee || null,
    });
    if (tagIds.length !== initialTagIds.length || tagIds.some((id) => !initialTagIds.includes(id))) onSaveTags(tagIds);
    onClose();
  };

  const remove = async () => {
    if (await confirm({ title: "Delete this card?", body: card.title })) { onDelete(); onClose(); }
  };
  const removeFile = async (a: Attachment) => {
    if (await confirm({ title: `Remove ${a.name}?`, action: "Remove" })) onRemoveAttachment(a);
  };

  const section = "min-w-0 border-0 p-0";

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 sm:items-center sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.16 }}
        role="dialog" aria-modal="true" aria-label={`Card: ${card.title}`}
        onPaste={(e) => { if (e.clipboardData.files.length) { e.preventDefault(); handleFiles(e.clipboardData.files); } }}
        onKeyDown={(e) => {
          // Ctrl/Cmd+Enter saves from the card's own fields, never from the comment box.
          if (!readOnly && (e.metaKey || e.ctrlKey) && e.key === "Enter" && (e.target as HTMLElement).closest("[data-card-field]")) { e.preventDefault(); save(); }
        }}
        onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setDragOver(true); } }}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOver(false); }}
        onDrop={(e) => { if (e.dataTransfer.files.length) { e.preventDefault(); handleFiles(e.dataTransfer.files); } setDragOver(false); }}
        className={`flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-xl border bg-zinc-900 shadow-2xl sm:max-h-[88dvh] sm:max-w-4xl sm:rounded-xl ${dragOver ? "border-accent-500" : "border-zinc-800"}`}>
        <div className="flex h-11 shrink-0 items-center gap-2 border-b border-zinc-800 pl-5 pr-2">
          <span aria-hidden className={`h-2 w-2 rounded-full ${PALETTE[columnColor].dot}`} />
          <span className="min-w-0 truncate text-[13px] text-zinc-400">{columnName}</span>
          {card.archived_at && <span className="rounded bg-zinc-800 px-1.5 text-xs text-zinc-300">Archived</span>}
          <button onClick={onClose} aria-label="Close" className="fd-icon-btn ml-auto"><X className="h-4 w-4" /></button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto md:grid md:grid-cols-[minmax(0,1fr)_18rem] md:grid-rows-[auto_1fr]">
          <fieldset disabled={readOnly} data-card-field className={`${section} space-y-3 px-5 pt-4 md:col-start-1 md:row-start-1`}>
            <input autoFocus={!readOnly} value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Title" placeholder="Card title"
              className="w-full bg-transparent text-lg font-semibold tracking-tight outline-none placeholder:text-zinc-500" />
            <MarkdownEditor value={description} onChange={setDescription} readOnly={readOnly} />
          </fieldset>

          <aside className="mt-4 border-y border-zinc-800 px-5 py-4 md:col-start-2 md:row-span-2 md:row-start-1 md:mt-0 md:border-y-0 md:border-l md:px-4">
            <fieldset disabled={readOnly} data-card-field className={`${section} space-y-1.5 md:sticky md:top-4`}>
              <Row label="Priority" htmlFor="card-priority">
                <PriorityIcon value={priority} />
                <select id="card-priority" value={priority} onChange={(e) => setPriority(e.target.value as Card["priority"])} className={select}>
                  {["low", "medium", "high", "urgent"].map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </Row>
              <Row label="Assignee" htmlFor="card-assignee">
                {assigned
                  ? <Avatar name={memberName(assigned)} url={assigned.avatar_url} seed={assigned.id} className="h-4 w-4 text-[8px]" />
                  : <span aria-hidden className="h-4 w-4 shrink-0 rounded-full border border-dashed border-zinc-600" />}
                <select id="card-assignee" value={assignee} onChange={(e) => setAssignee(e.target.value)} className={select}>
                  <option value="">Unassigned</option>
                  {members.map((m) => <option key={m.id} value={m.id}>{memberName(m)}</option>)}
                </select>
              </Row>
              <Row label="Energy" htmlFor="card-energy">
                <select id="card-energy" value={energy} onChange={(e) => setEnergy(e.target.value as Card["energy_level"])} className={select}>
                  {["low", "medium", "high"].map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </Row>
              <Row label="Start" htmlFor="card-start">
                <input id="card-start" type="date" value={start} max={due || undefined} onChange={(e) => setStart(e.target.value)} className={prop} />
              </Row>
              <Row label="Due" htmlFor="card-due">
                <input id="card-due" type="date" value={due} min={start || undefined} onChange={(e) => setDue(e.target.value)} className={prop} />
              </Row>
              {showTimes ? (
                <>
                  <Row label="Start time" htmlFor="card-start-time">
                    <input id="card-start-time" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className={prop} />
                  </Row>
                  <Row label="End time" htmlFor="card-end-time">
                    <input id="card-end-time" type="time" value={dueTime} onChange={(e) => setDueTime(e.target.value)} className={prop} />
                  </Row>
                </>
              ) : !readOnly && (
                <button type="button" onClick={() => setShowTimes(true)} className="fd-btn fd-btn-ghost h-7 text-xs text-zinc-500"><Clock className="h-3.5 w-3.5" />Add start and end time</button>
              )}

              <div className="pt-3">
                <p className="mb-1.5 text-xs text-zinc-500">Tags</p>
                <TagSelect value={tagIds} onChange={setTagIds} onManage={readOnly ? undefined : onManageTags} />
              </div>

              <div className="pt-3">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs text-zinc-500">Colour</p>
                  <button type="button" onClick={() => setColor(null)} aria-pressed={color === null} title="Auto: follows the column"
                    className={`flex h-5 items-center rounded-full border px-2 text-[11px] ${color === null ? "border-accent-500 text-zinc-100" : "border-zinc-800 text-zinc-500 hover:text-zinc-300"}`}>Auto</button>
                </div>
                <div className="flex items-center justify-between px-0.5">
                  {COLOR_KEYS.map((k) => (
                    <button key={k} type="button" onClick={() => setColor(k)} title={PALETTE[k].label} aria-label={PALETTE[k].label} aria-pressed={color === k}
                      className={`flex h-[18px] w-[18px] items-center justify-center rounded-full ${PALETTE[k].dot} ${color === k ? "ring-2 ring-zinc-100 ring-offset-2 ring-offset-zinc-900" : "opacity-80 hover:opacity-100"}`}>
                      {color === k && <Check className="h-3 w-3 text-white" />}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[11px] leading-snug text-zinc-500">A chosen colour adds an edge to the card. Auto leaves it clean.</p>
              </div>
            </fieldset>
          </aside>

          <div className="space-y-6 px-5 pb-5 pt-5 md:col-start-1 md:row-start-2">
            <fieldset disabled={readOnly} data-card-field className={section}>
              <div className="mb-2 flex items-center gap-3">
                <h3 className="fd-section-title">Subtasks</h3>
                {subtasks.length > 0 && (
                  <>
                    <span className="text-xs tabular-nums text-zinc-500">{subsDone}/{subtasks.length}</span>
                    <span aria-hidden className="h-1 w-24 overflow-hidden rounded-full bg-zinc-800"><span className="block h-full bg-emerald-500 transition-all" style={{ width: `${(subsDone / subtasks.length) * 100}%` }} /></span>
                  </>
                )}
              </div>
              <ul>
                {subtasks.map((s) => (
                  <li key={s.id} className="group/sub flex items-center gap-2.5 rounded-md px-1 py-1 text-[13px] hover:bg-zinc-800/50">
                    <input type="checkbox" checked={s.done} aria-label={s.title}
                      onChange={() => setSubtasks((all) => all.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)))}
                      className="h-3.5 w-3.5 shrink-0 accent-accent-500" />
                    <span className={`min-w-0 flex-1 break-words [overflow-wrap:anywhere] ${s.done ? "text-zinc-500 line-through" : ""}`}>{s.title}</span>
                    <button type="button" onClick={() => setSubtasks((all) => all.filter((x) => x.id !== s.id))} aria-label="Remove subtask"
                      className="text-zinc-500 hover:text-rose-400 md:opacity-0 md:focus-visible:opacity-100 md:group-hover/sub:opacity-100"><X className="h-3.5 w-3.5" /></button>
                  </li>
                ))}
              </ul>
              {!readOnly && (
                <input value={newSub} onChange={(e) => setNewSub(e.target.value)} placeholder="+ Add subtask, then Enter" aria-label="New subtask"
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.ctrlKey && !e.metaKey) { e.preventDefault(); addSub(); } }}
                  className="mt-1 h-8 w-full rounded-md border border-transparent bg-transparent px-1 text-[13px] outline-none placeholder:text-zinc-500 focus:border-zinc-800 focus:bg-zinc-950 focus:px-2" />
              )}
            </fieldset>

            <fieldset disabled={readOnly} className={section}>
              <div className="mb-2 flex items-center justify-between gap-3">
                <h3 className="fd-section-title">Attachments</h3>
                {!readOnly && (
                  <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} title="Up to 10 MB each. You can also drop or paste files."
                    className="fd-btn fd-btn-ghost h-7 text-xs"><Paperclip className="h-3.5 w-3.5" />{uploading ? "Uploading…" : "Attach"}</button>
                )}
                <input ref={fileRef} type="file" multiple hidden onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }} />
              </div>
              {imgs.length > 0 && (
                <div className="mb-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {imgs.map((a) => (
                    <div key={a.id} className="group relative">
                      <a href={a.url!} target="_blank" rel="noreferrer" title={a.name}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={a.url!} alt={a.name} className="aspect-square w-full rounded-md border border-zinc-800 object-cover" />
                      </a>
                      {!readOnly && (
                        <button type="button" aria-label="Remove attachment" title="Remove" onClick={() => removeFile(a)}
                          className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white md:opacity-0 md:focus-visible:opacity-100 md:group-hover:opacity-100">
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {others.length > 0 && (
                <ul className="space-y-1">
                  {others.map((a) => (
                    <li key={a.id} className="flex items-center gap-2 rounded-md border border-zinc-800 px-2.5 py-1.5 text-[13px]">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                      <a href={a.url ?? undefined} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate hover:underline">{a.name}</a>
                      <span className="shrink-0 text-xs text-zinc-500">{formatSize(a.size)}</span>
                      {!readOnly && <button type="button" aria-label="Remove attachment" onClick={() => removeFile(a)} className="text-zinc-500 hover:text-rose-400"><X className="h-3.5 w-3.5" /></button>}
                    </li>
                  ))}
                </ul>
              )}
              {attachments.length === 0 && <p className="text-xs text-zinc-500">{readOnly ? "No attachments." : "Drop or paste files here."}</p>}
              {uploadErrors.map((m, i) => <p key={i} role="alert" className="mt-1 text-xs text-rose-400">{m}</p>)}
            </fieldset>

            <CardComments cardId={card.id} initialComments={comments} currentUser={currentUser} />
            <CardActivity cardId={card.id} />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1 border-t border-zinc-800 px-3 py-2.5">
          {templateName !== null ? (
            <form onSubmit={(e) => { e.preventDefault(); saveTemplate(); }} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); setTemplateName(null); } }}
              className="flex min-w-0 flex-1 items-center gap-1">
              <input autoFocus value={templateName} maxLength={60} onChange={(e) => setTemplateName(e.target.value)} aria-label="Template name" placeholder="Template name"
                className="fd-input h-8 min-w-0 max-w-56" />
              <button disabled={!templateName.trim()} className="fd-btn fd-btn-secondary">Save template</button>
              <button type="button" onClick={() => setTemplateName(null)} aria-label="Cancel template" className="fd-icon-btn"><X className="h-4 w-4" /></button>
            </form>
          ) : (
            <>
              {!readOnly && <button type="button" onClick={remove} aria-label="Delete card" className="fd-btn fd-btn-ghost hover:text-rose-400"><Trash2 className="h-4 w-4" /><span className="hidden sm:inline">Delete</span></button>}
              {onSaveTemplate && <button type="button" onClick={() => { setTemplateMsg(null); setTemplateName(card.title.slice(0, 60)); }} title="Saves the card as last saved"
                className="fd-btn fd-btn-ghost">Save as template</button>}
              {templateMsg && <span role={templateMsg.ok ? "status" : "alert"} className={`truncate text-xs ${templateMsg.ok ? "text-emerald-300" : "text-rose-400"}`}>{templateMsg.text}</span>}
              <div className="ml-auto flex items-center gap-1.5">
                {readOnly ? <button onClick={onClose} className="fd-btn fd-btn-secondary">Close</button> : (
                  <>
                    <button onClick={onClose} className="fd-btn fd-btn-ghost">Cancel</button>
                    <button onClick={save} disabled={!title.trim()} title="Ctrl/⌘ + Enter" className="fd-btn fd-btn-primary px-4">Save</button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
