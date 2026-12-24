import { describe, expect, it, vi } from 'vitest';
import { POPOVER_GAP, POPOVER_VIEWPORT_MARGIN } from '../../Popover/logic';
import { measureTextareaCaret } from '../caret';
import { mentionSuggestClassNames } from '../classNames';
import {
  groupMentionOptions,
  MENTION_GROUPED_VISIBLE_OPTIONS,
  MENTION_MAX_WIDTH,
  MENTION_PAGES_MAX_WIDTH,
  measureFixedOrigin,
  measureMentionLimit,
  measureMentionListLimit,
  planMentionSuggest,
  resolveMentionActiveIndex,
  resolveMentionCaretField,
  resolveMentionKey,
  resolveMentionOptionView,
  resolveMentionPanelStyle,
  resolveMentionSuggestView,
  resolveMentionVirtualField,
  splitMentionMatch,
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

// AMBT-695, K7b; CH-8.1.1: строка клавиш — только у панели над выдачей.
describe('resolveMentionSuggestView — keys line', () => {
  it('shows the keys line on the panel over a list, once a hint is given', () => {
    expect(resolveMentionSuggestView({ count: 2, hasKeys: true }).showKeys).toBe(true);
    expect(resolveMentionSuggestView({ count: 2 }).showKeys).toBe(false);
  });

  it('drops it on the sheet — no keyboard on 375 — and under any status line', () => {
    expect(
      resolveMentionSuggestView({ count: 2, hasKeys: true, presentation: 'sheet' }).showKeys,
    ).toBe(false);
    expect(
      resolveMentionSuggestView({ count: 2, hasKeys: true, presentation: 'sheet', docked: true })
        .showKeys,
    ).toBe(false);
    expect(resolveMentionSuggestView({ count: 0, hasKeys: true }).showKeys).toBe(false);
    expect(resolveMentionSuggestView({ count: 2, hasKeys: true, status: 'loading' }).showKeys).toBe(
      false,
    );
  });
});

describe('resolveMentionOptionView — department and channel', () => {
  it('keeps the person row as before and gives the group rows a plate and a plain description', () => {
    const person = resolveMentionOptionView({ active: false, hasHint: true });
    expect(person.isGroup).toBe(false);
    expect(person.hintClassName).toBe(mentionSuggestClassNames.hint);
    for (const kind of ['department', 'channel'] as const) {
      const row = resolveMentionOptionView({ active: false, hasHint: true, kind });
      expect(row.isGroup).toBe(true);
      expect(row.plateClassName).toBe(mentionSuggestClassNames.plate);
      expect(row.hintClassName).toBe(mentionSuggestClassNames.description);
    }
  });
});

describe('groupMentionOptions', () => {
  const MIXED: MentionOption[] = [
    ...PEOPLE.slice(0, 2),
    { value: 'd1', label: '@Бэкенд', kind: 'department', hint: 'увидят 5 из 6' },
    { value: 'd2', label: '@Аналитика', kind: 'department' },
    { value: 'all', label: '@канал', kind: 'channel', hint: 'уведомит 11 человек' },
  ];
  const LABELS = { person: 'Люди', department: 'Отделы', channel: 'Все' };

  // CH-8.1.1: заголовок перед каждой полосой пунктов одного вида.
  it('opens a run under its caption at every change of kind', () => {
    const runs = groupMentionOptions(MIXED, LABELS);

    expect(runs.map((run) => [run.kind, run.label, run.items.map((item) => item.index)])).toEqual([
      ['person', 'Люди', [0, 1]],
      ['department', 'Отделы', [2, 3]],
      ['channel', 'Все', [4]],
    ]);
  });

  // Выбор и aria-activedescendant ведут по месту в выдаче целиком, а не в группе.
  it('keeps the place of every option in the whole list', () => {
    const runs = groupMentionOptions(MIXED, LABELS);

    expect(runs.flatMap((run) => run.items.map((item) => item.option))).toEqual(MIXED);
    expect(runs[1]?.items[0]).toEqual({ option: MIXED[2], index: 2 });
  });

  it('gives no captions without labels, and none for a kind without one', () => {
    expect(groupMentionOptions(MIXED).map((run) => run.label)).toEqual([null, null, null]);
    expect(groupMentionOptions(MIXED, { department: 'Отделы' }).map((run) => run.label)).toEqual([
      null,
      'Отделы',
      null,
    ]);
  });

  // Порядок задаёт потребитель: кит ничего не переставляет, вид вернулся — новая полоса.
  it('does not reorder: a kind that comes back starts a new run', () => {
    const runs = groupMentionOptions(
      [MIXED[2] as MentionOption, PEOPLE[0] as MentionOption, MIXED[3] as MentionOption],
      LABELS,
    );

    expect(runs.map((run) => run.kind)).toEqual(['department', 'person', 'department']);
  });

  it('is empty for an empty list', () => {
    expect(groupMentionOptions([], LABELS)).toEqual([]);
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

  // Редактор (WK-14.1, AMBT-148): под строкой «@», если снизу хватает места;
  // поле комментария по-прежнему раскрывается вверх (тест выше).
  it('opens under the caret line when it prefers the bottom', () => {
    const line = { left: 320, top: 300, bottom: 322, width: 720 };
    const plan = planMentionSuggest({
      field: line,
      caretLeft: 192,
      viewport,
      presentation: 'panel',
      prefer: 'bottom',
    });

    expect(plan.placement).toBe('bottom');
    expect(plan.top).toBe(line.bottom + POPOVER_GAP);
    expect(plan.bottom).toBeNull();
  });

  it('goes over the caret line when the bottom is cramped', () => {
    const line = { left: 320, top: 820, bottom: 842, width: 720 };
    const plan = planMentionSuggest({
      field: line,
      caretLeft: 0,
      viewport,
      presentation: 'panel',
      prefer: 'bottom',
    });

    expect(plan.placement).toBe('top');
  });

  // 375 в редакторе (WK-14.6, AMBT-134): во всю ширину окна над панелью и
  // клавиатурой, не выше половины окна.
  it('docks the sheet above the toolbar and the keyboard', () => {
    const narrow = { width: 375, height: 812 };
    expect(
      planMentionSuggest({
        field: { left: 16, top: 300, bottom: 322, width: 343 },
        caretLeft: 0,
        viewport: narrow,
        presentation: 'sheet',
        dock: 348,
      }),
    ).toEqual({
      left: 0,
      width: 375,
      maxWidth: null,
      top: null,
      bottom: 348,
      maxHeight: 812 / 2,
      placement: 'top',
    });
  });

  // iOS сдвинула видимую область на 240 (клавиатура открыта, страница
  // прокручена к каретке): верх листа не выше видимой полосы (ревью #113).
  it('keeps the docked sheet inside the visible band when the viewport is panned', () => {
    const narrow = { width: 375, height: 812 };
    const plan = planMentionSuggest({
      field: { left: 16, top: 300, bottom: 322, width: 343 },
      caretLeft: 0,
      viewport: narrow,
      presentation: 'sheet',
      dock: 348,
      visible: { top: 240, bottom: 240 + 224 },
    });

    expect(plan.maxHeight).toBe(812 - 348 - 240 - POPOVER_VIEWPORT_MARGIN);
  });

  // `dock` — отступ от низа окна раскладки, уже в fixed-координатах: сдвиг
  // начала координат (`origin`, Safari) его не меняет (ревью #113).
  it('keeps the docked sheet at the dock whatever the fixed origin', () => {
    const narrow = { width: 375, height: 812 };
    const plan = planMentionSuggest({
      field: { left: 16, top: 60, bottom: 82, width: 343 },
      caretLeft: 0,
      viewport: narrow,
      presentation: 'sheet',
      dock: 348,
      visible: { top: 240, bottom: 240 + 224 },
      origin: { x: 0, y: 240 },
    });

    expect(plan.bottom).toBe(348);
    expect(plan.left).toBe(0);
    expect(plan.maxHeight).toBe(812 / 2);
  });

  it('keeps the panel inside the window near its right edge', () => {
    const plan = planMentionSuggest({ field, caretLeft: 800, viewport, presentation: 'panel' });

    expect(plan.left).toBe(viewport.width - POPOVER_VIEWPORT_MARGIN - MENTION_MAX_WIDTH);
  });

  // AMBT-699, CH-8.1.1: панель чата — ровно 340, а не по замеру содержимого.
  it('keeps a fixed-width panel at its full width whatever the content measures', () => {
    const plan = planMentionSuggest({
      field,
      caretLeft: 150,
      viewport,
      presentation: 'panel',
      panelWidth: 295,
      fixedWidth: true,
    });

    expect(plan).toMatchObject({
      left: 750,
      width: MENTION_MAX_WIDTH,
      maxWidth: MENTION_MAX_WIDTH,
    });
    // У правого края прижим — по 340, а не по замеру.
    expect(
      planMentionSuggest({
        field,
        caretLeft: 800,
        viewport,
        presentation: 'panel',
        panelWidth: 295,
        fixedWidth: true,
      }).left,
    ).toBe(viewport.width - POPOVER_VIEWPORT_MARGIN - MENTION_MAX_WIDTH);
    // В окне уже 340 — по окну; лист фиксированную ширину не читает.
    expect(
      planMentionSuggest({
        field: { left: 8, top: 700, bottom: 760, width: 300 },
        caretLeft: 0,
        viewport: { width: 320, height: 800 },
        presentation: 'panel',
        fixedWidth: true,
      }),
    ).toMatchObject({ width: 320 - POPOVER_VIEWPORT_MARGIN * 2 });
    expect(
      planMentionSuggest({
        field: { left: 16, top: 300, bottom: 322, width: 343 },
        caretLeft: 0,
        viewport: { width: 375, height: 812 },
        presentation: 'sheet',
        fixedWidth: true,
      }),
    ).toMatchObject({ width: 343, maxWidth: null });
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
      visible: { top: 0, bottom: 812 - 336 },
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
      visible: { top: 300, bottom: 900 },
    });

    expect(plan.maxHeight).toBe(field.top - POPOVER_GAP - POPOVER_VIEWPORT_MARGIN - 300);
  });

  // Safari с клавиатурой: прямоугольник поля — от видимой области, `fixed` — от
  // окна, и они расходятся на сдвиг (origin). Место над полем считается в
  // координатах поля, стили — в координатах `fixed`.
  it('keeps the panel at the field when the field and fixed disagree on the origin', () => {
    const plan = planMentionSuggest({
      field: { left: 16, top: 300, bottom: 344, width: 343 },
      caretLeft: 0,
      viewport: { width: 375, height: 750 },
      presentation: 'sheet',
      visible: { top: 0, bottom: 420 },
      origin: { x: 0, y: -280 },
    });

    // Над полем видно ~300 — панель встаёт над ним, а не в клавиатуру.
    expect(plan.placement).toBe('top');
    expect(plan.maxHeight).toBe(300 - POPOVER_GAP - POPOVER_VIEWPORT_MARGIN);
    // Низ панели — у верха поля в координатах `fixed` (300 + 280 = 580).
    expect(plan.bottom).toBe(750 - 580 + POPOVER_GAP);
  });
});

// Редактор оформленного текста (ADR-067, решение 7): «@» — прямоугольник
// подсказки TipTap, а не номер символа в значении поля.
describe('resolveMentionVirtualField', () => {
  const viewport = { width: 1440, height: 900 };
  // Редактор длиннее окна: от его верха до низа документа.
  const editor = { left: 320, top: -600, bottom: 2400, width: 720 };
  const caret = { left: 512, top: 480, bottom: 502, width: 64 };

  it('puts the panel under the «@» over the caret line, not over the whole editor', () => {
    const { field, caretLeft } = resolveMentionVirtualField(editor, caret);
    const plan = planMentionSuggest({ field, caretLeft, viewport, presentation: 'panel' });

    expect(plan.left).toBe(512);
    expect(plan.placement).toBe('top');
    expect(plan.bottom).toBe(viewport.height - caret.top + POPOVER_GAP);
  });

  // 375: лист во всю ширину узла, над строкой каретки.
  it('spans the editor on a narrow screen above the caret line', () => {
    const narrow = { width: 375, height: 640 };
    const { field, caretLeft } = resolveMentionVirtualField(
      { left: 16, top: -200, bottom: 1600, width: 343 },
      { left: 120, top: 300, bottom: 322, width: 40 },
    );
    const plan = planMentionSuggest({ field, caretLeft, viewport: narrow, presentation: 'sheet' });

    expect(plan).toMatchObject({ left: 16, width: 343, placement: 'top' });
    expect(plan.bottom).toBe(narrow.height - 300 + POPOVER_GAP);
  });

  // Строка каретки у верха окна — подсказка под ней, а не под концом документа.
  it('drops below the caret line when there is no room above it', () => {
    const { field, caretLeft } = resolveMentionVirtualField(editor, {
      left: 512,
      top: 40,
      bottom: 62,
      width: 64,
    });
    const plan = planMentionSuggest({ field, caretLeft, viewport, presentation: 'panel' });

    expect(plan).toMatchObject({ placement: 'bottom', top: 62 + POPOVER_GAP });
  });
});

/**
 * Подсказка «[[» в описании задачи (NF-17.5…17.11, TW-14.57): под строкой
 * курсора, а не над полем — поле растёт до 600 (TaskDrawer: listbox `top: 96`
 * под четвёртой строкой, на 375 — 68 под третьей).
 */
describe('resolveMentionCaretField', () => {
  const viewport = { width: 1440, height: 900 };
  // Описание в правке: от шапки шторки почти до низа окна.
  const field = { left: 400, top: 160, bottom: 760, width: 700 };
  // Четвёртая строка: поле 6 и три строки по 21.
  const line = { left: 0, top: 69, height: 21 };

  it('stands under the caret line at the «[[», not over the whole field', () => {
    const at = resolveMentionCaretField(field, line, 96);
    expect(at).toEqual({ field: { left: 400, top: 229, bottom: 250, width: 700 }, caretLeft: 96 });

    const plan = planMentionSuggest({
      ...at,
      viewport,
      presentation: 'panel',
      prefer: 'bottom',
      maxWidth: MENTION_PAGES_MAX_WIDTH,
    });
    expect(plan).toMatchObject({
      placement: 'bottom',
      left: 496,
      top: 250 + POPOVER_GAP,
      bottom: null,
      maxWidth: MENTION_PAGES_MAX_WIDTH,
    });
  });

  it('goes over the caret line when the bottom is cramped', () => {
    const tall = { ...field, bottom: 890 };
    const at = resolveMentionCaretField(tall, { ...line, top: 690 }, 96);
    const plan = planMentionSuggest({ ...at, viewport, presentation: 'panel', prefer: 'bottom' });

    expect(plan.placement).toBe('top');
    expect(plan.bottom).toBe(viewport.height - 850 + POPOVER_GAP);
  });

  // 375 (TW-14.59): во всю ширину поля под строкой каретки.
  it('spans the field under the caret line on a narrow screen', () => {
    const narrow = { width: 375, height: 812 };
    const at = resolveMentionCaretField({ left: 16, top: 120, bottom: 420, width: 343 }, line, 0);
    const plan = planMentionSuggest({
      ...at,
      viewport: narrow,
      presentation: 'sheet',
      prefer: 'bottom',
    });

    expect(plan).toMatchObject({
      left: 16,
      width: 343,
      placement: 'bottom',
      top: 210 + POPOVER_GAP,
    });
  });

  // Строка прокручена за край поля — панель у края поля, а не над шапкой
  // шторки и не под низом окна.
  it('keeps a line scrolled out of the field at the edge of the field', () => {
    const above = resolveMentionCaretField(field, { left: 0, top: -120, height: 21 }, 96);
    expect(above.field).toEqual({ left: 400, top: 160, bottom: 160, width: 700 });
    const below = resolveMentionCaretField(field, { left: 0, top: 640, height: 21 }, 96);
    expect(below.field).toEqual({ left: 400, top: 760, bottom: 760, width: 700 });
    // Видна половина строки — по видимой половине.
    const half = resolveMentionCaretField(field, { left: 0, top: -10, height: 21 }, 96);
    expect(half.field).toMatchObject({ top: 160, bottom: 171 });
  });

  it('keeps the «[[» inside the field', () => {
    expect(resolveMentionCaretField(field, line, -40).caretLeft).toBe(0);
    expect(resolveMentionCaretField(field, line, 900).caretLeft).toBe(700);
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

  // Верх маркера — верх его букв: строка 21, буквы 16 — над ними часть
  // интерлиньяжа, у Chrome округлённая вниз половина, 2. Строка — от её верха,
  // целым числом строк: «под строкой» встаёт на зазор кадра, а не ниже (TW-14.57).
  // Движок может положить над буквами и больше половины (3 при оценке 2.5) —
  // номер строки округляется, а не берётся вниз или вверх.
  it.each([2, 3])('takes the top of the line, not of the letters (%i over them)', (above) => {
    const field = document.createElement('textarea');
    field.value = 'Контекст\nЧто сделать @\nещё\nи ещё';
    field.style.lineHeight = '21px';
    field.style.paddingTop = '12px';
    field.style.borderTopWidth = '3px';
    field.style.borderStyle = 'solid';
    document.body.append(field);
    // Вторая строка: поле 12, строка 21 и `above` над буквами. Маркер с
    // остатком текста — в три строки: высота шрифта — у первого фрагмента.
    vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockReturnValue(12 + 21 + above);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(21 * 2 + 16);
    vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([
      { height: 16 },
    ] as unknown as DOMRectList);

    const caret = measureTextareaCaret(field, field.value.indexOf('@'));

    expect(caret.top).toBe(3 + 12 + 21);
    expect(caret.height).toBe(21);
    field.remove();
  });

  // У голой `textarea` — `line-height: normal`, числа нет: верх — `offsetTop`
  // маркера как есть, строка — по первому фрагменту, а не во все строки
  // остатка текста в маркере.
  it('measures the line by the first fragment with line-height: normal', () => {
    const field = document.createElement('textarea');
    field.value = 'Контекст\nЧто сделать @\nещё';
    field.style.lineHeight = 'normal';
    field.style.paddingTop = '12px';
    field.style.borderTopWidth = '3px';
    field.style.borderStyle = 'solid';
    document.body.append(field);
    // Вторая строка — 18, маркер с остатком текста — в две строки.
    vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockReturnValue(12 + 18);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(18 * 2);
    vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([
      { height: 18 },
    ] as unknown as DOMRectList);

    const caret = measureTextareaCaret(field, field.value.indexOf('@'));

    expect(caret.top).toBe(3 + 12 + 18);
    expect(caret.height).toBe(18);
    field.remove();
  });
});

describe('measureFixedOrigin', () => {
  // Панель ставится в 0, 0 на время замера и возвращается на место.
  it('measures the origin of fixed and puts the panel back', () => {
    const panel = document.createElement('div');
    panel.style.left = '40px';
    panel.style.bottom = '100px';
    panel.getBoundingClientRect = () => ({ left: 0, top: -280 }) as DOMRect;

    expect(measureFixedOrigin(panel)).toEqual({ x: 0, y: -280 });
    expect(panel.style.left).toBe('40px');
    expect(panel.style.bottom).toBe('100px');
    expect(panel.style.top).toBe('');
    expect(measureFixedOrigin(null)).toEqual({ x: 0, y: 0 });
  });
});

describe('splitMentionMatch (K-44)', () => {
  it.each([
    ['Комментарии к задачам', 'НТ', ['Комме', 'нт', 'арии к задачам']],
    ['Комментарии к задачам', '', ['Комментарии к задачам', '', '']],
    ['Комментарии к задачам', 'xyz', ['Комментарии к задачам', '', '']],
    ['Комментарии к задачам', undefined, ['Комментарии к задачам', '', '']],
    // Ревью #126: у «İ» нижний регистр длиннее на единицу — срез по исходным символам.
    ['İstanbul', 'stan', ['İ', 'stan', 'bul']],
    ['İstanbul notes', 'notes', ['İstanbul ', 'notes', '']],
    ['AİB', 'b', ['Aİ', 'B', '']],
    ['İ👍 план', '👍', ['İ', '👍', ' план']],
    ['👍👍 план', 'план', ['👍👍 ', 'план', '']],
  ] as const)('%s / %s', (label, query, [before, match, after]) => {
    expect(splitMentionMatch(label, query)).toStrictEqual({ before, match, after });
  });
});

describe('planMentionSuggest — max width', () => {
  it('lets the pages suggest grow to 380', () => {
    const plan = planMentionSuggest({
      field: { left: 100, top: 400, bottom: 440, width: 600 },
      caretLeft: 0,
      viewport: { width: 1440, height: 900 },
      presentation: 'panel',
      maxWidth: MENTION_PAGES_MAX_WIDTH,
    });

    expect(plan.maxWidth).toBe(380);
  });

  describe('measureMentionListLimit (K-44)', () => {
    it('reaches the bottom of the fifth option of the list', () => {
      const list = document.createElement('div');
      const rows = Array.from({ length: 7 }, (_, index) => {
        const row = document.createElement('div');
        row.setAttribute('role', 'option');
        row.getBoundingClientRect = () => ({ bottom: 100 + (index + 1) * 32 }) as DOMRect;
        list.append(row);
        return row;
      });
      list.getBoundingClientRect = () => ({ top: 100 }) as DOMRect;

      expect(rows).toHaveLength(7);
      expect(measureMentionListLimit(list)).toBe(160);
    });

    it('has no limit for five options or fewer', () => {
      const list = document.createElement('div');
      list.innerHTML = '<div role="option"></div>'.repeat(5);
      expect(measureMentionListLimit(list)).toBeNull();
    });

    // CH-8.1.1: с группами — семь пунктов кадра; заголовки групп между ними входят в высоту.
    it('reaches the bottom of the seventh option when the list has groups', () => {
      const list = document.createElement('div');
      Array.from({ length: 9 }, (_, index) => {
        const row = document.createElement('div');
        row.setAttribute('role', 'option');
        // Три заголовка по 25 до седьмой строки: высота растёт и от них.
        row.getBoundingClientRect = () => ({ bottom: 100 + 25 * 3 + (index + 1) * 36 }) as DOMRect;
        list.append(row);
        return row;
      });
      list.getBoundingClientRect = () => ({ top: 100 }) as DOMRect;

      expect(MENTION_GROUPED_VISIBLE_OPTIONS).toBe(7);
      expect(measureMentionListLimit(list, MENTION_GROUPED_VISIBLE_OPTIONS)).toBe(75 + 7 * 36);
      expect(measureMentionListLimit(list)).toBe(75 + 5 * 36);
    });

    it('has no limit for seven options when the groups are on', () => {
      const list = document.createElement('div');
      list.innerHTML = '<div role="option"></div>'.repeat(7);
      expect(measureMentionListLimit(list, MENTION_GROUPED_VISIBLE_OPTIONS)).toBeNull();
    });
  });

  describe('measureMentionLimit (groups)', () => {
    it('counts the panel to the seventh option with groups and to the fifth without', () => {
      const panel = document.createElement('div');
      panel.style.padding = '6px';
      panel.style.border = '0';
      panel.getBoundingClientRect = () => ({ top: 0 }) as DOMRect;
      for (let index = 0; index < 9; index += 1) {
        const row = document.createElement('div');
        row.setAttribute('role', 'option');
        row.getBoundingClientRect = () => ({ bottom: (index + 1) * 40 }) as DOMRect;
        panel.append(row);
      }
      document.body.append(panel);

      expect(measureMentionLimit(panel)).toBe(206);
      expect(measureMentionLimit(panel, MENTION_GROUPED_VISIBLE_OPTIONS)).toBe(286);
      panel.remove();
    });
  });
});
