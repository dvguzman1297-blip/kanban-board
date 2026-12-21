"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

type Ask = { title: string; body?: string; action?: string };

const ConfirmCtx = createContext<(ask: Ask) => Promise<boolean>>(async (ask) => window.confirm(ask.title));
/** `if (await confirm({ title: "Delete this card?" })) ...` */
export const useConfirm = () => useContext(ConfirmCtx);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [ask, setAsk] = useState<Ask | null>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const confirm = useCallback((next: Ask) => new Promise<boolean>((resolve) => {
    resolver.current?.(false);
    resolver.current = resolve;
    setAsk(next);
  }), []);
  const answer = (ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    setAsk(null);
  };
  useEffect(() => { if (ask && dialog.current && !dialog.current.open) dialog.current.showModal(); }, [ask]);

  return (
    <ConfirmCtx.Provider value={confirm}>
      {children}
      {ask && (
        // Events stop here so the Escape / outside-click handlers of whatever opened this don't also fire.
        <dialog ref={dialog} aria-labelledby="confirm-title"
          onCancel={(e) => { e.preventDefault(); answer(false); }}
          onKeyDown={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) answer(false); }}
          className="m-auto w-[min(92vw,24rem)] rounded-xl border border-zinc-800 bg-zinc-900 p-0 text-zinc-100 shadow-2xl backdrop:bg-black/60">
          <div className="p-5">
            <h2 id="confirm-title" className="break-words text-sm font-semibold">{ask.title}</h2>
            {ask.body && <p className="mt-1.5 text-[13px] text-zinc-400">{ask.body}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => answer(false)} className="fd-btn fd-btn-secondary">Cancel</button>
              <button type="button" onClick={() => answer(true)} className="fd-btn bg-rose-600 text-white hover:bg-rose-500">{ask.action ?? "Delete"}</button>
            </div>
          </div>
        </dialog>
      )}
    </ConfirmCtx.Provider>
  );
}
