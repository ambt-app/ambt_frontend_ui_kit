/**
 * Когда вставку разбирать как Markdown (ADR-067, решение 6, «Обновлено
 * 2026-12-02»; AMBT-324). Ложное срабатывание дороже пропуска: обычный текст с
 * `-` или `#` внутри строки не должен менять вид, поэтому признаки — только
 * строки целиком и парная разметка.
 */

/** Больше — вставка простым текстом: разбор такого объёма не стоит задержки. */
export const MARKDOWN_PASTE_MAX_LENGTH = 256 * 1024;

/** Одного достаточно. */
const STRONG_LINE = [
  /^ {0,3}#{1,6}[ \t]+\S/, // заголовок
  /^ {0,3}(?:```|~~~)/, // ограда кода
  /^ {0,3}\|?[ \t]*:?-{3,}:?[ \t]*(?:\|[ \t]*:?-{3,}:?[ \t]*)+\|?[ \t]*$/, // разделитель таблицы
  /^ {0,3}[-*+][ \t]+\[[ xX]\](?:[ \t]|$)/, // пункт чек-листа
];
/** Ссылка `[текст](http…)` — где угодно в строке. */
const LINK = /\[[^\]\n]+\]\(https?:\/\/[^\s)]+[^)\n]*\)/;
/** Парная разметка в одной строке: `**…**`, `~~…~~`, `` `…` ``. */
const PAIRED = [/\*\*[^\s*](?:[^*\n]*[^\s*])?\*\*/, /~~[^\s~](?:[^~\n]*[^\s~])?~~/, /`[^`\n]+`/];
/** Нужно не меньше двух таких строк: одна строка `1990. Год` — ещё не список. */
const LIST_LINE = /^ {0,3}(?:[-*+]|\d{1,9}[.)])[ \t]+\S/;
const QUOTE_LINE = /^ {0,3}>[ \t]?\S/;

export const looksLikeMarkdown = (text: string): boolean => {
  if (text.length === 0 || text.length > MARKDOWN_PASTE_MAX_LENGTH) {
    return false;
  }
  const lines = text.split(/\r\n?|\n/);
  let listLines = 0;
  let quoteLines = 0;
  for (const line of lines) {
    if (STRONG_LINE.some((rule) => rule.test(line))) {
      return true;
    }
    if (LIST_LINE.test(line)) {
      listLines += 1;
    }
    if (QUOTE_LINE.test(line)) {
      quoteLines += 1;
    }
  }
  if (listLines >= 2 || quoteLines >= 2) {
    return true;
  }
  return LINK.test(text) || PAIRED.some((rule) => rule.test(text));
};

/**
 * Элементы HTML «без разметки»: так кладут в буфер VS Code и терминалы — текст
 * в `div`/`span` со стилями, рядом с тем же `text/plain`. Такой HTML ничего не
 * добавляет к тексту, и разбирать нужно текст.
 */
const PLAIN_ELEMENTS = new Set([
  'html',
  'head',
  'body',
  'meta',
  'style',
  'title',
  'div',
  'span',
  'pre',
  'code',
  'br',
]);

/** Нет HTML или в нём только элементы без разметки. */
export const isPlainClipboardHtml = (html: string): boolean => {
  if (!html.trim()) {
    return true;
  }
  if (typeof DOMParser === 'undefined') {
    return false;
  }
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  for (const element of Array.from(parsed.querySelectorAll('*'))) {
    if (!PLAIN_ELEMENTS.has(element.localName)) {
      return false;
    }
  }
  return true;
};
