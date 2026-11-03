/**
 * Где в поле стоит символ с номером `index` — для подсказки у каретки (K-14).
 *
 * У `<textarea>` нет API координат каретки. Приём — зеркальный узел: блок с
 * теми же шрифтом, полями, рамкой и переносом, что у поля, в который кладётся
 * текст до символа и маркер на его месте; положение маркера в блоке — положение
 * символа в поле. Узел живёт один замер и уходит из документа.
 */

/**
 * Свойства, от которых зависит перенос и положение строк. Ширины среди них нет:
 * её зеркало берёт из `clientWidth` поля (см. ниже).
 */
const MIRRORED = [
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'borderStyle',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'fontStyle',
  'fontVariant',
  'fontWeight',
  'fontStretch',
  'fontSize',
  'fontSizeAdjust',
  'lineHeight',
  'fontFamily',
  'textAlign',
  'textTransform',
  'textIndent',
  'letterSpacing',
  'wordSpacing',
  'tabSize',
] as const;

export interface TextCaretPosition {
  /** От левого края рамки поля, с поправкой на прокрутку поля. */
  left: number;
  /** Верх строки от верхнего края рамки поля, с поправкой на прокрутку поля. */
  top: number;
  /** Высота строки. */
  height: number;
}

/**
 * Верх строки маркера от края полей зеркала. `offsetTop` маркера — верх букв, а
 * не строки: над ними часть интерлиньяжа, около (высота строки − высота шрифта)
 * / 2, и движки делят её по-своему (Chrome — с округлением вниз). Строки поля
 * одной высоты, с эмодзи и иероглифами тоже, — верх строки считается целым
 * числом строк от верха текста, номер строки округляется. Без поправки «под
 * строкой» вставало бы ниже кадра (TW-14.57). Высота шрифта — у `fragment`,
 * первой строки маркера. Без раскладки (jsdom) фрагмента нет, у
 * `line-height: normal` нет числа — тогда `offsetTop` как есть: у `normal`
 * интерлиньяжа над буквами почти нет.
 */
const measureLineTop = (
  marker: HTMLElement,
  fragment: DOMRect | undefined,
  paddingTop: number,
  lineHeight: number,
): number => {
  if (!fragment || !Number.isFinite(lineHeight) || lineHeight <= 0) {
    return marker.offsetTop;
  }
  const leading = (lineHeight - fragment.height) / 2;
  const line = Math.round((marker.offsetTop - paddingTop - leading) / lineHeight);
  return paddingTop + Math.max(line, 0) * lineHeight;
};

export const measureTextareaCaret = (
  field: HTMLTextAreaElement | HTMLInputElement,
  index: number,
): TextCaretPosition => {
  const doc = field.ownerDocument;
  const view = doc.defaultView;
  if (!view) {
    return { left: 0, top: 0, height: 0 };
  }
  const style = view.getComputedStyle(field);
  const mirror = doc.createElement('div');
  for (const property of MIRRORED) {
    mirror.style[property] = style[property];
  }
  // Ширина строки — ровно та, что у текста в поле: `clientWidth` без полос
  // прокрутки и рамки, минус поля. Копия `width` с `box-sizing` поля ошиблась бы:
  // полоса прокрутки поля сужает строку, а у зеркала её нет, и перенос в
  // зеркале расходился бы с полем — каретка считалась бы для другой строки.
  const paddingX =
    (Number.parseFloat(style.paddingLeft) || 0) + (Number.parseFloat(style.paddingRight) || 0);
  mirror.style.boxSizing = 'content-box';
  mirror.style.width = `${Math.max(field.clientWidth - paddingX, 0)}px`;
  mirror.style.position = 'absolute';
  mirror.style.visibility = 'hidden';
  mirror.style.top = '0';
  mirror.style.left = '-9999px';
  mirror.style.overflow = 'hidden';
  // Однострочное поле не переносит; многострочное — как `textarea`.
  const multiline = field instanceof view.HTMLTextAreaElement;
  mirror.style.whiteSpace = multiline ? 'pre-wrap' : 'pre';
  mirror.style.overflowWrap = multiline ? 'break-word' : 'normal';

  const value = field.value;
  const at = Math.max(0, Math.min(index, value.length));
  mirror.textContent = value.slice(0, at);
  const marker = doc.createElement('span');
  // Маркер несёт остаток текста: перенос строки с маркером тот же, что в поле.
  marker.textContent = value.slice(at) || '.';
  mirror.append(marker);
  doc.body.append(mirror);

  const borderLeft = Number.parseFloat(style.borderLeftWidth) || 0;
  const borderTop = Number.parseFloat(style.borderTopWidth) || 0;
  const paddingTop = Number.parseFloat(style.paddingTop) || 0;
  const lineHeight = Number.parseFloat(style.lineHeight);
  // Первая строка маркера: маркер с остатком текста бывает в несколько строк.
  const fragment = marker.getClientRects()[0];
  const position = {
    left: marker.offsetLeft + borderLeft - field.scrollLeft,
    top: measureLineTop(marker, fragment, paddingTop, lineHeight) + borderTop - field.scrollTop,
    // У `line-height: normal` числа нет — строка по первому фрагменту:
    // `offsetHeight` маркера — во все строки остатка текста, и «под строкой
    // каретки» встало бы под всем текстом после неё.
    height: Number.isFinite(lineHeight) ? lineHeight : (fragment?.height ?? marker.offsetHeight),
  };
  mirror.remove();
  return position;
};
