import { Link } from 'react-router-dom';
import { VocabList } from '../components/VocabList';
import { makeSampleEntries } from '../data/sampleEntries';
import { useVocabStore } from '../store/vocabContext';

export function LearnPage() {
  const { entries, replaceAll } = useVocabStore();

  if (entries.length === 0) {
    return (
      <main className="wrap">
        <h1>Học</h1>
        <p className="sub">Chưa có từ vựng nào cả.</p>

        <div className="card empty-state">
          <div className="emoji" aria-hidden="true">
            🌱
          </div>
          <h2>Bắt đầu từ từ vựng đầu tiên</h2>
          <p className="sub center-narrow">
            Mỗi từ vựng ở đây luôn đi kèm ngữ cảnh chứa nó. Tạo một từ, hoặc nạp vài từ mẫu để xem
            thử màn Học trông thế nào.
          </p>
          <div className="btn-row center">
            <Link className="btn primary" to="/create/step-1">
              + Tạo từ vựng
            </Link>
            <button type="button" className="btn sky" onClick={() => replaceAll(makeSampleEntries())}>
              Nạp 3 từ mẫu
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="wrap">
      <h1>Học</h1>
      <p className="sub">
        Mỗi thẻ chỉ hiện ngữ cảnh gốc. Bấm từng nút để lật mở phần bạn muốn xem, và bấm nút đánh dấu
        để ghi lại những từ khó nhớ.
      </p>

      <VocabList entries={entries} />
    </main>
  );
}
