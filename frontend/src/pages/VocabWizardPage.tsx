import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { entryToDraft, normalizeDraft, parseStoredDraft } from '../lib/draft';
import { normalizeRanges } from '../lib/selection';
import { clearRawDraft, loadRawDraft, saveRawDraft } from '../storage/vocabStorage';
import { useVocabStore } from '../store/vocabContext';
import { createEmptyDraft, titleFromTargets, type TargetRange, type VocabDraft } from '../types';
import { StepAlternatives } from './wizard/StepAlternatives';
import { StepContextInput } from './wizard/StepContextInput';
import { StepDecoding } from './wizard/StepDecoding';
import { StepReview } from './wizard/StepReview';
import { StepSynonyms } from './wizard/StepSynonyms';
import { StepTarget } from './wizard/StepTarget';
import { Stepper } from './wizard/Stepper';
import {
  WIZARD_STEPS,
  canSaveDraft,
  furthestReachableIndex,
  isStepId,
  stepIndexOf,
  type StepId,
} from './wizard/steps';

interface VocabWizardPageProps {
  mode: 'create' | 'edit';
}

/**
 * Địa chỉ để quay về sau khi lưu. Thẻ từ vựng gắn `?back=…` trỏ về đúng
 * trang/vị trí danh sách người dùng vừa rời đi; chỉ nhận đường dẫn nội bộ.
 */
function safeBackTo(raw: string | null): string | null {
  if (!raw) return null;
  return raw.startsWith('/') && !raw.startsWith('//') ? raw : null;
}

export function VocabWizardPage({ mode }: VocabWizardPageProps) {
  const { stepId, id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { addEntry, updateEntry, getEntry } = useVocabStore();

  const existing = mode === 'edit' && id ? getEntry(id) : undefined;
  const basePath = mode === 'create' ? '/create' : `/vocab/${id}/edit`;
  const backTo = safeBackTo(searchParams.get('back')) ?? '/learn';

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

  /**
   * Đổi vùng bôi đậm. Tiêu đề chỉ tự viết lại khi người dùng chưa sửa tay —
   * nhận biết bằng cách so tiêu đề hiện tại với bản tự động của vùng cũ.
   */
  const changeTargets = useCallback((targets: TargetRange[]) => {
    setDraft((prev) => {
      const clean = normalizeRanges(prev.context, targets);
      const wasAuto = !prev.title.trim() || prev.title.trim() === titleFromTargets(prev.context, prev.targets);
      return {
        ...prev,
        targets: clean,
        title: wasAuto ? titleFromTargets(prev.context, clean) : prev.title,
      };
    });
    setError(null);
  }, []);

  /** Sửa ngữ cảnh thì cố gắng neo lại các vùng đã bôi đậm theo nội dung mới. */
  const changeContext = useCallback((next: string) => {
    setDraft((prev) => {
      const wasAuto = !prev.title.trim() || prev.title.trim() === titleFromTargets(prev.context, prev.targets);

      const moved: TargetRange[] = [];
      let searchFrom = 0;
      for (const range of prev.targets) {
        const word = prev.context.slice(range.start, range.end);
        if (next.slice(range.start, range.end) === word) {
          moved.push(range);
          searchFrom = Math.max(searchFrom, range.end);
          continue;
        }
        const index = next.indexOf(word, searchFrom);
        if (index !== -1) {
          moved.push({ start: index, end: index + word.length });
          searchFrom = index + word.length;
        }
        // Không tìm thấy thì bỏ vùng đó — người dùng bôi lại ở bước 2.
      }

      const targets = normalizeRanges(next, moved);
      return {
        ...prev,
        context: next,
        targets,
        title: wasAuto ? titleFromTargets(next, targets) : prev.title,
      };
    });
    setError(null);
  }, []);

  const goTo = useCallback(
    (step: StepId) => {
      navigate(`${basePath}/${step}${location.search}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [basePath, location.search, navigate],
  );

  const save = useCallback(() => {
    const clean = normalizeDraft(draft);
    if (!clean.context.trim()) {
      setError('Chưa có ngữ cảnh.');
      goTo('step-1');
      return;
    }
    if (clean.targets.length === 0) {
      setError('Chưa đánh dấu từ mục tiêu.');
      goTo('step-2');
      return;
    }

    try {
      if (mode === 'edit' && id) {
        updateEntry(id, clean);
        navigate(backTo);
      } else {
        const created = addEntry(clean);
        clearRawDraft();
        // Tạo mới thì về danh sách và neo đúng thẻ vừa tạo.
        navigate(`${backTo}${backTo.includes('#') ? '' : `#e-${created.id}`}`);
      }
    } catch {
      setError('Không lưu được — có thể bộ nhớ trình duyệt đã đầy.');
    }
  }, [addEntry, backTo, draft, goTo, id, mode, navigate, updateEntry]);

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
    return <Navigate to={`${basePath}/step-1${location.search}`} replace />;
  }
  const reachableIndex = furthestReachableIndex(draft);
  const currentIndex = stepIndexOf(stepId);
  if (currentIndex > reachableIndex) {
    return <Navigate to={`${basePath}/${WIZARD_STEPS[reachableIndex].id}${location.search}`} replace />;
  }

  const next = () => goTo(WIZARD_STEPS[Math.min(currentIndex + 1, WIZARD_STEPS.length - 1)].id);
  const back = () => goTo(WIZARD_STEPS[Math.max(currentIndex - 1, 0)].id);

  function cancel() {
    if (mode === 'create') {
      clearRawDraft();
      setDraft(createEmptyDraft());
    }
    navigate(backTo);
  }

  const saveable = canSaveDraft(draft);

  return (
    <main className="wrap">
      <h1>{mode === 'create' ? 'Tạo từ vựng mới' : 'Sửa từ vựng'}</h1>
      <p className="sub">
        Một “từ vựng” gồm: ngữ cảnh gốc + từ mục tiêu + giải mã + từ thay thế + các ngữ cảnh thay
        thế. Chỉ ngữ cảnh và từ mục tiêu là bắt buộc.
      </p>

      <Stepper current={stepId} reachableIndex={reachableIndex} onGo={goTo} />

      {stepId !== 'review' && (
        <div className="quick-save">
          <span className="hint-inline">
            {saveable
              ? 'Đủ dữ liệu để lưu — không cần đi hết các bước.'
              : 'Cần ngữ cảnh và ít nhất một từ mục tiêu mới lưu được.'}
          </span>
          <div className="spacer" />
          <button type="button" className="btn primary sm" disabled={!saveable} onClick={save}>
            💾 {mode === 'create' ? 'Lưu từ vựng ngay' : 'Lưu thay đổi ngay'}
          </button>
        </div>
      )}

      {error && stepId !== 'review' && <p className="error-text">{error}</p>}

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
        <StepTarget
          draft={draft}
          onPatch={patch}
          onTargetsChange={changeTargets}
          onNext={next}
          onBack={back}
        />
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
