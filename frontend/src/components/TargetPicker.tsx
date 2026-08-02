import { useRef } from 'react';
import { getSelectedRange, toggleRange } from '../lib/selection';
import type { TargetRange } from '../types';
import { MarkedText } from './ContextSentence';

interface TargetPickerProps {
  text: string;
  targets: TargetRange[];
  onChange: (targets: TargetRange[]) => void;
}

/**
 * Câu ngữ cảnh cho phép bôi đậm nhiều vùng: kéo chuột để chọn một cụm, hoặc
 * click vào một từ để chọn nguyên từ đó. Bôi/click lại đúng vùng đã đánh dấu
 * thì gỡ đánh dấu vùng đó.
 */
export function TargetPicker({ text, targets, onChange }: TargetPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  function readSelection() {
    const container = containerRef.current;
    if (!container) return;
    const range = getSelectedRange(container, text);
    if (!range) return;
    onChange(toggleRange(text, targets, range));
    window.getSelection()?.removeAllRanges();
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
      aria-label="Câu ngữ cảnh — bôi đậm các từ mục tiêu"
    >
      {targets.length === 0 ? text : <MarkedText text={text} ranges={targets} />}
    </div>
  );
}
