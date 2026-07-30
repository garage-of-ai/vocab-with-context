import { Link } from 'react-router-dom';
import { useCollectionStore } from '../store/collectionContext';
import { useVocabStore } from '../store/vocabContext';

export function HomePage() {
  const { entries } = useVocabStore();
  const { collections } = useCollectionStore();
  const alternativeCount = entries.reduce((total, entry) => total + entry.alternatives.length, 0);

  return (
    <main className="wrap">
      <h1>Vocab with Context</h1>
      <p className="sub">
        Từ vựng ở đây không đứng một mình: mỗi từ luôn gắn với câu chứa nó, cộng thêm phần giải mã,
        từ thay thế và các ngữ cảnh khác ở ba mức độ khó.
      </p>

      <div className="toolbar">
        <span className="count">{entries.length} từ vựng</span>
        <span className="count">{alternativeCount} ngữ cảnh thay thế</span>
        <span className="count">{collections.length} bộ sưu tập</span>
        <div className="spacer" />
        <Link className="btn sm primary" to="/create/step-1">
          + Tạo từ vựng
        </Link>
      </div>

      <div className="card">
        <h2 className="card-title">
          <span className="num">1</span> Tạo từ vựng
        </h2>
        <p className="sub tight">
          Wizard 5 bước: nhập ngữ cảnh → bôi đậm từ mục tiêu → giải mã → từ thay thế → ngữ cảnh thay
          thế kèm nhãn dễ hơn / tương đương / khó hơn, rồi xem lại trước khi lưu.
        </p>
        <Link className="btn primary" to="/create/step-1">
          Tạo từ vựng →
        </Link>
      </div>

      <div className="card">
        <h2 className="card-title">
          <span className="num">2</span> Học
        </h2>
        <p className="sub tight">
          Danh sách từ vựng chỉ hiện câu ngữ cảnh với từ mục tiêu được đánh dấu. Năm nút để lật mở
          từng phần đã ẩn; phần nào chưa nhập thì nút đó bị khoá.
        </p>
        <Link className="btn sky" to="/learn">
          Vào học →
        </Link>
      </div>

      <div className="card">
        <h2 className="card-title">
          <span className="num">3</span> Bộ sưu tập
        </h2>
        <p className="sub tight">
          Gom từ vựng thành từng nhóm theo chủ đề hay theo bài đọc. Mở một bộ sưu tập ra là học đúng
          nhóm đó, với cùng năm nút lật mở như màn Học.
        </p>
        <Link className="btn lilac" to="/collections">
          Xem bộ sưu tập →
        </Link>
      </div>

      <div className="card">
        <h2 className="card-title">
          <span className="num">4</span> Kiểm tra
        </h2>
        <p className="sub tight">Chưa phát triển ở lần này — tab đã bị khoá sẵn trên thanh điều hướng.</p>
        <Link className="btn ghost" to="/test">
          Xem trang placeholder →
        </Link>
      </div>

      <div className="card">
        <h2 className="card-title">
          <span className="num">⚑</span> Dữ liệu của bạn
        </h2>
        <p className="sub tight">
          Dữ liệu nằm trong localStorage của trình duyệt — gắn với cả số port, nên hãy xuất một file
          JSON sao lưu sau mỗi buổi học. Đặt file đó cạnh <code>index.html</code> là lần sau app tự
          nạp lại.
        </p>
        <Link className="btn sun" to="/data">
          Xuất / nhập dữ liệu →
        </Link>
      </div>
    </main>
  );
}
