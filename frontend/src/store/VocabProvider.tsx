import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { newId } from '../lib/id';
import { loadEntries, saveEntries } from '../storage/vocabStorage';
import type { VocabDraft, VocabEntry } from '../types';
import { useCollectionStore } from './collectionContext';
import { VocabContext, type VocabStore } from './vocabContext';

/** Phải nằm *bên trong* <CollectionProvider>: xoá một từ thì gỡ nó khỏi mọi bộ sưu tập. */
export function VocabProvider({ children }: { children: ReactNode }) {
  const { detachEntry } = useCollectionStore();

  // Đọc localStorage đúng một lần khi khởi tạo state.
  const [entries, setEntries] = useState<VocabEntry[]>(() => loadEntries());

  // Ghi xuống localStorage ngay trong hàm cập nhật để state và ổ đĩa không lệch nhau.
  const commit = useCallback((next: VocabEntry[]) => {
    saveEntries(next);
    setEntries(next);
  }, []);

  // Giữ tham chiếu mới nhất để các hàm dưới đây không phụ thuộc vào `entries`.
  const entriesRef = useRef(entries);
  entriesRef.current = entries;

  const addEntry = useCallback(
    (draft: VocabDraft): VocabEntry => {
      const now = new Date().toISOString();
      const entry: VocabEntry = { ...draft, id: newId(), createdAt: now, updatedAt: now };
      commit([entry, ...entriesRef.current]);
      return entry;
    },
    [commit],
  );

  const updateEntry = useCallback(
    (id: string, draft: VocabDraft) => {
      const now = new Date().toISOString();
      commit(
        entriesRef.current.map((entry) =>
          entry.id === id ? { ...entry, ...draft, updatedAt: now } : entry,
        ),
      );
    },
    [commit],
  );

  const removeEntry = useCallback(
    (id: string) => {
      commit(entriesRef.current.filter((entry) => entry.id !== id));
      detachEntry(id);
    },
    [commit, detachEntry],
  );

  const getEntry = useCallback((id: string) => entriesRef.current.find((entry) => entry.id === id), []);

  const replaceAll = useCallback((next: VocabEntry[]) => commit(next), [commit]);

  const store = useMemo<VocabStore>(
    () => ({ entries, addEntry, updateEntry, removeEntry, getEntry, replaceAll }),
    [entries, addEntry, updateEntry, removeEntry, getEntry, replaceAll],
  );

  return <VocabContext.Provider value={store}>{children}</VocabContext.Provider>;
}
