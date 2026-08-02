import { useId, useState } from 'react';
import { ConfirmButton } from '../../components/ConfirmButton';
import { MarkupHint } from '../../components/MarkupHint';
import { RichText } from '../../components/RichText';
import { newId } from '../../lib/id';
import {
  DIFFICULTY_LABELS,
  DIFFICULTY_ORDER,
  displayTitleOf,
  type DifficultyLabel,
  type VocabDraft,
} from '../../types';

interface Props {
  draft: VocabDraft;
  onPatch: (patch: Partial<VocabDraft>) => void;
  onNext: () => void;
  onBack: () => void;
}

const LABEL_EMOJI: Record<DifficultyLabel, string> = {
  easier: '🟢',
  equal: '🔵',
  harder: '🟠',
};

export function StepAlternatives({ draft, onPatch, onNext, onBack }: Props) {
  const groupName = useId();
  const [sentence, setSentence] = useState('');
  const [label, setLabel] = useState<DifficultyLabel>('easier');
  const [editingId, setEditingId] = useState<string | null>(null);

  const targetWord = displayTitleOf(draft);
  const canSubmit = sentence.trim().length > 0;

  function resetForm() {
    setSentence('');
    setLabel('easier');
    setEditingId(null);
  }

  function submit() {
    const value = sentence.trim();
    if (!value) return;

    if (editingId) {
      onPatch({
        alternatives: draft.alternatives.map((item) =>
          item.id === editingId ? { ...item, sentence: value, label } : item,
        ),
      });
    } else {
      onPatch({ alternatives: [...draft.alternatives, { id: newId(), sentence: value, label }] });
    }
    resetForm();
  }

  return (
    <section className="card">
      <h2 className="card-title">
        <span className="num">5</span> Ngữ cảnh thay thế
      </h2>
      <p className="sub tight">
        Câu khác cũng chứa <strong>{targetWord}</strong> với đúng nghĩa đó, kèm nhãn độ khó so với
        câu gốc.
      </p>

      <label className="field">
        <span className="lbl">Câu ngữ cảnh khác</span>
        <textarea
          value={sentence}
          rows={5}
          placeholder="Ví dụ: The cookie **crumbled** in my hand."
          onChange={(event) => setSentence(event.target.value)}
        />
      </label>

      <MarkupHint value={sentence} />

      <div className="field">
        <span className="lbl">Nhãn độ khó</span>
        <div className="radio-row">
          {DIFFICULTY_ORDER.map((value) => (
            <span key={value}>
              <input
                type="radio"
                id={`${groupName}-${value}`}
                name={groupName}
                checked={label === value}
                onChange={() => setLabel(value)}
              />
              <label htmlFor={`${groupName}-${value}`}>
                {LABEL_EMOJI[value]} {DIFFICULTY_LABELS[value]}
              </label>
            </span>
          ))}
        </div>
      </div>

      <div className="btn-row flat">
        <button type="button" className="btn sky" disabled={!canSubmit} onClick={submit}>
          {editingId ? '✓ Cập nhật ngữ cảnh' : '+ Thêm ngữ cảnh này'}
        </button>
        {editingId && (
          <button type="button" className="btn ghost" onClick={resetForm}>
            Huỷ sửa
          </button>
        )}
      </div>

      {draft.alternatives.length > 0 && (
        <>
          <h3>Đã thêm ({draft.alternatives.length})</h3>
          {draft.alternatives.map((item) => (
            <div className="card tight" key={item.id}>
              <span className={`badge ${item.label}`}>{DIFFICULTY_LABELS[item.label]}</span>
              <RichText text={item.sentence} className="spaced" />
              <div className="btn-row flat">
                <button
                  type="button"
                  className="btn sm ghost"
                  onClick={() => {
                    setEditingId(item.id);
                    setSentence(item.sentence);
                    setLabel(item.label);
                  }}
                >
                  Sửa
                </button>
                <ConfirmButton
                  label="Xoá"
                  onConfirm={() => {
                    if (editingId === item.id) resetForm();
                    onPatch({
                      alternatives: draft.alternatives.filter((alt) => alt.id !== item.id),
                    });
                  }}
                />
              </div>
            </div>
          ))}
        </>
      )}

      <div className="btn-row end">
        <button type="button" className="btn ghost" onClick={onBack}>
          ← Quay lại
        </button>
        <button type="button" className="btn primary" onClick={onNext}>
          Xem lại →
        </button>
      </div>
      {canSubmit && (
        <p className="hint-inline">
          Lưu ý: câu đang gõ ở trên chưa được thêm — bấm “{editingId ? 'Cập nhật' : 'Thêm'}” trước
          khi sang bước sau.
        </p>
      )}
    </section>
  );
}
