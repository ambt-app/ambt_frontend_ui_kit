import { describe, expect, it } from 'vitest';
import {
  planSelectDropdownPosition,
  SELECT_DROPDOWN_GAP,
  SELECT_DROPDOWN_VIEWPORT_MARGIN,
  SELECT_DROPDOWN_WIDE_WIDTH,
} from '../logic';

const viewport = { width: 1440, height: 900 };

/** Поле шириной 280 на высоте `top`; высота поля — 40, как у Input. */
const anchorAt = (top: number, left = 200) => ({
  top,
  bottom: top + 40,
  left,
  width: 280,
});

describe('planSelectDropdownPosition', () => {
  it('раскрывает вниз с зазором, когда места снизу хватает', () => {
    const plan = planSelectDropdownPosition({
      anchor: anchorAt(100),
      viewport,
      contentHeight: 220,
    });

    expect(plan.placement).toBe('bottom');
    expect(plan.top).toBe(140 + SELECT_DROPDOWN_GAP);
    expect(plan.left).toBe(200);
    expect(plan.width).toBe(280);
    expect(plan.maxHeight).toBe(220);
  });

  it('переворачивает вверх, когда снизу не помещается, а сверху места больше', () => {
    const plan = planSelectDropdownPosition({
      anchor: anchorAt(700),
      viewport,
      contentHeight: 220,
    });

    expect(plan.placement).toBe('top');
    expect(plan.maxHeight).toBe(220);
    // Нижний край панели — на зазор выше поля.
    expect(plan.top + plan.maxHeight).toBe(700 - SELECT_DROPDOWN_GAP);
  });

  it('не переворачивается, если снизу тесно, но сверху ещё теснее', () => {
    // Собственный вьюпорт, а не модульный: ассерт ниже сравнивает именно с той
    // высотой, для которой посчитан план, иначе граница не проверяется вовсе.
    const tight = { width: 1440, height: 300 };
    const plan = planSelectDropdownPosition({
      anchor: anchorAt(40),
      viewport: tight,
      contentHeight: 400,
    });

    expect(plan.placement).toBe('bottom');
    // Ужалась до доступного места, а не вылезла за нижний край.
    expect(plan.top + plan.maxHeight).toBeLessThanOrEqual(
      tight.height - SELECT_DROPDOWN_VIEWPORT_MARGIN,
    );
  });

  it('ограничивает высоту пятью пунктами, даже когда места вокруг вдоволь', () => {
    const plan = planSelectDropdownPosition({
      anchor: anchorAt(100),
      viewport,
      contentHeight: 800,
      visibleHeight: 190,
    });

    expect(plan.maxHeight).toBe(190);
  });

  it('короткий список не растягивается до предела в пять пунктов', () => {
    const plan = planSelectDropdownPosition({
      anchor: anchorAt(100),
      viewport,
      contentHeight: 80,
      visibleHeight: 190,
    });

    expect(plan.maxHeight).toBe(80);
  });

  it('прижимает панель к краю, когда поле у самой правой границы', () => {
    const plan = planSelectDropdownPosition({
      anchor: anchorAt(100, 1400),
      viewport,
      contentHeight: 120,
    });

    expect(plan.left).toBe(viewport.width - 280 - SELECT_DROPDOWN_VIEWPORT_MARGIN);
  });

  it('не уводит панель за левый край при отрицательном left поля', () => {
    const plan = planSelectDropdownPosition({
      anchor: anchorAt(100, -40),
      viewport,
      contentHeight: 120,
    });

    expect(plan.left).toBe(SELECT_DROPDOWN_VIEWPORT_MARGIN);
  });

  it('во вьюпорте уже панели левый край остаётся положительным', () => {
    const plan = planSelectDropdownPosition({
      anchor: anchorAt(100, 0),
      viewport: { width: 240, height: 900 },
      contentHeight: 120,
    });

    expect(plan.left).toBe(SELECT_DROPDOWN_VIEWPORT_MARGIN);
  });

  it('растит панель до естественной ширины, но не уже поля', () => {
    const wide = planSelectDropdownPosition({
      anchor: anchorAt(100),
      viewport,
      contentHeight: 120,
      contentWidth: 400,
    });
    const narrow = planSelectDropdownPosition({
      anchor: anchorAt(100),
      viewport,
      contentHeight: 120,
      contentWidth: 100,
    });

    expect(wide.width).toBe(400);
    expect(narrow.width).toBe(280);
  });

  // Прижим по ширине поля выпустил бы широкую панель за правый край.
  it('прижимает широкую панель к правому краю по её собственной ширине', () => {
    const plan = planSelectDropdownPosition({
      anchor: anchorAt(100, 1300),
      viewport,
      contentHeight: 120,
      contentWidth: 400,
    });

    expect(plan.left).toBe(viewport.width - 400 - SELECT_DROPDOWN_VIEWPORT_MARGIN);
  });

  it('не делает панель шире вьюпорта за вычетом полей', () => {
    const plan = planSelectDropdownPosition({
      anchor: { top: 100, bottom: 140, left: 50, width: 100 },
      viewport: { width: 300, height: 900 },
      contentHeight: 120,
      contentWidth: 1000,
    });

    expect(plan.width).toBe(300 - 2 * SELECT_DROPDOWN_VIEWPORT_MARGIN);
    expect(plan.left).toBe(SELECT_DROPDOWN_VIEWPORT_MARGIN);
  });

  it('высота панели не уходит в минус, когда места нет вовсе', () => {
    const plan = planSelectDropdownPosition({
      anchor: anchorAt(0),
      viewport: { width: 1440, height: 44 },
      contentHeight: 200,
    });

    expect(plan.maxHeight).toBeGreaterThanOrEqual(0);
  });
});

/**
 * Список роли участника вики (WK-28.4, AMBT-147): поле 132 у правого края строки,
 * список 300 вровень с правым краем селекта — растёт влево.
 */
describe('planSelectDropdownPosition: align and minWidth', () => {
  const field = { top: 100, bottom: 132, left: 1000, width: 132 };

  it('держит wide-панель не уже 300 и не уже поля', () => {
    expect(SELECT_DROPDOWN_WIDE_WIDTH).toBe(300);
    const narrow = planSelectDropdownPosition({
      anchor: field,
      viewport,
      contentHeight: 120,
      minWidth: SELECT_DROPDOWN_WIDE_WIDTH,
    });
    expect(narrow.width).toBe(300);

    const wideField = planSelectDropdownPosition({
      anchor: { ...field, left: 200, width: 420 },
      viewport,
      contentHeight: 120,
      minWidth: SELECT_DROPDOWN_WIDE_WIDTH,
    });
    expect(wideField.width).toBe(420);
  });

  it('берёт большее из естественной ширины и предела', () => {
    const plan = planSelectDropdownPosition({
      anchor: field,
      viewport,
      contentHeight: 120,
      contentWidth: 360,
      minWidth: SELECT_DROPDOWN_WIDE_WIDTH,
    });

    expect(plan.width).toBe(360);
  });

  it('ставит правый край панели на правый край поля при align end', () => {
    const plan = planSelectDropdownPosition({
      anchor: field,
      viewport,
      contentHeight: 120,
      minWidth: SELECT_DROPDOWN_WIDE_WIDTH,
      align: 'end',
    });

    expect(plan.left + plan.width).toBe(field.left + field.width);
    expect(plan.left).toBe(1000 + 132 - 300);
  });

  it('по умолчанию держит левый край по полю', () => {
    const plan = planSelectDropdownPosition({
      anchor: field,
      viewport,
      contentHeight: 120,
      minWidth: SELECT_DROPDOWN_WIDE_WIDTH,
    });

    expect(plan.left).toBe(field.left);
  });

  // Поле у левого края: растущей влево панели места нет, и она прижимается к
  // полю вьюпорта, а не уходит за край.
  it('сдвигает панель end внутрь у левого края вьюпорта', () => {
    const plan = planSelectDropdownPosition({
      anchor: { ...field, left: 40 },
      viewport,
      contentHeight: 120,
      minWidth: SELECT_DROPDOWN_WIDE_WIDTH,
      align: 'end',
    });

    expect(plan.left).toBe(SELECT_DROPDOWN_VIEWPORT_MARGIN);
    expect(plan.width).toBe(300);
  });

  it('не делает wide-панель шире вьюпорта за вычетом полей', () => {
    const plan = planSelectDropdownPosition({
      anchor: { ...field, left: 100 },
      viewport: { width: 280, height: 900 },
      contentHeight: 120,
      minWidth: SELECT_DROPDOWN_WIDE_WIDTH,
      align: 'end',
    });

    expect(plan.width).toBe(280 - 2 * SELECT_DROPDOWN_VIEWPORT_MARGIN);
    expect(plan.left).toBe(SELECT_DROPDOWN_VIEWPORT_MARGIN);
  });
});
