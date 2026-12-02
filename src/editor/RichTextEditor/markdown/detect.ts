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
 * HTML «без разметки»: так кладёт в буфер VS Code — `<meta charset>` и текст в
 * `div`/`span`/`br` со стилями, рядом с тем же `text/plain`. Такой HTML ничего
 * не добавляет к тексту, и разбирать нужно текст.
 *
 * `DOMParser` всегда строит оболочку `html`/`head`/`body` — она разметкой не
 * считается (ревью ambt#283). `meta` и `style` ничего не рисуют и допустимы
 * везде: без обёртки парсер уносит их в `head`, а Chrome отдаёт буфер в обёртке
 * `<html><body><!--StartFragment-->…`, и тогда они остаются в `body`. Из
 * рисующих элементов допустимы только `div`, `span`, `br`.
 * `pre` и `code` сюда не входят: блок кода, скопированный из редактора, должен
 * остаться блоком кода.
 */
const PLAIN_HEAD = new Set(['meta', 'style']);
const PLAIN_BODY = new Set(['meta', 'style', 'div', 'span', 'br']);

/** Нет HTML или в нём только элементы без разметки и это не копия из редактора. */
export const isPlainClipboardHtml = (html: string): boolean => {
  if (!html.trim()) {
    return true;
  }
  if (typeof DOMParser === 'undefined') {
    return false;
  }
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  // Копия из редактора ProseMirror — всегда прежний путь через HTML.
  if (parsed.querySelector('[data-pm-slice]')) {
    return false;
  }
  const only = (root: Element, allowed: ReadonlySet<string>): boolean =>
    Array.from(root.querySelectorAll('*')).every((element) => allowed.has(element.localName));
  return only(parsed.head, PLAIN_HEAD) && only(parsed.body, PLAIN_BODY);
};

/** Предел контейнеров в начале строки — `MaxDepth` сервера (`markdownTooDeep`). */
export const MARKDOWN_PASTE_MAX_CONTAINERS = 16;

const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const LIST_MARKER = /^(?:[-*+]|\d{1,9}[.)])(?=[ \t]|$)/;

/** Сколько контейнеров (`>` и маркеров списка) открывает строка — с остановкой за пределом. */
const countContainers = (line: string): number => {
  let pos = 0;
  let count = 0;
  while (count <= MARKDOWN_PASTE_MAX_CONTAINERS) {
    let indent = 0;
    while (pos < line.length && (line[pos] === ' ' || line[pos] === '\t') && indent < 4) {
      indent += line[pos] === '\t' ? 4 : 1;
      pos += 1;
    }
    // Отступ от 4 — блок кода, а не новый контейнер.
    if (indent >= 4) {
      break;
    }
    if (line[pos] === '>') {
      count += 1;
      pos += 1;
      continue;
    }
    const marker = LIST_MARKER.exec(line.slice(pos));
    if (!marker) {
      break;
    }
    count += 1;
    pos += marker[0].length;
  }
  return count;
};

/**
 * Слишком глубокий Markdown — до разбора, как `markdownTooDeep` в `ambt_proto/doc`
 * (ADR-067, решение 6, «Обновлено 2026-12-02»; ревью ambt#283). Вложенные `>` на
 * 256 КиБ строят дерево ценой в десятки мегабайт раньше, чем его отвергла бы
 * проверка глубины после разбора. Срабатывание — вставка простым текстом.
 *
 * Счёт проще серверного: строки внутри ограды кода пропускаются, а
 * продолжения контейнеров отступом не считаются. Лишнее срабатывание безопасно —
 * это просто вставка без разбора.
 */
export const isMarkdownTooDeep = (text: string): boolean => {
  let fence: string | null = null;
  for (const line of text.split(/\r\n?|\n/)) {
    const open = FENCE.exec(line)?.[1];
    if (fence !== null) {
      if (open !== undefined && open[0] === fence[0] && open.length >= fence.length) {
        fence = null;
      }
      continue;
    }
    if (open) {
      fence = open;
      continue;
    }
    if (countContainers(line) > MARKDOWN_PASTE_MAX_CONTAINERS) {
      return true;
    }
  }
  return false;
};
