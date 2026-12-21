"use client";
import { useState } from "react";
import { UserPlus } from "lucide-react";
import { MembersSection } from "@/components/board-members-panel";
import { Modal } from "@/components/modal";

export function InviteMembersButton({ boardId, boardName }: { boardId: string; boardName: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} title="Invite members" aria-label="Invite members" className="fd-icon-btn relative z-20 h-7 w-7">
        <UserPlus className="h-4 w-4" />
      </button>
      {open && (
        <Modal title={`Members of ${boardName}`} onClose={() => setOpen(false)}>
          <div className="min-h-0 overflow-y-auto px-5 pb-5"><MembersSection boardId={boardId} /></div>
        </Modal>
      )}
    </>
  );
}
