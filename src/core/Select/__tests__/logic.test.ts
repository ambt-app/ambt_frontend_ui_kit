import { describe, expect, it } from 'vitest';
import { sheetClassNames } from '../../shared/sheet';
import { selectClassNames } from '../classNames';
import {
  filterSelectOptions,
  getDisplayedSelectOptions,
  hideUnselectableSelectOptions,
  isSelectMultiVariant,
  isSelectOptionSelected,
  isSelectSearchVariant,
  normalizeSelectValue,
  planSelectChipsOverflow,
  resolveOptionMark,
  resolveSelectActiveIndex,
  resolveSelectOptionHintClassName,
  resolveSelectOptionLabelClassName,
  resolveSelectPropsWarnings,
  resolveSelectVariant,
  resolveSelectView,
  SELECT_COMPACT_CHEVRON,
  shouldFilterSelectOptionsLocally,
  toggleSelectValue,
} from '../logic';

const options = [
  { value: '1', label: 'Option 1' },
  { value: '2', label: 'Option 2' },
  { value: '3', label: 'Option 3' },
];

describe('resolveSelectView', () => {
  it('defaults to closed default variant', () => {
    const view = resolveSelectView({});

    expect(view.rootClassName).toBe(selectClassNames.root);
    expect(view.isOpen).toBe(false);
    expect(view.isMulti).toBe(false);
    expect(view.isSearch).toBe(false);
    expect(view.showChips).toBe(false);
    expect(view.showSearchInput).toBe(false);
    expect(view.showChevron).toBe(true);
    expect(view.emptyClassName).toBe(selectClassNames.empty);
  });

  it('applies multi / search / open / error / disabled modifiers', () => {
    const view = resolveSelectView({
      variant: 'multi',
      open: true,
      hasError: true,
      disabled: true,
      className: 'page-select',
    });

    expect(view.rootClassName).toContain(selectClassNames.multi);
    expect(view.rootClassName).toContain(selectClassNames.open);
    expect(view.rootClassName).toContain(selectClassNames.error);
    expect(view.rootClassName).toContain(selectClassNames.disabled);
    expect(view.rootClassName).toContain('page-select');
    expect(view.iconClassName).toContain(selectClassNames.iconOpen);
  });

  // Каретка у всех вариантов: в прототипе каждое поле кончается ▾, лупы нет.
  it('keeps the chevron for search variants too', () => {
    expect(resolveSelectView({ variant: 'search' }).showChevron).toBe(true);
    expect(resolveSelectView({ variant: 'multi-search' }).showChevron).toBe(true);
  });

  it('rotates the chevron of a search variant when open', () => {
    const view = resolveSelectView({ variant: 'search', open: true });

    expect(view.iconClassName).toContain(selectClassNames.iconOpen);
  });

  // Чипы в поле стоят всегда: строка поиска приезжает к ним, а не вместо них.
  it('keeps chips in the field of an open multi-search', () => {
    const closed = resolveSelectView({ variant: 'multi-search', open: false });
    expect(closed.isMulti).toBe(true);
    expect(closed.isSearch).toBe(true);
    expect(closed.showChips).toBe(true);
    expect(closed.showSearchInput).toBe(false);
    expect(closed.rootClassName).toContain(selectClassNames.multi);
    expect(closed.rootClassName).toContain(selectClassNames.search);

    const opened = resolveSelectView({ variant: 'multi-search', open: true });
    expect(opened.showChips).toBe(true);
    expect(opened.showSearchInput).toBe(true);
  });
});

describe('select variant helpers', () => {
  it('detects multi and search families', () => {
    expect(isSelectMultiVariant('multi')).toBe(true);
    expect(isSelectMultiVariant('multi-search')).toBe(true);
    expect(isSelectMultiVariant('search')).toBe(false);

    expect(isSelectSearchVariant('search')).toBe(true);
    expect(isSelectSearchVariant('multi-search')).toBe(true);
    expect(isSelectSearchVariant('multi')).toBe(false);
  });
});

describe('select value helpers', () => {
  it('normalizes multi and single values', () => {
    expect(normalizeSelectValue('multi', undefined)).toEqual([]);
    expect(normalizeSelectValue('multi-search', undefined)).toEqual([]);
    expect(normalizeSelectValue('multi', '1')).toEqual(['1']);
    expect(normalizeSelectValue('default', ['1', '2'])).toBe('1');
  });

  it('toggles multi values and replaces single', () => {
    expect(toggleSelectValue('multi', ['1'], '2')).toEqual(['1', '2']);
    expect(toggleSelectValue('multi-search', ['1', '2'], '1')).toEqual(['2']);
    expect(toggleSelectValue('default', '1', '2')).toBe('2');
  });

  it('detects selected options', () => {
    expect(isSelectOptionSelected('multi', ['1', '2'], '2')).toBe(true);
    expect(isSelectOptionSelected('multi-search', ['1'], '1')).toBe(true);
    expect(isSelectOptionSelected('default', '1', '2')).toBe(false);
  });

  it('filters options by query', () => {
    expect(filterSelectOptions(options, 'option 2').map((item) => item.value)).toEqual(['2']);
    expect(filterSelectOptions(options, '  ').map((item) => item.value)).toEqual(['1', '2', '3']);
  });
});

describe('shouldFilterSelectOptionsLocally / getDisplayedSelectOptions', () => {
  it('filters locally for uncontrolled search by default', () => {
    expect(
      shouldFilterSelectOptionsLocally({
        variant: 'search',
        externalSearch: false,
      }),
    ).toBe(true);
    expect(
      getDisplayedSelectOptions(options, '2', {
        variant: 'search',
        externalSearch: false,
      }).map((item) => item.value),
    ).toEqual(['2']);
  });

  it('skips local filter when search is external (async)', () => {
    expect(
      shouldFilterSelectOptionsLocally({
        variant: 'search',
        externalSearch: true,
      }),
    ).toBe(false);
    expect(
      getDisplayedSelectOptions(options, '2', {
        variant: 'multi-search',
        externalSearch: true,
      }).map((item) => item.value),
    ).toEqual(['1', '2', '3']);
  });

  it('lets explicit filterOptions override externalSearch', () => {
    expect(
      shouldFilterSelectOptionsLocally({
        variant: 'search',
        externalSearch: true,
        filterOptions: true,
      }),
    ).toBe(true);
    expect(
      shouldFilterSelectOptionsLocally({
        variant: 'search',
        externalSearch: false,
        filterOptions: false,
      }),
    ).toBe(false);
  });

  it('never filters non-search variants', () => {
    expect(
      shouldFilterSelectOptionsLocally({
        variant: 'default',
        externalSearch: false,
        filterOptions: true,
      }),
    ).toBe(false);
  });
});

describe('planSelectChipsOverflow', () => {
  it('keeps all chips when they fit', () => {
    expect(planSelectChipsOverflow([40, 40, 40], 200, 6, 32)).toEqual({
      visibleCount: 3,
      overflowCount: 0,
    });
  });

  it('collapses trailing chips into +N', () => {
    // 50+6+50+6+50 = 162 > 140; with overflow: 50+6+50+6+32 = 144 still >; 50+6+32 = 88 fits → 1 visible +2
    expect(planSelectChipsOverflow([50, 50, 50], 100, 6, 32)).toEqual({
      visibleCount: 1,
      overflowCount: 2,
    });
  });

  it('can show only the overflow chip', () => {
    expect(planSelectChipsOverflow([80, 80], 40, 6, 32)).toEqual({
      visibleCount: 0,
      overflowCount: 2,
    });
  });
});

describe('resolveOptionMark', () => {
  // Индикатор в опции один и стоит справа: заполненный кружок — выбрано.
  it('marks the chosen option in a single select and leaves the rest bare', () => {
    expect(resolveOptionMark(true, false)).toBe('●');
    expect(resolveOptionMark(false, false)).toBe('');
  });

  // У множественного выбора помечены все строки: полый кружок — «не выбрано».
  it('marks every option in a multi select', () => {
    expect(resolveOptionMark(true, true)).toBe('●');
    expect(resolveOptionMark(false, true)).toBe('○');
  });
});

describe('resolveSelectOptionLabelClassName', () => {
  it('keeps a plain option label free of modifiers', () => {
    expect(resolveSelectOptionLabelClassName({})).toBe(selectClassNames.optionLabel);
    expect(resolveSelectOptionLabelClassName({ tone: 'default', mono: false })).toBe(
      selectClassNames.optionLabel,
    );
  });

  // Пункт «ничего»: «Не назначен» (прототип :2646) и «Без метки» (:2652).
  it('marks the muted label', () => {
    expect(resolveSelectOptionLabelClassName({ tone: 'muted' })).toBe(
      `${selectClassNames.optionLabel} ${selectClassNames.optionLabelMuted}`,
    );
  });

  // Пункт-действие «Создать метку «…»» (:2651).
  it('marks the accent label', () => {
    expect(resolveSelectOptionLabelClassName({ tone: 'accent' })).toBe(
      `${selectClassNames.optionLabel} ${selectClassNames.optionLabelAccent}`,
    );
  });

  // Пункт метки — моно (:2650); с тоном моно складывается, а не спорит.
  it('adds the mono face on top of any tone', () => {
    expect(resolveSelectOptionLabelClassName({ mono: true })).toBe(
      `${selectClassNames.optionLabel} ${selectClassNames.optionLabelMono}`,
    );
    expect(resolveSelectOptionLabelClassName({ tone: 'accent', mono: true })).toBe(
      `${selectClassNames.optionLabel} ${selectClassNames.optionLabelAccent} ${selectClassNames.optionLabelMono}`,
    );
  });
});

describe('resolveSelectVariant', () => {
  it('keeps the variant of a standalone select', () => {
    expect(resolveSelectVariant('default')).toBe('default');
    expect(resolveSelectVariant('multi', false)).toBe('multi');
  });

  // Строка поиска — единственный орган встроенного списка (прототип :1148).
  it('turns an embedded list into a search one', () => {
    expect(resolveSelectVariant('default', true)).toBe('search');
    expect(resolveSelectVariant('search', true)).toBe('search');
    expect(resolveSelectVariant('multi', true)).toBe('multi-search');
    expect(resolveSelectVariant('multi-search', true)).toBe('multi-search');
  });
});

describe('resolveSelectActiveIndex', () => {
  const withDisabled = [
    { value: '1', label: 'Option 1', disabled: true },
    { value: '2', label: 'Option 2' },
    { value: '3', label: 'Option 3' },
  ];

  it('points a standalone select at the selected option, otherwise the first', () => {
    expect(resolveSelectActiveIndex({ options, value: '3' })).toBe(2);
    expect(resolveSelectActiveIndex({ options, value: undefined })).toBe(0);
    expect(resolveSelectActiveIndex({ options: [], value: undefined })).toBe(-1);
  });

  // Прототип: Enter берёт opts[0], а не текущее значение (:2654).
  it('points an embedded list at the first enabled option, not the selected one', () => {
    expect(resolveSelectActiveIndex({ options, value: '3', embedded: true })).toBe(0);
    expect(resolveSelectActiveIndex({ options: withDisabled, value: '3', embedded: true })).toBe(1);
    expect(resolveSelectActiveIndex({ options: [], value: undefined, embedded: true })).toBe(-1);
  });

  it('keeps the embedded active option until the query changes', () => {
    const base = { options, value: ['1'], variant: 'multi-search' as const, embedded: true };

    expect(resolveSelectActiveIndex({ ...base, current: 2, restart: false })).toBe(2);
    expect(resolveSelectActiveIndex({ ...base, current: 2, restart: true })).toBe(0);
    // Индекс за концом списка или на недоступном пункте не держим.
    expect(resolveSelectActiveIndex({ ...base, current: 7, restart: false })).toBe(0);
    expect(
      resolveSelectActiveIndex({
        ...base,
        options: withDisabled,
        current: 0,
        restart: false,
      }),
    ).toBe(1);
  });
});

describe('resolveOptionMark in an embedded list', () => {
  // Текущее значение одиночного встроенного списка несёт только подложка --s2.
  it('drops the mark of a single embedded list', () => {
    expect(resolveOptionMark(true, false, true)).toBe('');
    expect(resolveOptionMark(false, false, true)).toBe('');
  });

  it('keeps both marks of a multiple embedded list', () => {
    expect(resolveOptionMark(true, true, true)).toBe('●');
    expect(resolveOptionMark(false, true, true)).toBe('○');
  });
});

describe('resolveSelectView embedded and compact', () => {
  it('gives an embedded list only the search and the list, always open', () => {
    const view = resolveSelectView({ variant: 'multi', embedded: true, size: 'compact' });

    expect(view.rootClassName).toContain(selectClassNames.embedded);
    expect(view.rootClassName).toContain(selectClassNames.open);
    expect(view.rootClassName).not.toContain(selectClassNames.compact);
    expect(view.isEmbedded).toBe(true);
    expect(view.isOpen).toBe(true);
    expect(view.isSearch).toBe(true);
    expect(view.showSearchInput).toBe(true);
    expect(view.showChips).toBe(false);
    expect(view.showChevron).toBe(false);
    expect(view.chevronGlyph).toBeNull();
  });

  // Ширину панели компактного поля считает план (contentWidth), не класс.
  it('marks the compact field and swaps the chevron for ▾', () => {
    const view = resolveSelectView({ size: 'compact' });

    expect(view.rootClassName).toContain(selectClassNames.compact);
    expect(view.dropdownClassName).toBe(selectClassNames.dropdown);
    expect(view.isCompact).toBe(true);
    expect(view.chevronGlyph).toBe(SELECT_COMPACT_CHEVRON);
    expect(SELECT_COMPACT_CHEVRON).toBe('▾');
  });

  // Строки поиска и чипов в компактном наборе прототипа нет: поле из двух языков.
  it('keeps compact to the single select without search', () => {
    for (const variant of ['search', 'multi', 'multi-search'] as const) {
      const view = resolveSelectView({ size: 'compact', variant });

      expect(view.isCompact).toBe(false);
      expect(view.rootClassName).not.toContain(selectClassNames.compact);
      expect(view.chevronGlyph).toBeNull();
    }
  });

  // Тач-цель — только высота поля: вариант ей не помеха, а у встроенного поля нет.
  it('marks the touch field for every variant but not an embedded list', () => {
    for (const variant of ['default', 'search', 'multi', 'multi-search'] as const) {
      const view = resolveSelectView({ size: 'touch', variant });

      expect(view.rootClassName).toContain(selectClassNames.touch);
      expect(view.isCompact).toBe(false);
      expect(view.chevronGlyph).toBeNull();
    }
    expect(resolveSelectView({ size: 'touch', embedded: true }).rootClassName).not.toContain(
      selectClassNames.touch,
    );
  });

  it('keeps the default size free of compact modifiers', () => {
    const view = resolveSelectView({});

    expect(view.rootClassName).not.toContain(selectClassNames.compact);
    expect(view.rootClassName).not.toContain(selectClassNames.touch);
    expect(view.dropdownClassName).toBe(selectClassNames.dropdown);
    expect(view.isEmbedded).toBe(false);
    expect(view.chevronGlyph).toBeNull();
  });
});

/**
 * Лист снизу на узком экране (ADR-058): вид уже разрешён адаптером по оси
 * `presentation`, ядро раскладывает по нему строку поиска и классы слоя.
 */
describe('resolveSelectView in a sheet', () => {
  // Слой, затемнение и поверхность — общие у ролей; у селекта свой только
  // модификатор слоя с фолбэком `z-index`.
  it('names the shared sheet layer with the select modifier', () => {
    const view = resolveSelectView({ presentation: 'sheet', open: true });

    expect(view.isSheet).toBe(true);
    expect(view.sheetLayerClassName.split(' ')).toEqual([
      sheetClassNames.layer,
      selectClassNames.sheet,
    ]);
    expect(view.sheetBackdropClassName).toBe(sheetClassNames.backdrop);
    // Шапка на месте, прокручивается список под ней.
    // Лист открывается свёрнутым (L3-24g).
    expect(view.sheetSurfaceClassName.split(' ')).toEqual([
      sheetClassNames.surface,
      sheetClassNames.surfacePinned,
      sheetClassNames.surfaceCollapsed,
    ]);
    expect(view.sheetContentClassName).toBe(sheetClassNames.content);
  });

  // Положение листа — класс поверхности; держит его адаптер.
  it('marks the expanded sheet on its surface', () => {
    const view = resolveSelectView({ presentation: 'sheet', open: true, detent: 'expanded' });

    expect(view.sheetSurfaceClassName.split(' ')).toContain(sheetClassNames.surfaceExpanded);
    expect(view.sheetSurfaceClassName.split(' ')).not.toContain(sheetClassNames.surfaceCollapsed);
  });

  // Поле под затемнением, набор в нём не видно: строка уезжает в лист, а поле
  // остаётся кнопкой — открыт список или закрыт.
  it('moves the search of the search variants from the field into the sheet', () => {
    for (const variant of ['search', 'multi-search'] as const) {
      for (const open of [false, true]) {
        const view = resolveSelectView({ variant, open, presentation: 'sheet' });

        expect(view.showSheetSearch, `${variant}, open: ${open}`).toBe(true);
        expect(view.showSearchInput, `${variant}, open: ${open}`).toBe(false);
      }
    }
  });

  it('gives no sheet search to the variants without a search', () => {
    for (const variant of ['default', 'multi'] as const) {
      const view = resolveSelectView({ variant, open: true, presentation: 'sheet' });

      expect(view.showSheetSearch).toBe(false);
      expect(view.showSearchInput).toBe(false);
    }
  });

  // Чипы остаются в поле: выбранное видно и под затемнением.
  it('keeps the chips of a multi-search in the field', () => {
    const view = resolveSelectView({ variant: 'multi-search', open: true, presentation: 'sheet' });

    expect(view.showChips).toBe(true);
  });

  // Панель — прежний вид: строка поиска в поле, листа нет.
  it('leaves the panel as it was', () => {
    const view = resolveSelectView({ variant: 'search', open: true, presentation: 'panel' });

    expect(view.isSheet).toBe(false);
    expect(view.showSheetSearch).toBe(false);
    expect(view.showSearchInput).toBe(true);
    expect(resolveSelectView({ variant: 'search' }).isSheet).toBe(false);
  });

  // Без наведения (`hover: none`) рамка активного пункта в листе — только у
  // списка, который повели стрелками: `hover: none` говорит о пальце, а не о
  // том, что клавиатуры нет. Признак ставит адаптер, ядро переводит его в
  // модификатор списка.
  it('marks the list led by the keyboard', () => {
    expect(resolveSelectView({ presentation: 'sheet', open: true }).listClassName).toBe(
      selectClassNames.list,
    );
    expect(
      resolveSelectView({
        presentation: 'sheet',
        open: true,
        keyboardNavigation: true,
      }).listClassName.split(' '),
    ).toEqual([selectClassNames.list, selectClassNames.listKeyboard]);
  });

  // Поверхность встроенного — контейнер, и лист на узком экране даёт уже он.
  it('never turns an embedded list into a sheet', () => {
    const view = resolveSelectView({ embedded: true, presentation: 'sheet' });

    expect(view.isSheet).toBe(false);
    expect(view.showSheetSearch).toBe(false);
    expect(view.showSearchInput).toBe(true);
  });
});

describe('resolveSelectPropsWarnings', () => {
  // Подписи у компактного поля нет: имя combobox держится только на aria-label.
  it('asks a compact field for aria-label', () => {
    expect(resolveSelectPropsWarnings({ size: 'compact' })).toEqual([
      expect.stringContaining('aria-label'),
    ]);
    expect(resolveSelectPropsWarnings({ size: 'compact', ariaLabel: '  ' })).toHaveLength(1);
    expect(resolveSelectPropsWarnings({ size: 'compact', ariaLabel: 'Статус' })).toEqual([]);
  });

  // Встроенному годится и label: он ложится в имя строки поиска.
  it('asks an embedded list for aria-label or label', () => {
    expect(resolveSelectPropsWarnings({ embedded: true })).toEqual([
      expect.stringContaining('aria-label'),
    ]);
    expect(resolveSelectPropsWarnings({ embedded: true, label: 'Исполнитель' })).toEqual([]);
    expect(resolveSelectPropsWarnings({ embedded: true, ariaLabel: 'Исполнитель' })).toEqual([]);
    // Размер встроенному ни к чему — компактных требований у него нет.
    expect(
      resolveSelectPropsWarnings({ embedded: true, size: 'compact', label: 'Исполнитель' }),
    ).toEqual([]);
  });

  it('flags a compact field with a variant other than default', () => {
    expect(
      resolveSelectPropsWarnings({ size: 'compact', variant: 'search', ariaLabel: 'Статус' }),
    ).toEqual([expect.stringContaining('variant')]);
  });

  it('leaves a default field with a visible label alone', () => {
    expect(resolveSelectPropsWarnings({ variant: 'multi' })).toEqual([]);
    // Подпись у тач-поля остаётся: имени через aria-label оно не требует.
    expect(resolveSelectPropsWarnings({ size: 'touch', variant: 'search' })).toEqual([]);
  });
});

/** Строки пикера K-17 (`optionStyle: 'picker'`, ADR-063 р. 5). */
describe('Select picker rows', () => {
  it('keeps the rows of 1.12 without the picker style', () => {
    const view = resolveSelectView({});

    expect(view.isPicker).toBe(false);
    expect(view.isPickerSheet).toBe(false);
    expect(view.listClassName).toBe(selectClassNames.list);
  });

  it('marks the list of the picker, next to the keyboard modifier', () => {
    expect(
      resolveSelectView({ optionStyle: 'picker', keyboardNavigation: true }).listClassName,
    ).toBe(
      `${selectClassNames.list} ${selectClassNames.listKeyboard} ${selectClassNames.listPicker}`,
    );
  });

  // Лист — свой у отдельного селекта или контейнера у встроенного.
  it('knows the sheet from its own view or from the container of an embedded list', () => {
    expect(resolveSelectView({ optionStyle: 'picker', presentation: 'sheet' }).isPickerSheet).toBe(
      true,
    );
    expect(resolveSelectView({ optionStyle: 'picker', presentation: 'panel' }).isPickerSheet).toBe(
      false,
    );
    expect(
      resolveSelectView({ optionStyle: 'picker', embedded: true, container: 'sheet' })
        .isPickerSheet,
    ).toBe(true);
    // Свой вид у встроенного не значит ничего: листом его делает контейнер.
    expect(
      resolveSelectView({ optionStyle: 'picker', embedded: true, presentation: 'sheet' })
        .isPickerSheet,
    ).toBe(false);
    expect(resolveSelectView({ embedded: true, container: 'sheet' }).isPickerSheet).toBe(false);
  });

  it('draws no mark on the right of a picker row', () => {
    expect(resolveOptionMark(true, false, false, true)).toBe('');
    expect(resolveOptionMark(true, true, false, true)).toBe('');
    expect(resolveOptionMark(false, true, false, true)).toBe('');
  });

  it('drops the unselectable options only when asked', () => {
    const list = [
      { value: 'a', label: 'A' },
      { value: 'b', label: 'B', disabled: true },
    ];

    expect(hideUnselectableSelectOptions(list, false)).toBe(list);
    expect(hideUnselectableSelectOptions(list, true)).toEqual([{ value: 'a', label: 'A' }]);
  });

  // `warn` — последствие выбора; у погашенного пункта пояснение — причина.
  it('paints the hint with --warn only on a selectable picker row', () => {
    const warn = `${selectClassNames.optionHint} ${selectClassNames.optionHintWarn}`;

    expect(resolveSelectOptionHintClassName({ hintTone: 'warn' }, true)).toBe(warn);
    expect(resolveSelectOptionHintClassName({ hintTone: 'warn', disabled: true }, true)).toBe(
      selectClassNames.optionHint,
    );
    expect(resolveSelectOptionHintClassName({ hintTone: 'warn' }, false)).toBe(
      selectClassNames.optionHint,
    );
    expect(resolveSelectOptionHintClassName({}, true)).toBe(selectClassNames.optionHint);
  });
});

describe('Select picker review fixes', () => {
  const rows = [
    { value: 'epic', label: 'Эпик' },
    { value: 'story', label: 'История' },
    { value: 'task', label: 'Задача' },
  ];

  // Встроенный бережёт активный пункт по значению: список пересобран тем же
  // запросом (смена панель / лист), номер у пункта другой.
  it('keeps the active option of an embedded list by its value', () => {
    expect(
      resolveSelectActiveIndex({
        options: rows.slice(1),
        value: undefined,
        embedded: true,
        current: 2,
        currentValue: 'task',
        restart: false,
      }),
    ).toBe(1);
  });

  it('falls back to the first enabled option when the active one is gone or disabled', () => {
    const base = { value: undefined, embedded: true, current: 1, restart: false };

    expect(resolveSelectActiveIndex({ ...base, options: rows, currentValue: 'missing' })).toBe(0);
    expect(
      resolveSelectActiveIndex({
        ...base,
        options: [
          rows[0],
          { value: 'story', label: 'История', disabled: true },
          rows[2],
        ] as typeof rows,
        currentValue: 'story',
      }),
    ).toBe(0);
  });

  it('finds an option by its task key, alone and with the title', () => {
    const epics = [
      { value: 'none', label: 'Без эпика' },
      { value: 'dev-3', label: 'Онбординг новых команд', keyLabel: 'DEV-3' },
    ];

    expect(filterSelectOptions(epics, 'dev-3').map((option) => option.value)).toEqual(['dev-3']);
    expect(filterSelectOptions(epics, 'DEV-3 онб').map((option) => option.value)).toEqual([
      'dev-3',
    ]);
    expect(filterSelectOptions(epics, 'эпик').map((option) => option.value)).toEqual(['none']);
  });
});

/**
 * Встроенный список без строки поиска (`searchable: false`, приёмка C-21 F2):
 * короткий список вроде «Тип» задачи (кадр NF-02).
 */
describe('Select searchable: false', () => {
  const types = [
    { value: 'epic', label: 'Эпик', disabled: true },
    { value: 'story', label: 'История' },
    { value: 'task', label: 'Задача' },
  ];

  it('drops the search line and hands focus to the list', () => {
    const view = resolveSelectView({ embedded: true, searchable: false });

    expect(view.showSearchInput).toBe(false);
    expect(view.isListFocusable).toBe(true);
  });

  it('keeps the search line by default and on a standalone field', () => {
    expect(resolveSelectView({ embedded: true }).showSearchInput).toBe(true);
    expect(resolveSelectView({ embedded: true }).isListFocusable).toBe(false);
    // У отдельного поиск задаёт variant — ось не действует.
    expect(resolveSelectView({ variant: 'search', searchable: false }).isListFocusable).toBe(false);
  });

  // Без строки поиска стрелки идут от текущего значения (паттерн listbox APG).
  it('starts on the selected enabled option, otherwise the first enabled', () => {
    const at = (value: string | undefined) =>
      resolveSelectActiveIndex({
        options: types,
        variant: 'search',
        value,
        embedded: true,
        searchable: false,
      });

    expect(at('task')).toBe(2);
    expect(at('epic')).toBe(1);
    expect(at(undefined)).toBe(1);
  });

  it('warns when a standalone field gets searchable: false', () => {
    expect(resolveSelectPropsWarnings({ searchable: false })).toEqual([
      expect.stringContaining('searchable'),
    ]);
    expect(
      resolveSelectPropsWarnings({ embedded: true, searchable: false, ariaLabel: 'Тип' }),
    ).toEqual([]);
  });
});
