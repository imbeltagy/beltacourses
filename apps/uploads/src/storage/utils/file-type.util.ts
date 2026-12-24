const EXTENSIONS = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "video/mp4": ".mp4",
} as const;

export type FileType = keyof typeof EXTENSIONS;

/** How many first bytes `detectFileType` needs. */
export const FILE_TYPE_BYTES = 12;

const PNG_SIGNATURE = Buffer.from("89504e470d0a1a0a", "hex");
const JPEG_SIGNATURE = Buffer.from("ffd8ff", "hex");

/** The first brand of an MP4. HEIC, QuickTime and audio files share its container. */
const MP4_BRAND = /^(iso[m2-9]|mp4[12v]|avc1|M4V|MSNV|dash|cmfc|mmp4|XAVC|F4V)/;

/** Reads the type from the first bytes: a name and a declared type can lie. */
export function detectFileType(head: Buffer): FileType | null {
  const text = (start: number, end: number) =>
    head.toString("latin1", start, end);

  if (head.subarray(0, 8).equals(PNG_SIGNATURE)) return "image/png";
  if (head.subarray(0, 3).equals(JPEG_SIGNATURE)) return "image/jpeg";
  if (/^GIF8[79]a$/.test(text(0, 6))) return "image/gif";
  if (text(0, 4) === "RIFF" && text(8, 12) === "WEBP") return "image/webp";
  if (text(4, 8) === "ftyp" && MP4_BRAND.test(text(8, 12))) return "video/mp4";
  return null;
}

export function extensionOf(type: FileType): string {
  return EXTENSIONS[type];
}
