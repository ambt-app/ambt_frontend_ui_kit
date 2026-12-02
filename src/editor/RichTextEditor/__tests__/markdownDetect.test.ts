import { describe, expect, it } from 'vitest';
import {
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
    expect(isPlainClipboardHtml('<pre><code>x</code></pre>')).toBe(true);
  });

  it('treats HTML with markup as rich', () => {
    expect(isPlainClipboardHtml('<p>a</p>')).toBe(false);
    expect(isPlainClipboardHtml('<div><b>a</b></div>')).toBe(false);
    expect(isPlainClipboardHtml('<span><a href="https://a.example">a</a></span>')).toBe(false);
    expect(isPlainClipboardHtml('<p data-pm-slice="1 1 []">a</p>')).toBe(false);
  });
});
