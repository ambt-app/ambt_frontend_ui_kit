import { describe, expect, it } from 'vitest';
import {
  isMarkdownTooDeep,
  isPlainClipboardHtml,
  looksLikeMarkdown,
  MARKDOWN_PASTE_MAX_LENGTH,
} from '../markdown/detect';

/** Эвристика «похоже на Markdown» (ADR-067, решение 6, «Обновлено 2026-12-02»). */
describe('looksLikeMarkdown', () => {
  it.each([
    ['heading', '# Заголовок'],
    ['deep heading', 'текст\n#### Четвёртый'],
    ['fence', 'пример:\n```\nx\n```'],
    ['tilde fence', '~~~\nx\n~~~'],
    ['table delimiter', '| a | b |\n|---|:---:|'],
    ['table delimiter without pipes', 'a | b\n--- | ---'],
    ['checklist item', '- [ ] купить'],
    ['link', 'см. [док](https://a.example/x)'],
    ['two list lines', '- один\n- два'],
    ['two ordered lines', '1. один\n2. два'],
    ['two quote lines', '> один\n> два'],
    ['bold', 'это **важно**'],
    ['strike', '~~старое~~ новое'],
    ['inline code', 'вызови `make`'],
  ])('sees %s', (_name, text) => {
    expect(looksLikeMarkdown(text)).toBe(true);
  });

  it.each([
    ['dash inside a line', 'Встреча 10-12 декабря, 5 - 3 = 2'],
    ['hash inside a line', 'Задача #12 и C# в работе'],
    ['hashtag', '#тег'],
    ['single year line', '1990. Год основания'],
    ['single dash line', '- одна строка'],
    ['star math', '2 * 3 * 4'],
    ['empty', ''],
    ['bare url', 'https://a.example/x'],
    ['brackets without url', '[черновик] (вторник)'],
  ])('ignores %s', (_name, text) => {
    expect(looksLikeMarkdown(text)).toBe(false);
  });

  it('ignores text over the size limit', () => {
    expect(looksLikeMarkdown(`# a\n${'x'.repeat(MARKDOWN_PASTE_MAX_LENGTH)}`)).toBe(false);
  });
});

describe('isPlainClipboardHtml', () => {
  it('treats editor-style HTML (VS Code, terminals) as plain', () => {
    expect(isPlainClipboardHtml('')).toBe(true);
    expect(
      isPlainClipboardHtml(
        '<meta charset="utf-8"><div style="color: #ccc;"><div><span style="color:#569cd6;">#</span><span> a</span></div><br></div>',
      ),
    ).toBe(true);
  });

  // Как кладёт VS Code (ревью ambt#283): `meta` и `style` парсер уносит в `head`,
  // оболочку `html`/`head`/`body` строит сам — это не разметка.
  it('treats a real VS Code clipboard as plain', () => {
    const vscode =
      '<html><body>\n<!--StartFragment--><meta charset="utf-8"><style>.x{color:red}</style>' +
      '<div style="color: #cccccc;background-color: #1f1f1f;font-family: Menlo, monospace;white-space: pre;">' +
      '<div><span style="color: #569cd6;font-weight: bold;"># Заголовок</span></div><br>' +
      '<div><span>- пункт</span></div></div><!--EndFragment-->\n</body></html>';
    expect(isPlainClipboardHtml(vscode)).toBe(true);
  });

  it('accepts meta and style only in head, and nothing but div, span, br in body', () => {
    expect(
      isPlainClipboardHtml('<html><head><title>t</title></head><body><div>x</div></body></html>'),
    ).toBe(false);
    expect(isPlainClipboardHtml('<div><p>x</p></div>')).toBe(false);
  });

  it('treats HTML with markup as rich', () => {
    expect(isPlainClipboardHtml('<p>a</p>')).toBe(false);
    expect(isPlainClipboardHtml('<div><b>a</b></div>')).toBe(false);
    expect(isPlainClipboardHtml('<span><a href="https://a.example">a</a></span>')).toBe(false);
    expect(isPlainClipboardHtml('<p data-pm-slice="1 1 []">a</p>')).toBe(false);
    // Блок кода (из редактора или откуда угодно) — разметка: остаётся блоком кода.
    expect(isPlainClipboardHtml('<pre><code>x</code></pre>')).toBe(false);
    expect(isPlainClipboardHtml('<div data-pm-slice="0 0 []"><span>x</span></div>')).toBe(false);
  });
});

/** Прескан глубины до разбора — как `markdownTooDeep` сервера (ревью ambt#283). */
describe('isMarkdownTooDeep', () => {
  it('catches more than 16 containers at a line start', () => {
    expect(isMarkdownTooDeep(`${'> '.repeat(17)}x`)).toBe(true);
    expect(isMarkdownTooDeep(`${'- '.repeat(17)}x`)).toBe(true);
    expect(isMarkdownTooDeep(`${'> - '.repeat(9)}x`)).toBe(true);
  });

  it('lets the limit itself, code fences and indented code through', () => {
    expect(isMarkdownTooDeep(`${'> '.repeat(16)}x`)).toBe(false);
    expect(isMarkdownTooDeep(`\`\`\`\n${'> '.repeat(20)}x\n\`\`\``)).toBe(false);
    expect(isMarkdownTooDeep(`    ${'> '.repeat(20)}x`)).toBe(false);
    expect(isMarkdownTooDeep('---\n***\n1990. Год')).toBe(false);
  });
});
