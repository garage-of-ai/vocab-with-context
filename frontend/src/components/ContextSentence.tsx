import { isValidRange } from '../lib/selection';

interface ContextSentenceProps {
  text: string;
  start?: number;
  end?: number;
  className?: string;
}

/** Hiện câu ngữ cảnh, tô đậm vùng từ mục tiêu nếu có. */
export function ContextSentence({ text, start, end, className = '' }: ContextSentenceProps) {
  const marked =
    start !== undefined && end !== undefined && isValidRange(text, start, end);

  return (
    <div className={`sentence ${className}`.trim()}>
      {marked ? (
        <>
          {text.slice(0, start)}
          <mark className="target">{text.slice(start, end)}</mark>
          {text.slice(end)}
        </>
      ) : (
        text
      )}
    </div>
  );
}
