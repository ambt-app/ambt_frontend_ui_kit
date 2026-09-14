import { describe, expect, it } from 'vitest';
import { planSelectDropdownPosition } from '../../Select';
import { POPOVER_GAP, POPOVER_VIEWPORT_MARGIN, planPopoverPosition } from '../logic';

const viewport = { width: 1280, height: 800 };

describe('planPopoverPosition', () => {
  // Прототип :2629: `t = r.bottom + 6`; :2628: левый край по якорю.
  it('opens below the anchor with a 6px gap', () => {
    const plan = planPopoverPosition({
      anchor: { top: 100, bottom: 140, left: 300 },
      viewport,
      width: 280,
      contentHeight: 250,
    });

    expect(POPOVER_GAP).toBe(6);
    expect(plan.placement).toBe('bottom');
    expect(plan.top).toBe(146);
    expect(plan.left).toBe(300);
    expect(plan.width).toBe(280);
    // Всё место до нижнего отступа 12: 800 − 140 − 6 − 12.
    expect(plan.maxHeight).toBe(642);
    expect(plan.bottom).toBe(800 - 146 - 250);
  });

  // Вверх — по ЗАМЕРЕННОЙ высоте: 340 снизу не влезает (800 − 700 − 6 − 12 = 82),
  // сверху влезает целиком (660 − 6 − 12 = 642). Нижняя кромка — в 6px над якорем.
  it('flips above the anchor by the measured height', () => {
    const plan = planPopoverPosition({
      anchor: { top: 660, bottom: 700, left: 300 },
      viewport,
      width: 300,
      contentHeight: 340,
    });

    expect(plan.placement).toBe('top');
    expect(plan.bottom).toBe(800 - 660 + 6);
    expect(plan.top).toBe(660 - 6 - 340);
    expect(plan.maxHeight).toBe(642);
  });

  // Сверху места больше, но снизу панель помещается — остаётся внизу.
  it('stays below while it fits there', () => {
    const plan = planPopoverPosition({
      anchor: { top: 500, bottom: 540, left: 300 },
      viewport,
      width: 280,
      contentHeight: 200,
    });

    expect(plan.placement).toBe('bottom');
  });

  // Правило Select, а не прототипа (поправка 7 к K1): не влезает никуда —
  // большая сторона и прокрутка внутри, а не панель за краем окна.
  it('takes the larger side and caps the height when neither side fits', () => {
    const plan = planPopoverPosition({
      anchor: { top: 250, bottom: 290, left: 300 },
      viewport: { width: 1280, height: 500 },
      width: 300,
      contentHeight: 340,
    });

    // Снизу 500 − 290 − 18 = 192, сверху 250 − 18 = 232.
    expect(plan.placement).toBe('top');
    expect(plan.maxHeight).toBe(232);
    expect(plan.top).toBe(12);
    expect(plan.bottom).toBe(500 - 250 + 6);
  });

  // Прототип :2628: `max(12, min(r.left, innerWidth − W − 12))`.
  it('keeps 12px from both edges of the viewport', () => {
    expect(POPOVER_VIEWPORT_MARGIN).toBe(12);

    const nearRight = planPopoverPosition({
      anchor: { top: 100, bottom: 140, left: 1200 },
      viewport,
      width: 280,
      contentHeight: 100,
    });
    expect(nearRight.left).toBe(1280 - 280 - 12);

    const nearLeft = planPopoverPosition({
      anchor: { top: 100, bottom: 140, left: 4 },
      viewport,
      width: 280,
      contentHeight: 100,
    });
    expect(nearLeft.left).toBe(12);
  });

  // Уже `W + 24` окно отдаёт панели всё, что осталось между отступами.
  it('narrows the panel on a viewport narrower than width plus margins', () => {
    const plan = planPopoverPosition({
      anchor: { top: 100, bottom: 140, left: 40 },
      viewport: { width: 320, height: 640 },
      width: 300,
      contentHeight: 100,
    });

    expect(plan.width).toBe(296);
    expect(plan.left).toBe(12);
  });

  // Обобщение, а не копия: с числами Select (5 и 8, ширина по полю) план
  // поповера обязан совпасть с планом списка на тех же входах. Входы — там, где
  // правила Select и прототипа расходятся: 600 не влезает ни вниз (147), ни
  // вверх (547), и Select садится на большую сторону.
  it('matches the Select plan when given its gap and margin', () => {
    const anchor = { top: 560, bottom: 600, left: 900 };
    const narrow = { width: 1000, height: 760 };
    const select = planSelectDropdownPosition({
      anchor: { ...anchor, width: 240 },
      viewport: narrow,
      contentHeight: 600,
    });
    const popover = planPopoverPosition({
      anchor,
      viewport: narrow,
      width: 240,
      contentHeight: 600,
      gap: 5,
      margin: 8,
    });

    expect(select.placement).toBe('top');
    expect(popover.placement).toBe(select.placement);
    expect(popover.left).toBe(select.left);
    expect(popover.top).toBe(select.top);
    expect(Math.min(600, popover.maxHeight)).toBe(select.maxHeight);
  });
});

describe('planPopoverPosition: параметры меню', () => {
  // `align: 'end'` — правый край панели по правой кромке якоря (прототип :2207).
  it('aligns the panel to the right edge of the anchor', () => {
    const plan = planPopoverPosition({
      anchor: { top: 100, bottom: 140, left: 300, right: 420 },
      viewport,
      width: 280,
      contentHeight: 250,
      align: 'end',
    });

    expect(plan.left).toBe(420 - 280);
    // Остальное — прежний план: зазор и переворот поповера не тронуты.
    expect(plan.top).toBe(146);
    expect(plan.placement).toBe('bottom');
  });

  // `flip: 'overflow'` — вверх, как только не влезает вниз, даже если сверху
  // места меньше; верх прижат к отступу, панель вправе наехать на якорь.
  it('flips up whenever the panel does not fit below, regardless of the room above', () => {
    const plan = planPopoverPosition({
      anchor: { top: 200, bottom: 240, left: 300 },
      viewport: { width: 1280, height: 400 },
      width: 280,
      contentHeight: 250,
      flip: 'overflow',
    });

    expect(plan.placement).toBe('top');
    expect(plan.top).toBe(12);
    // Высота не ужата до места над якорем — всё окно без двух отступов.
    expect(plan.maxHeight).toBe(400 - 24);
    expect(plan.bottom).toBe(400 - 12 - 250);
  });

  // Умолчания — прежний план: тот же вход без параметров даёт тот же ответ.
  it('keeps the select rule when the options are omitted', () => {
    const input = {
      anchor: { top: 200, bottom: 240, left: 300, right: 420 },
      viewport: { width: 1280, height: 400 },
      width: 280,
      contentHeight: 250,
    };

    expect(planPopoverPosition(input)).toStrictEqual(
      planPopoverPosition({ ...input, align: 'start', flip: 'larger-side' }),
    );
    // Правило `Select`: сверху места больше — туда, и панель ужата до него
    // (200 − 6 − 12), а не до всего окна, как при `overflow`.
    expect(planPopoverPosition(input).maxHeight).toBe(182);
  });
});
