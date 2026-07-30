import { createContext, useContext } from 'react';
import type { Collection, CollectionDraft } from '../types';

export interface CollectionStore {
  collections: Collection[];
  addCollection: (draft: CollectionDraft) => Collection;
  updateCollection: (id: string, draft: CollectionDraft) => void;
  removeCollection: (id: string) => void;
  getCollection: (id: string) => Collection | undefined;
  /** Bật/tắt một từ vựng trong một bộ sưu tập. */
  toggleEntry: (collectionId: string, entryId: string) => void;
  /** Gỡ một từ vựng khỏi *mọi* bộ sưu tập — gọi khi xoá từ đó. */
  detachEntry: (entryId: string) => void;
  replaceAll: (collections: Collection[]) => void;
}

export const CollectionContext = createContext<CollectionStore | null>(null);

export function useCollectionStore(): CollectionStore {
  const store = useContext(CollectionContext);
  if (!store) {
    throw new Error('useCollectionStore phải được dùng bên trong <CollectionProvider>.');
  }
  return store;
}
