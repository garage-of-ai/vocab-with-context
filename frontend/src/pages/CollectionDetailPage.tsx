import { Link, useParams } from 'react-router-dom';
import { VocabList } from '../components/VocabList';
import { useCollectionStore } from '../store/collectionContext';
import { useVocabStore } from '../store/vocabContext';

export function CollectionDetailPage() {
  const { id } = useParams();
  const { entries } = useVocabStore();
  const { collections, toggleEntry } = useCollectionStore();

  const collection = collections.find((item) => item.id === id);

  if (!collection) {
    return (
      <main className="wrap">
        <h1>Không tìm thấy bộ sưu tập</h1>
        <div className="notice warn">
          Bộ sưu tập này không còn trong dữ liệu — có thể nó đã bị xoá.
          <div className="btn-row">
            <Link className="btn primary" to="/collections">
              Về danh sách bộ sưu tập
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // Giữ đúng thứ tự người dùng đã thêm; id trỏ tới từ đã xoá thì bỏ qua.
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const items = collection.entryIds
    .map((entryId) => byId.get(entryId))
    .filter((entry): entry is NonNullable<typeof entry> => entry !== undefined);

  return (
    <main className="wrap">
      <p className="crumb">
        <Link to="/collections">← Bộ sưu tập</Link>
      </p>
      <h1>{collection.name}</h1>
      {collection.description.trim() ? (
        <p className="sub">{collection.description}</p>
      ) : (
        <p className="sub">Bộ sưu tập này chưa có mô tả.</p>
      )}

      {items.length === 0 ? (
        <div className="card empty-state">
          <div className="emoji" aria-hidden="true">
            🍃
          </div>
          <h2>Bộ sưu tập đang trống</h2>
          <p className="sub center-narrow">
            Thêm từ vựng bằng cách sửa bộ sưu tập, hoặc bấm “Thêm vào bộ sưu tập” ngay trên thẻ từ
            vựng ở màn Học.
          </p>
          <div className="btn-row center">
            <Link className="btn primary" to={`/collections/${collection.id}/edit`}>
              Thêm từ vựng →
            </Link>
          </div>
        </div>
      ) : (
        <VocabList
          entries={items}
          onRemoveFromCollection={(entryId) => toggleEntry(collection.id, entryId)}
          actions={
            <Link className="btn sm ghost" to={`/collections/${collection.id}/edit`}>
              Sửa bộ sưu tập
            </Link>
          }
        />
      )}
    </main>
  );
}
