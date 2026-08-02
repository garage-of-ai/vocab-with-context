import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  alternativesByLabel,
  CATEGORY_LABELS,
  displayTitleOf,
  hasDecoding,
  type DifficultyLabel,
  type VocabEntry,
} from '../types';
import { CollectionPicker } from './CollectionPicker';
import { ConfirmButton } from './ConfirmButton';
import { ContextSentence } from './ContextSentence';
import { MarkButton } from './MarkButton';
import { RichText } from './RichText';

type RevealKey = 'decoding' | 'synonyms' | DifficultyLabel;

interface RevealButton {
  key: RevealKey;
  label: string;
  className: string;
}

const REVEAL_BUTTONS: RevealButton[] = [
  { key: 'decoding', label: 'giải mã', className: 'btn sun sm' },
  { key: 'synonyms', label: 'từ thay thế', className: 'btn moss sm' },
  { key: 'equal', label: 'ngữ cảnh khác', className: 'btn sky sm' },
  { key: 'easier', label: 'ngữ cảnh dễ hơn', className: 'btn sage sm' },
  { key: 'harder', label: 'ngữ cảnh khó hơn', className: 'btn clay sm' },
];

interface VocabCardProps {
  entry: VocabEntry;
  index: number;
  onDelete: (id: string) => void;
  /** Bấm để đổi mức đánh dấu khó nhớ (none → cần nhớ → khó nhớ → none). */
  onCycleMark: (id: string) => void;
  /** Đường dẫn quay lại sau khi sửa xong, kèm neo tới đúng thẻ này. */
  backTo: string;
  /** Ở trong một bộ sưu tập thì thay nút xoá bằng nút gỡ khỏi bộ sưu tập đó. */
  onRemoveFromCollection?: (id: string) => void;
}

export function VocabCard({
  entry,
  index,
  onDelete,
  onCycleMark,
  backTo,
  onRemoveFromCollection,
}: VocabCardProps) {
  const [revealed, setRevealed] = useState<Set<RevealKey>>(() => new Set());

  const title = displayTitleOf(entry);
  const decodings = entry.decodings.filter((item) => item.text.trim().length > 0);
  const equal = alternativesByLabel(entry, 'equal');
  const easier = alternativesByLabel(entry, 'easier');
  const harder = alternativesByLabel(entry, 'harder');

  const availability: Record<RevealKey, boolean> = {
    decoding: hasDecoding(entry),
    synonyms: entry.synonyms.length > 0,
    equal: equal.length > 0,
    easier: easier.length > 0,
    harder: harder.length > 0,
  };

  const editTo = `/vocab/${entry.id}/edit/step-1?back=${encodeURIComponent(backTo)}`;

  function toggle(key: RevealKey) {
    setRevealed((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  return (
    <article className="vocab-card" id={`e-${entry.id}`}>
      <div className="head">
        <span className="idx">#{index}</span>
        <span className="word">{title}</span>
        {entry.category !== 'general' && (
          <span className={`badge cat-${entry.category}`}>{CATEGORY_LABELS[entry.category]}</span>
        )}
        {entry.source && <span className="src">— {entry.source}</span>}
        <div className="spacer" />
        <CollectionPicker entryId={entry.id} />
        <Link className="btn sm ghost" to={editTo}>
          Sửa
        </Link>
        {onRemoveFromCollection ? (
          <ConfirmButton
            label="Gỡ khỏi bộ sưu tập"
            question="Gỡ từ này khỏi bộ sưu tập? (từ vựng vẫn còn)"
            confirmLabel="Gỡ"
            onConfirm={() => onRemoveFromCollection(entry.id)}
          />
        ) : (
          <ConfirmButton
            label="Xoá"
            question="Xoá hẳn từ này?"
            onConfirm={() => onDelete(entry.id)}
          />
        )}
        <MarkButton mark={entry.mark} onCycle={() => onCycleMark(entry.id)} />
      </div>

      <div className="body">
        <ContextSentence text={entry.context} targets={entry.targets} />

        <div className="reveal-row">
          {REVEAL_BUTTONS.map((button) => {
            const available = availability[button.key];
            const shown = revealed.has(button.key);
            return (
              <button
                type="button"
                key={button.key}
                className={button.className}
                disabled={!available}
                aria-pressed={shown}
                onClick={() => toggle(button.key)}
              >
                {shown ? 'Ẩn' : 'Hiện'} {button.label}
              </button>
            );
          })}
        </div>

        {revealed.has('decoding') && (
          <div className="panel meaning">
            <div className="panel-title">
              Giải mã{decodings.length > 1 ? ` (${decodings.length} thẻ)` : ''}
            </div>
            {decodings.map((item, position) => (
              <RichText
                key={item.id}
                text={item.text}
                className={position > 0 ? 'spaced decoding-card' : ''}
              />
            ))}
          </div>
        )}

        {revealed.has('synonyms') && (
          <div className="panel syn">
            <div className="panel-title">Từ thay thế</div>
            <div className="tag-list">
              {entry.synonyms.map((word) => (
                <span className="tag" key={word}>
                  {word}
                </span>
              ))}
            </div>
          </div>
        )}

        {revealed.has('equal') && (
          <AlternativePanel title="Ngữ cảnh tương đương" className="ctx" items={equal} />
        )}
        {revealed.has('easier') && (
          <AlternativePanel title="Ngữ cảnh dễ hơn" className="easier" items={easier} />
        )}
        {revealed.has('harder') && (
          <AlternativePanel title="Ngữ cảnh khó hơn" className="harder" items={harder} />
        )}
      </div>
    </article>
  );
}

function AlternativePanel({
  title,
  className,
  items,
}: {
  title: string;
  className: string;
  items: { id: string; sentence: string }[];
}) {
  return (
    <div className={`panel ${className}`}>
      <div className="panel-title">{title}</div>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <RichText text={item.sentence} />
          </li>
        ))}
      </ul>
    </div>
  );
}
