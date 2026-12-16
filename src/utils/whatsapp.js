const DEFAULT_ADMIN_WHATSAPP = "6281234567890";
const DEFAULT_MESSAGE = [
  "Halo Admin KUMERU! 👋",
  "",
  "Saya merupakan penyelenggara event yang ingin mengajukan publikasi atau berkonsultasi mengenai event yang akan diselenggarakan melalui platform KUMERU.",
  "",
  "Berikut informasi event saya:",
  "",
  "📌 *Nama Event:*",
  "💰 *Harga Tiket:*",
  "📅 *Waktu Pelaksanaan:*",
  "📍 *Lokasi Event:*",
  "",
  "Mohon informasi lebih lanjut mengenai prosedur dan persyaratan publikasi event di KUMERU.",
  "",
  "Terima kasih! 🙏",
].join("\n");

export function buildWhatsAppUrl(rawPhone = process.env.NEXT_PUBLIC_ADMIN_WHATSAPP) {
  const digits = String(rawPhone || "").replace(/\D/g, "");
  const normalized = digits
    ? digits.startsWith("0")
      ? `62${digits.slice(1)}`
      : digits
    : DEFAULT_ADMIN_WHATSAPP;

  return `https://wa.me/${normalized}?text=${encodeURIComponent(DEFAULT_MESSAGE)}`;
}
