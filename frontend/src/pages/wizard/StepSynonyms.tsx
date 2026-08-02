import { TagInput } from '../../components/TagInput';
import { displayTitleOf, type VocabDraft } from '../../types';

interface Props {
  draft: VocabDraft;
  onPatch: (patch: Partial<VocabDraft>) => void;
  onNext: () => void;
  onBack: () => void;
}

export function StepSynonyms({ draft, onPatch, onNext, onBack }: Props) {
  return (
    <section className="card">
      <h2 className="card-title">
        <span className="num">4</span> Từ thay thế
      </h2>
      <p className="sub tight">
        Những từ gần tương đương với <strong>{displayTitleOf(draft)}</strong> mà bạn <em>đã hiểu từ
        trước</em> — đây là chiếc cầu nối tới từ mới.
      </p>

      <div className="field">
        <span className="lbl">Thêm từ thay thế</span>
        <span className="hint">Gõ xong nhấn Enter để thêm.</span>
        <TagInput
          values={draft.synonyms}
          onChange={(synonyms) => onPatch({ synonyms })}
          placeholder="break apart, fall to pieces, decay…"
        />
      </div>

      <div className="btn-row end">
        <button type="button" className="btn ghost" onClick={onBack}>
          ← Quay lại
        </button>
        <button type="button" className="btn primary" onClick={onNext}>
          {draft.synonyms.length === 0 ? 'Bỏ qua bước này →' : 'Tiếp tục →'}
        </button>
      </div>
    </section>
  );
}
