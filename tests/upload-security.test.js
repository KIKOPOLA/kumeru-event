import { describe, expect, it } from "vitest";
import { detectImageType, toPosterDataUrl, validatePoster } from "@/services/upload-service";

describe("Poster Upload Security", () => {
  it("detects authentic JPEG, PNG, and WebP magic bytes and rejects spoofed files", () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const webp = Buffer.from("RIFF\x00\x00\x00\x00WEBPVP8 ", "binary");
    const htmlSpoofedAsJpg = Buffer.from("<script>alert('xss')</script>", "utf8");
    const exeSpoofed = Buffer.from("MZ\x90\x00\x03\x00", "binary");

    expect(detectImageType(jpeg)).toBe("jpg");
    expect(detectImageType(png)).toBe("png");
    expect(detectImageType(webp)).toBe("webp");
    expect(detectImageType(htmlSpoofedAsJpg)).toBeNull();
    expect(detectImageType(exeSpoofed)).toBeNull();
  });

  it("rejects files larger than 2 MB", () => {
    const oversized = { size: 2 * 1024 * 1024 + 1 };
    expect(() => validatePoster(oversized)).toThrow(/maksimal 2 MB/i);

    const empty = { size: 0 };
    expect(validatePoster(empty)).toBeNull();
  });

  it("encodes validated image bytes into a safe data URL for serverless storage", () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const url = toPosterDataUrl(png, "png");
    expect(url).toBe(`data:image/png;base64,${png.toString("base64")}`);
  });
});
