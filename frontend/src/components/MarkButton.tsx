import { MARK_LABELS, nextMark, type MemoryMark } from '../types';

/**
 * Nút đánh dấu độ khó nhớ: một nút tròn chỉ có icon, không chữ.
 * Icon vẽ bằng SVG chứ không dùng emoji/ký tự — emoji mỗi hệ điều hành một
 * kiểu, còn ký tự thì không canh giữa được trong hình tròn.
 *
 * Nút nằm sát mép phải của head thẻ từ vựng: mép phải là điểm neo cố định
 * nên nút không xê dịch khi tiêu đề, badge hay nguồn của thẻ khác dài ngắn
 * khác nhau.
 */
interface MarkButtonProps {
  mark: MemoryMark;
  onCycle: () => void;
}

export function MarkButton({ mark, onCycle }: MarkButtonProps) {
  return (
    <button
      type="button"
      className={`mark-btn mark-${mark}`}
      data-mark={mark}
      onClick={onCycle}
      aria-label={`Mức ghi nhớ: ${MARK_LABELS[mark]}. Bấm để chuyển sang ${MARK_LABELS[nextMark(mark)]}`}
      title={`${MARK_LABELS[mark]} → bấm để chuyển sang ${MARK_LABELS[nextMark(mark)]}`}
    >
      <MarkIcon mark={mark} />
    </button>
  );
}

function MarkIcon({ mark }: { mark: MemoryMark }) {
  if (mark === 'hard') return <FlameIcon />;
  if (mark === 'need') return <BangIcon />;
  return <NeutralIcon />;
}

/** Bình thường — vòng tròn rỗng, nét mảnh, không gây chú ý. */
function NeutralIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
    </svg>
  );
}

/** Cần nhớ — dấu chấm than: một thanh vuốt nhọn dần + chấm tròn. */
function BangIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M10.1 4.6a1.9 1.9 0 0 1 3.8 0l-.6 9a1.3 1.3 0 0 1-2.6 0z" fill="currentColor" />
      <circle cx="12" cy="18.4" r="2.1" fill="currentColor" />
    </svg>
  );
}

/** Khó nhớ — ngọn lửa: thân lửa ngoài + lõi lửa khoét rỗng cho có khối. */
function FlameIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {/* Vẽ quanh tâm (12,12) rồi phóng to nhẹ cho cân khối với dấu chấm than. */}
      <g transform="translate(12 12) scale(1.14) translate(-12.3 -12)">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          fill="currentColor"
          d="M13.2 1.9c.5 3-.3 4.8-1.6 6.3-.7.8-1.4 1.4-2 2.1-.3-.7-.5-1.5-.6-2.4-1.1 1-2 2.1-2.6 3.3-.7 1.3-1 2.7-1 4.1 0 3.9 3 6.7 6.6 6.7s6.6-2.8 6.6-6.7c0-2.6-1.1-4.5-2.3-6.2-.4.9-1 1.6-1.7 2 .3-3.3-.5-6.6-1.4-9.2zm-.9 16.9c-1.6 0-2.8-1.2-2.8-2.8 0-1.3.7-2.2 1.6-3.2.3.6.7 1.1 1.2 1.5.5-.6.9-1.3 1.1-2 .9 1.1 1.7 2.2 1.7 3.7 0 1.6-1.2 2.8-2.8 2.8z"
        />
      </g>
    </svg>
  );
}
