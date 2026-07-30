import { ContextSentence } from '../../components/ContextSentence';
import { MarkupHint } from '../../components/MarkupHint';
import type { VocabDraft } from '../../types';

interface Props {
  draft: VocabDraft;
  onPatch: (patch: Partial<VocabDraft>) => void;
  onNext: () => void;
  onBack: () => void;
}

export function StepDecoding({ draft, onPatch, onNext, onBack }: Props) {
  const ready = draft.decoding.trim().length > 0;

  return (
    <section className="card">
      <h2 className="card-title">
        <span className="num">3</span> Giải mã
      </h2>

      <ContextSentence text={draft.context} start={draft.targetStart} end={draft.targetEnd} />

      <label className="field" style={{ marginTop: 18 }}>
        <span className="lbl">Nghĩa bạn đã tra được</span>
        <span className="hint">
          Có thể viết cả câu giải thích, không nhất thiết phải gói vào một từ.
        </span>
        <textarea
          value={draft.decoding}
          autoFocus
          rows={6}
          placeholder={'Ví dụ:\nvỡ vụn ra thành từng mảnh nhỏ\n→ ở đây là **xuống cấp dần theo thời gian**'}
          onChange={(event) => onPatch({ decoding: event.target.value })}
        />
      </label>

      <MarkupHint value={draft.decoding} />

      <div className="btn-row end">
        <button type="button" className="btn ghost" onClick={onBack}>
          ← Quay lại
        </button>
        <button type="button" className="btn primary" disabled={!ready} onClick={onNext}>
          Tiếp tục →
        </button>
      </div>
    </section>
  );
}
