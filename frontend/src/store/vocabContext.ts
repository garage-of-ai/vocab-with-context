import { createContext, useContext } from 'react';
import type { VocabDraft, VocabEntry } from '../types';

export interface VocabStore {
  entries: VocabEntry[];
  /** Từ vựng mới nhất đứng đầu. */
  addEntry: (draft: VocabDraft) => VocabEntry;
  updateEntry: (id: string, draft: VocabDraft) => void;
  /** Đổi mức đánh dấu khó nhớ: none → cần nhớ → khó nhớ → none. */
  cycleMark: (id: string) => void;
  removeEntry: (id: string) => void;
  getEntry: (id: string) => VocabEntry | undefined;
  replaceAll: (entries: VocabEntry[]) => void;
}

export const VocabContext = createContext<VocabStore | null>(null);

export function useVocabStore(): VocabStore {
  const store = useContext(VocabContext);
  if (!store) {
    throw new Error('useVocabStore phải được dùng bên trong <VocabProvider>.');
  }
  return store;
}
