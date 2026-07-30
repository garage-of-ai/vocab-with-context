import { Fragment } from 'react';
import { parseSegments } from '../lib/markup';

interface RichTextProps {
  text: string;
  /** Bọc trong thẻ khối để giữ xuống dòng (mặc định) hay chèn inline. */
  as?: 'div' | 'span';
  className?: string;
}

/**
 * Hiện đoạn văn người dùng nhập: `**...**` thành in đậm, ký tự xuống dòng
 * giữ nguyên nhờ class `rich-text` (white-space: pre-wrap).
 */
export function RichText({ text, as = 'div', className = '' }: RichTextProps) {
  const Tag = as;
  const segments = parseSegments(text);

  return (
    <Tag className={`rich-text ${className}`.trim()}>
      {segments.map((segment, index) => (
        <Fragment key={index}>
          {segment.bold ? <strong>{segment.text}</strong> : segment.text}
        </Fragment>
      ))}
    </Tag>
  );
}
