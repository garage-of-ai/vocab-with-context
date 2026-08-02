import { ContextSentence } from '../../components/ContextSentence';
import { RichText } from '../../components/RichText';
import { CATEGORY_LABELS, DIFFICULTY_LABELS, displayTitleOf, type VocabDraft } from '../../types';

interface Props {
  draft: VocabDraft;
  saveLabel: string;
  onSave: () => void;
  onBack: () => void;
  error?: string | null;
}

export function StepReview({ draft, saveLabel, onSave, onBack, error }: Props) {
  const decodings = draft.decodings.filter((item) => item.text.trim().length > 0);

  return (
    <section className="card">
      <h2 className="card-title">
        <span className="num">✓</span> Xem lại trước khi lưu
      </h2>

      <div className="btn-row flat">
        <span className="tag">
          Tiêu đề: <strong>{displayTitleOf(draft)}</strong>
        </span>
        {draft.category !== 'general' && (
          <span className={`badge cat-${draft.category}`}>{CATEGORY_LABELS[draft.category]}</span>
        )}
      </div>

      <ContextSentence text={draft.context} targets={draft.targets} />
      {draft.source.trim() && (
        <p className="hint-inline" style={{ marginTop: 8 }}>
          Nguồn: {draft.source}
        </p>
      )}

      <div className="panel meaning">
        <div className="panel-title">Giải mã ({decodings.length})</div>
        {decodings.length > 0 ? (
          decodings.map((item) => <RichText key={item.id} text={item.text} className="spaced" />)
        ) : (
          <span className="hint-inline">Chưa nhập — từ này không có phần giải mã cũng được.</span>
        )}
      </div>

      <div className="panel syn">
        <div className="panel-title">Từ thay thế</div>
        {draft.synonyms.length > 0 ? (
          <div className="tag-list">
            {draft.synonyms.map((word) => (
              <span className="tag" key={word}>
                {word}
              </span>
            ))}
          </div>
        ) : (
          <span className="hint-inline">Chưa nhập — có thể bổ sung sau.</span>
        )}
      </div>

      <div className="panel ctx">
        <div className="panel-title">Ngữ cảnh thay thế ({draft.alternatives.length})</div>
        {draft.alternatives.length > 0 ? (
          <ul>
            {draft.alternatives.map((item) => (
              <li key={item.id}>
                <span className={`badge ${item.label}`}>{DIFFICULTY_LABELS[item.label]}</span>
                <RichText text={item.sentence} />
              </li>
            ))}
          </ul>
        ) : (
          <span className="hint-inline">Chưa nhập — có thể bổ sung sau.</span>
        )}
      </div>

      {error && <p className="error-text">{error}</p>}

      <div className="btn-row end">
        <button type="button" className="btn ghost" onClick={onBack}>
          ← Quay lại
        </button>
        <button type="button" className="btn primary" onClick={onSave}>
          💾 {saveLabel}
        </button>
      </div>
    </section>
  );
}
