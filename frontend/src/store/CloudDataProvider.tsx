import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { CloudError, saveCloudData } from '../lib/cloud';
import { newId } from '../lib/id';
import { nextMark, type Collection, type CollectionDraft, type VocabDraft, type VocabEntry } from '../types';
import { CollectionContext, type CollectionStore } from './collectionContext';
import { VocabContext, type VocabStore } from './vocabContext';

interface CloudState {
  entries: VocabEntry[];
  collections: Collection[];
}

interface CloudDataProviderProps {
  token: string;
  initialEntries: VocabEntry[];
  initialCollections: Collection[];
  children: ReactNode;
}

/**
 * Thay thế VocabProvider + CollectionProvider cũ: một state gộp duy nhất,
 * mỗi thay đổi (thêm/sửa/xoá từ hay bộ sưu tập) ghi thẳng lên cloud bằng
 * MỘT request PUT chứa cả entries lẫn collections, để không có chuyện hai
 * request ghi đè lẫn nhau khi một hành động đụng tới cả hai (vd xoá từ thì
 * cũng phải gỡ nó khỏi các bộ sưu tập).
 */
export function CloudDataProvider({
  token,
  initialEntries,
  initialCollections,
  children,
}: CloudDataProviderProps) {
  const [state, setState] = useState<CloudState>({
    entries: initialEntries,
    collections: initialCollections,
  });
  const [saveError, setSaveError] = useState<string | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const persist = useCallback(
    (next: CloudState) => {
      stateRef.current = next;
      setState(next);
      setSaveError(null);
      saveCloudData(token, next.entries, next.collections).catch((error: unknown) => {
        setSaveError(
          error instanceof CloudError ? error.message : 'Không lưu được lên cloud — kiểm tra mạng.',
        );
      });
    },
    [token],
  );

  const retrySave = useCallback(() => persist(stateRef.current), [persist]);

  // --- Từ vựng ---
  const addEntry = useCallback(
    (draft: VocabDraft): VocabEntry => {
      const now = new Date().toISOString();
      const entry: VocabEntry = { ...draft, id: newId(), mark: 'none', createdAt: now, updatedAt: now };
      persist({ ...stateRef.current, entries: [entry, ...stateRef.current.entries] });
      return entry;
    },
    [persist],
  );

  const updateEntry = useCallback(
    (id: string, draft: VocabDraft) => {
      const now = new Date().toISOString();
      persist({
        ...stateRef.current,
        entries: stateRef.current.entries.map((entry) =>
          entry.id === id ? { ...entry, ...draft, updatedAt: now } : entry,
        ),
      });
    },
    [persist],
  );

  const cycleMark = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      persist({
        ...stateRef.current,
        entries: stateRef.current.entries.map((entry) =>
          entry.id === id ? { ...entry, mark: nextMark(entry.mark), updatedAt: now } : entry,
        ),
      });
    },
    [persist],
  );

  const removeEntry = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      const affected = stateRef.current.collections.some((item) => item.entryIds.includes(id));
      persist({
        entries: stateRef.current.entries.filter((entry) => entry.id !== id),
        collections: affected
          ? stateRef.current.collections.map((item) =>
              item.entryIds.includes(id)
                ? { ...item, entryIds: item.entryIds.filter((entryId) => entryId !== id), updatedAt: now }
                : item,
            )
          : stateRef.current.collections,
      });
    },
    [persist],
  );

  const getEntry = useCallback(
    (id: string) => stateRef.current.entries.find((entry) => entry.id === id),
    [],
  );

  const replaceAllEntries = useCallback(
    (entries: VocabEntry[]) => persist({ ...stateRef.current, entries }),
    [persist],
  );

  // --- Bộ sưu tập ---
  const touchCollection = useCallback(
    (id: string, change: (item: Collection) => Collection) => {
      const now = new Date().toISOString();
      persist({
        ...stateRef.current,
        collections: stateRef.current.collections.map((item) =>
          item.id === id ? { ...change(item), updatedAt: now } : item,
        ),
      });
    },
    [persist],
  );

  const addCollection = useCallback(
    (draft: CollectionDraft): Collection => {
      const now = new Date().toISOString();
      const collection: Collection = { ...draft, id: newId(), createdAt: now, updatedAt: now };
      persist({ ...stateRef.current, collections: [collection, ...stateRef.current.collections] });
      return collection;
    },
    [persist],
  );

  const updateCollection = useCallback(
    (id: string, draft: CollectionDraft) => touchCollection(id, (item) => ({ ...item, ...draft })),
    [touchCollection],
  );

  const removeCollection = useCallback(
    (id: string) =>
      persist({
        ...stateRef.current,
        collections: stateRef.current.collections.filter((item) => item.id !== id),
      }),
    [persist],
  );

  const getCollection = useCallback(
    (id: string) => stateRef.current.collections.find((item) => item.id === id),
    [],
  );

  const toggleEntry = useCallback(
    (collectionId: string, entryId: string) =>
      touchCollection(collectionId, (item) => ({
        ...item,
        entryIds: item.entryIds.includes(entryId)
          ? item.entryIds.filter((id) => id !== entryId)
          : [...item.entryIds, entryId],
      })),
    [touchCollection],
  );

  const detachEntry = useCallback(
    (entryId: string) => {
      const affected = stateRef.current.collections.some((item) => item.entryIds.includes(entryId));
      if (!affected) return;
      const now = new Date().toISOString();
      persist({
        ...stateRef.current,
        collections: stateRef.current.collections.map((item) =>
          item.entryIds.includes(entryId)
            ? { ...item, entryIds: item.entryIds.filter((id) => id !== entryId), updatedAt: now }
            : item,
        ),
      });
    },
    [persist],
  );

  const replaceAllCollections = useCallback(
    (collections: Collection[]) => persist({ ...stateRef.current, collections }),
    [persist],
  );

  const vocabStore = useMemo<VocabStore>(
    () => ({
      entries: state.entries,
      addEntry,
      updateEntry,
      cycleMark,
      removeEntry,
      getEntry,
      replaceAll: replaceAllEntries,
    }),
    [state.entries, addEntry, updateEntry, cycleMark, removeEntry, getEntry, replaceAllEntries],
  );

  const collectionStore = useMemo<CollectionStore>(
    () => ({
      collections: state.collections,
      addCollection,
      updateCollection,
      removeCollection,
      getCollection,
      toggleEntry,
      detachEntry,
      replaceAll: replaceAllCollections,
    }),
    [
      state.collections,
      addCollection,
      updateCollection,
      removeCollection,
      getCollection,
      toggleEntry,
      detachEntry,
      replaceAllCollections,
    ],
  );

  return (
    <VocabContext.Provider value={vocabStore}>
      <CollectionContext.Provider value={collectionStore}>
        {children}
        {saveError && (
          <div className="notice error cloud-save-banner" role="alert">
            ⚠ {saveError}
            <button type="button" className="btn ghost" onClick={retrySave}>
              Thử lưu lại
            </button>
          </div>
        )}
      </CollectionContext.Provider>
    </VocabContext.Provider>
  );
}
