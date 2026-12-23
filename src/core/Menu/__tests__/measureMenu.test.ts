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

  /** Кнопка «Ещё ▾» в шапке доски, 36px высотой. */
  const moreButton = (): HTMLButtonElement => {
    const anchor = document.createElement('button');
    anchor.getBoundingClientRect = () =>
      ({ top: 60, bottom: 96, left: 1180, right: 1256, width: 76, height: 36 }) as DOMRect;
    document.body.append(anchor);
    return anchor;
  };

  // Облик `toolbar` мерит высоту по своей ширине (переносы зависят от ширины), а
  // ширина — 210 СОДЕРЖИМОГО (прототип :450, `box-sizing` не задан) плюс поля и
  // рамка, прочитанные у панели: 6 + 6 и 1 + 1 дают 224. Зазор от кнопки — 6.
  it('measures the toolbar panel at 210 of content plus its padding and border', () => {
    setViewport(1280, 800);
    let width = '';
    const panel = panelOf(() => {
      width = panel.style.width;
      return 188;
    });
    panel.style.padding = '6px';

    const { plan } = measureMenu(moreButton(), panel, { variant: 'toolbar' });

    expect(width).toBe('224px');
    expect(plan.width).toBe(224);
    expect(plan.left).toBe(1256 - 224);
    expect(plan.top).toBe(96 + 6);
  });

  // Рамка --bw у стилистик разная (у Бетона 2px) — читается, а не повторяется.
  it('reads the border of the stylistic into the toolbar width', () => {
    setViewport(1280, 800);
    const panel = panelOf(() => 188);
    panel.style.padding = '6px';
    panel.style.borderWidth = '2px';

    expect(measureMenu(moreButton(), panel, { variant: 'toolbar' }).plan.width).toBe(226);
  });

  // Рамки без стиля нет: браузер её обнуляет, а jsdom отдал бы 16px.
  it('does not count a border without a style', () => {
    setViewport(1280, 800);
    const panel = panelOf(() => 188);
    panel.style.border = '';

    expect(measureMenu(moreButton(), panel, { variant: 'toolbar' }).plan.width).toBe(210);
  });

  // CH-10.5.3: у `toolbar-wide` 260 — внешняя ширина, поля и рамка в неё входят (у Бетона
  // с рамкой 2px тоже 260), и панель мерится по ней.
  it('measures the wide toolbar panel at 260 outside whatever its padding and border', () => {
    setViewport(1280, 800);
    let width = '';
    const panel = panelOf(() => {
      width = panel.style.width;
      return 90;
    });
    panel.style.padding = '6px';
    panel.style.borderWidth = '2px';

    const { plan } = measureMenu(moreButton(), panel, { variant: 'toolbar-wide' });

    expect(width).toBe('260px');
    expect(plan.width).toBe(260);
    expect(plan.left).toBe(1256 - 260);
    expect(plan.top).toBe(96 + 6);
  });

  // AMBT-686: align доходит до плана и в замере.
  it('passes align to the plan', () => {
    setViewport(1280, 800);
    const anchor = document.createElement('button');
    anchor.getBoundingClientRect = () =>
      ({ top: 60, bottom: 96, left: 212, right: 600, width: 388, height: 36 }) as DOMRect;
    document.body.append(anchor);
    const panel = panelOf(() => 90);

    expect(measureMenu(anchor, panel, { variant: 'toolbar-wide' }).plan.left).toBe(600 - 260);
    expect(measureMenu(anchor, panel, { variant: 'toolbar-wide', align: 'start' }).plan.left).toBe(
      212,
    );
  });

  // AMBT-686: alignTo доходит до замера — панель стоит по краю блока, а не кнопки.
  it('puts the panel on the edge of alignTo, not of the anchor', () => {
    setViewport(1280, 800);
    const button = document.createElement('button');
    button.getBoundingClientRect = () =>
      ({ top: 60, bottom: 96, left: 560, right: 600, width: 40, height: 36 }) as DOMRect;
    const block = document.createElement('div');
    block.getBoundingClientRect = () =>
      ({ top: 40, bottom: 120, left: 212, right: 612, width: 400, height: 80 }) as DOMRect;
    document.body.append(block, button);
    const panel = panelOf(() => 90);

    const start = measureMenu(button, panel, {
      variant: 'toolbar-wide',
      align: 'start',
      alignTo: block,
    }).plan;
    const end = measureMenu(button, panel, { variant: 'toolbar-wide', alignTo: block }).plan;

    expect(start.left).toBe(212);
    expect(start.top).toBe(96 + 6);
    expect(end.left).toBe(612 - 260);
  });

  // У `context` 236 — внешняя ширина (:801, `box-sizing:border-box`).
  it('keeps the context panel 236 whatever its padding', () => {
    setViewport(1280, 800);
    const panel = panelOf(() => 248);
    panel.style.padding = '6px';

    expect(measureMenu(moreButton(), panel).plan.width).toBe(236);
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
