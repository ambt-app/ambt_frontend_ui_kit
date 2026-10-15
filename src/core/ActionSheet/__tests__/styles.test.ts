import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { SHEET_CEILING, SHEET_COLLAPSED_CEILING, sheetClassNames } from '../../shared/sheet';
import { actionSheetClassNames } from '../classNames';

const rules = readScssRules('src/core/ActionSheet/styles.scss');

/**
 * Состояния пункта листа: jsdom стилей не применяет, и без этих проверок откат
 * правила в `styles.scss` оставлял бы CI зелёным.
 */
describe('ActionSheetItem styles', () => {
  // Пункт, выключенный без потери фокуса (`aria-disabled`, лист меню с
  // клавиатурой): курсор тот же, что у `disabled`, а фокус виден по фону.
  it('treats aria-disabled like disabled and still shows the keyboard focus', () => {
    expect(
      scssDeclarations(rules, `.${actionSheetClassNames.item}[aria-disabled='true']`),
    ).toStrictEqual({ cursor: 'default' });
    expect(
      scssDeclarations(rules, `.${actionSheetClassNames.item}:focus-visible:not(:disabled)`),
    ).toStrictEqual({ background: 'var(--s2)' });
  });

  // Выбранный пункт списка выбора — подпись 600, как у `PopupItem` (K-07, K-17);
  // слот точки общий, его охраняет тест стилей `Popup`.
  it('sets the label of the selected item in 600, with or without a hint', () => {
    const selected = `.${actionSheetClassNames.itemSelected}`;

    expect(
      scssDeclarations(rules, `${selected} > .${actionSheetClassNames.itemLabel}`),
    ).toStrictEqual({ 'font-weight': '600' });
    expect(
      scssDeclarations(
        rules,
        `${selected} > .${actionSheetClassNames.itemText} > .${actionSheetClassNames.itemLabel}`,
      ),
    ).toStrictEqual({ 'font-weight': '600' });
  });

  // Подсказка листа соразмерна пункту 15px: 12.5 — шаг пояснения меню из панели в
  // лист (:812 11px → :1405 12px) от подсказки панели 11.5 (:792). Остальное — как
  // у подсказки панели, и так же переносится, а не режется многоточием. Пункт без
  // подсказки остаётся ровно 56.
  it('draws the hint under the label at the sheet scale', () => {
    expect(scssDeclarations(rules, `.${actionSheetClassNames.itemHint}`)).toStrictEqual({
      display: 'block',
      'margin-top': '1px',
      color: 'var(--sub)',
      'font-size': '12.5px',
      'font-weight': '400',
      'line-height': '1.4',
      'overflow-wrap': 'anywhere',
    });
    expect(scssDeclarations(rules, `.${actionSheetClassNames.itemText}`)).toStrictEqual({
      flex: '1 0 0',
      'min-width': '0',
    });
    expect(
      scssDeclarations(
        rules,
        `.${actionSheetClassNames.itemText} > .${actionSheetClassNames.itemLabel}`,
      ),
    ).toStrictEqual({ display: 'block' });
    expect(scssDeclarations(rules, `.${actionSheetClassNames.item}`)).toMatchObject({
      height: '56px',
      'font-size': '15px',
    });
  });

  // В свёрнутом листе меню список — flex-колонка с прокруткой: пункт без
  // `flex: none` ужимался до ~44 вместо прокрутки (WK-08.3, AMBT-132).
  it('keeps items at full height in a collapsed sheet', () => {
    expect(scssDeclarations(rules, `.${actionSheetClassNames.item}`)).toMatchObject({
      flex: 'none',
    });
  });

  // Две строки колонки растут при переносе подсказки и при увеличенном только
  // тексте, а px-высота пункта — нет: колонка вылезла бы на соседние пункты. Пункт
  // с подсказкой растёт от 56; поля 7 оставляют его ровно 56 на 100% (расчёт у
  // правила). Модификатор идёт после базового правила и перекрывает высоту.
  it('lets an item with a hint grow from the height of 56', () => {
    const selectors = rules.map((rule) => rule.selector);

    expect(scssDeclarations(rules, `.${actionSheetClassNames.itemWithHint}`)).toStrictEqual({
      height: 'auto',
      'min-height': '56px',
      'padding-top': '7px',
      'padding-bottom': '7px',
    });
    expect(selectors.indexOf(`.${actionSheetClassNames.itemWithHint}`)).toBeGreaterThan(
      selectors.indexOf(`.${actionSheetClassNames.item}`),
    );
  });

  // Подсказка держит 4.5:1 на листе только без прозрачности (ADR-034, расчёт у
  // правила): погашенный пункт листа гасится цветом, а не `opacity`.
  it('keeps the hint of a disabled item opaque', () => {
    expect(scssDeclarations(rules, `.${actionSheetClassNames.itemDisabled}`)).toStrictEqual({
      color: 'var(--sub)',
    });
    expect(rules.filter((rule) => 'opacity' in rule.declarations)).toStrictEqual([]);
  });
});

/**
 * Слой листа снизу — общий у выпадающих ролей кита (ADR-058): меню, `Select`,
 * поповер. Правило одно на всех, и откат любого числа здесь меняет все три
 * листа сразу.
 */
describe('Sheet layer styles', () => {
  const layer = `.${sheetClassNames.layer}`;

  // Прототип :1393: во весь экран, лист прижат к низу колонкой.
  it('stretches the layer over the screen and pins the sheet to the bottom', () => {
    expect(scssDeclarations(rules, layer)).toMatchObject({
      position: 'fixed',
      inset: '0',
      display: 'flex',
      'flex-direction': 'column',
      'justify-content': 'flex-end',
    });
  });

  // Сброс умолчаний UA для [popover]: без него слой ужался бы по содержимому в
  // центр экрана. Нижнее поле — 0: подъём над клавиатурой ставит ядро инлайном
  // (`trackSheetKeyboardInset`), и `border-box` держит слой в высоту окна.
  it('resets the popover defaults of the user agent', () => {
    expect(scssDeclarations(rules, layer)).toMatchObject({
      'box-sizing': 'border-box',
      width: 'auto',
      height: 'auto',
      margin: '0',
      padding: '0',
      border: '0',
      background: 'transparent',
      color: 'inherit',
    });
  });

  // ADR-033, решение 2: контейнер прокрутки, который не прокручивается, — пара
  // свойств, а не одно. Колесо над затемнением иначе ушло бы на страницу.
  it('keeps the wheel over the backdrop off the page', () => {
    expect(scssDeclarations(rules, layer)).toMatchObject({
      overflow: 'hidden',
      'overscroll-behavior': 'contain',
    });
  });

  // `z-index`-фолбэк у каждой роли свой и стоит её модификатором.
  it('leaves the z-index fallback to each role', () => {
    expect(scssDeclarations(rules, layer)).not.toHaveProperty('z-index');
  });

  // Скрим `rgba(18,16,13,0.42)` — тот же, что у модалки и шторки кита.
  it('draws the scrim of the prototype on its own node', () => {
    expect(scssDeclarations(rules, `.${sheetClassNames.backdrop}`)).toStrictEqual({
      position: 'absolute',
      inset: '0',
      padding: '0',
      border: '0',
      background: 'rgb(18 16 13 / 42%)',
      'backdrop-filter': 'var(--scrimBf)',
      animation: 'var(--oAnim)',
      cursor: 'pointer',
    });
  });

  // Выше потолка лист прокручивается, а не уходит верхом за край (прототип
  // :1394). Потолок — 92%, как у раскрытого листа модалки (92vh): над листом
  // всегда остаётся полоса затемнения, и лист multi на таче есть чем закрыть.
  it('scrolls a sheet taller than its ceiling and keeps the backdrop visible', () => {
    expect(scssDeclarations(rules, `.${sheetClassNames.surface}`)).toStrictEqual({
      position: 'relative',
      'box-sizing': 'border-box',
      width: '100%',
      'max-height': '92%',
      'overflow-y': 'auto',
      'overscroll-behavior': 'contain',
    });
  });

  // Удержание высоты листа выбора ставит `min(…, потолок)` инлайном: потолок
  // в ядре и в стилях — одно число, иначе удержание подняло бы лист выше
  // `max-height` (в CSS `min-height` сильнее).
  it('shares the ceiling of the sheet with the height hold of the core', () => {
    expect(scssDeclarations(rules, `.${sheetClassNames.surface}`)['max-height']).toBe(
      SHEET_CEILING,
    );
  });

  // Лист выбора: шапка на месте, прокручивается содержимое. Каждый узел колонки
  // отдаёт высоту (`min-height: 0`), иначе лист выше окна обрезался бы.
  it('pins the header of a choice sheet and lets the content scroll', () => {
    expect(scssDeclarations(rules, `.${sheetClassNames.surfacePinned}`)).toStrictEqual({
      display: 'flex',
      'flex-direction': 'column',
      overflow: 'hidden',
    });
    // Лист растёт до высоты, которую держит поверхность (`holdSheetHeight`): у
    // `Select` фон --sfM на листе, а не на поверхности, и без роста под листом
    // осталась бы прозрачная полоса.
    expect(
      scssDeclarations(rules, `.${sheetClassNames.surfacePinned} > .${actionSheetClassNames.root}`),
    ).toStrictEqual({ 'flex-grow': '1', 'min-height': '0' });
    // Заголовок не сжимается: как контейнер прокрутки (`overflow: hidden`) он
    // отдал бы колонке всю высоту, и капс обрезался бы под длинным списком.
    expect(
      scssDeclarations(rules, `.${sheetClassNames.surfacePinned} .${actionSheetClassNames.title}`),
    ).toStrictEqual({ flex: 'none', 'padding-bottom': '6px' });
    expect(scssDeclarations(rules, `.${sheetClassNames.content}`)).toStrictEqual({
      display: 'flex',
      'flex-direction': 'column',
      'box-sizing': 'border-box',
      'min-height': '0',
      // 4 сверху и снизу — место под кольцо фокуса (2px линии + 2px отступа).
      padding: '4px 20px',
      // Вбок не прокручивается: список `Select` выходит в поля ровно до края.
      'overflow-x': 'hidden',
      'overflow-y': 'auto',
      'overscroll-behavior': 'contain',
    });
  });

  // Поля содержимого — 20, как у заголовка листа: календарь и строка поиска
  // встают в ту же колонку, что подпись над ними. Зазор от подписи до
  // содержимого остаётся 10, как под заголовком листа меню: 6 у заголовка в
  // колонке выбора плюс 4 поля содержимого сверху.
  it('lines the content up with the sheet title', () => {
    const [titleTop, titleSide, titleBottom] = (
      scssDeclarations(rules, `.${actionSheetClassNames.title}`).padding ?? ''
    ).split(' ');
    const [contentTop, contentSide] = (
      scssDeclarations(rules, `.${sheetClassNames.content}`).padding ?? ''
    ).split(' ');
    const pinnedTitleBottom = scssDeclarations(
      rules,
      `.${sheetClassNames.surfacePinned} .${actionSheetClassNames.title}`,
    )['padding-bottom'];

    expect(titleTop).toBeDefined();
    expect(contentSide).toBe(titleSide);
    expect(Number.parseFloat(pinnedTitleBottom ?? '') + Number.parseFloat(contentTop ?? '')).toBe(
      Number.parseFloat(titleBottom ?? ''),
    );
  });
});

/**
 * Положения листа и ручка-кнопка (L3-24g, L3-15): модель листа модалки
 * (ADR-028, решение 4) на слое кита.
 */
describe('Sheet detent styles', () => {
  const collapsed = `.${sheetClassNames.surface}.${sheetClassNames.surfaceCollapsed}`;
  const expanded = `.${sheetClassNames.surface}.${sheetClassNames.surfaceExpanded}`;

  // Свёрнутый — по содержимому, не выше половины слоя; раскрытый — потолок,
  // сколько бы содержимого ни было. Два класса: копия стилей прошлой версии,
  // положенная профилем позже, не перебьёт их одноклассовым `max-height`.
  it('caps the collapsed sheet at half the layer and fixes the expanded one at the ceiling', () => {
    expect(scssDeclarations(rules, collapsed)).toStrictEqual({ 'max-height': '50%' });
    expect(scssDeclarations(rules, expanded)).toStrictEqual({
      height: SHEET_CEILING,
      'max-height': SHEET_CEILING,
    });
  });

  // Удержание высоты свёрнутого листа пишет `min(…, потолок свёрнутого)`: числа
  // в ядре и в стилях одни.
  it('shares the collapsed ceiling with the height hold of the core', () => {
    expect(scssDeclarations(rules, collapsed)['max-height']).toBe(SHEET_COLLAPSED_CEILING);
  });

  // Ручка — кнопка без оформления кнопки; жесты браузера на ней погашены, иначе
  // протяжка ушла бы в прокрутку страницы.
  it('resets the handle button and keeps the browser gestures off it', () => {
    expect(scssDeclarations(rules, `.${sheetClassNames.grabber}`)).toMatchObject({
      margin: '0',
      border: '0',
      background: 'none',
      cursor: 'pointer',
      'touch-action': 'none',
    });
    expect(scssDeclarations(rules, `.${sheetClassNames.grabber}:focus`)).toStrictEqual({
      outline: 'none',
    });
    for (const surface of [sheetClassNames.surfaceCollapsed, sheetClassNames.surfaceExpanded]) {
      expect(
        scssDeclarations(rules, `.${surface} .${actionSheetClassNames.title}`)['touch-action'],
      ).toBe('none');
    }
  });

  // Фокус с клавиатуры виден по полоске: ширина и цвет, как у ручки модалки.
  it('shows the keyboard focus on the handle bar itself', () => {
    expect(
      scssDeclarations(
        rules,
        `.${sheetClassNames.grabber}:focus-visible .${actionSheetClassNames.handle}`,
      ),
    ).toStrictEqual({ width: '60px', background: 'var(--accent)' });
  });
});

/**
 * Подписанный выход из листа выбора (K-09, ADR-061 решение 7): скрыт всегда, а
 * не медиазапросом, и виден только на фокусе с клавиатуры.
 */
describe('Sheet exit styles', () => {
  const exit = `.${sheetClassNames.exit}`;

  it('hides the exit visually but keeps it in the flow of focus', () => {
    expect(scssDeclarations(rules, exit)).toMatchObject({
      position: 'absolute',
      width: '1px',
      height: '1px',
      margin: '-1px',
      'clip-path': 'inset(50%)',
      overflow: 'hidden',
    });
    expect(scssDeclarations(rules, exit)).not.toHaveProperty('display');
  });

  // Правый верхний угол поверхности: 20 — полоса ручки и поле листа.
  it('shows the exit in the top right corner on keyboard focus', () => {
    expect(scssDeclarations(rules, `${exit}:focus-visible`)).toStrictEqual({
      top: '20px',
      right: '20px',
      width: 'auto',
      height: 'auto',
      padding: '4px',
      margin: '0',
      'clip-path': 'none',
      overflow: 'visible',
      outline: '2px solid var(--accent)',
      'outline-offset': '2px',
    });
    expect(scssDeclarations(rules, `.${sheetClassNames.surface}`)).toMatchObject({
      position: 'relative',
    });
  });
});
