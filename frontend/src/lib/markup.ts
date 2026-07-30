/**
 * Markup tối giản cho các ô nhập tự do (giải mã, ngữ cảnh thay thế):
 * người dùng tự bọc `**...**` quanh phần muốn in đậm. Cố ý *không* tự động
 * dò từ mục tiêu, vì khi sang ngữ cảnh khác từ đó thường bị biến đổi
 * (chia thời, số nhiều, đổi họ từ…) nên dò tự động hay đánh dấu sai chỗ.
 */

export interface Segment {
  text: string;
  bold: boolean;
}

/** Cặp `**` mở/đóng gần nhau nhất; `**` lẻ ở cuối được giữ nguyên như chữ. */
const BOLD_PATTERN = /\*\*([\s\S]+?)\*\*/g;

export function parseSegments(text: string): Segment[] {
  const segments: Segment[] = [];
  let cursor = 0;

  for (const match of text.matchAll(BOLD_PATTERN)) {
    const at = match.index;
    if (at > cursor) segments.push({ text: text.slice(cursor, at), bold: false });
    segments.push({ text: match[1], bold: true });
    cursor = at + match[0].length;
  }

  if (cursor < text.length) segments.push({ text: text.slice(cursor), bold: false });
  return segments;
}

/** Bỏ dấu `**` để đem đi so khớp khi tìm kiếm. */
export function stripMarkers(text: string): string {
  return parseSegments(text)
    .map((segment) => segment.text)
    .join('');
}

/** Có ít nhất một cặp `**...**` hoàn chỉnh hay không. */
export function hasBoldMarkup(text: string): boolean {
  return parseSegments(text).some((segment) => segment.bold);
}
