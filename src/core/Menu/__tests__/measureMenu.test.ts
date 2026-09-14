import { afterEach, describe, expect, it, vi } from 'vitest';
import { measureMenu } from '../utils/measureMenu';

const setViewport = (width: number, height: number): void => {
  vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(width);
  vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(height);
};

/**
 * Панель, у которой полная высота — `content()` плюс рамка 1+1, если ничем её не
 * ограничивать. Рамка задана явно: jsdom отдаёт ширину рамки без стиля как 16px.
 */
const panelOf = (content: () => number): HTMLElement => {
  const panel = document.createElement('div');
  panel.style.border = '1px solid';
  Object.defineProperty(panel, 'scrollHeight', {
    get: () =>
      panel.style.maxHeight !== '' ? Number.parseFloat(panel.style.maxHeight) : content(),
  });
  document.body.append(panel);
  return panel;
};

describe('measureMenu', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  // Высота ЗАМЕРЕННАЯ: не упирается в max-height прошлого плана, ширина — 236.
  it('measures the full height at the menu width', () => {
    setViewport(1280, 800);
    let width = '';
    const panel = panelOf(() => {
      width = panel.style.width;
      return 248;
    });
    panel.style.maxHeight = '40px';

    const { plan } = measureMenu({ x: 500, y: 700 }, panel);

    expect(width).toBe('236px');
    // 248 + рамка 2 = 250; 700 + 250 не влезает — низ на уровне курсора.
    expect(plan.placement).toBe('top');
    expect(plan.top).toBe(450);
    expect(panel.style.maxHeight).toBe('40px');
  });

  // Облик `toolbar` мерит высоту по своей ширине 210 (прототип :450): переносы
  // зависят от ширины. Зазор от кнопки — 6.
  it('measures the toolbar panel at its own width and gap', () => {
    setViewport(1280, 800);
    let width = '';
    const panel = panelOf(() => {
      width = panel.style.width;
      return 188;
    });
    const anchor = document.createElement('button');
    anchor.getBoundingClientRect = () =>
      ({ top: 60, bottom: 96, left: 1180, right: 1256, width: 76, height: 36 }) as DOMRect;
    document.body.append(anchor);

    const { plan } = measureMenu(anchor, panel, { variant: 'toolbar' });

    expect(width).toBe('210px');
    expect(plan.width).toBe(210);
    expect(plan.left).toBe(1256 - 210);
    expect(plan.top).toBe(96 + 6);
  });

  // Подменю вместо списка — другая высота, и перезамер это видит.
  it('re-plans after the content changed height', () => {
    setViewport(1280, 800);
    let height = 198;
    const panel = panelOf(() => height);
    const anchor = document.createElement('button');
    anchor.getBoundingClientRect = () =>
      ({ top: 500, bottom: 522, left: 400, right: 422, width: 22, height: 22 }) as DOMRect;
    document.body.append(anchor);

    expect(measureMenu(anchor, panel).plan.placement).toBe('bottom');
    height = 298;
    const { plan } = measureMenu(anchor, panel);

    expect(plan.placement).toBe('top');
    expect(plan.top).toBe(500 - 4 - 300);
    expect(plan.left).toBe(422 - 236);
  });

  // Подменю короче списка: перемер с `pin` прошлого замера сторону не меняет.
  it('keeps the side of the previous measure of the same source', () => {
    setViewport(1280, 800);
    let height = 252;
    const panel = panelOf(() => height);
    const anchor = document.createElement('button');
    anchor.getBoundingClientRect = () =>
      ({ top: 578, bottom: 600, left: 400, right: 422, width: 22, height: 22 }) as DOMRect;
    document.body.append(anchor);

    const opened = measureMenu(anchor, panel);
    expect(opened.plan.placement).toBe('top');
    expect(opened.plan.top).toBe(578 - 4 - 254);

    height = 180;
    const submenu = measureMenu(anchor, panel, { pin: opened.pin });

    expect(submenu.plan.placement).toBe('top');
    expect(submenu.plan.top).toBe(opened.plan.top);
    expect(submenu.pin).toBe(opened.pin);
  });

  // Другой источник — новое открытие: `pin` прошлого не держит.
  it('drops the pin of another source', () => {
    setViewport(1280, 800);
    let height = 252;
    const panel = panelOf(() => height);

    const opened = measureMenu({ x: 500, y: 600 }, panel);
    expect(opened.plan.placement).toBe('top');

    height = 180;
    const elsewhere = measureMenu({ x: 500, y: 590 }, panel, { pin: opened.pin });

    expect(elsewhere.plan.placement).toBe('bottom');
    expect(elsewhere.plan.top).toBe(590);
  });
});
