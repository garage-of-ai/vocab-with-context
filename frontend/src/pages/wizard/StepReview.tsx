import { ContextSentence } from '../../components/ContextSentence';
import { RichText } from '../../components/RichText';
import { DIFFICULTY_LABELS, type VocabDraft } from '../../types';

interface Props {
  draft: VocabDraft;
  saveLabel: string;
  onSave: () => void;
  onBack: () => void;
  error?: string | null;
}

export function StepReview({ draft, saveLabel, onSave, onBack, error }: Props) {
  return (
    <section className="card">
      <h2 className="card-title">
        <span className="num">✓</span> Xem lại trước khi lưu
      </h2>

      <ContextSentence text={draft.context} start={draft.targetStart} end={draft.targetEnd} />
      {draft.source.trim() && (
        <p className="hint-inline" style={{ marginTop: 8 }}>
          Nguồn: {draft.source}
        </p>
      )}

      <div className="panel meaning">
        <div className="panel-title">Giải mã</div>
        <RichText text={draft.decoding} />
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
