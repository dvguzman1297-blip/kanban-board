"use client";
import { useTransition } from "react";
import { Pin } from "lucide-react";
import { togglePin } from "@/app/actions";

export function PinButton({ id, pinned }: { id: string; pinned: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button onClick={() => start(() => togglePin(id, !pinned))} disabled={pending}
      title={pinned ? "Unpin from sidebar" : "Pin to sidebar"} aria-label={pinned ? "Unpin board" : "Pin board"}
      className="fd-icon-btn pointer-events-auto relative z-10 h-7 w-7 disabled:opacity-50">
      <Pin className={`h-4 w-4 ${pinned ? "fill-accent-300 text-accent-300" : ""}`} />
    </button>
  );
}
