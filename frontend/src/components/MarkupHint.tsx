import { hasBoldMarkup } from '../lib/markup';
import { RichText } from './RichText';

/**
 * Nhắc cú pháp `**...**` cho các ô nhập tự do, kèm bản xem trước khi người
 * dùng đã dùng tới nó — để thấy ngay mình bọc đúng chỗ hay chưa.
 */
export function MarkupHint({ value }: { value: string }) {
  return (
    <>
      <p className="hint-inline markup-hint">
        Được xuống dòng thoải mái. Muốn in đậm phần nào thì tự bọc nó trong hai dấu sao:{' '}
        <code>**như thế này**</code>.
      </p>
      {hasBoldMarkup(value) && (
        <div className="panel preview">
          <div className="panel-title">Xem trước</div>
          <RichText text={value} />
        </div>
      )}
    </>
  );
}
