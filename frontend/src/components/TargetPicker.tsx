import { useRef } from 'react';
import { getSelectedRange, isValidRange, type TextRange } from '../lib/selection';

interface TargetPickerProps {
  text: string;
  start: number;
  end: number;
  onChange: (range: TextRange | null) => void;
}

/**
 * Câu ngữ cảnh cho phép bôi đậm: kéo chuột để chọn một cụm, hoặc click/nhấn
 * Enter trên một từ để chọn nguyên từ đó.
 */
export function TargetPicker({ text, start, end, onChange }: TargetPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const marked = isValidRange(text, start, end);

  function readSelection() {
    const container = containerRef.current;
    if (!container) return;
    const range = getSelectedRange(container, text);
    if (range) onChange(range);
  }

  return (
    <div
      ref={containerRef}
      className="sentence selectable"
      onMouseUp={readSelection}
      onKeyUp={(event) => {
        if (event.key === 'Enter' || event.key === ' ') readSelection();
      }}
      tabIndex={0}
      role="textbox"
      aria-readonly="true"
      aria-label="Câu ngữ cảnh — bôi đậm từ mục tiêu"
    >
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
