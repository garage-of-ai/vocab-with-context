import { TargetPicker } from '../../components/TargetPicker';
import { isValidRange } from '../../lib/selection';
import { targetWordOf, type VocabDraft } from '../../types';

interface Props {
  draft: VocabDraft;
  onPatch: (patch: Partial<VocabDraft>) => void;
  onNext: () => void;
  onBack: () => void;
}

export function StepTarget({ draft, onPatch, onNext, onBack }: Props) {
  const marked = isValidRange(draft.context, draft.targetStart, draft.targetEnd);

  return (
    <section className="card">
      <h2 className="card-title">
        <span className="num">2</span> Bôi đậm từ mục tiêu
      </h2>
      <p className="sub tight">
        Kéo chuột chọn phần từ cần học ngay trong câu bên dưới, hoặc chỉ cần click vào một từ để
        chọn nguyên từ đó.
      </p>

      <TargetPicker
        text={draft.context}
        start={draft.targetStart}
        end={draft.targetEnd}
        onChange={(range) =>
          onPatch({ targetStart: range?.start ?? -1, targetEnd: range?.end ?? -1 })
        }
      />

      <div className="btn-row flat">
        {marked ? (
          <span className="tag">
            Từ mục tiêu: <strong>{targetWordOf(draft)}</strong>
          </span>
        ) : (
          <span className="hint-inline">Chưa chọn — hãy click hoặc bôi đậm vào từ trong câu.</span>
        )}
        <div className="spacer" />
        <button
          type="button"
          className="btn ghost sm"
          disabled={!marked}
          onClick={() => onPatch({ targetStart: -1, targetEnd: -1 })}
        >
          ↺ Xoá đánh dấu
        </button>
      </div>

      <div className="btn-row end">
        <button type="button" className="btn ghost" onClick={onBack}>
          ← Quay lại
        </button>
        <button type="button" className="btn primary" disabled={!marked} onClick={onNext}>
          Tiếp tục →
        </button>
      </div>
    </section>
  );
}
