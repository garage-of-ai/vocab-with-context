import { useId } from 'react';
import { ConfirmButton } from '../../components/ConfirmButton';
import { CATEGORY_LABELS, CATEGORY_ORDER, type VocabDraft } from '../../types';

interface Props {
  draft: VocabDraft;
  onPatch: (patch: Partial<VocabDraft>) => void;
  onContextChange: (context: string) => void;
  onNext: () => void;
  onCancel: () => void;
  cancelLabel: string;
}

export function StepContextInput({ draft, onPatch, onContextChange, onNext, onCancel, cancelLabel }: Props) {
  const groupName = useId();
  const ready = draft.context.trim().length > 0;

  return (
    <section className="card">
      <h2 className="card-title">
        <span className="num">1</span> Điền ngữ cảnh
      </h2>

      <label className="field">
        <span className="lbl">Câu văn / đoạn ngữ cảnh chứa từ cần học</span>
        <span className="hint">Chép nguyên câu bạn gặp — càng tự nhiên càng dễ nhớ.</span>
        <textarea
          value={draft.context}
          autoFocus
          placeholder="Ví dụ: The old bridge was starting to crumble after decades of neglect."
          onChange={(event) => onContextChange(event.target.value)}
        />
      </label>

      <div className="field">
        <span className="lbl">Phân loại</span>
        <span className="hint">Để “Chung” nếu không muốn phân loại — khi đó thẻ từ vựng không hiện badge.</span>
        <div className="radio-row">
          {CATEGORY_ORDER.map((value) => (
            <span key={value}>
              <input
                type="radio"
                id={`${groupName}-${value}`}
                name={groupName}
                checked={draft.category === value}
                onChange={() => onPatch({ category: value })}
              />
              <label htmlFor={`${groupName}-${value}`}>{CATEGORY_LABELS[value]}</label>
            </span>
          ))}
        </div>
      </div>

      <label className="field">
        <span className="lbl">
          Nguồn <span className="optional">(không bắt buộc)</span>
        </span>
        <input
          type="text"
          value={draft.source}
          placeholder="Sách / phim / bài báo…"
          onChange={(event) => onPatch({ source: event.target.value })}
        />
      </label>

      <div className="btn-row end">
        <ConfirmButton
          label={cancelLabel}
          className="btn ghost"
          question="Bỏ những gì đã nhập?"
          confirmLabel="Bỏ"
          onConfirm={onCancel}
        />
        <button type="button" className="btn primary" disabled={!ready} onClick={onNext}>
          Tiếp tục →
        </button>
      </div>
      {!ready && <p className="hint-inline">Cần nhập ngữ cảnh trước khi sang bước 2.</p>}
    </section>
  );
}
