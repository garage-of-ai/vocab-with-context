import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
  url: 'http://localhost/',
  pretendToBeVisual: true,
});

const g = globalThis as unknown as Record<string, unknown>;
g.window = dom.window;
g.document = dom.window.document;
Object.defineProperty(globalThis, 'navigator', {
  value: dom.window.navigator,
  configurable: true,
});
g.HTMLElement = dom.window.HTMLElement;
g.Node = dom.window.Node;
g.NodeFilter = dom.window.NodeFilter;
g.Event = dom.window.Event;
g.MouseEvent = dom.window.MouseEvent;
g.KeyboardEvent = dom.window.KeyboardEvent;
g.getComputedStyle = dom.window.getComputedStyle;
g.requestAnimationFrame = (cb: FrameRequestCallback) => setTimeout(() => cb(Date.now()), 0);
g.cancelAnimationFrame = (id: number) => clearTimeout(id);
g.IS_REACT_ACT_ENVIRONMENT = true;
dom.window.scrollTo = () => {};
// jsdom chưa có scrollIntoView — VocabList dùng nó để cuộn về thẻ vừa sửa.
dom.window.HTMLElement.prototype.scrollIntoView = () => {};

const { createRoot } = await import('react-dom/client');
const { act } = await import('react');
const { App } = await import('../src/App');
const React = (await import('react')).default;

const { document } = dom.window;
let failures = 0;

function check(name: string, condition: boolean, extra?: unknown) {
  if (condition) console.log('  ok  ', name);
  else {
    failures += 1;
    console.log('  FAIL', name, extra ?? '');
  }
}

function text(): string {
  return document.body.textContent ?? '';
}

function findByText<T extends Element>(selector: string, needle: string): T | undefined {
  return [...document.querySelectorAll(selector)].find((el) =>
    (el.textContent ?? '').includes(needle),
  ) as T | undefined;
}

async function click(el: Element | undefined, label: string) {
  if (!el) {
    failures += 1;
    console.log('  FAIL', `không tìm thấy phần tử để bấm: ${label}`);
    return;
  }
  await act(async () => {
    el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true }));
  });
}

/** Gõ vào input/textarea đúng cách để React nhận được onChange. */
async function type(el: HTMLTextAreaElement | HTMLInputElement, value: string) {
  const proto =
    el.tagName === 'TEXTAREA' ? dom.window.HTMLTextAreaElement.prototype : dom.window.HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')!.set!;
  await act(async () => {
    setter.call(el, value);
    el.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  });
}

async function navigate(path: string) {
  await act(async () => {
    dom.window.history.pushState({}, '', path);
    dom.window.dispatchEvent(new dom.window.PopStateEvent('popstate'));
  });
}

/** Đợi các promise (fetch giả lập, .then chain của CloudDataProvider) chạy xong rồi mới đọc DOM. */
async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

console.log('Cloud backend (giả lập /api/data)');
let cloud: { entries: unknown[]; collections: unknown[] } = { entries: [], collections: [] };
{
  const { saveCloudToken } = await import('../src/lib/cloud');
  // Đăng nhập sẵn để CloudGate không dừng ở màn hình nhập mật khẩu.
  saveCloudToken('test-token');

  const jsonHeaders = { get: (name: string) => (name === 'content-type' ? 'application/json' : null) };

  g.fetch = ((_url: unknown, init?: RequestInit) => {
    const method = init?.method ?? 'GET';
    if (method === 'PUT') {
      const body = JSON.parse(String(init?.body ?? '{}')) as { entries: unknown[]; collections: unknown[] };
      cloud = { entries: body.entries, collections: body.collections };
      return Promise.resolve({
        ok: true,
        status: 200,
        headers: jsonHeaders,
        json: () => Promise.resolve({ ok: true }),
      } as unknown as Response);
    }
    return Promise.resolve({
      ok: true,
      status: 200,
      headers: jsonHeaders,
      json: () => Promise.resolve({ version: 2, exportedAt: '', ...cloud }),
    } as unknown as Response);
  }) as typeof fetch;
}

const root = createRoot(document.getElementById('root')!);
await act(async () => {
  root.render(React.createElement(App));
});
await flush();
check('qua khỏi màn đăng nhập cloud', document.querySelectorAll('.tab').length === 5);

console.log('Trang chủ');
check('render được', text().includes('Vocab with Context'));
check('có 4 tab + tab Kiểm tra bị khoá', document.querySelectorAll('.tab').length === 5);
check('có tab Bộ sưu tập', findByText('.tab', 'Bộ sưu tập') !== undefined);
check('tab Kiểm tra disabled', document.querySelector('.tab.disabled')?.textContent?.includes('Kiểm tra') === true);
check('đếm 0 từ vựng', text().includes('0 từ vựng'));
check('đếm 0 bộ sưu tập', text().includes('0 bộ sưu tập'));

console.log('\nMàn Học — trạng thái rỗng');
await navigate('/learn');
check('hiện empty state', text().includes('Bắt đầu từ từ vựng đầu tiên'));
await click(findByText('button', 'Nạp 3 từ mẫu'), 'Nạp 3 từ mẫu');
await flush();
check('có 3 thẻ từ vựng', document.querySelectorAll('.vocab-card').length === 3, document.querySelectorAll('.vocab-card').length);
check('đã lưu lên cloud', JSON.stringify(cloud.entries).includes('crumble'));
check('từ mục tiêu được tô đậm', document.querySelector('.vocab-card mark.target')?.textContent === 'crumble');

console.log('\nMàn Học — 5 nút lật mở');
const firstCard = document.querySelectorAll('.vocab-card')[0];
const revealButtons = (card: Element) =>
  [...card.querySelectorAll('.reveal-row button')] as HTMLButtonElement[];
const buttons = revealButtons(firstCard);
check('đúng 5 nút', buttons.length === 5);
check('nhãn nút đúng thứ tự', buttons.map((b) => b.textContent).join('|') ===
  'Hiện giải mã|Hiện từ thay thế|Hiện ngữ cảnh khác|Hiện ngữ cảnh dễ hơn|Hiện ngữ cảnh khó hơn',
  buttons.map((b) => b.textContent).join('|'));
check('chưa bấm thì không lộ nội dung', !firstCard.textContent?.includes('vỡ vụn'));
await click(buttons[0], 'Hiện giải mã');
check('bấm -> hiện giải mã', firstCard.textContent?.includes('vỡ vụn') === true);
check('nhãn đổi thành Ẩn', (revealButtons(firstCard)[0].textContent ?? '') === 'Ẩn giải mã');
check('nhiều thẻ giải mã hiện đủ',
  firstCard.querySelectorAll('.panel.meaning .rich-text').length === 2,
  firstCard.querySelectorAll('.panel.meaning .rich-text').length);
check('tiêu đề panel đếm số thẻ', firstCard.querySelector('.panel.meaning .panel-title')?.textContent === 'Giải mã (2 thẻ)',
  firstCard.querySelector('.panel.meaning .panel-title')?.textContent);

console.log('\nMarkup ** ** khi hiển thị');
const meaningPanel = firstCard.querySelector('.panel.meaning .rich-text')!;
check('không hiện dấu ** ra ngoài', !(meaningPanel.textContent ?? '').includes('**'), meaningPanel.textContent);
check('phần bọc ** ** thành in đậm', meaningPanel.querySelector('strong')?.textContent === 'cũ kỹ và xuống cấp dần theo thời gian',
  meaningPanel.querySelector('strong')?.textContent);
check('giữ nguyên xuống dòng', (meaningPanel.textContent ?? '').includes('\n'));

await click(revealButtons(firstCard)[2], 'Hiện ngữ cảnh khác');
const altItem = firstCard.querySelector('.panel.ctx li .rich-text')!;
check('ngữ cảnh thay thế: không lộ dấu **', !(altItem.textContent ?? '').includes('**'));
check('ngữ cảnh thay thế: in đậm đúng chỗ người dùng bọc', altItem.querySelector('strong')?.textContent === 'crumble',
  altItem.querySelector('strong')?.textContent);
await click(revealButtons(firstCard)[2], 'Ẩn ngữ cảnh khác');

await click(revealButtons(firstCard)[0], 'Ẩn giải mã');
check('bấm lại -> ẩn đi', !firstCard.textContent?.includes('vỡ vụn'));

const thirdCard = document.querySelectorAll('.vocab-card')[2];
const thirdButtons = revealButtons(thirdCard);
check('thẻ thiếu dữ liệu -> 4 nút bị disable', thirdButtons.filter((b) => b.disabled).length === 4,
  thirdButtons.map((b) => b.disabled).join(','));
check('nút giải mã vẫn bật', thirdButtons[0].disabled === false);

const secondCard = document.querySelectorAll('.vocab-card')[1];
const secondButtons = revealButtons(secondCard);
check('thẻ 2: từ thay thế disable, ngữ cảnh khác bật',
  secondButtons[1].disabled === true && secondButtons[2].disabled === false && secondButtons[4].disabled === true);

console.log('\nPhân loại, nhiều vùng bôi đậm & đánh dấu khó nhớ');
check('thẻ 1 có badge phân loại', firstCard.querySelector('.badge.cat-action')?.textContent === 'Hành động',
  firstCard.querySelector('.badge')?.textContent);
check('thẻ 2 tô đậm 2 vùng', secondCard.querySelectorAll('mark.target').length === 2,
  secondCard.querySelectorAll('mark.target').length);
check('thẻ 2: tiêu đề ghép 2 vùng', secondCard.querySelector('.word')?.textContent === 'meanders gently',
  secondCard.querySelector('.word')?.textContent);

const markBtn = (card: Element) => card.querySelector('.mark-btn') as HTMLButtonElement;
const markOf = (index: number) =>
  markBtn(document.querySelectorAll('.vocab-card')[index]).getAttribute('data-mark');
check('nút đánh dấu nằm ở head, sát mép phải',
  firstCard.querySelector('.head > *:last-child')?.classList.contains('mark-btn') === true,
  firstCard.querySelector('.head > *:last-child')?.className);
check('nút đánh dấu chỉ có icon, không có chữ',
  (markBtn(firstCard).textContent ?? '') === '' && markBtn(firstCard).querySelector('svg') !== null,
  markBtn(firstCard).textContent);
check('vẫn đọc được bằng trình đọc màn hình',
  markBtn(firstCard).getAttribute('aria-label')?.includes('Bình thường') === true,
  markBtn(firstCard).getAttribute('aria-label'));
check('mặc định là Bình thường', markOf(0) === 'none');
await click(markBtn(document.querySelectorAll('.vocab-card')[0]), 'Đánh dấu lần 1');
await flush();
check('bấm 1 lần -> Cần nhớ', markOf(0) === 'need', markOf(0));
await click(markBtn(document.querySelectorAll('.vocab-card')[0]), 'Đánh dấu lần 2');
await flush();
check('bấm 2 lần -> Khó nhớ', markOf(0) === 'hard', markOf(0));
check('đã lưu mức đánh dấu lên cloud', JSON.stringify(cloud.entries).includes('"mark":"hard"'));
await click(markBtn(document.querySelectorAll('.vocab-card')[0]), 'Đánh dấu lần 3');
await flush();
check('bấm 3 lần -> quay về Bình thường', markOf(0) === 'none', markOf(0));

console.log('\nGhim từ khó nhớ lên đầu');
// Đánh dấu "Khó nhớ" cho thẻ cuối rồi bật ghim: thẻ đó phải nhảy lên đầu.
await click(markBtn(document.querySelectorAll('.vocab-card')[2]), 'Đánh dấu thẻ 3 lần 1');
await flush();
await click(markBtn(document.querySelectorAll('.vocab-card')[2]), 'Đánh dấu thẻ 3 lần 2');
await flush();
check('thẻ 3 đang là Khó nhớ', markOf(2) === 'hard', markOf(2));
await click(findByText('button', '📌 Ghim từ khó nhớ'), 'Bật ghim');
check('ghim ghi vào URL', dom.window.location.search.includes('pin=1'), dom.window.location.search);
check('từ khó nhớ nhảy lên đầu', document.querySelector('.vocab-card .word')?.textContent === 'brittle',
  document.querySelector('.vocab-card .word')?.textContent);
await click(findByText('button', '📌 Ghim từ khó nhớ'), 'Tắt ghim');
check('tắt ghim -> về thứ tự cũ', document.querySelector('.vocab-card .word')?.textContent === 'crumble');

console.log('\nSắp xếp');
const sortSelect = document.querySelector('.toolbar select') as HTMLSelectElement;
check('có đủ 5 kiểu sắp xếp', sortSelect.querySelectorAll('option').length === 5, sortSelect.querySelectorAll('option').length);
await act(async () => {
  const setter = Object.getOwnPropertyDescriptor(dom.window.HTMLSelectElement.prototype, 'value')!.set!;
  setter.call(sortSelect, 'az');
  sortSelect.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
});
check('A → Z: brittle đứng đầu', document.querySelector('.vocab-card .word')?.textContent === 'brittle',
  document.querySelector('.vocab-card .word')?.textContent);
check('kiểu sắp xếp ghi vào URL', dom.window.location.search.includes('sort=az'));
await act(async () => {
  const setter = Object.getOwnPropertyDescriptor(dom.window.HTMLSelectElement.prototype, 'value')!.set!;
  setter.call(sortSelect, 'newest');
  sortSelect.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
});
check('về Mới nhất', document.querySelector('.vocab-card .word')?.textContent === 'crumble');

console.log('\nTìm kiếm & sắp xếp');
const search = document.querySelector('.toolbar input') as HTMLInputElement;
await type(search, 'meadow');
check('lọc còn 1 thẻ', document.querySelectorAll('.vocab-card').length === 1);
check('đếm hiển thị 1/3', text().includes('1/3 từ vựng'));
await type(search, 'zzz');
check('không khớp -> báo rỗng', text().includes('Không có từ nào khớp'));
await type(search, '');
check('xoá tìm kiếm -> lại 3 thẻ', document.querySelectorAll('.vocab-card').length === 3);

console.log('\nWizard tạo từ vựng');
await navigate('/create');
check('/create chuyển hướng sang step-1', dom.window.location.pathname === '/create/step-1', dom.window.location.pathname);
check('bước 1 hiện ra', text().includes('Điền ngữ cảnh'));
const nextBtn = () => findByText<HTMLButtonElement>('button', 'Tiếp tục');
check('chưa nhập -> nút Tiếp tục bị khoá', nextBtn()?.disabled === true);

await navigate('/create/step-5');
check('nhảy cóc bị chặn về step-1', dom.window.location.pathname === '/create/step-1', dom.window.location.pathname);

const textarea = document.querySelector('textarea') as HTMLTextAreaElement;
await type(textarea, 'The cliff began to erode after the storm.');
check('nhập xong -> mở khoá nút Tiếp tục', nextBtn()?.disabled === false);
check('lưu bản nháp', (dom.window.localStorage.getItem('vocab-with-context/draft/v1') ?? '').includes('erode'));
check('chưa bôi đậm -> chưa lưu nhanh được', findByText<HTMLButtonElement>('button', 'Lưu từ vựng ngay')?.disabled === true);

const categoryRadios = () =>
  [...document.querySelectorAll('.radio-row input[type="radio"]')] as HTMLInputElement[];
const categoryLabels = () =>
  [...document.querySelectorAll('.radio-row label')].map((el) => el.textContent);
check('phân loại là nút bấm chọn, không phải dropdown', document.querySelector('.card select') === null);
check('có 6 phương án phân loại', categoryRadios().length === 6, categoryRadios().length);
check('đủ tên 6 phân loại',
  categoryLabels().join('|') === 'Chung|Đối tượng|Thuộc tính|Thuộc tính phụ|Hành động|Thành ngữ',
  categoryLabels().join('|'));
check('mặc định là "chung"', categoryRadios()[0].checked === true);
await click(categoryRadios()[5], 'Chọn phân loại Thành ngữ');
check('chọn được phân loại khác', categoryRadios()[5].checked === true && categoryRadios()[0].checked === false);

await click(nextBtn(), 'Tiếp tục (1→2)');
check('sang bước 2', dom.window.location.pathname === '/create/step-2' && text().includes('Bôi đậm từ mục tiêu'));
check('bước 2: chưa chọn -> khoá Tiếp tục', nextBtn()?.disabled === true);

// Giả lập việc bôi đậm từ "erode" trong câu.
const picker = document.querySelector('.sentence.selectable') as HTMLElement;
const textNode = picker.firstChild!;
const range = document.createRange();
const eroded = 'The cliff began to erode after the storm.'.indexOf('erode');
range.setStart(textNode, eroded);
range.setEnd(textNode, eroded + 'erode'.length);
const selection = dom.window.getSelection()!;
selection.removeAllRanges();
selection.addRange(range);
await act(async () => {
  picker.dispatchEvent(new dom.window.MouseEvent('mouseup', { bubbles: true }));
});
check('bôi đậm -> nhận đúng từ', document.querySelector('mark.target')?.textContent === 'erode',
  document.querySelector('mark.target')?.textContent);
check('hiện chip từ mục tiêu', text().includes('Đã đánh dấu 1 vùng'));
check('mở khoá Tiếp tục', nextBtn()?.disabled === false);

const titleInput = () => document.querySelector('.card input[type="text"]') as HTMLInputElement;
check('tiêu đề được điền tự động', titleInput().value === 'erode', titleInput().value);
check('nút lưu nhanh đã bật', findByText<HTMLButtonElement>('button', 'Lưu từ vựng ngay')?.disabled === false);

// Bôi thêm vùng thứ hai: tiêu đề tự động phải ghép cả hai theo thứ tự trong câu.
const sentence = 'The cliff began to erode after the storm.';
async function mark(word: string) {
  const el = document.querySelector('.sentence.selectable') as HTMLElement;
  const walker = document.createTreeWalker(el, dom.window.NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  let offset = 0;
  const at = sentence.indexOf(word);
  while (node) {
    const length = node.textContent?.length ?? 0;
    if (at >= offset && at + word.length <= offset + length) break;
    offset += length;
    node = walker.nextNode();
  }
  const r = document.createRange();
  r.setStart(node!, at - offset);
  r.setEnd(node!, at - offset + word.length);
  const sel = dom.window.getSelection()!;
  sel.removeAllRanges();
  sel.addRange(r);
  await act(async () => {
    el.dispatchEvent(new dom.window.MouseEvent('mouseup', { bubbles: true }));
  });
}
await mark('cliff');
check('bôi được vùng thứ hai', document.querySelectorAll('mark.target').length === 2,
  document.querySelectorAll('mark.target').length);
check('tiêu đề tự ghép theo thứ tự trong câu', titleInput().value === 'cliff erode', titleInput().value);
await type(titleInput(), 'erode (tự đặt)');
await mark('storm');
check('đã sửa tiêu đề tay -> không bị ghi đè', titleInput().value === 'erode (tự đặt)', titleInput().value);
await click(findByText('button', 'Dùng lại tiêu đề tự động'), 'Dùng lại tiêu đề tự động');
check('quay lại tiêu đề tự động', titleInput().value === 'cliff erode storm', titleInput().value);
await mark('cliff');
await mark('storm');
check('bôi lại vùng cũ -> gỡ đánh dấu', document.querySelectorAll('mark.target').length === 1);
check('tiêu đề rút lại theo', titleInput().value === 'erode', titleInput().value);

await click(nextBtn(), 'Tiếp tục (2→3)');
check('sang bước 3 — tên gọi là "Giải mã"', text().includes('Giải mã') && !text().includes('Nghĩa tiếng Việt'));
check('bước 3 không bắt buộc -> Tiếp tục vẫn bật', nextBtn()?.disabled === false);
await type(document.querySelector('textarea') as HTMLTextAreaElement, 'bị bào mòn dần');
await click(findByText('button', '+ Thêm thẻ giải mã'), 'Thêm thẻ giải mã');
check('có 2 ô giải mã', document.querySelectorAll('.card textarea').length === 2,
  document.querySelectorAll('.card textarea').length);
await type([...document.querySelectorAll('.card textarea')][1] as HTMLTextAreaElement, 'nghĩa bóng: mất dần uy tín');
await click(nextBtn(), 'Tiếp tục (3→4)');
check('sang bước 4', dom.window.location.pathname === '/create/step-4' && text().includes('Từ thay thế'));

const tagInput = document.querySelector('input[type="text"]') as HTMLInputElement;
await type(tagInput, 'wear away');
await click(findByText('button', '+ Thêm'), 'Thêm từ thay thế');
check('thêm được tag', document.querySelector('.tag')?.textContent?.includes('wear away') === true);
await click(findByText('button', 'Tiếp tục'), 'Tiếp tục (4→5)');
check('sang bước 5', dom.window.location.pathname === '/create/step-5');

await type(document.querySelector('textarea') as HTMLTextAreaElement, 'Waves erode the shore.');
await click(findByText('button', 'Thêm ngữ cảnh này'), 'Thêm ngữ cảnh');
check('thêm ngữ cảnh thay thế', text().includes('Đã thêm (1)'));
check('nhãn mặc định là Dễ hơn', document.querySelector('.badge.easier') !== null);

await click(findByText('button', 'Xem lại'), 'Xem lại');
check('sang màn xem lại', dom.window.location.pathname === '/create/review' && text().includes('Xem lại trước khi lưu'));
await click(findByText('button', 'Lưu từ vựng'), 'Lưu');
check('lưu xong về /learn', dom.window.location.pathname === '/learn', dom.window.location.pathname);
check('có 4 thẻ', document.querySelectorAll('.vocab-card').length === 4);
check('từ mới đứng đầu', document.querySelector('.vocab-card .word')?.textContent === 'erode');
check('badge phân loại theo lựa chọn ở bước 1',
  document.querySelector('.vocab-card .badge.cat-idiom')?.textContent === 'Thành ngữ',
  document.querySelector('.vocab-card .badge')?.textContent);
check('cuộn tới đúng thẻ vừa tạo', dom.window.location.hash.startsWith('#e-'), dom.window.location.hash);
check('bản nháp đã được xoá', dom.window.localStorage.getItem('vocab-with-context/draft/v1') === null);

console.log('\nSửa & xoá');
const editedLink = document.querySelector('.vocab-card .head a') as HTMLAnchorElement;
const editedId = editedLink.getAttribute('href')!.split('/')[2];
check('link Sửa mang theo chỗ quay về', editedLink.getAttribute('href')!.includes(`back=${encodeURIComponent('/learn#e-')}`),
  editedLink.getAttribute('href'));
await click(editedLink, 'Sửa');
check('vào trang sửa', dom.window.location.pathname.includes('/edit/step-1') && text().includes('Sửa từ vựng'));
check('điền sẵn ngữ cảnh cũ', (document.querySelector('textarea') as HTMLTextAreaElement).value.includes('erode'));
check('sửa thì các bước đều mở khoá', [...document.querySelectorAll('.step-chip')].every((c) => !(c as HTMLButtonElement).disabled));
await click([...document.querySelectorAll('.step-chip')][2], 'Chip bước 3');
check('nhảy thẳng tới bước 3', dom.window.location.pathname.includes('/edit/step-3'));
check('giữ tham số quay về khi chuyển bước', dom.window.location.search.includes('back='), dom.window.location.search);
check('điền sẵn 2 thẻ giải mã', document.querySelectorAll('.card textarea').length === 2,
  document.querySelectorAll('.card textarea').length);
await type(document.querySelector('.card textarea') as HTMLTextAreaElement, 'bị bào mòn dần theo thời gian');
await click(findByText('button', 'Lưu thay đổi ngay'), 'Lưu nhanh');
check('lưu nhanh xong về đúng màn Học', dom.window.location.pathname === '/learn', dom.window.location.pathname);
check('quay về đúng vị trí từ vừa sửa', dom.window.location.hash === `#e-${editedId}`, dom.window.location.hash);
await click(revealButtons(document.querySelectorAll('.vocab-card')[0])[0], 'Hiện giải mã');
check('nội dung đã cập nhật', text().includes('bị bào mòn dần theo thời gian'));

const firstHead = () => document.querySelectorAll('.vocab-card')[0].querySelector('.head')!;
await click(firstHead().querySelector('.btn.clay')!, 'Xoá');
check('hỏi xác nhận trước', text().includes('Xoá hẳn từ này?'));
await click(findByText('button', 'Không'), 'Không xoá');
check('bấm Không -> vẫn còn 4 thẻ', document.querySelectorAll('.vocab-card').length === 4);
await click(firstHead().querySelector('.btn.clay')!, 'Xoá lần 2');
await click(firstHead().querySelector('.btn.clay')!, 'Xác nhận xoá');
check('xoá xong còn 3 thẻ', document.querySelectorAll('.vocab-card').length === 3, document.querySelectorAll('.vocab-card').length);

console.log('\nBộ sưu tập — tạo mới');
await navigate('/collections');
check('hiện empty state', text().includes('Chưa có bộ sưu tập nào'));
await click(findByText('a', '+ Tạo bộ sưu tập'), '+ Tạo bộ sưu tập');
check('vào form tạo', dom.window.location.pathname === '/collections/new', dom.window.location.pathname);

await click(findByText('button', 'Tạo bộ sưu tập'), 'Lưu khi chưa có tên');
check('thiếu tên -> báo lỗi, không rời trang',
  text().includes('Bộ sưu tập cần có tên') && dom.window.location.pathname === '/collections/new');

await type(document.querySelector('input[type="text"]') as HTMLInputElement, 'Bài đọc thiên nhiên');
await type(document.querySelector('textarea') as HTMLTextAreaElement, 'Các từ gặp khi đọc về sông núi.');
const picks = [...document.querySelectorAll('.pick-list input[type="checkbox"]')] as HTMLInputElement[];
check('liệt kê đủ 3 từ để chọn', picks.length === 3, picks.length);
await click(picks[0], 'Tích từ 1');
await click(picks[1], 'Tích từ 2');
check('đếm đã chọn 2', text().includes('Đã chọn 2'));
check('dòng đã tích được tô nền', document.querySelectorAll('.pick-list li.picked').length === 2);

await click(findByText('button', 'Tạo bộ sưu tập'), 'Lưu bộ sưu tập');
await flush();
check('lưu xong sang trang chi tiết', /^\/collections\/[^/]+$/.test(dom.window.location.pathname), dom.window.location.pathname);
const collectionPath = dom.window.location.pathname;
check('hiện tên bộ sưu tập', text().includes('Bài đọc thiên nhiên'));
check('hiện mô tả', text().includes('Các từ gặp khi đọc về sông núi.'));
check('có 2 thẻ từ vựng', document.querySelectorAll('.vocab-card').length === 2, document.querySelectorAll('.vocab-card').length);
check('đã lưu lên cloud', JSON.stringify(cloud.collections).includes('Bài đọc thiên nhiên'));

console.log('\nBộ sưu tập — danh sách & lọc');
await navigate('/collections');
check('hết empty state', !text().includes('Chưa có bộ sưu tập nào'));
check('1 thẻ bộ sưu tập', document.querySelectorAll('.collection-card').length === 1);
check('hiện số từ', text().includes('2 từ'));
const collectionSearch = document.querySelector('.toolbar input') as HTMLInputElement | null;
check('trang danh sách không có ô tìm kiếm từ vựng', collectionSearch === null);

console.log('\nThêm từ vào bộ sưu tập từ thẻ từ vựng');
await navigate('/learn');
const pickerBtn = document.querySelectorAll('.vocab-card')[2].querySelector('.collection-picker button')!;
check('nút mặc định là "Thêm vào bộ sưu tập"', pickerBtn.textContent?.includes('Thêm vào bộ sưu tập') === true, pickerBtn.textContent);
await click(pickerBtn, 'Mở picker');
check('picker chỉ hiện tên, không hiện mô tả',
  text().includes('Bài đọc thiên nhiên') && !text().includes('Các từ gặp khi đọc về sông núi.'));
const pickerCheck = document.querySelector('.picker-pop input[type="checkbox"]') as HTMLInputElement;
await click(pickerCheck, 'Tích bộ sưu tập');
check('nút đổi thành đã thuộc 1 bộ sưu tập',
  document.querySelectorAll('.vocab-card')[2].querySelector('.collection-picker button')?.textContent?.includes('1 bộ sưu tập') === true);
await navigate(collectionPath);
check('bộ sưu tập giờ có 3 từ', document.querySelectorAll('.vocab-card').length === 3, document.querySelectorAll('.vocab-card').length);

console.log('\nGỡ khỏi bộ sưu tập vs xoá hẳn');
const inCollectionHead = document.querySelectorAll('.vocab-card')[0].querySelector('.head')!;
check('trong bộ sưu tập: nút là "Gỡ khỏi bộ sưu tập"',
  inCollectionHead.textContent?.includes('Gỡ khỏi bộ sưu tập') === true && !inCollectionHead.textContent?.includes('Xoá'));
await click(inCollectionHead.querySelector('.btn.clay')!, 'Gỡ');
await click(document.querySelectorAll('.vocab-card')[0].querySelector('.head .btn.clay')!, 'Xác nhận gỡ');
await flush();
check('gỡ xong còn 2 từ trong bộ sưu tập', document.querySelectorAll('.vocab-card').length === 2, document.querySelectorAll('.vocab-card').length);
await navigate('/learn');
check('từ vựng vẫn còn nguyên ở màn Học', document.querySelectorAll('.vocab-card').length === 3);

// Xoá hẳn một từ *đang nằm trong* bộ sưu tập -> bộ sưu tập phải tự gỡ tham chiếu.
// Thẻ #1 ở màn Học là từ vẫn còn trong bộ sưu tập (thẻ #0 vừa bị gỡ ở trên).
const doomedCard = document.querySelectorAll('.vocab-card')[1];
const doomedId = doomedCard.querySelector<HTMLAnchorElement>('.head a')!.getAttribute('href')!.split('/')[2];
check('lấy được id của từ sắp xoá', typeof doomedId === 'string' && doomedId.length > 0, doomedId);
check('từ đó đang nằm trong bộ sưu tập', JSON.stringify(cloud.collections).includes(doomedId));
await click(doomedCard.querySelector('.head .btn.clay')!, 'Xoá');
await click(document.querySelectorAll('.vocab-card')[1].querySelector('.head .btn.clay')!, 'Xác nhận xoá');
await flush();
check('màn Học còn 2 từ', document.querySelectorAll('.vocab-card').length === 2, document.querySelectorAll('.vocab-card').length);
check('cloud đã gỡ id khỏi bộ sưu tập', !JSON.stringify(cloud.collections).includes(doomedId));
await navigate(collectionPath);
check('bộ sưu tập tự gỡ từ đã xoá', document.querySelectorAll('.vocab-card').length === 1, document.querySelectorAll('.vocab-card').length);

console.log('\nSửa & xoá bộ sưu tập');
await navigate(`${collectionPath}/edit`);
check('form sửa điền sẵn tên', (document.querySelector('input[type="text"]') as HTMLInputElement).value === 'Bài đọc thiên nhiên');
await type(document.querySelector('input[type="text"]') as HTMLInputElement, 'Sông núi');
await click(findByText('button', 'Lưu thay đổi'), 'Lưu thay đổi');
check('lưu xong về trang chi tiết', dom.window.location.pathname === collectionPath && text().includes('Sông núi'));
await navigate('/collections');
await click(findByText('button', 'Xoá'), 'Xoá bộ sưu tập');
check('hỏi xác nhận, nhắc từ vựng vẫn còn', text().includes('các từ vựng bên trong vẫn còn'));
await click(findByText('button', 'Xoá'), 'Xác nhận xoá');
check('xoá xong -> lại empty state', text().includes('Chưa có bộ sưu tập nào'));
await navigate('/learn');
check('từ vựng không bị xoá theo', document.querySelectorAll('.vocab-card').length === 2);
await navigate(collectionPath);
check('mở bộ sưu tập đã xoá -> báo lỗi tử tế', text().includes('Không tìm thấy bộ sưu tập'));

console.log('\nTrang Dữ liệu');
await navigate('/data');
check('render được', text().includes('Xuất ra file') && text().includes('Nhập từ file'));
check('đếm đúng số từ vựng', text().includes('2 từ vựng'));
check('nút xuất bật khi có dữ liệu', findByText<HTMLButtonElement>('button', 'Xuất dữ liệu')?.disabled === false);

console.log('\nCác trang khác');
await navigate('/test');
check('trang Kiểm tra là placeholder', text().includes('Đang xây dựng'));
await navigate('/khong-co-dau');
check('404', text().includes('Không có trang này'));
await navigate('/vocab/khong-ton-tai/edit/step-1');
check('sửa từ không tồn tại -> báo lỗi tử tế', text().includes('Không tìm thấy từ vựng'));

console.log(failures === 0 ? '\nTẤT CẢ ĐỀU PASS' : `\n${failures} KIỂM TRA THẤT BẠI`);
process.exit(failures === 0 ? 0 : 1);
