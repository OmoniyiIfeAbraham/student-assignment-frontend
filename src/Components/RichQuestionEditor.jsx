import { useEffect, useRef, useState } from 'react';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';

const renderer = unified().use(remarkParse).use(remarkGfm).use(remarkRehype).use(rehypeStringify);
const renderMarkdown = value => renderer.processSync(value || '').toString();
const tag = node => node.nodeType === 1 ? node.tagName.toLowerCase() : '';
const children = node => Array.from(node.childNodes || []);
const inline = node => {
  if (node.nodeType === 3) return node.nodeValue.replace(/\u00a0/g, ' ');
  const content = children(node).map(inline).join('');
  switch (tag(node)) {
    case 'strong': case 'b': return '**' + content + '**';
    case 'em': case 'i': return '*' + content + '*';
    case 's': case 'del': case 'strike': return '~~' + content + '~~';
    case 'code': return String.fromCharCode(96) + content + String.fromCharCode(96);
    case 'br': return '\n';
    case 'a': {
      const href = node.getAttribute('href') || '';
      return /^(https?:|mailto:|\/)/i.test(href) ? '[' + content + '](' + href + ')' : content;
    }
    case 'img': return '![' + (node.getAttribute('alt') || '') + '](' + (node.getAttribute('src') || '') + ')';
    default: return content;
  }
};
const tableMarkdown = table => {
  const rows = Array.from(table.rows);
  if (!rows.length) return '';
  const row = cells => '| ' + Array.from(cells).map(cell => inline(cell).trim().replaceAll('|', '\\|')).join(' | ') + ' |';
  const width = rows[0].cells.length;
  return [row(rows[0].cells), '| ' + Array(width).fill('---').join(' | ') + ' |', ...rows.slice(1).map(item => row(item.cells))].join('\n');
};
const block = node => {
  if (node.nodeType === 3) return node.nodeValue.trim();
  const name = tag(node);
  if (name === 'table') return tableMarkdown(node);
  if (name === 'ul' || name === 'ol') return Array.from(node.children).filter(item => tag(item) === 'li').map((item, index) => (name === 'ol' ? String(index + 1) + '. ' : '- ') + inline(item).trim()).join('\n');
  if (name === 'blockquote') return inline(node).trim().split('\n').map(line => '> ' + line).join('\n');
  if (name === 'pre') return String.fromCharCode(96).repeat(3) + '\n' + node.textContent.trim() + '\n' + String.fromCharCode(96).repeat(3);
  if (/^h[1-6]$/.test(name)) return '#'.repeat(Number(name[1])) + ' ' + inline(node).trim();
  return inline(node).trim();
};
const toMarkdown = element => children(element).map(block).filter(Boolean).join('\n\n').trim();

export default function RichQuestionEditor({ value, onChange, id }) {
  const editorRef = useRef(null);
  const selectionRef = useRef(null);
  const lastEmitted = useRef(null);
  const previousMode = useRef(null);
  const [mode, setMode] = useState('visual');
  const [tableOpen, setTableOpen] = useState(false);
  const [rows, setRows] = useState(3);
  const [columns, setColumns] = useState(3);

  useEffect(() => {
    if (mode === 'visual' && editorRef.current && (previousMode.current !== mode || value !== lastEmitted.current)) {
      editorRef.current.innerHTML = renderMarkdown(value);
    }
    previousMode.current = mode;
  }, [mode, value]);

  const rememberSelection = () => {
    const selection = window.getSelection();
    if (selection?.rangeCount && editorRef.current?.contains(selection.anchorNode)) selectionRef.current = selection.getRangeAt(0).cloneRange();
  };
  const restoreSelection = () => {
    editorRef.current?.focus();
    if (!selectionRef.current) return;
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(selectionRef.current);
  };
  const sync = () => {
    const markdown = toMarkdown(editorRef.current);
    lastEmitted.current = markdown;
    onChange(markdown);
    rememberSelection();
  };
  const command = (name, argument) => {
    restoreSelection();
    document.execCommand(name, false, argument);
    sync();
  };
  const insertTable = () => {
    const rowCount = Math.min(10, Math.max(1, Number(rows) || 3));
    const columnCount = Math.min(8, Math.max(1, Number(columns) || 3));
    const cells = Array.from({ length: columnCount }, (_, index) => '<th>Heading ' + (index + 1) + '</th>').join('');
    const body = Array.from({ length: rowCount }, () => '<tr>' + Array(columnCount).fill('<td>Cell</td>').join('') + '</tr>').join('');
    command('insertHTML', '<table><thead><tr>' + cells + '</tr></thead><tbody>' + body + '</tbody></table><p><br></p>');
    setTableOpen(false);
  };
  const link = () => {
    const href = window.prompt('Link URL (https:// or mailto:)');
    if (href && /^(https?:|mailto:)/i.test(href)) command('createLink', href);
  };
  const toolbar = [
    ['Bold', 'bold', 'B'], ['Italic', 'italic', 'I'], ['Strike', 'strikeThrough', 'S'],
    ['Heading', 'formatBlock', 'H2'], ['Bullets', 'insertUnorderedList', '• List'],
    ['Numbered', 'insertOrderedList', '1. List'], ['Quote', 'formatBlock', '❝'],
    ['Code', 'formatBlock', '{ }']
  ];
  return <div className="rich-question-editor" data-color-mode="light">
    <div className="rich-editor-topbar"><strong>Question document</strong><div className="rich-editor-modes" role="group" aria-label="Editor mode"><button type="button" className={mode === 'visual' ? 'active' : ''} onClick={() => setMode('visual')}>Visual</button><button type="button" className={mode === 'markdown' ? 'active' : ''} onClick={() => setMode('markdown')}>Markdown</button></div></div>
    {mode === 'visual' ? <>
      <div className="rich-editor-toolbar" role="toolbar" aria-label="Question formatting">
        {toolbar.map(([label, action, caption]) => <button key={label} type="button" title={label} aria-label={label} onMouseDown={event => event.preventDefault()} onClick={() => command(action, action === 'formatBlock' ? label === 'Heading' ? 'h2' : label === 'Quote' ? 'blockquote' : 'pre' : undefined)}>{caption}</button>)}
        <button type="button" title="Insert link" onMouseDown={event => event.preventDefault()} onClick={link}>Link</button>
        <button type="button" title="Insert table" onMouseDown={event => event.preventDefault()} onClick={() => { rememberSelection(); setTableOpen(open => !open); }}>▦ Table</button>
      </div>
      {tableOpen && <div className="rich-table-controls"><label>Rows<input type="number" min="1" max="10" value={rows} onChange={event => setRows(event.target.value)} /></label><label>Columns<input type="number" min="1" max="8" value={columns} onChange={event => setColumns(event.target.value)} /></label><button type="button" className="button button-secondary" onClick={insertTable}>Insert table</button></div>}
      <div id={id} ref={editorRef} className="rich-editor-page" contentEditable role="textbox" aria-label="Question text" aria-multiline="true" suppressContentEditableWarning onInput={sync} onMouseUp={rememberSelection} onKeyUp={rememberSelection} onPaste={event => { event.preventDefault(); document.execCommand('insertText', false, event.clipboardData.getData('text/plain')); }} />
    </> : <textarea id={id} className="rich-markdown-source" aria-label="Question Markdown source" value={value || ''} onChange={event => { lastEmitted.current = event.target.value; onChange(event.target.value); }} spellCheck={false} />}
    <div className="rich-editor-footer"><span>{mode === 'visual' ? 'Format the page or insert a table above.' : 'Edit Markdown directly, then switch to Visual.'}</span><span>{(value || '').length} / 10,000 characters</span></div>
  </div>;
}
