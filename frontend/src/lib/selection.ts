export interface TextRange {
  start: number;
  end: number;
}

const WORD_CHAR = /[\p{L}\p{N}'’\-]/u;

function isWordChar(char: string | undefined): boolean {
  return char !== undefined && WORD_CHAR.test(char);
}

/** Mở rộng một vị trí con trỏ ra thành nguyên từ chứa nó. */
export function wordRangeAt(text: string, index: number): TextRange | null {
  let start = Math.max(0, Math.min(index, text.length));
  let end = start;
  while (start > 0 && isWordChar(text[start - 1])) start -= 1;
  while (end < text.length && isWordChar(text[end])) end += 1;
  return end > start ? { start, end } : null;
}

/**
 * Đổi (node, offset) của DOM Selection thành offset ký tự tính từ đầu
 * `container`, bằng cách cộng dồn độ dài các text node đứng trước.
 */
function characterOffsetOf(container: HTMLElement, node: Node, offset: number): number | null {
  if (node === container) {
    // Selection trỏ vào chính container: offset khi đó đếm theo child node.
    let total = 0;
    for (let i = 0; i < offset && i < container.childNodes.length; i += 1) {
      total += container.childNodes[i].textContent?.length ?? 0;
    }
    return total;
  }

  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  let total = 0;
  let current = walker.nextNode();
  while (current) {
    if (current === node) return total + offset;
    total += current.textContent?.length ?? 0;
    current = walker.nextNode();
  }
  return null;
}

/**
 * Lấy vùng người dùng vừa bôi đậm bên trong `container`, quy về offset ký tự
 * của chuỗi `text`. Nếu chỉ click (selection rỗng) thì tự mở rộng ra cả từ.
 * Trả về null nếu selection nằm ngoài container hoặc không có gì hợp lệ.
 */
export function getSelectedRange(container: HTMLElement, text: string): TextRange | null {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return null;

  const range = selection.getRangeAt(0);
  if (!container.contains(range.commonAncestorContainer)) return null;

  const rawStart = characterOffsetOf(container, range.startContainer, range.startOffset);
  const rawEnd = characterOffsetOf(container, range.endContainer, range.endOffset);
  if (rawStart === null || rawEnd === null) return null;

  let start = Math.min(rawStart, rawEnd);
  let end = Math.max(rawStart, rawEnd);

  if (start === end) return wordRangeAt(text, start);

  // Bỏ khoảng trắng thừa ở hai đầu vùng chọn.
  while (start < end && /\s/.test(text[start] ?? '')) start += 1;
  while (end > start && /\s/.test(text[end - 1] ?? '')) end -= 1;

  return end > start ? { start, end } : null;
}

export function isValidRange(text: string, start: number, end: number): boolean {
  return (
    Number.isInteger(start) &&
    Number.isInteger(end) &&
    start >= 0 &&
    end > start &&
    end <= text.length
  );
}

/**
 * Sắp xếp các vùng theo vị trí, bỏ vùng không hợp lệ và gộp những vùng
 * chồng/dính nhau — để danh sách vùng bôi đậm luôn ở dạng chuẩn, dựng lại
 * tiêu đề tự động thế nào cũng ra cùng một kết quả.
 */
export function normalizeRanges(text: string, ranges: TextRange[]): TextRange[] {
  const valid = ranges
    .filter((range) => isValidRange(text, range.start, range.end))
    .sort((a, b) => a.start - b.start || a.end - b.end);

  const merged: TextRange[] = [];
  for (const range of valid) {
    const last = merged[merged.length - 1];
    if (last && range.start <= last.end) {
      last.end = Math.max(last.end, range.end);
    } else {
      merged.push({ ...range });
    }
  }
  return merged;
}

export function rangeIndexAt(ranges: TextRange[], index: number): number {
  return ranges.findIndex((range) => index >= range.start && index < range.end);
}

/**
 * Thêm một vùng vào danh sách; nếu vùng mới nằm gọn trong một vùng đã có thì
 * hiểu là người dùng bấm lại để bỏ đánh dấu vùng đó.
 */
export function toggleRange(text: string, ranges: TextRange[], range: TextRange): TextRange[] {
  const covering = ranges.findIndex(
    (item) => range.start >= item.start && range.end <= item.end,
  );
  if (covering !== -1) {
    return ranges.filter((_, index) => index !== covering);
  }
  return normalizeRanges(text, [...ranges, range]);
}
