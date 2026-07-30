import { Link } from 'react-router-dom';
import { ConfirmButton } from '../components/ConfirmButton';
import { useCollectionStore } from '../store/collectionContext';
import { useVocabStore } from '../store/vocabContext';

export function CollectionsPage() {
  const { collections, removeCollection } = useCollectionStore();
  const { entries } = useVocabStore();

  return (
    <main className="wrap">
      <h1>Bộ sưu tập</h1>
      <p className="sub">
        Gom các từ vựng thành từng nhóm theo chủ đề, theo bài đọc, hay theo bất cứ tiêu chí nào bạn
        muốn. Một từ có thể nằm trong nhiều bộ sưu tập.
      </p>

      <div className="toolbar">
        <span className="count">{collections.length} bộ sưu tập</span>
        <span className="count">{entries.length} từ vựng</span>
        <div className="spacer" />
        <Link className="btn sm primary" to="/collections/new">
          + Tạo bộ sưu tập
        </Link>
      </div>

      {collections.length === 0 ? (
        <div className="card empty-state">
          <div className="emoji" aria-hidden="true">
            📚
          </div>
          <h2>Chưa có bộ sưu tập nào</h2>
          <p className="sub center-narrow">
            Tạo một bộ sưu tập rồi chọn những từ vựng bạn muốn đưa vào. Sau này bạn cũng có thể thêm
            từ vào bộ sưu tập ngay trên thẻ từ vựng ở màn Học.
          </p>
          <div className="btn-row center">
            <Link className="btn primary" to="/collections/new">
              + Tạo bộ sưu tập
            </Link>
          </div>
        </div>
      ) : (
        collections.map((collection) => (
          <article className="card collection-card" key={collection.id}>
            <div className="collection-head">
              <h2 className="collection-name">
                <Link to={`/collections/${collection.id}`}>{collection.name}</Link>
              </h2>
              <span className="count">{collection.entryIds.length} từ</span>
            </div>

            {collection.description.trim() && (
              <p className="sub tight collection-desc">{collection.description}</p>
            )}

            <div className="btn-row flat">
              <Link className="btn sm sky" to={`/collections/${collection.id}`}>
                Xem từ vựng →
              </Link>
              <Link className="btn sm ghost" to={`/collections/${collection.id}/edit`}>
                Sửa
              </Link>
              <ConfirmButton
                label="Xoá"
                question="Xoá bộ sưu tập này? (các từ vựng bên trong vẫn còn)"
                onConfirm={() => removeCollection(collection.id)}
              />
            </div>
          </article>
        ))
      )}
    </main>
  );
}
