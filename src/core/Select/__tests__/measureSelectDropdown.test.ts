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

/**
 * Панель отдельного селекта со строками пикера: список и строка состояния —
 * соседи внутри панели (`.ambt-select__dropdown`), а `measureSelectDropdown`
 * получает саму панель. jsdom раскладки не считает — высоты заданы руками.
 */
const buildPanel = (rows: number, withFooter: boolean): HTMLElement => {
  const panel = document.createElement('div');
  panel.className = selectClassNames.dropdown;
  const list = document.createElement('div');
  list.className = selectClassNames.list;
  for (let index = 0; index < rows; index += 1) {
    const option = document.createElement('div');
    option.className = selectClassNames.option;
    option.getBoundingClientRect = () => rect(0, 36);
    list.append(option);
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
    value: rows * 36 + (withFooter ? 30 : 0),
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
  // Строка состояния под списком входит в предел пяти пунктов целиком — панель
  // её не срезает. Поля списка и рамки панели в обоих замерах одни и те же
  // (стили кита в тестах подключены), поэтому сравнивается разница.
  it('adds the status line under the list to the five options', () => {
    const without = measureSelectDropdown(field(), buildPanel(6, false)).maxHeight;
    document.body.innerHTML = '';
    const withFooter = measureSelectDropdown(field(), buildPanel(6, true)).maxHeight;

    expect(withFooter - without).toBe(30);
  });
});
