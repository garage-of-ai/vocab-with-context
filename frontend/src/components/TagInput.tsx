import { useState } from 'react';

interface TagInputProps {
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
}

/** Ô nhập danh sách từ: gõ xong nhấn Enter để thêm, bấm × để bỏ. */
export function TagInput({ values, onChange, placeholder }: TagInputProps) {
  const [text, setText] = useState('');

  function add() {
    const value = text.trim();
    if (!value) return;
    if (values.some((item) => item.toLowerCase() === value.toLowerCase())) {
      setText('');
      return;
    }
    onChange([...values, value]);
    setText('');
  }

  return (
    <div>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <input
          type="text"
          value={text}
          placeholder={placeholder}
          style={{ flex: '1 1 240px', width: 'auto' }}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              add();
            }
          }}
        />
        <button type="button" className="btn sky" onClick={add} disabled={!text.trim()}>
          + Thêm
        </button>
      </div>

      {values.length > 0 && (
        <div className="tag-list" style={{ marginTop: 14 }}>
          {values.map((value) => (
            <span className="tag" key={value}>
              {value}
              <button
                type="button"
                className="x"
                aria-label={`Xoá ${value}`}
                onClick={() => onChange(values.filter((item) => item !== value))}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
