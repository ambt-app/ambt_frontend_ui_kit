import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { actionSheetClassNames } from '../../ActionSheet/classNames';
import { sheetClassNames } from '../../shared/sheet';
import { selectClassNames } from '../classNames';

const rules = readScssRules('src/core/Select/styles.scss');
const actionSheetRules = readScssRules('src/core/ActionSheet/styles.scss');

/**
 * Тон и гарнитура подписи пункта из прототипа (ADR-032): число и краска в
 * `styles.scss` предъявлены в прототипе, и откат обязан ронять тест — jsdom
 * стилей не применяет, и больше этот литерал не охраняет никто.
 */
describe('Select option label styles', () => {
  // «Не назначен» (прототип :2646) и «Без метки» (:2652) — fg: var(--sub).
  it('muted красит подпись --sub и ничего больше', () => {
    expect(scssDeclarations(rules, `.${selectClassNames.optionLabelMuted}`)).toStrictEqual({
      color: 'var(--sub)',
    });
  });

  // «Создать метку «…»» (:2651) — fg: var(--accT).
  it('accent красит подпись --accT и ничего больше', () => {
    expect(scssDeclarations(rules, `.${selectClassNames.optionLabelAccent}`)).toStrictEqual({
      color: 'var(--accT)',
    });
  });

  // Пункт метки (:2650) — ff: var(--fm). Кегля в правиле нет: он остаётся кеглем пункта.
  it('mono ставит подписи --fm и не трогает кегль', () => {
    expect(scssDeclarations(rules, `.${selectClassNames.optionLabelMono}`)).toStrictEqual({
      'font-family': 'var(--fm)',
    });
  });

  // Кегль пункта встроенного списка — 13px (:1151), у моно-подписи тоже.
  it('подпись встроенного пункта остаётся 13px', () => {
    expect(
      scssDeclarations(rules, `.${selectClassNames.embedded} .${selectClassNames.optionLabel}`),
    ).toMatchObject({ 'font-size': '13px' });
  });

  // Страж: тон и моно — только у подписи. Пункт держит --ink и --fb, мета —
  // свои --sub и моно 10.5 (:1154); подложки текущего и наведения — не их забота.
  it('модификаторы подписи не задевают пункт и мету', () => {
    expect(
      rules.filter((rule) => rule.selector.includes('option-label--')).map((rule) => rule.selector),
    ).toEqual([
      `.${selectClassNames.optionLabelMuted}`,
      `.${selectClassNames.optionLabelAccent}`,
      `.${selectClassNames.optionLabelMono}`,
    ]);
    expect(scssDeclarations(rules, `.${selectClassNames.option}`)).toMatchObject({
      color: 'var(--ink)',
      'font-family': 'var(--fb)',
    });
    expect(scssDeclarations(rules, `.${selectClassNames.optionMeta}`)).toMatchObject({
      color: 'var(--sub)',
      'font-family': 'var(--fm)',
      'font-size': '10.5px',
    });
  });
});

/**
 * Значок выбранного в закрытом поле (`renderValueIcon` / `#value-icon`) — 16 перед
 * подписью, зазор 8 даёт поле (`NewTaskModal`: `prIc` 16×16, `gap:8px`).
 */
describe('Select value icon styles', () => {
  it('sets a 16px slot before the label inside the 8px gap of the field', () => {
    expect(scssDeclarations(rules, `.${selectClassNames.valueIcon}`)).toStrictEqual({
      display: 'inline-flex',
      flex: 'none',
      'align-items': 'center',
      'justify-content': 'center',
      width: '16px',
      height: '16px',
      color: 'var(--ink)',
    });
    expect(scssDeclarations(rules, `.${selectClassNames.valueIcon} svg`)).toStrictEqual({
      width: '16px',
      height: '16px',
    });
    expect(scssDeclarations(rules, `.${selectClassNames.field}`)).toMatchObject({ gap: '8px' });
  });
});

describe('Select focus and error styles', () => {
  // Та же рамка, что у `Input`; у селекта прототипа — C8 :1840.
  it('обводит поле в фокусе и с открытым списком рамкой --accT', () => {
    expect(scssDeclarations(rules, `.${selectClassNames.field}:focus-within`)).toStrictEqual({
      'border-color': 'var(--accT)',
    });
    expect(
      scssDeclarations(rules, `.${selectClassNames.open} .${selectClassNames.field}`),
    ).toStrictEqual({ 'border-color': 'var(--accT)' });
  });

  // Ошибка поля — 12.5px, как у `Input` (В-13), без полей `<p>` браузера.
  it('набирает ошибку 12.5px --err без полей браузера', () => {
    expect(scssDeclarations(rules, `.${selectClassNames.errorMessage}`)).toStrictEqual({
      margin: '0',
      'font-family': 'var(--fb)',
      'font-size': '12.5px',
      'line-height': '1.4',
      color: 'var(--err)',
    });
  });
});

/**
 * Лист селекта на узком экране (ADR-058). Пункты листа — пункты листа меню
 * (`ActionSheet`), литералы в `styles.scss` селекта — их значения, а не новые
 * (ADR-032, решение 1). Тест сверяет их с самим `ActionSheet`: разъедься они,
 * лист селекта и лист меню на одном экране разошлись бы ростом и кеглем.
 */
/**
 * Touch (AMBT-117, WK-28.2): обычное поле с тач-целью 44 только ниже 768. Своих
 * полей и кегля нет — они обычного поля. Порог тот же, что у `Button size="touch"`.
 */
describe('Select touch size', () => {
  const narrow = '@media (max-width: 767px)';
  const touchField = `.${selectClassNames.touch} .${selectClassNames.field}`;

  it('grows the field to 44 below 768 and keeps the default field above', () => {
    expect(scssDeclarations(rules, `${narrow} ${touchField}`)).toStrictEqual({
      'min-height': '44px',
    });
    expect(scssDeclarations(rules, touchField)).toStrictEqual({});
    expect(scssDeclarations(rules, `.${selectClassNames.field}`)).toMatchObject({
      'min-height': '40px',
    });
  });
});

describe('Select sheet styles', () => {
  const content = `.${sheetClassNames.content}`;
  const sheetOption = `${content} .${selectClassNames.option}`;
  const actionItem = scssDeclarations(actionSheetRules, `.${actionSheetClassNames.item}`);
  const actionItemWithHint = scssDeclarations(
    actionSheetRules,
    `.${actionSheetClassNames.itemWithHint}`,
  );

  // Тот же фолбэк, что у панели списка: в верхнем слое число не значит ничего.
  it('gives the sheet layer the z-index fallback of the dropdown panel', () => {
    expect(scssDeclarations(rules, `.${selectClassNames.sheet}`)).toStrictEqual({
      'z-index': '120',
    });
    expect(scssDeclarations(rules, `.${selectClassNames.dropdown}`)).toMatchObject({
      'z-index': '120',
    });
  });

  // 56 вместо 34, кегль 15, поля 20 и отбивка линией сверху — пункт листа меню.
  // Поля 7 сверху и снизу — у пункта листа с подсказкой: подсказка второй
  // строкой растит пункт от 56, а не вылезает за него.
  it('draws an option as an item of the menu sheet', () => {
    // Пункт листа меню держит высоту 56 жёстко, и поля у него только по бокам.
    const [, actionSide] = (actionItem.padding ?? '').split(' ');

    expect(scssDeclarations(rules, sheetOption)).toStrictEqual({
      gap: '14px',
      'min-height': '56px',
      padding: '7px 20px',
      'border-top': 'var(--bw) solid var(--line)',
      'border-radius': '0',
      'font-size': '15px',
      'font-weight': '400',
      'line-height': '1.4',
    });
    expect(scssDeclarations(rules, sheetOption)).toMatchObject({
      gap: actionItem.gap,
      'min-height': actionItem.height,
      padding: `${actionItemWithHint['padding-top']} ${actionSide}`,
      'border-top': actionItem['border-top'],
      'border-radius': actionItem['border-radius'],
      'font-size': actionItem['font-size'],
      'font-weight': actionItem['font-weight'],
      'line-height': actionItem['line-height'],
    });
    expect(actionItemWithHint['padding-bottom']).toBe(actionItemWithHint['padding-top']);
  });

  // Подпись набирается кегля пункта: кит ставит её сам и перебил бы 15.
  // Выбранное — вес 600, как в панели.
  it('sets the label at the item size and keeps the weight of the selected one', () => {
    expect(scssDeclarations(rules, `${content} .${selectClassNames.optionLabel}`)).toStrictEqual({
      'font-size': '15px',
      'font-weight': '400',
      'line-height': '1.4',
    });
    expect(
      scssDeclarations(
        rules,
        `${content} .${selectClassNames.optionSelected} .${selectClassNames.optionLabel}`,
      ),
    ).toStrictEqual({ 'font-size': '15px', 'font-weight': '600', 'line-height': '1.4' });
  });

  it('sets the hint at the size of the menu sheet hint', () => {
    expect(scssDeclarations(rules, `${content} .${selectClassNames.optionHint}`)).toStrictEqual({
      'font-size': scssDeclarations(actionSheetRules, `.${actionSheetClassNames.itemHint}`)[
        'font-size'
      ],
    });
  });

  // Наведения на таче нет. Текущее значение — подложка --s2, как в панели и у
  // встроенного; активный пункт клавиатуры — рамка --accT внутрь, как у
  // встроенного: у него активный — первый пункт выдачи, и подложка на нём
  // читалась бы как «выбрано не то». Без наведения (телефон) рамки нет.
  it('marks the current option by the background and the keyboard one by a ring', () => {
    expect(scssDeclarations(rules, `${sheetOption}:hover`)).toStrictEqual({
      background: 'transparent',
    });
    expect(
      scssDeclarations(rules, `${sheetOption}.${selectClassNames.optionSelected}`),
    ).toStrictEqual({ background: 'var(--s2)' });
    expect(
      scssDeclarations(rules, `${sheetOption}.${selectClassNames.optionActive}`),
    ).toStrictEqual({
      background: 'transparent',
      outline: 'var(--bw) solid var(--accT)',
      'outline-offset': 'calc(-1 * var(--bw))',
    });
    expect(
      scssDeclarations(
        rules,
        `@media (hover: none) ${content} .${selectClassNames.list}:not(.${selectClassNames.listKeyboard}):not(:focus-visible) .${selectClassNames.option}.${selectClassNames.optionActive}`,
      ),
    ).toStrictEqual({ outline: 'none' });
  });

  // Текущий под клавиатурой держит и подложку, и рамку: правило текущего идёт
  // после правила активного той же специфичности.
  it('keeps the current background under the keyboard ring', () => {
    const selectors = rules.map((rule) => rule.selector);
    expect(selectors.indexOf(`${sheetOption}.${selectClassNames.optionSelected}`)).toBeGreaterThan(
      selectors.indexOf(`${sheetOption}.${selectClassNames.optionActive}`),
    );
  });

  // Список выходит из полей содержимого (0 20px) в край листа: линии пунктов —
  // во всю ширину. Предела высоты нет — его держит лист.
  it('pulls the list out of the content padding to the sheet edges', () => {
    expect(scssDeclarations(rules, `${content} .${selectClassNames.list}`)).toStrictEqual({
      flex: '0 1 auto',
      gap: '0',
      'max-height': 'none',
      margin: '0 -20px',
      padding: '0',
    });
    expect(scssDeclarations(actionSheetRules, content)).toMatchObject({ padding: '4px 20px' });
  });

  // Корень встроенного (поповер-лист) отдаёт высоту списку: тот прокручивается
  // под строкой поиска, а не вместе с ней.
  it('lets the root of an embedded list shrink inside the sheet', () => {
    expect(scssDeclarations(rules, `${content} .${selectClassNames.embedded}`)).toStrictEqual({
      flex: '0 1 auto',
      'min-height': '0',
    });
  });

  // Формула поля селекта (высота 40, --s2, --line, --shI, фокус --accT) с
  // кеглем пункта листа.
  it('draws the sheet search as a field at the item size', () => {
    expect(scssDeclarations(rules, `${content} .${selectClassNames.searchInput}`)).toMatchObject({
      flex: 'none',
      width: '100%',
      'min-height': '40px',
      margin: '0 0 10px',
      padding: '10px 12px',
      border: 'var(--bw) solid var(--line)',
      'border-radius': 'var(--ri)',
      background: 'var(--s2)',
      'box-shadow': 'var(--shI)',
      'font-size': '15px',
    });
    expect(
      scssDeclarations(rules, `${content} .${selectClassNames.searchInput}:focus`),
    ).toStrictEqual({ 'border-color': 'var(--accT)' });
  });

  // «Пусто» — строка листа: высота пункта, кегль 15, --sub.
  it('draws the empty state as a row of the sheet', () => {
    expect(scssDeclarations(rules, `${content} .${selectClassNames.empty}`)).toMatchObject({
      'min-height': '56px',
      padding: '7px 20px',
      'border-top': 'var(--bw) solid var(--line)',
      color: 'var(--sub)',
      'font-size': '15px',
    });
  });

  // Подсказка держит 4.5:1 на листе только без прозрачности (ADR-034, расчёт у
  // `.ambt-action-sheet__item-hint`: под .55 — 2.18:1). Пункт панели гасится
  // `opacity: .55`, и в листе это правило дотягивается до пункта с подсказкой —
  // лист обязан гасить его цветом, как пункт листа меню.
  it('dims a disabled option of the sheet by colour, not by opacity', () => {
    const panelDisabled = scssDeclarations(rules, `.${selectClassNames.optionDisabled}`);
    const sheetDisabled = scssDeclarations(rules, `${content} .${selectClassNames.optionDisabled}`);
    const effective = { ...panelDisabled, ...sheetDisabled };

    expect(effective.opacity ?? '1').toBe('1');
    expect(effective.color).toBe(
      scssDeclarations(actionSheetRules, `.${actionSheetClassNames.itemDisabled}`).color,
    );
  });

  // Правила листа той же специфичности, что у встроенного, и выигрывают
  // порядком: встроенный в поповер-лист набирается кеглем листа, а не 13.
  it('comes after every rule of the embedded list', () => {
    const selectors = rules.map((rule) => rule.selector);
    const lastEmbedded = selectors
      .map((selector, index) =>
        selector.startsWith(`.${selectClassNames.embedded} `) ? index : -1,
      )
      .reduce((last, index) => Math.max(last, index), -1);
    const firstSheet = selectors.findIndex((selector) => selector.startsWith(`${content} `));

    expect(lastEmbedded).toBeGreaterThan(-1);
    expect(firstSheet).toBeGreaterThan(lastEmbedded);
  });
});

/**
 * Строки пикера K-17 (`optionStyle: 'picker'`): из кадра — только то, чего у пункта
 * кита не было (точка, иконка 16, ключ, отбивка, строка состояния, зазор 6);
 * поля, кегль и линии строк остаются китовыми (ADR-061, решение 2).
 */
describe('Select picker row styles', () => {
  const picker = `.${selectClassNames.listPicker}`;
  const option = `.${selectClassNames.option}`;
  const content = `.${sheetClassNames.content}`;

  it('sets the row on the first line with the narrow gap of 6', () => {
    expect(scssDeclarations(rules, `${picker} ${option}`)).toStrictEqual({
      'align-items': 'flex-start',
      gap: '6px',
    });
    expect(scssDeclarations(rules, `${picker} .ambt-selection`)).toStrictEqual({ height: '1lh' });
  });

  it('gives the icon of the consumer a 16px slot one line high', () => {
    expect(scssDeclarations(rules, `.${selectClassNames.optionIcon}`)).toMatchObject({
      flex: 'none',
      width: '16px',
      height: '1lh',
    });
  });

  it('sets the task key in mono 12.5 --accT with a 6px gap and a space without width', () => {
    expect(scssDeclarations(rules, `.${selectClassNames.optionKey}`)).toStrictEqual({
      'margin-right': '6px',
      color: 'var(--accT)',
      'font-family': 'var(--fm)',
      'font-size': '12.5px',
    });
    expect(scssDeclarations(rules, `.${selectClassNames.optionKeyGap}`)).toStrictEqual({
      'font-size': '0',
    });
  });

  it('sets the selected title in 600 and wraps the hint instead of cutting it', () => {
    expect(
      scssDeclarations(
        rules,
        `${picker} .${selectClassNames.optionSelected} .${selectClassNames.optionLabel}`,
      ),
    ).toStrictEqual({ 'font-weight': '600' });
    expect(scssDeclarations(rules, `${picker} .${selectClassNames.optionHint}`)).toStrictEqual({
      overflow: 'visible',
      'text-overflow': 'clip',
      'white-space': 'normal',
      'overflow-wrap': 'anywhere',
    });
    expect(scssDeclarations(rules, `.${selectClassNames.optionHintWarn}`)).toStrictEqual({
      color: 'var(--warn)',
    });
  });

  // Погашенный пункт — --sub без прозрачности: причина под ним читается.
  it('greys a disabled row out by colour, not by opacity', () => {
    const disabled = `${picker} .${selectClassNames.optionDisabled}`;

    for (const selector of [
      disabled,
      `${disabled} .${selectClassNames.optionLabel}`,
      `${disabled} .${selectClassNames.optionKey}`,
    ]) {
      expect(scssDeclarations(rules, selector)).toStrictEqual({
        opacity: '1',
        color: 'var(--sub)',
      });
    }
  });

  it('draws the group line and the status line of the frame', () => {
    expect(scssDeclarations(rules, `.${selectClassNames.optionSeparator}`)).toStrictEqual({
      flex: 'none',
      height: 'var(--bw)',
      margin: '4px 10px',
      background: 'var(--line)',
    });
    expect(scssDeclarations(rules, `.${selectClassNames.footer}`)).toStrictEqual({
      flex: 'none',
      margin: '4px 0 0',
      padding: '10px 10px 6px',
      'border-top': 'var(--bw) solid var(--line)',
      color: 'var(--sub)',
      'font-size': '12.5px',
      'line-height': '1.4',
    });
  });

  // Лист: строки 44, отбивки нет.
  it('makes the rows of the sheet 44 high without the group line', () => {
    expect(scssDeclarations(rules, `${content} ${picker} ${option}`)).toStrictEqual({
      'align-items': 'center',
      gap: '6px',
      'min-height': '44px',
    });
    expect(
      scssDeclarations(rules, `${content} ${picker} .${selectClassNames.optionSeparator}`),
    ).toStrictEqual({ display: 'none' });
  });

  // NF-02.10: пояснение в листе — второй строкой, как в панели; строка с ним
  // встаёт по первой строке. Правила, прячущего пояснение в листе, нет.
  it('shows the hint as the second line of a sheet row, like the panel', () => {
    expect(
      scssDeclarations(
        rules,
        `${content} ${picker} ${option}:has(.${selectClassNames.optionHint})`,
      ),
    ).toStrictEqual({ 'align-items': 'flex-start' });
    const hidesHint = rules.some(
      (rule) =>
        rule.selector.includes(content) &&
        rule.selector.includes(`.${selectClassNames.optionHint}`) &&
        rule.declarations.display === 'none',
    );
    expect(hidesHint).toBe(false);
  });

  // Правила пикера той же специфичности, что у встроенного и листа, и
  // выигрывают порядком.
  it('comes after every rule of the embedded list and of the sheet', () => {
    const selectors = rules.map((rule) => rule.selector);
    const lastOther = selectors
      .map((selector, index) =>
        (selector.startsWith(`.${selectClassNames.embedded} `) ||
          selector.startsWith(`${content} .`)) &&
        !selector.includes(picker) &&
        !selector.includes(selectClassNames.footer)
          ? index
          : -1,
      )
      .reduce((last, index) => Math.max(last, index), -1);
    const firstPicker = selectors.findIndex((selector) => selector.startsWith(`${picker} `));

    expect(firstPicker).toBeGreaterThan(lastOther);
  });
});
