import { TargetPicker } from '../../components/TargetPicker';
import { titleFromTargets, type TargetRange, type VocabDraft } from '../../types';

interface Props {
  draft: VocabDraft;
  onPatch: (patch: Partial<VocabDraft>) => void;
  /** Đổi vùng bôi đậm; tiêu đề tự cập nhật nếu người dùng chưa sửa tay. */
  onTargetsChange: (targets: TargetRange[]) => void;
  onNext: () => void;
  onBack: () => void;
}

export function StepTarget({ draft, onPatch, onTargetsChange, onNext, onBack }: Props) {
  const marked = draft.targets.length > 0;
  const auto = titleFromTargets(draft.context, draft.targets);
  const edited = draft.title.trim().length > 0 && draft.title.trim() !== auto;

  return (
    <section className="card">
      <h2 className="card-title">
        <span className="num">2</span> Bôi đậm từ mục tiêu
      </h2>
      <p className="sub tight">
        Kéo chuột chọn phần từ cần học ngay trong câu bên dưới, hoặc click vào một từ để chọn nguyên
        từ đó. Bôi thêm được <strong>nhiều vùng</strong>; bấm lại vào vùng đã đánh dấu để gỡ.
      </p>

      <label className="field">
        <span className="lbl">Tiêu đề của từ vựng</span>
        <span className="hint">
          Hệ thống tự ghép từ các vùng bạn bôi đậm — sửa lại tuỳ ý nếu chưa ưng.
        </span>
        <input
          type="text"
          value={draft.title}
          placeholder={auto || 'Bôi đậm trong câu để hệ thống điền hộ…'}
          onChange={(event) => onPatch({ title: event.target.value })}
        />
      </label>

      {edited && (
        <div className="btn-row flat">
          <span className="hint-inline">Tiêu đề đang là bản bạn tự sửa (tự động: “{auto}”).</span>
          <div className="spacer" />
          <button type="button" className="btn ghost sm" onClick={() => onPatch({ title: auto })}>
            ↺ Dùng lại tiêu đề tự động
          </button>
        </div>
      )}

      <TargetPicker text={draft.context} targets={draft.targets} onChange={onTargetsChange} />

      <div className="btn-row flat">
        {marked ? (
          <span className="tag">
            Đã đánh dấu {draft.targets.length} vùng: <strong>{auto}</strong>
          </span>
        ) : (
          <span className="hint-inline">Chưa chọn — hãy click hoặc bôi đậm vào từ trong câu.</span>
        )}
        <div className="spacer" />
        <button
          type="button"
          className="btn ghost sm"
          disabled={!marked}
          onClick={() => onTargetsChange([])}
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
