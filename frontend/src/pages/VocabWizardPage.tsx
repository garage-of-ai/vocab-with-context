import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { entryToDraft, normalizeDraft, parseStoredDraft } from '../lib/draft';
import { isValidRange } from '../lib/selection';
import { clearRawDraft, loadRawDraft, saveRawDraft } from '../storage/vocabStorage';
import { useVocabStore } from '../store/vocabContext';
import { createEmptyDraft, type VocabDraft } from '../types';
import { StepAlternatives } from './wizard/StepAlternatives';
import { StepContextInput } from './wizard/StepContextInput';
import { StepDecoding } from './wizard/StepDecoding';
import { StepReview } from './wizard/StepReview';
import { StepSynonyms } from './wizard/StepSynonyms';
import { StepTarget } from './wizard/StepTarget';
import { Stepper } from './wizard/Stepper';
import {
  WIZARD_STEPS,
  furthestReachableIndex,
  isStepId,
  stepIndexOf,
  type StepId,
} from './wizard/steps';

interface VocabWizardPageProps {
  mode: 'create' | 'edit';
}

export function VocabWizardPage({ mode }: VocabWizardPageProps) {
  const { stepId, id } = useParams();
  const navigate = useNavigate();
  const { addEntry, updateEntry, getEntry } = useVocabStore();

  const existing = mode === 'edit' && id ? getEntry(id) : undefined;
  const basePath = mode === 'create' ? '/create' : `/vocab/${id}/edit`;

  const [draft, setDraft] = useState<VocabDraft>(() => {
    if (mode === 'edit') return existing ? entryToDraft(existing) : createEmptyDraft();
    return parseStoredDraft(loadRawDraft()) ?? createEmptyDraft();
  });
  const [error, setError] = useState<string | null>(null);

  // Chỉ lưu bản nháp khi đang tạo mới; lúc sửa thì không đụng tới nháp.
  useEffect(() => {
    if (mode === 'create') saveRawDraft(draft);
  }, [draft, mode]);

  const patch = useCallback((value: Partial<VocabDraft>) => {
    setDraft((prev) => ({ ...prev, ...value }));
    setError(null);
  }, []);

  /** Sửa ngữ cảnh thì cố gắng neo lại vùng đã bôi đậm theo nội dung mới. */
  const changeContext = useCallback((next: string) => {
    setDraft((prev) => {
      if (!isValidRange(prev.context, prev.targetStart, prev.targetEnd)) {
        return { ...prev, context: next, targetStart: -1, targetEnd: -1 };
      }
      const word = prev.context.slice(prev.targetStart, prev.targetEnd);
      if (next.slice(prev.targetStart, prev.targetEnd) === word) {
        return { ...prev, context: next };
      }
      const index = next.indexOf(word);
      return index === -1
        ? { ...prev, context: next, targetStart: -1, targetEnd: -1 }
        : { ...prev, context: next, targetStart: index, targetEnd: index + word.length };
    });
    setError(null);
  }, []);

  const goTo = useCallback(
    (step: StepId) => {
      navigate(`${basePath}/${step}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [basePath, navigate],
  );

  if (mode === 'edit' && !existing) {
    return (
      <main className="wrap">
        <h1>Không tìm thấy từ vựng</h1>
        <div className="notice warn">
          Từ vựng này không còn trong dữ liệu — có thể nó đã bị xoá.
          <div className="btn-row">
            <Link className="btn primary" to="/learn">
              Về màn Học
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // URL sai hoặc nhảy cóc quá xa thì đưa về bước hợp lệ gần nhất.
  if (!isStepId(stepId)) {
    return <Navigate to={`${basePath}/step-1`} replace />;
  }
  const reachableIndex = furthestReachableIndex(draft);
  const currentIndex = stepIndexOf(stepId);
  if (currentIndex > reachableIndex) {
    return <Navigate to={`${basePath}/${WIZARD_STEPS[reachableIndex].id}`} replace />;
  }

  const next = () => goTo(WIZARD_STEPS[Math.min(currentIndex + 1, WIZARD_STEPS.length - 1)].id);
  const back = () => goTo(WIZARD_STEPS[Math.max(currentIndex - 1, 0)].id);

  function cancel() {
    if (mode === 'create') {
      clearRawDraft();
      setDraft(createEmptyDraft());
    }
    navigate('/learn');
  }

  function save() {
    const clean = normalizeDraft(draft);
    if (!clean.context.trim()) {
      setError('Chưa có ngữ cảnh.');
      goTo('step-1');
      return;
    }
    if (!isValidRange(clean.context, clean.targetStart, clean.targetEnd)) {
      setError('Chưa đánh dấu từ mục tiêu.');
      goTo('step-2');
      return;
    }
    if (!clean.decoding) {
      setError('Chưa nhập phần giải mã.');
      goTo('step-3');
      return;
    }

    try {
      if (mode === 'edit' && id) {
        updateEntry(id, clean);
      } else {
        addEntry(clean);
        clearRawDraft();
      }
      navigate('/learn');
    } catch {
      setError('Không lưu được — có thể bộ nhớ trình duyệt đã đầy.');
    }
  }

  return (
    <main className="wrap">
      <h1>{mode === 'create' ? 'Tạo từ vựng mới' : 'Sửa từ vựng'}</h1>
      <p className="sub">
        Một “từ vựng” gồm: ngữ cảnh gốc + từ mục tiêu + giải mã + từ thay thế + các ngữ cảnh thay
        thế.
      </p>

      <Stepper current={stepId} reachableIndex={reachableIndex} onGo={goTo} />

      {stepId === 'step-1' && (
        <StepContextInput
          draft={draft}
          onPatch={patch}
          onContextChange={changeContext}
          onNext={next}
          onCancel={cancel}
          cancelLabel={mode === 'create' ? 'Huỷ' : 'Thoát, không lưu'}
        />
      )}
      {stepId === 'step-2' && (
        <StepTarget draft={draft} onPatch={patch} onNext={next} onBack={back} />
      )}
      {stepId === 'step-3' && (
        <StepDecoding draft={draft} onPatch={patch} onNext={next} onBack={back} />
      )}
      {stepId === 'step-4' && (
        <StepSynonyms draft={draft} onPatch={patch} onNext={next} onBack={back} />
      )}
      {stepId === 'step-5' && (
        <StepAlternatives draft={draft} onPatch={patch} onNext={next} onBack={back} />
      )}
      {stepId === 'review' && (
        <StepReview
          draft={draft}
          error={error}
          saveLabel={mode === 'create' ? 'Lưu từ vựng' : 'Lưu thay đổi'}
          onSave={save}
          onBack={back}
        />
      )}
    </main>
  );
}
