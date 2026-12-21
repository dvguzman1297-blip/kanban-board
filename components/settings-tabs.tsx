"use client";
import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArchiveRestore, BadgeCheck, Bell, Camera, LayoutGrid, Loader2, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { useConfirm } from "@/components/confirm";
import { BoardTile } from "@/components/ui";
import { AVATAR_MAX_BYTES, AVATAR_TYPES, type ActionResult } from "@/lib/settings-schemas";
import {
  changePassword, removeAvatar, requestEmailChange, signOutEverywhere, updatePreferences, updateProfile, uploadAvatar,
} from "@/app/settings/actions";
import { archiveBoard, deleteBoard } from "@/app/actions";

export type SettingsProfile = {
  first_name: string; last_name: string; display_name: string; job_title: string; bio: string;
  avatar_url: string | null; default_board_id: string | null;
  notify_invites: boolean; notify_mentions: boolean; notify_assignments: boolean;
};
export type SettingsBoard = { id: string; name: string; is_archived: boolean; owned: boolean };

const TABS = [["profile", "Profile", UserRound], ["boards", "Boards", LayoutGrid], ["notifications", "Notifications", Bell], ["security", "Security", ShieldCheck]] as const;
type Tab = (typeof TABS)[number][0];
type Prefs = Pick<SettingsProfile, "default_board_id" | "notify_invites" | "notify_mentions" | "notify_assignments">;
type SavePref = (change: Partial<Prefs>) => void;

const card = "fd-panel p-5";
const heading = "text-sm font-semibold";

function Field({ label, id, error, hint, children }: { label: string; id: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-zinc-300">{label}</label>
      {children}
      {error ? <p role="alert" className="mt-1 text-xs text-rose-300">{error}</p> : hint && <p className="mt-1 text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}

function Notice({ result }: { result: ActionResult | null }) {
  if (!result) return null;
  return result.ok
    ? <p role="status" className="text-sm text-emerald-300">{result.message}</p>
    : <p role="alert" className="text-sm text-rose-300">{result.error}</p>;
}

export function SettingsTabs({ profile, email, verified, pendingEmail, boards }: {
  profile: SettingsProfile; email: string; verified: boolean; pendingEmail: string | null; boards: SettingsBoard[];
}) {
  // The tab lives in the URL (?tab=boards) so it can be linked to and survives a reload.
  const requested = useSearchParams().get("tab");
  const tab: Tab = TABS.find(([id]) => id === requested)?.[0] ?? "profile";
  const setTab = (next: Tab) => window.history.replaceState(null, "", `?tab=${next}`);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Held here so switching tabs doesn't revert what was just changed.
  const [prefs, setPrefs] = useState<Prefs>({
    default_board_id: profile.default_board_id,
    notify_invites: profile.notify_invites, notify_mentions: profile.notify_mentions, notify_assignments: profile.notify_assignments,
  });
  const [result, setResult] = useState<ActionResult | null>(null);
  const savePref: SavePref = async (change) => {
    const previous = prefs;
    setPrefs((p) => ({ ...p, ...change }));
    setResult(null);
    const res = await updatePreferences(change);
    if (!res.ok) setPrefs((p) => ({ ...p, ...Object.fromEntries(Object.keys(change).map((k) => [k, previous[k as keyof Prefs]])) }));
    setResult(res);
  };

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? TABS.length - 1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = TABS[(i + step) % TABS.length][0];
    setTab(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <div className="grid gap-5 md:grid-cols-[11rem_minmax(0,1fr)] md:gap-8">
      <div role="tablist" aria-label="Settings sections" className="flex gap-0.5 overflow-x-auto [scrollbar-width:none] md:flex-col">
        {TABS.map(([id, label, Icon], i) => (
          <button key={id} ref={(el) => { tabRefs.current[id] = el; }} role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls={`panel-${id}`}
            tabIndex={tab === id ? 0 : -1} onClick={() => { setTab(id); setResult(null); }} onKeyDown={(e) => onKey(e, i)}
            className={`flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2 text-[13px] transition-colors md:gap-2.5 md:px-2.5 ${
              tab === id ? "bg-zinc-800 font-medium text-zinc-100" : "text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-100"}`}>
            <Icon className="hidden h-4 w-4 sm:block" />{label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="min-w-0 space-y-4">
        {tab === "profile" && <ProfileTab profile={profile} email={email} />}
        {tab === "boards" && <BoardsTab boards={boards} defaultBoard={prefs.default_board_id} save={savePref} result={result} />}
        {tab === "notifications" && <NotificationsTab prefs={prefs} save={savePref} result={result} />}
        {tab === "security" && <SecurityTab email={email} verified={verified} pendingEmail={pendingEmail} />}
      </div>
    </div>
  );
}

/* ---------------------------------- Profile ---------------------------------- */

function ProfileTab({ profile, email }: { profile: SettingsProfile; email: string }) {
  const router = useRouter();
  const [form, setForm] = useState({
    first_name: profile.first_name, last_name: profile.last_name, display_name: profile.display_name,
    job_title: profile.job_title, bio: profile.bio,
  });
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const errs = result && !result.ok ? result.fieldErrors ?? {} : {};

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => { setResult(await updateProfile(form)); router.refresh(); });
  };

  return (
    <div className={`${card} space-y-5`}>
      <AvatarRow url={profile.avatar_url} name={form.display_name || form.first_name || email} />
      <form onSubmit={save} className="space-y-4 border-t border-zinc-800 pt-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" id="first_name" error={errs.first_name}>
            <input id="first_name" required maxLength={40} value={form.first_name} onChange={set("first_name")} className="fd-input" />
          </Field>
          <Field label="Last name" id="last_name" error={errs.last_name}>
            <input id="last_name" maxLength={40} value={form.last_name} onChange={set("last_name")} className="fd-input" />
          </Field>
          <Field label="Display name" id="display_name" error={errs.display_name} hint="Shown to teammates instead of your full name.">
            <input id="display_name" maxLength={40} value={form.display_name} onChange={set("display_name")} className="fd-input" />
          </Field>
          <Field label="Job title / role" id="job_title" error={errs.job_title}>
            <input id="job_title" maxLength={80} value={form.job_title} onChange={set("job_title")} className="fd-input" />
          </Field>
        </div>
        <Field label="Bio / notes" id="bio" error={errs.bio} hint={`${form.bio.length}/500`}>
          <textarea id="bio" rows={4} maxLength={500} value={form.bio} onChange={set("bio")}
            className="fd-input h-auto resize-y py-2" />
        </Field>
        <div className="flex items-center gap-3">
          <button disabled={pending} className="fd-btn fd-btn-primary">{pending && <Loader2 className="h-4 w-4 animate-spin" />}Save changes</button>
          <Notice result={result} />
        </div>
      </form>
    </div>
  );
}

function AvatarRow({ url, name }: { url: string | null; name: string }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(url);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  const initial = (name.trim()[0] ?? "?").toUpperCase();

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!AVATAR_TYPES[file.type]) return setResult({ ok: false, error: "Use a PNG, JPG, WebP or GIF image." });
    if (file.size > AVATAR_MAX_BYTES) return setResult({ ok: false, error: "Image must be 2 MB or smaller." });
    const fd = new FormData();
    fd.set("avatar", file);
    start(async () => {
      const res = await uploadAvatar(fd);
      setResult(res);
      if (res.ok && res.url) { setPreview(res.url); router.refresh(); }
    });
  };

  const remove = () => start(async () => {
    const res = await removeAvatar();
    setResult(res);
    if (res.ok) { setPreview(null); router.refresh(); }
  });

  return (
    <div className="flex flex-wrap items-center gap-4">
      {preview
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={preview} alt="Your avatar" className="h-16 w-16 rounded-full object-cover" />
        : <span aria-hidden className="flex h-16 w-16 items-center justify-center rounded-full bg-accent-600 text-xl font-semibold text-white">{initial}</span>}
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <input ref={fileRef} type="file" accept={Object.keys(AVATAR_TYPES).join(",")} onChange={onPick} className="sr-only" aria-label="Upload avatar" tabIndex={-1} />
          <button type="button" disabled={pending} onClick={() => fileRef.current?.click()} className="fd-btn fd-btn-secondary">
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}{preview ? "Change" : "Upload"}
          </button>
          {preview && <button type="button" disabled={pending} onClick={remove} className="fd-btn fd-btn-ghost"><Trash2 className="h-4 w-4" />Remove</button>}
        </div>
        <p className="text-xs text-zinc-500">PNG, JPG, WebP or GIF, up to 2 MB.</p>
        <Notice result={result} />
      </div>
    </div>
  );
}

/* ---------------------------------- Security ---------------------------------- */

function SecurityTab({ email, verified, pendingEmail }: { email: string; verified: boolean; pendingEmail: string | null }) {
  return (
    <>
      <EmailCard email={email} verified={verified} pendingEmail={pendingEmail} />
      <PasswordCard />
      <SessionsCard />
    </>
  );
}

function EmailCard({ email, verified, pendingEmail }: { email: string; verified: boolean; pendingEmail: string | null }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  const err = result && !result.ok ? result.fieldErrors?.email : undefined;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const res = await requestEmailChange({ email: value });
      setResult(res);
      if (res.ok) { setEditing(false); setValue(""); }
    });
  };

  return (
    <section className={`${card} space-y-3`}>
      <h2 className={heading}>Email address</h2>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm">{email}</span>
        {verified
          ? <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-300"><BadgeCheck className="h-3.5 w-3.5" />Verified</span>
          : <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs text-amber-300">Unverified</span>}
        {!editing && <button type="button" onClick={() => setEditing(true)} className="fd-btn fd-btn-secondary ml-auto">Change email</button>}
      </div>
      {pendingEmail && <p className="text-xs text-amber-300">Waiting for confirmation of {pendingEmail}. Check your inbox (you may need to confirm from both addresses).</p>}
      {editing && (
        <form onSubmit={submit} className="space-y-3">
          <Field label="New email address" id="new_email" error={err} hint="We'll send a confirmation link. Your email only changes once you confirm it.">
            <input id="new_email" type="email" required autoComplete="email" value={value} onChange={(e) => setValue(e.target.value)} className="fd-input" />
          </Field>
          <div className="flex gap-2">
            <button disabled={pending} className="fd-btn fd-btn-primary">{pending && <Loader2 className="h-4 w-4 animate-spin" />}Send confirmation</button>
            <button type="button" onClick={() => { setEditing(false); setResult(null); }} className="fd-btn fd-btn-ghost">Cancel</button>
          </div>
        </form>
      )}
      {!err && <Notice result={result} />}
    </section>
  );
}

// Three password boxes are noise until someone actually wants to change it.
function PasswordCard() {
  const empty = { current: "", next: "", confirm: "" };
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(empty);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const errs = result && !result.ok ? result.fieldErrors ?? {} : {};
  const close = () => { setEditing(false); setForm(empty); };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const res = await changePassword(form);
      setResult(res);
      if (res.ok) close();
    });
  };

  return (
    <section className={`${card} space-y-4`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className={heading}>Password</h2>
        {!editing && <button type="button" onClick={() => { setEditing(true); setResult(null); }} className="fd-btn fd-btn-secondary">Change password</button>}
      </div>
      {editing && (
        <form onSubmit={submit} className="space-y-4">
          <Field label="Current password" id="current" error={errs.current}>
            <input id="current" type="password" autoComplete="current-password" autoFocus required value={form.current} onChange={set("current")} className="fd-input" />
          </Field>
          <Field label="New password" id="next" error={errs.next} hint="At least 8 characters with upper- and lowercase letters and a number.">
            <input id="next" type="password" autoComplete="new-password" required value={form.next} onChange={set("next")} className="fd-input" />
          </Field>
          <Field label="Confirm new password" id="confirm" error={errs.confirm}>
            <input id="confirm" type="password" autoComplete="new-password" required value={form.confirm} onChange={set("confirm")} className="fd-input" />
          </Field>
          <div className="flex gap-2">
            <button disabled={pending} className="fd-btn fd-btn-primary">{pending && <Loader2 className="h-4 w-4 animate-spin" />}Update password</button>
            <button type="button" onClick={() => { close(); setResult(null); }} className="fd-btn fd-btn-ghost">Cancel</button>
          </div>
        </form>
      )}
      <Notice result={result && (result.ok || !result.fieldErrors) ? result : null} />
    </section>
  );
}

// Signing out of this browser is in the account menu; this is only the part that isn't.
function SessionsCard() {
  const [pending, start] = useTransition();
  const confirm = useConfirm();
  const [error, setError] = useState<string | null>(null);

  const signOutAll = async () => {
    if (!(await confirm({ title: "Sign out of every device?", body: "This includes the one you are using now.", action: "Sign out" }))) return;
    start(async () => {
      const res = await signOutEverywhere();
      if (!res.ok) return setError(res.error);
      location.href = "/auth/login";
    });
  };

  return (
    <section className={`${card} space-y-2`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className={heading}>Active sessions</h2>
          <p className="mt-0.5 text-xs text-zinc-500">Lost a device? Revoke every session, including this one.</p>
        </div>
        <button type="button" disabled={pending} onClick={signOutAll} className="fd-btn border border-rose-500/40 text-rose-300 hover:bg-rose-500/10">Sign out of all devices</button>
      </div>
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
    </section>
  );
}

/* ---------------------------------- Boards ---------------------------------- */

function BoardsTab({ boards, defaultBoard, save, result }: { boards: SettingsBoard[]; defaultBoard: string | null; save: SavePref; result: ActionResult | null }) {
  const confirm = useConfirm();
  const [pending, start] = useTransition();
  const archived = boards.filter((b) => b.is_archived);

  const remove = async (b: SettingsBoard) => {
    if (await confirm({ title: `Delete “${b.name}”?`, body: "This removes the board and all its cards. It cannot be undone." })) start(() => deleteBoard(b.id, true));
  };

  return (
    <>
      <section className={`${card} space-y-2`}>
        <Field label="Default board" id="default_board" hint="Opens after sign-in. Home in the sidebar always shows the overview.">
          <select id="default_board" value={defaultBoard ?? ""} className="fd-input" onChange={(e) => save({ default_board_id: e.target.value || null })}>
            <option value="">Home overview</option>
            {boards.filter((b) => !b.is_archived).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </Field>
        <Notice result={result} />
      </section>

      <section className={card}>
        <h2 className={heading}>Archived boards</h2>
        {archived.length === 0 ? (
          <p className="mt-1 text-xs text-zinc-500">Nothing archived. Archive a board from its ⋯ menu in the sidebar.</p>
        ) : (
          <ul className={`mt-2 divide-y divide-zinc-800 ${pending ? "opacity-60" : ""}`}>
            {archived.map((b) => (
              <li key={b.id} className="flex items-center gap-2.5 py-2">
                <BoardTile id={b.id} name={b.name} />
                <Link href={`/board/${b.id}`} className="min-w-0 flex-1 truncate text-[13px] hover:underline">{b.name}</Link>
                {b.owned ? (
                  <>
                    <button type="button" disabled={pending} onClick={() => start(() => archiveBoard(b.id, false, true))} className="fd-btn fd-btn-secondary">
                      <ArchiveRestore className="h-4 w-4" />Restore
                    </button>
                    <button type="button" disabled={pending} onClick={() => remove(b)} aria-label={`Delete ${b.name}`} title="Delete" className="fd-icon-btn hover:text-rose-400">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                ) : (
                  <span className="text-xs text-zinc-500">Shared with you</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

/* ---------------------------------- Notifications ---------------------------------- */

function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="text-[13px]">{label}</p>
        <p className="text-xs text-zinc-500">{hint}</p>
      </div>
      <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
        className={`relative h-5 w-9 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-400 ${checked ? "bg-accent-600" : "bg-zinc-700"}`}>
        <span className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white transition-transform ${checked ? "translate-x-4" : ""}`} />
      </button>
    </div>
  );
}

function NotificationsTab({ prefs, save, result }: { prefs: Prefs; save: SavePref; result: ActionResult | null }) {
  return (
    <section className={card}>
      <h2 className={heading}>Email me about</h2>
      <div className="divide-y divide-zinc-800">
        <Toggle label="Board invitations" hint="When you're invited to a board" checked={prefs.notify_invites} onChange={(v) => save({ notify_invites: v })} />
        <Toggle label="Mentions" hint="When someone mentions you in a comment" checked={prefs.notify_mentions} onChange={(v) => save({ notify_mentions: v })} />
        <Toggle label="Task assignments" hint="When a task is assigned to you" checked={prefs.notify_assignments} onChange={(v) => save({ notify_assignments: v })} />
      </div>
      <Notice result={result} />
    </section>
  );
}
