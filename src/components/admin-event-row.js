"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteEventAction, toggleEventStatusAction } from "@/actions/event-actions";
import { formatPrice, formatShortDate } from "@/utils/event";
import { ConfirmDialog } from "@/components/confirm-dialog";

export function AdminEventRow({ event }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleToggleStatus() {
    const nextStatus = event.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    startTransition(async () => {
      const res = await toggleEventStatusAction(event.id, nextStatus);
      if (res?.error) toast.error(res.error);
      else toast.success(res.success);
    });
  }

  function handleDelete() {
    startTransition(async () => {
      const res = await deleteEventAction(event.id);
      setConfirmOpen(false);
      if (res?.error) toast.error(res.error);
      else toast.success(res.success);
    });
  }

  return (
    <tr className="transition-colors hover:bg-[#eef1f6]">
      <td className="px-4 py-3.5">
        <div className="flex items-center gap-3">
          <Image
            src={event.poster}
            alt=""
            width={40}
            height={48}
            unoptimized={event.poster?.startsWith("/media/") || event.poster?.startsWith("data:")}
            className="h-12 w-10 shrink-0 rounded-md border border-[#d5dbe5] bg-[#120b20] object-cover"
          />
          <div className="min-w-0">
            <p className="truncate font-semibold text-[#14111d]">{event.title}</p>
            <p className="truncate font-mono text-xs text-[#6d6978]">/{event.slug}</p>
          </div>
        </div>
      </td>
      <td className="px-4 py-3.5 text-sm text-[#524e5e]">{event.category?.name}</td>
      <td className="px-4 py-3.5 text-sm text-[#524e5e] tabular">{formatShortDate(event.startAt)}</td>
      <td className="px-4 py-3.5 text-sm font-medium text-[#14111d] tabular">{formatPrice(event)}</td>
      <td className="px-4 py-3.5">
        <button
          type="button"
          disabled={isPending}
          onClick={handleToggleStatus}
          title="Klik untuk mengubah status Draft / Published"
          className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-semibold disabled:opacity-50 ${
            event.status === "PUBLISHED"
              ? "border-[#c4e3cf] bg-[#eef7f1] text-[#146c43] hover:bg-[#dff0e5]"
              : "border-[#dbd7cc] bg-[#e4e9f1] text-[#524e5e] hover:bg-[#e5e2d9]"
          }`}
        >
          {event.status}
        </button>
      </td>
      <td className="px-4 py-3.5 text-sm text-[#524e5e] tabular">{event._count?.bookmarks ?? 0}</td>
      <td className="px-4 py-3.5">
        <div className="flex items-center justify-end gap-1.5">
          <Link
            href={`/admin/events/${event.id}/edit`}
            title="Edit event"
            className="btn-press inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#d5dbe5] bg-white text-[#14111d] transition-colors hover:border-[#9e9788] hover:bg-[#e4e9f1]"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            title="Hapus event"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#d5dbe5] bg-white text-[#c62828] hover:border-[#efc2c2] hover:bg-[#fff2f2]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <ConfirmDialog
          open={confirmOpen}
          loading={isPending}
          title="Hapus Event?"
          description={`"${event.title}" beserta seluruh bookmark pengguna yang terkait akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.`}
          confirmLabel="Ya, Hapus Event"
          onConfirm={handleDelete}
          onCancel={() => setConfirmOpen(false)}
        />
      </td>
    </tr>
  );
}
