import Image from "next/image";
import Link from "next/link";
import { Calendar, MapPin } from "lucide-react";
import { EVENT_STATUS_LABEL, dateBadge, formatPrice, formatShortDate, formatTime, getEventStatus } from "@/utils/event";

const STATUS_STYLE = {
  UPCOMING: "bg-[#eef7f1] text-[#146c43] border-[#c4e3cf]",
  ONGOING: "bg-[#fff4ed] text-[#bd400e] border-[#f4cdb6]",
  ENDED: "bg-[#e4e9f1] text-[#524e5e] border-[#dbd7cc]",
};

export function EventCard({ event, eager = false }) {
  const status = getEventStatus(event);
  const badge = dateBadge(event.startAt);
  const isFree = event.type === "FREE" || !event.price;

  return (
    <article className="event-card-shell group flex h-full flex-col">
      <div className="event-card-surface flex flex-1 flex-col overflow-hidden rounded-xl border border-[#cfd7e3] bg-white">
        <Link href={`/events/${event.slug}`} className="relative block aspect-[4/5] w-full overflow-hidden bg-[#120b20]">
          <Image
            src={event.poster}
            alt={`Poster ${event.title}`}
            fill
            loading={eager ? "eager" : "lazy"}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            unoptimized={event.poster?.startsWith("/media/") || event.poster?.startsWith("data:")}
            className="object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.025]"
          />
          <div className="absolute left-3 top-3 flex flex-col items-center rounded-lg border border-[#d5dbe5] bg-white px-2.5 py-1.5 text-center leading-none">
            <span className="text-base font-bold text-[#14111d] tabular">{badge.day}</span>
            <span className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#524e5e]">
              {badge.month}
            </span>
          </div>
          <span
            className={`absolute right-3 top-3 rounded-md border px-2 py-1 text-xs font-medium ${STATUS_STYLE[status]}`}
          >
            {EVENT_STATUS_LABEL[status]}
          </span>
        </Link>

        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#4d29cc]">{event.category?.name}</span>
            <span
              className={`rounded-md px-2 py-0.5 font-semibold tabular ${
                isFree ? "bg-[#eef7f1] text-[#146c43]" : "bg-[#e4e9f1] text-[#14111d]"
              }`}
            >
              {formatPrice(event)}
            </span>
          </div>

          <h3 className="mt-2 line-clamp-2 text-base font-bold leading-snug text-[#14111d] transition-colors group-hover:text-[#d94e16]">
            <Link href={`/events/${event.slug}`}>{event.title}</Link>
          </h3>

          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#524e5e]">
            {event.shortDescription}
          </p>

          <div className="mt-auto space-y-1.5 border-t border-[#efede6] pt-3 text-xs text-[#524e5e]">
            <div className="flex items-center gap-1.5 tabular">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-[#524e5e]" aria-hidden="true" />
              <span>
                {formatShortDate(event.startAt)} · {formatTime(event.startAt)} WIB
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#524e5e]" aria-hidden="true" />
                <span className="truncate">{event.location}</span>
              </span>
              <span className="shrink-0 truncate text-[11px] text-[#6d6978]">{event.organizer}</span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
