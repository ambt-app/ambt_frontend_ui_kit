import { afterEach, describe, expect, it, vi } from 'vitest';
import { measurePopover } from '../utils/measurePopover';

const setViewport = (width: number, height: number): void => {
  vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(width);
  vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(height);
};

const anchorAt = (top: number, bottom: number, left: number): HTMLElement => {
  const anchor = document.createElement('button');
  anchor.getBoundingClientRect = () =>
    ({ top, bottom, left, right: left + 120, width: 120, height: bottom - top }) as DOMRect;
  document.body.append(anchor);
  return anchor;
};

/**
 * Панель, у которой высота содержимого зависит от обоих ограничений, как в
 * браузере: `max-height` её режет, а ширина решает переносы. Высота 340 честная
 * только при итоговой ширине и без ограничения.
 */
const panelWithContent = (): HTMLElement => {
  const panel = document.createElement('div');
  panel.style.borderTopWidth = '1px';
  panel.style.borderBottomWidth = '1px';
  panel.style.borderStyle = 'solid';
  // Прокрутка как в браузере: у разжатой панели прокручивать нечего, и чтение
  // раскладки без ограничения сбрасывает её в начало.
  let scrollTop = 0;
  Object.defineProperty(panel, 'scrollTop', {
    get: () => scrollTop,
    set: (value: number) => {
      scrollTop = value;
    },
  });
  Object.defineProperty(panel, 'scrollHeight', {
    get: () => {
      if (panel.style.maxHeight !== '') {
        return Number.parseFloat(panel.style.maxHeight);
      }
      scrollTop = 0;
      return panel.style.width === '300px' ? 338 : 900;
    },
  });
  document.body.append(panel);
  return panel;
};

describe('measurePopover', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  // Высота — ЗАМЕРЕННАЯ, без ограничения прошлого плана и по итоговой ширине;
  // рамки добавлены к scrollHeight (план считает по border-box).
  it('measures the full height at the final width and flips by it', () => {
    setViewport(1280, 800);
    const anchor = anchorAt(660, 700, 300);
    const panel = panelWithContent();
    panel.style.maxHeight = '82px';

    const plan = measurePopover(anchor, panel, 300);

    expect(plan.placement).toBe('top');
    expect(plan.top).toBe(660 - 6 - 340);
    expect(plan.bottom).toBe(800 - 660 + 6);
  });

  // Замер не оставляет следов: стиль панели возвращается к прежнему.
  it('restores the inline limits it lifted for the reading', () => {
    setViewport(1280, 800);
    const anchor = anchorAt(100, 140, 300);
    const panel = panelWithContent();
    panel.style.maxHeight = '82px';
    panel.style.width = '280px';

    measurePopover(anchor, panel, 300);

    expect(panel.style.maxHeight).toBe('82px');
    expect(panel.style.width).toBe('280px');
  });

  // Перезамер на ресайзе не отматывает список к началу: прокрутка, сброшенная
  // на время чтения, возвращается.
  it('keeps the panel scrolled where it was', () => {
    setViewport(1280, 800);
    const anchor = anchorAt(100, 140, 300);
    const panel = panelWithContent();
    panel.style.maxHeight = '82px';
    panel.scrollTop = 40;

    measurePopover(anchor, panel, 300);

    expect(panel.scrollTop).toBe(40);
  });
});
