import { afterEach, describe, expect, it } from 'vitest';
import { selectClassNames } from '../classNames';
import { measureSelectDropdown } from '../utils/measureSelectDropdown';

const rect = (top: number, height: number, width = 280): DOMRect =>
  ({
    top,
    bottom: top + height,
    left: 100,
    right: 100 + width,
    width,
    height,
    x: 100,
    y: top,
  }) as DOMRect;

/** Поля списка — те же 5, что у `.ambt-select__list`; заданы инлайном, чтобы
 * замер не зависел от того, как jsdom разберёт стили кита. */
const LIST_PADDING = 5;
/** Отбивка группы пикера: поля 4 + линия 1 + 4. */
const SEPARATOR = 9;
const ROW = 36;

interface PanelInput {
  rows: number;
  withFooter?: boolean;
  /** Номера пунктов, перед которыми стоит отбивка группы (`separatorBefore`). */
  separatorsBefore?: number[];
}

/**
 * Панель отдельного селекта со строками пикера: список и строка состояния —
 * соседи внутри панели (`.ambt-select__dropdown`), а `measureSelectDropdown`
 * получает саму панель. jsdom раскладки не считает — координаты пунктов заданы
 * руками, стопкой от верха списка, с отбивками между ними.
 */
const buildPanel = ({ rows, withFooter = false, separatorsBefore = [] }: PanelInput) => {
  const panel = document.createElement('div');
  panel.className = selectClassNames.dropdown;
  const list = document.createElement('div');
  list.className = selectClassNames.list;
  list.style.padding = `${LIST_PADDING}px`;
  list.getBoundingClientRect = () => rect(0, 0);
  let top = LIST_PADDING;
  for (let index = 0; index < rows; index += 1) {
    if (separatorsBefore.includes(index)) {
      const separator = document.createElement('div');
      separator.className = selectClassNames.optionSeparator;
      list.append(separator);
      top += SEPARATOR;
    }
    const option = document.createElement('div');
    option.className = selectClassNames.option;
    const optionTop = top;
    option.getBoundingClientRect = () => rect(optionTop, ROW);
    list.append(option);
    top += ROW;
  }
  panel.append(list);
  if (withFooter) {
    const footer = document.createElement('p');
    footer.className = selectClassNames.footer;
    footer.getBoundingClientRect = () => rect(0, 30);
    panel.append(footer);
  }
  Object.defineProperty(panel, 'scrollHeight', {
    configurable: true,
    value: top + LIST_PADDING + (withFooter ? 30 : 0),
  });
  document.body.append(panel);
  return panel;
};

const field = (): HTMLElement => {
  const node = document.createElement('div');
  node.getBoundingClientRect = () => rect(100, 40);
  document.body.append(node);
  return node;
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe('measureSelectDropdown', () => {
  const maxHeightOf = (input: PanelInput): number => {
    document.body.innerHTML = '';
    return measureSelectDropdown(field(), buildPanel(input)).maxHeight;
  };

  // Рамку панели jsdom из стилей кита не выводит (`var(--bw)`) и отдаёт
  // умолчание, но в обоих замерах она одна и та же — поэтому везде сравнивается
  // разница.

  // Строка состояния под списком входит в предел пяти пунктов целиком — панель
  // её не срезает.
  it('adds the status line under the list to the five options', () => {
    const without = maxHeightOf({ rows: 6 });
    const withFooter = maxHeightOf({ rows: 6, withFooter: true });

    expect(withFooter - without).toBe(30);
  });

  // C-21, F1: сумма высот пунктов теряла отбивку, и панель из трёх пунктов с
  // отбивкой выходила на 9 ниже своего списка — с полосой прокрутки.
  it('keeps a group separator inside a short list', () => {
    const plain = maxHeightOf({ rows: 3 });
    const separated = maxHeightOf({ rows: 3, separatorsBefore: [2] });

    expect(separated - plain).toBe(SEPARATOR);
  });

  // Предел — до низа пятого пункта: отбивка внутри пяти входит, отбивка после
  // пятого — уже за пределом.
  it('counts separators up to the fifth option only', () => {
    const plain = maxHeightOf({ rows: 7 });

    expect(maxHeightOf({ rows: 7, separatorsBefore: [2] }) - plain).toBe(SEPARATOR);
    expect(maxHeightOf({ rows: 7, separatorsBefore: [5] })).toBe(plain);
  });
});
