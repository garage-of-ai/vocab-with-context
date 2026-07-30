import { useState } from 'react';

interface ConfirmButtonProps {
  label: string;
  question?: string;
  confirmLabel?: string;
  className?: string;
  onConfirm: () => void;
}

/** Nút hai nhịp: bấm lần đầu hiện câu hỏi xác nhận, bấm tiếp mới thực thi. */
export function ConfirmButton({
  label,
  question = 'Chắc chưa?',
  confirmLabel = 'Xoá',
  className = 'btn sm clay',
  onConfirm,
}: ConfirmButtonProps) {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <button type="button" className={className} onClick={() => setAsking(true)}>
        {label}
      </button>
    );
  }

  return (
    <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
      <span className="hint-inline">{question}</span>
      <button
        type="button"
        className="btn sm clay"
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
      >
        {confirmLabel}
      </button>
      <button type="button" className="btn sm ghost" onClick={() => setAsking(false)}>
        Không
      </button>
    </span>
  );
}
