/*
 * The file type sent by a browser is only a
 * claim. Real files start with known bytes,
 * so the content is checked as well.
 */
export function detectFileType(
  file: Buffer
): string | null {
  const text = (start: number, end: number) =>
    file.toString("latin1", start, end);

  if (text(0, 5) === "%PDF-") {
    return "application/pdf";
  }

  if (text(0, 8) === "\x89PNG\r\n\x1a\n") {
    return "image/png";
  }

  if (text(0, 3) === "\xff\xd8\xff") {
    return "image/jpeg";
  }

  if (
    text(0, 4) === "RIFF" &&
    text(8, 12) === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}
