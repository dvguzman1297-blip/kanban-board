"use client";
import { useEffect, useId, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

/** Native modal dialog: focus stays inside, Escape closes it, and it stacks above whatever opened it. */
export function Modal({ title, onClose, className = "max-w-md", children }: {
  title: string; onClose: () => void; className?: string; children: React.ReactNode;
}) {
  // False on the server and during hydration: the portal needs document.
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => { if (mounted && ref.current && !ref.current.open) ref.current.showModal(); }, [mounted]);
  if (!mounted) return null;

  return createPortal(
    // Events stop here so the Escape / outside-click handlers of whatever opened this don't also fire.
    <dialog ref={ref} aria-labelledby={titleId}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onKeyDown={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onClose(); }}
      className={`m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 p-0 text-zinc-100 shadow-2xl backdrop:bg-black/60 ${className}`}>
      <div className="flex h-full max-h-[inherit] flex-col">
        <div className="flex shrink-0 items-center justify-between gap-3 px-5 pb-3 pt-4">
          <h2 id={titleId} className="min-w-0 truncate text-sm font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="fd-icon-btn h-7 w-7"><X className="h-4 w-4" /></button>
        </div>
        {children}
      </div>
    </dialog>,
    document.body,
  );
}
