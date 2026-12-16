import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, Building2, Calendar, Clock, MapPin, Tag } from "lucide-react";
import { getOptionalUser } from "@/lib/auth";
import { isDatabaseUnavailable } from "@/lib/db";
import { isBookmarked } from "@/services/bookmark-service";
import { getPublicEventBySlug, listRelatedEvents } from "@/services/event-service";
import { EVENT_STATUS_LABEL, formatDateRange, formatPrice, formatTimeRange, getEventStatus } from "@/utils/event";
import { BookmarkButton } from "@/components/bookmark-button";
import { DbUnavailableNotice } from "@/components/db-notice";
import { EventCard } from "@/components/event-card";
import { RegistrationButton } from "@/components/registration-button";

const STATUS_STYLE = {
  UPCOMING: "bg-[#eef7f1] text-[#146c43] border-[#c4e3cf]",
  ONGOING: "bg-[#fff4ed] text-[#bd400e] border-[#f4cdb6]",
  ENDED: "bg-[#e4e9f1] text-[#524e5e] border-[#dbd7cc]",
};

export async function generateMetadata({ params }) {
  try {
    const { slug } = await params;
    const event = await getPublicEventBySlug(slug);
    if (!event) return { title: "Event Tidak Ditemukan" };
    return {
      title: event.title,
      description: event.shortDescription,
    };
  } catch (error) {
    if (isDatabaseUnavailable(error)) return { title: "Detail Event" };
    return { title: "Detail Event" };
  }
}

async function EventDetailContent({ paramsPromise }) {
  const { slug } = await paramsPromise;

  let event;
  let user = null;
  let bookmarked = false;
  let related = [];

  try {
    [event, user] = await Promise.all([
      getPublicEventBySlug(slug),
      getOptionalUser(),
    ]);
    if (!event) notFound();
    [bookmarked, related] = await Promise.all([
      user ? isBookmarked(user.id, event.id) : Promise.resolve(false),
      listRelatedEvents(event, 3),
    ]);
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      return <DbUnavailableNotice />;
    }
    throw error;
  }

  const status = getEventStatus(event);
  const isEnded = status === "ENDED";
  const isFree = event.type === "FREE" || !event.price;
  const priceLabel = formatPrice(event);
  const dateLabel = formatDateRange(event);
  const timeLabel = formatTimeRange(event);
  const paragraphs = event.description.split(/\n{2,}/).filter(Boolean);

  return (
    <div className="space-y-12">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl border border-[#cfd7e3] bg-[#120b20]">
            <Image
              src={event.poster}
              alt={`Poster ${event.title}`}
              fill
              loading="eager"
              fetchPriority="high"
              sizes="(max-width: 1024px) 100vw, 42vw"
              unoptimized={event.poster?.startsWith("/media/") || event.poster?.startsWith("data:")}
              className="object-cover"
            />
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/events?category=${encodeURIComponent(event.category.slug)}`}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#f4f1fe] px-2.5 py-1 text-xs font-semibold text-[#4d29cc] hover:bg-[#ebe5fd]"
            >
              <Tag className="h-3 w-3" aria-hidden="true" />
              {event.category.name}
            </Link>
            <span className={`rounded-md border px-2.5 py-1 text-xs font-medium ${STATUS_STYLE[status]}`}>
              {EVENT_STATUS_LABEL[status]}
            </span>
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#14111d] sm:text-3xl">
              {event.title}
            </h1>
            <p className="mt-2.5 text-base leading-relaxed text-[#524e5e]">
              {event.shortDescription}
            </p>
          </div>

          <div className="rounded-xl border border-[#d5dbe5] bg-white p-5 space-y-4">
            <div className="flex items-baseline justify-between border-b border-[#efede6] pb-4">
              <span className="text-sm text-[#524e5e]">Biaya Pendaftaran</span>
              <span
                className={`text-xl font-bold tabular ${
                  isFree ? "text-[#146c43]" : "text-[#14111d]"
                }`}
              >
                {formatPrice(event)}
              </span>
            </div>

            <dl className="grid grid-cols-1 gap-3.5 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#524e5e]" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-[#6d6978]">Tanggal</dt>
                  <dd className="font-medium text-[#14111d]">{formatDateRange(event)}</dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#524e5e]" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-[#6d6978]">Waktu</dt>
                  <dd className="font-medium text-[#14111d] tabular">{formatTimeRange(event)}</dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#524e5e]" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-[#6d6978]">Lokasi</dt>
                  <dd className="font-medium text-[#14111d]">{event.location}</dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#524e5e]" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-[#6d6978]">Penyelenggara</dt>
                  <dd className="font-medium text-[#14111d]">{event.organizer}</dd>
                </div>
              </div>
            </dl>

            <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
              {isEnded ? (
                <span className="inline-flex h-11 flex-1 items-center justify-center rounded-lg border border-[#cfd7e3] bg-[#e4e9f1] px-5 text-sm font-semibold text-[#4b5568]">
                  Event Sudah Berakhir (Ended)
                </span>
              ) : (
                <RegistrationButton
                  title={event.title}
                  organizer={event.organizer}
                  location={event.location}
                  dateLabel={dateLabel}
                  timeLabel={timeLabel}
                  priceLabel={priceLabel}
                  registrationUrl={event.registrationUrl}
                  eventSlug={event.slug}
                  isAuthenticated={Boolean(user)}
                />
              )}

              <BookmarkButton
                eventId={event.id}
                eventSlug={event.slug}
                initialBookmarked={bookmarked}
                isAuthenticated={Boolean(user)}
              />
            </div>

            <p className="text-xs text-[#6d6978]">
              KUMERU tidak memproses pembayaran tiket. Tautan pendaftaran akan membuka halaman resmi penyelenggara.
            </p>
          </div>

          <section aria-labelledby="deskripsi-heading" className="rounded-xl border border-[#d5dbe5] bg-white p-6">
            <h2 id="deskripsi-heading" className="text-lg font-bold text-[#14111d]">
              Tentang Event Ini
            </h2>
            <div className="mt-3 max-w-[68ch] space-y-3.5 text-sm leading-relaxed text-[#2c2838]">
              {paragraphs.map((paragraph, index) => (
                <p key={index} className="whitespace-pre-line">
                  {paragraph}
                </p>
              ))}
            </div>
          </section>
        </div>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="terkait-heading" className="border-t border-[#d5dbe5] pt-10">
          <h2 id="terkait-heading" className="text-xl font-bold tracking-tight text-[#14111d]">
            Event serupa di kategori {event.category.name}
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <EventCard key={item.id} event={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="aspect-[4/5] animate-pulse rounded-xl bg-[#dde3ec] lg:col-span-5" />
      <div className="space-y-4 lg:col-span-7">
        <div className="h-6 w-28 animate-pulse rounded bg-[#dde3ec]" />
        <div className="h-9 w-3/4 animate-pulse rounded bg-[#dde3ec]" />
        <div className="h-20 w-full animate-pulse rounded bg-[#dde3ec]" />
        <div className="h-56 w-full animate-pulse rounded-xl bg-[#dde3ec]" />
      </div>
    </div>
  );
}

async function DynamicMetadataMarker() {
  await connection();
  return null;
}

export default function EventDetailPage({ params }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Suspense fallback={null}>
        <DynamicMetadataMarker />
      </Suspense>
      <div className="mb-6">
        <Link
          href="/events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#524e5e] hover:text-[#14111d]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke daftar event
        </Link>
      </div>

      <Suspense fallback={<DetailSkeleton />}>
        <EventDetailContent paramsPromise={params} />
      </Suspense>
    </div>
  );
}
