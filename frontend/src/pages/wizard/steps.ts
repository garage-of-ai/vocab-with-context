import { isValidRange } from '../../lib/selection';
import type { VocabDraft } from '../../types';

export type StepId = 'step-1' | 'step-2' | 'step-3' | 'step-4' | 'step-5' | 'review';

export interface StepMeta {
  id: StepId;
  /** Số hiển thị trên chip. */
  mark: string;
  title: string;
}

export const WIZARD_STEPS: StepMeta[] = [
  { id: 'step-1', mark: '1', title: 'Ngữ cảnh' },
  { id: 'step-2', mark: '2', title: 'Từ mục tiêu' },
  { id: 'step-3', mark: '3', title: 'Giải mã' },
  { id: 'step-4', mark: '4', title: 'Từ thay thế' },
  { id: 'step-5', mark: '5', title: 'Ngữ cảnh thay thế' },
  { id: 'review', mark: '✓', title: 'Xem lại' },
];

export function isStepId(value: string | undefined): value is StepId {
  return WIZARD_STEPS.some((step) => step.id === value);
}

export function stepIndexOf(id: StepId): number {
  return WIZARD_STEPS.findIndex((step) => step.id === id);
}

/**
 * Chỉ số bước xa nhất người dùng được phép tới với dữ liệu hiện có.
 * Bước 4, 5 không bắt buộc nhập nên chỉ chặn tới hết bước 3.
 */
export function furthestReachableIndex(draft: VocabDraft): number {
  if (!draft.context.trim()) return 0;
  if (!isValidRange(draft.context, draft.targetStart, draft.targetEnd)) return 1;
  if (!draft.decoding.trim()) return 2;
  return WIZARD_STEPS.length - 1;
}
