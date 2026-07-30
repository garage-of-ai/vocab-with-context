import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { bootstrapFromDataFile } from './storage/bootstrap';
import './styles/global.css';

const container = document.getElementById('root');
if (!container) throw new Error('Không tìm thấy #root trong index.html');

// Nạp file mồi *trước* khi render, để provider đọc localStorage đúng một lần
// và không phải xử lý trạng thái "đang tải".
void bootstrapFromDataFile().then(() => {
  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
