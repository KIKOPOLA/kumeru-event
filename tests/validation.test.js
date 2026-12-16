import { describe, expect, it } from "vitest";
import {
  categorySchema,
  eventQuerySchema,
  eventSchema,
  loginSchema,
  parseForm,
  registerSchema,
  safeRedirect,
  slugify,
} from "@/utils/validation";
import { buildWhatsAppUrl } from "@/utils/whatsapp";

const validEventInput = {
  title: "Indonesia Tech Connect 2026",
  slug: "indonesia-tech-connect-2026",
  shortDescription: "Acara komunitas teknologi tahunan di Surabaya untuk developer dan mahasiswa.",
  description:
    "Acara komunitas teknologi untuk pelajar, mahasiswa, developer, dan praktisi yang membahas rekayasa perangkat lunak modern.",
  categoryId: "cat_tech",
  organizer: "Tech Community Indonesia",
  location: "Surabaya",
  startDate: "2026-12-20",
  startTime: "09:00",
  endDate: "2026-12-20",
  endTime: "15:00",
  type: "FREE",
  price: "0",
  registrationUrl: "https://example.org/register",
  status: "PUBLISHED",
};

describe("Validation & Security Schemas", () => {
  it("validates user registration and enforces password rules", () => {
    const ok = parseForm(registerSchema, {
      name: "Budi Santoso",
      email: "  BUDI@Example.com ",
      password: "Password123",
      confirmPassword: "Password123",
    });
    expect(ok.errors).toBeUndefined();
    expect(ok.data.email).toBe("budi@example.com");

    const mismatch = parseForm(registerSchema, {
      name: "Budi",
      email: "budi@example.com",
      password: "Password123",
      confirmPassword: "Password999",
    });
    expect(mismatch.errors?.confirmPassword).toBeDefined();

    const weak = parseForm(registerSchema, {
      name: "Budi",
      email: "budi@example.com",
      password: "short",
      confirmPassword: "short",
    });
    expect(weak.errors?.password).toBeDefined();
  });

  it("normalizes login email and rejects blank password", () => {
    const ok = parseForm(loginSchema, { email: "ADMIN@KUMERU.TEST", password: "Admin123!" });
    expect(ok.data.email).toBe("admin@kumeru.test");

    const bad = parseForm(loginSchema, { email: "not-an-email", password: "" });
    expect(bad.errors?.email).toBeDefined();
    expect(bad.errors?.password).toBeDefined();
  });

  it("enforces FREE price = 0 and PAID price > 0", () => {
    const freeRes = parseForm(eventSchema, { ...validEventInput, type: "FREE", price: "50000" });
    expect(freeRes.errors).toBeUndefined();
    expect(freeRes.data.price).toBe(0);

    const paidZero = parseForm(eventSchema, { ...validEventInput, type: "PAID", price: "0" });
    expect(paidZero.errors?.price).toMatch(/lebih dari Rp0/i);

    const paidNegative = parseForm(eventSchema, { ...validEventInput, type: "PAID", price: "-1000" });
    expect(paidNegative.errors?.price).toBeDefined();

    const paidValid = parseForm(eventSchema, { ...validEventInput, type: "PAID", price: "75.000" });
    expect(paidValid.errors).toBeUndefined();
    expect(paidValid.data.price).toBe(75000);
  });

  it("enforces end time strictly after start time and valid slug format", () => {
    const invertedDates = parseForm(eventSchema, {
      ...validEventInput,
      startDate: "2026-12-20",
      startTime: "15:00",
      endDate: "2026-12-20",
      endTime: "09:00",
    });
    expect(invertedDates.errors?.endTime).toBeDefined();

    const badSlug = parseForm(eventSchema, {
      ...validEventInput,
      slug: "Invalid Slug With Spaces!",
    });
    expect(badSlug.errors?.slug).toBeDefined();

    const autoSlug = parseForm(eventSchema, {
      ...validEventInput,
      title: "UI/UX Design Conference 2026!",
      slug: "",
    });
    expect(autoSlug.errors).toBeUndefined();
    expect(autoSlug.data.slug).toBe("ui-ux-design-conference-2026");
  });

  it("blocks javascript: and non-http registration URLs (XSS prevention)", () => {
    const xssUrl = parseForm(eventSchema, {
      ...validEventInput,
      registrationUrl: "javascript:alert(1)",
    });
    expect(xssUrl.errors?.registrationUrl).toBeDefined();
  });

  it("prevents open redirect attacks on login next parameter", () => {
    expect(safeRedirect("/events/indonesia-tech-connect-2026")).toBe(
      "/events/indonesia-tech-connect-2026"
    );
    expect(safeRedirect("https://evil.example.com")).toBe("/");
    expect(safeRedirect("//evil.example.com")).toBe("/");
    expect(safeRedirect("/\\evil.example.com")).toBe("/");
  });

  it("sanitizes invalid search/filter query parameters gracefully", () => {
    const parsed = eventQuerySchema.parse({
      q: "  Surabaya ",
      type: "INVALID_TYPE",
      sort: "INVALID_SORT",
      page: "-99",
    });
    expect(parsed.q).toBe("Surabaya");
    expect(parsed.type).toBeUndefined();
    expect(parsed.sort).toBe("newest");
    expect(parsed.page).toBe(1);
  });

  it("validates category names and slugify helper", () => {
    expect(slugify("Music & Entertainment")).toBe("music-entertainment");
    const shortCat = parseForm(categorySchema, { name: "A" });
    expect(shortCat.errors?.name).toBeDefined();
  });

  it("formats admin WhatsApp URLs cleanly from local or international numbers", () => {
    const localUrl = buildWhatsAppUrl("0812-3456-7890");
    expect(localUrl).toMatch(/^https:\/\/wa\.me\/6281234567890\?text=/);
    const decoded = decodeURIComponent(localUrl.split("?text=")[1]);
    expect(decoded).toContain("Halo Admin KUMERU!");
    expect(decoded).toContain("📌 *Nama Event:*");
    expect(decoded).toContain("📍 *Lokasi Event:*");

    expect(buildWhatsAppUrl("+62 813 9999 0000")).toMatch(
      /^https:\/\/wa\.me\/6281399990000\?text=/
    );
    expect(buildWhatsAppUrl("")).toMatch(/^https:\/\/wa\.me\/6281234567890\?text=/);
  });
});
