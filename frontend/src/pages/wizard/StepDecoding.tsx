import { ConfirmButton } from '../../components/ConfirmButton';
import { ContextSentence } from '../../components/ContextSentence';
import { MarkupHint } from '../../components/MarkupHint';
import { newId } from '../../lib/id';
import type { Decoding, VocabDraft } from '../../types';

interface Props {
  draft: VocabDraft;
  onPatch: (patch: Partial<VocabDraft>) => void;
  onNext: () => void;
  onBack: () => void;
}

const PLACEHOLDER = 'Ví dụ:\nvỡ vụn ra thành từng mảnh nhỏ\n→ ở đây là **xuống cấp dần theo thời gian**';

export function StepDecoding({ draft, onPatch, onNext, onBack }: Props) {
  // Luôn hiện ít nhất một ô trống để không phải bấm "thêm thẻ" mới gõ được.
  const cards: Decoding[] =
    draft.decodings.length > 0 ? draft.decodings : [{ id: 'blank', text: '' }];

  function setCards(next: Decoding[]) {
    onPatch({ decodings: next });
  }

  function change(id: string, text: string) {
    const exists = draft.decodings.some((item) => item.id === id);
    setCards(
      exists
        ? draft.decodings.map((item) => (item.id === id ? { ...item, text } : item))
        : [{ id: newId(), text }],
    );
  }

  return (
    <section className="card">
      <h2 className="card-title">
        <span className="num">3</span> Giải mã <span className="optional">(không bắt buộc)</span>
      </h2>

      <ContextSentence text={draft.context} targets={draft.targets} />

      <p className="sub tight" style={{ marginTop: 14 }}>
        Có thể để trống, hoặc tách thành nhiều thẻ nếu từ này mang nhiều nét nghĩa khác nhau.
      </p>

      {cards.map((card, index) => (
        <div className="field" key={card.id}>
          <span className="lbl">
            Thẻ giải mã {cards.length > 1 ? `#${index + 1}` : ''}
            {index === 0 && cards.length === 1 && ' — nghĩa bạn đã tra được'}
          </span>
          <textarea
            value={card.text}
            autoFocus={index === 0}
            rows={6}
            placeholder={PLACEHOLDER}
            onChange={(event) => change(card.id, event.target.value)}
          />
          <MarkupHint value={card.text} />
          {draft.decodings.length > 1 && (
            <div className="btn-row flat">
              <div className="spacer" />
              <ConfirmButton
                label="Xoá thẻ này"
                question="Xoá thẻ giải mã này?"
                onConfirm={() => setCards(draft.decodings.filter((item) => item.id !== card.id))}
              />
            </div>
          )}
        </div>
      ))}

      <div className="btn-row flat">
        <button
          type="button"
          className="btn sky"
          onClick={() =>
            setCards([
              ...draft.decodings.filter((item) => item.text.trim().length > 0),
              { id: newId(), text: '' },
            ])
          }
        >
          + Thêm thẻ giải mã
        </button>
      </div>

      <div className="btn-row end">
        <button type="button" className="btn ghost" onClick={onBack}>
          ← Quay lại
        </button>
        <button type="button" className="btn primary" onClick={onNext}>
          Tiếp tục →
        </button>
      </div>
    </section>
  );
}
