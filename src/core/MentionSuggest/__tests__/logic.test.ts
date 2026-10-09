import { describe, expect, it, vi } from 'vitest';
import { POPOVER_GAP, POPOVER_VIEWPORT_MARGIN } from '../../Popover/logic';
import { measureTextareaCaret } from '../caret';
import { mentionSuggestClassNames } from '../classNames';
import {
  MENTION_MAX_WIDTH,
  planMentionSuggest,
  resolveMentionActiveIndex,
  resolveMentionKey,
  resolveMentionOptionView,
  resolveMentionPanelStyle,
  resolveMentionSuggestView,
} from '../logic';
import type { MentionOption } from '../model/types';

const PEOPLE: MentionOption[] = [
  { value: 'u1', label: 'Д. Соколова', hint: 'd.sokolova@taiga.team', initials: 'ДС' },
  { value: 'u2', label: 'А. Соколов', hint: 'a.sokolov@taiga.team', initials: 'АС' },
  { value: 'u3', label: 'К. Кузнецова', initials: 'КК' },
];

describe('resolveMentionSuggestView', () => {
  it('lists the people when the directory is ready and has matches', () => {
    const view = resolveMentionSuggestView({ count: 2 });

    expect(view.rootClassName).toBe(mentionSuggestClassNames.root);
    expect(view.showList).toBe(true);
    expect(view.statusKind).toBeNull();
  });

  // NF-07.16 / 07.17 и загрузка справочника — строка состояния вместо списка.
  it('shows a status line instead of the list', () => {
    expect(resolveMentionSuggestView({ count: 0 }).statusKind).toBe('empty');
    expect(resolveMentionSuggestView({ count: 3, status: 'error' }).statusKind).toBe('error');
    expect(resolveMentionSuggestView({ count: 3, status: 'loading' }).statusKind).toBe('loading');
    expect(resolveMentionSuggestView({ count: 3, status: 'error' }).showList).toBe(false);
  });

  // Ниже 768 строки — под палец (NF-07.5).
  it('marks the narrow-screen view and keeps the consumer class', () => {
    expect(
      resolveMentionSuggestView({ count: 1, presentation: 'sheet', className: 'x' }).rootClassName,
    ).toBe(`${mentionSuggestClassNames.root} ${mentionSuggestClassNames.rootSheet} x`);
  });
});

describe('resolveMentionOptionView', () => {
  it('highlights the active row and shows the e-mail line only when given', () => {
    expect(resolveMentionOptionView({ active: true, hasHint: true })).toMatchObject({
      className: `${mentionSuggestClassNames.option} ${mentionSuggestClassNames.optionActive}`,
      showHint: true,
    });
    expect(resolveMentionOptionView({ active: false, hasHint: false })).toMatchObject({
      className: mentionSuggestClassNames.option,
      showHint: false,
    });
  });
});

describe('resolveMentionActiveIndex', () => {
  // Следующая буква не перескакивает выбор на другого человека.
  it('keeps the chosen person while they stay in the matches', () => {
    expect(resolveMentionActiveIndex(PEOPLE, 'u2')).toBe(1);
    expect(resolveMentionActiveIndex(PEOPLE.slice(1), 'u2')).toBe(0);
  });

  it('falls back to the first match, and to none without matches', () => {
    expect(resolveMentionActiveIndex(PEOPLE, null)).toBe(0);
    expect(resolveMentionActiveIndex(PEOPLE, 'gone')).toBe(0);
    expect(resolveMentionActiveIndex([], 'u1')).toBe(-1);
  });
});

describe('resolveMentionKey', () => {
  const state = { count: 3, active: 0 };

  it('walks the matches in a circle with the arrows', () => {
    expect(resolveMentionKey({ key: 'ArrowDown' }, state)).toEqual({ type: 'move', index: 1 });
    expect(resolveMentionKey({ key: 'ArrowDown' }, { count: 3, active: 2 })).toEqual({
      type: 'move',
      index: 0,
    });
    expect(resolveMentionKey({ key: 'ArrowUp' }, state)).toEqual({ type: 'move', index: 2 });
  });

  it('picks the active person on Enter and on Tab', () => {
    expect(resolveMentionKey({ key: 'Enter' }, { count: 3, active: 1 })).toEqual({
      type: 'select',
      index: 1,
    });
    expect(resolveMentionKey({ key: 'Tab' }, state)).toEqual({ type: 'select', index: 0 });
  });

  // Модификаторы — поле: Shift+Enter — строка, ⌘/Ctrl+Enter — отправка.
  it('leaves modified keys to the field', () => {
    expect(resolveMentionKey({ key: 'Enter', shiftKey: true }, state)).toBeNull();
    expect(resolveMentionKey({ key: 'Enter', metaKey: true }, state)).toBeNull();
    expect(resolveMentionKey({ key: 'Enter', ctrlKey: true }, state)).toBeNull();
    expect(resolveMentionKey({ key: 'Tab', shiftKey: true }, state)).toBeNull();
  });

  // Без выдачи Enter — новая строка, Tab — уход из поля; Esc закрывает всегда.
  it('takes only Esc while there is no one to pick', () => {
    const empty = { count: 0, active: -1 };

    expect(resolveMentionKey({ key: 'Enter' }, empty)).toBeNull();
    expect(resolveMentionKey({ key: 'ArrowDown' }, empty)).toBeNull();
    expect(resolveMentionKey({ key: 'Escape' }, empty)).toEqual({ type: 'close' });
  });

  // Enter в IME подтверждает слово.
  it('stays out of the way of an input method', () => {
    expect(resolveMentionKey({ key: 'Enter', isComposing: true }, state)).toBeNull();
    expect(resolveMentionKey({ key: 'Escape', isComposing: true }, state)).toBeNull();
  });

  it('ignores the rest of the typing', () => {
    expect(resolveMentionKey({ key: 'a' }, state)).toBeNull();
  });
});

describe('planMentionSuggest', () => {
  const viewport = { width: 1440, height: 900 };
  const field = { left: 600, top: 700, bottom: 760, width: 500 };

  // От 768 — у каретки: левый край под «@», над полем с зазором поповера.
  it('stands over the field at the caret on a wide screen', () => {
    const plan = planMentionSuggest({ field, caretLeft: 150, viewport, presentation: 'panel' });

    expect(plan).toEqual({
      left: 750,
      width: null,
      maxWidth: MENTION_MAX_WIDTH,
      bottom: viewport.height - field.top + POPOVER_GAP,
      top: null,
      maxHeight: field.top - POPOVER_GAP - POPOVER_VIEWPORT_MARGIN,
      placement: 'top',
    });
  });

  it('keeps the panel inside the window near its right edge', () => {
    const plan = planMentionSuggest({ field, caretLeft: 800, viewport, presentation: 'panel' });

    expect(plan.left).toBe(viewport.width - POPOVER_VIEWPORT_MARGIN - MENTION_MAX_WIDTH);
  });

  // Узкая панель у края прижимается по своей ширине, а не по наибольшей 340:
  // иначе «@» оставался бы правее неё.
  it('presses a narrow panel to the edge by its own width', () => {
    const plan = planMentionSuggest({
      field,
      caretLeft: 800,
      viewport,
      presentation: 'panel',
      panelWidth: 240,
    });

    expect(plan.left).toBe(viewport.width - POPOVER_VIEWPORT_MARGIN - 240);
    // Ширина шире предела — предел.
    expect(
      planMentionSuggest({
        field,
        caretLeft: 800,
        viewport,
        presentation: 'panel',
        panelWidth: 500,
      }).left,
    ).toBe(viewport.width - POPOVER_VIEWPORT_MARGIN - MENTION_MAX_WIDTH);
  });

  // Под полем места — только до экранной клавиатуры.
  it('counts the room below the field down to the on-screen keyboard', () => {
    const plan = planMentionSuggest({
      field: { left: 16, top: 40, bottom: 100, width: 343 },
      caretLeft: 0,
      viewport: { width: 375, height: 812 },
      presentation: 'sheet',
      bottomInset: 336,
    });

    expect(plan).toMatchObject({
      placement: 'bottom',
      maxHeight: 812 - 336 - 100 - POPOVER_GAP - POPOVER_VIEWPORT_MARGIN,
    });
  });

  // NF-07.5: на 375 — над полем во всю его ширину, каретка не прицел.
  it('spans the field on a narrow screen', () => {
    const narrow = { left: 16, top: 400, bottom: 444, width: 343 };
    const plan = planMentionSuggest({
      field: narrow,
      caretLeft: 200,
      viewport: { width: 375, height: 812 },
      presentation: 'sheet',
    });

    expect(plan).toMatchObject({ left: 16, width: 343, maxWidth: null, placement: 'top' });
  });

  // Поле у верха окна — подсказка под ним.
  it('drops below the field when there is no room above', () => {
    const plan = planMentionSuggest({
      field: { left: 100, top: 40, bottom: 100, width: 400 },
      caretLeft: 0,
      viewport,
      presentation: 'panel',
    });

    expect(plan).toMatchObject({ placement: 'bottom', top: 100 + POPOVER_GAP, bottom: null });
  });

  // iOS сдвигает видимую область к полю: выше неё панели не видно.
  it('leaves the band hidden by the panned visual viewport', () => {
    const plan = planMentionSuggest({
      field,
      caretLeft: 0,
      viewport,
      presentation: 'panel',
      topInset: 300,
    });

    expect(plan.maxHeight).toBe(field.top - POPOVER_GAP - POPOVER_VIEWPORT_MARGIN - 300);
  });
});

describe('resolveMentionPanelStyle', () => {
  it('hides the panel until it is placed', () => {
    expect(resolveMentionPanelStyle(null)).toEqual({ visibility: 'hidden' });
  });

  it('writes the plan and caps the height at five rows', () => {
    const plan = planMentionSuggest({
      field: { left: 600, top: 700, bottom: 760, width: 500 },
      caretLeft: 0,
      viewport: { width: 1440, height: 900 },
      presentation: 'panel',
    });

    expect(resolveMentionPanelStyle(plan, 200)).toEqual({
      left: '600px',
      bottom: `${900 - 700 + POPOVER_GAP}px`,
      maxWidth: `${MENTION_MAX_WIDTH}px`,
      maxHeight: '200px',
    });
  });
});

describe('measureTextareaCaret', () => {
  // jsdom раскладки не считает: здесь видно, что зеркальный узел не остаётся в
  // документе и что поправки на рамку и прокрутку поля учтены.
  it('measures through a mirror that leaves no trace', () => {
    const field = document.createElement('textarea');
    field.value = 'Привет, @Кузн';
    field.style.borderLeftWidth = '2px';
    field.style.borderTopWidth = '3px';
    field.style.borderStyle = 'solid';
    document.body.append(field);
    const before = document.body.childElementCount;

    const caret = measureTextareaCaret(field, 8);

    expect(document.body.childElementCount).toBe(before);
    expect(caret.left).toBe(2);
    expect(caret.top).toBe(3);
    field.remove();
  });

  // Строка зеркала — ширина текста в поле: `clientWidth` (без полосы прокрутки и
  // рамки) минус поля, а не `width` поля с его `box-sizing`.
  it('wraps the mirror at the width of the text in the field', () => {
    const field = document.createElement('textarea');
    field.style.boxSizing = 'border-box';
    field.style.width = '400px';
    field.style.padding = '10px 12px';
    Object.defineProperty(field, 'clientWidth', { configurable: true, value: 384 });
    document.body.append(field);
    const append = vi.spyOn(document.body, 'append');

    measureTextareaCaret(field, 0);

    const mirror = append.mock.calls[0]?.[0] as HTMLElement;
    expect(mirror.style.boxSizing).toBe('content-box');
    expect(mirror.style.width).toBe(`${384 - 24}px`);
    append.mockRestore();
    field.remove();
  });
});
