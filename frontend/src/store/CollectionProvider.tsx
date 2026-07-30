import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { newId } from '../lib/id';
import { loadCollections, saveCollections } from '../storage/vocabStorage';
import type { Collection, CollectionDraft } from '../types';
import { CollectionContext, type CollectionStore } from './collectionContext';

export function CollectionProvider({ children }: { children: ReactNode }) {
  const [collections, setCollections] = useState<Collection[]>(() => loadCollections());

  // Ghi xuống localStorage ngay trong hàm cập nhật để state và ổ đĩa không lệch nhau.
  const commit = useCallback((next: Collection[]) => {
    saveCollections(next);
    setCollections(next);
  }, []);

  // Giữ tham chiếu mới nhất để các hàm dưới đây không phụ thuộc vào `collections`.
  const ref = useRef(collections);
  ref.current = collections;

  const touch = useCallback(
    (id: string, change: (item: Collection) => Collection) => {
      const now = new Date().toISOString();
      commit(ref.current.map((item) => (item.id === id ? { ...change(item), updatedAt: now } : item)));
    },
    [commit],
  );

  const addCollection = useCallback(
    (draft: CollectionDraft): Collection => {
      const now = new Date().toISOString();
      const collection: Collection = { ...draft, id: newId(), createdAt: now, updatedAt: now };
      commit([collection, ...ref.current]);
      return collection;
    },
    [commit],
  );

  const updateCollection = useCallback(
    (id: string, draft: CollectionDraft) => touch(id, (item) => ({ ...item, ...draft })),
    [touch],
  );

  const removeCollection = useCallback(
    (id: string) => commit(ref.current.filter((item) => item.id !== id)),
    [commit],
  );

  const getCollection = useCallback((id: string) => ref.current.find((item) => item.id === id), []);

  const toggleEntry = useCallback(
    (collectionId: string, entryId: string) =>
      touch(collectionId, (item) => ({
        ...item,
        entryIds: item.entryIds.includes(entryId)
          ? item.entryIds.filter((id) => id !== entryId)
          : [...item.entryIds, entryId],
      })),
    [touch],
  );

  const detachEntry = useCallback(
    (entryId: string) => {
      const affected = ref.current.some((item) => item.entryIds.includes(entryId));
      if (!affected) return;
      const now = new Date().toISOString();
      commit(
        ref.current.map((item) =>
          item.entryIds.includes(entryId)
            ? { ...item, entryIds: item.entryIds.filter((id) => id !== entryId), updatedAt: now }
            : item,
        ),
      );
    },
    [commit],
  );

  const replaceAll = useCallback((next: Collection[]) => commit(next), [commit]);

  const store = useMemo<CollectionStore>(
    () => ({
      collections,
      addCollection,
      updateCollection,
      removeCollection,
      getCollection,
      toggleEntry,
      detachEntry,
      replaceAll,
    }),
    [
      collections,
      addCollection,
      updateCollection,
      removeCollection,
      getCollection,
      toggleEntry,
      detachEntry,
      replaceAll,
    ],
  );

  return <CollectionContext.Provider value={store}>{children}</CollectionContext.Provider>;
}
