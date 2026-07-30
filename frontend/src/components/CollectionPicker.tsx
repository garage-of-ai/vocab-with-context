import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCollectionStore } from '../store/collectionContext';

/**
 * Nút "Bộ sưu tập" trên thẻ từ vựng: mở ra danh sách bộ sưu tập hiện có để
 * bật/tắt. Ở đây chỉ hiện *tên*, không hiện mô tả.
 */
export function CollectionPicker({ entryId }: { entryId: string }) {
  const { collections, toggleEntry } = useCollectionStore();
  const [open, setOpen] = useState(false);

  const memberOf = collections.filter((item) => item.entryIds.includes(entryId));

  return (
    <span className="collection-picker">
      <button
        type="button"
        className={memberOf.length > 0 ? 'btn sm lilac' : 'btn sm ghost'}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {memberOf.length > 0 ? `📚 ${memberOf.length} bộ sưu tập` : '📚 Thêm vào bộ sưu tập'}
      </button>

      {open && (
        <div className="picker-pop">
          <div className="panel-title">Chọn bộ sưu tập</div>

          {collections.length === 0 ? (
            <p className="hint-inline" style={{ margin: '0 0 10px' }}>
              Chưa có bộ sưu tập nào.
            </p>
          ) : (
            <ul className="picker-list">
              {collections.map((item) => {
                const checked = item.entryIds.includes(entryId);
                return (
                  <li key={item.id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleEntry(item.id, entryId)}
                      />
                      <span>{item.name}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="btn-row flat">
            <Link className="btn sm sky" to="/collections/new">
              + Tạo bộ sưu tập
            </Link>
            <button type="button" className="btn sm ghost" onClick={() => setOpen(false)}>
              Đóng
            </button>
          </div>
        </div>
      )}
    </span>
  );
}
