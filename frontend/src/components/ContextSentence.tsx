import { Fragment, type ReactNode } from 'react';
import { normalizeRanges } from '../lib/selection';
import type { TargetRange } from '../types';

interface ContextSentenceProps {
  text: string;
  /** Các vùng từ mục tiêu cần tô đậm; vùng sai/chồng nhau được tự dọn. */
  targets?: TargetRange[];
  className?: string;
}

/** Hiện câu ngữ cảnh, tô đậm mọi vùng từ mục tiêu. */
export function ContextSentence({ text, targets = [], className = '' }: ContextSentenceProps) {
  const ranges = normalizeRanges(text, targets);

  return (
    <div className={`sentence ${className}`.trim()}>
      {ranges.length === 0 ? text : <MarkedText text={text} ranges={ranges} />}
    </div>
  );
}

/** `ranges` phải đã chuẩn hoá (sắp xếp, không chồng nhau). */
export function MarkedText({ text, ranges }: { text: string; ranges: TargetRange[] }) {
  const parts: ReactNode[] = [];
  let cursor = 0;

  ranges.forEach((range, index) => {
    if (range.start > cursor) parts.push(<Fragment key={`t${index}`}>{text.slice(cursor, range.start)}</Fragment>);
    parts.push(
      <mark className="target" key={`m${index}`}>
        {text.slice(range.start, range.end)}
      </mark>,
    );
    cursor = range.end;
  });

  if (cursor < text.length) parts.push(<Fragment key="tail">{text.slice(cursor)}</Fragment>);
  return <>{parts}</>;
}
