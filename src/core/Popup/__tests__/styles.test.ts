import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { selectionClassNames } from '../../shared/selection';
import { popupClassNames } from '../classNames';

const rules = readScssRules('src/core/Popup/styles.scss');

/**
 * Числа пункта меню из прототипа (ADR-032): jsdom стилей не применяет, и без
 * этих проверок откат литерала в `styles.scss` оставлял бы CI зелёным.
 */
describe('Popup styles', () => {
  // :450 — `min-width:210px` без `box-sizing`: 210 — ширина содержимого, поля 6 и
  // рамка --bw снаружи. У `border-box` поверхность была бы на 14px уже.
  it('keeps 210 of the prototype as the content width', () => {
    expect(scssDeclarations(rules, `.${popupClassNames.root}`)).toMatchObject({
      'box-sizing': 'content-box',
      'min-width': '210px',
      padding: '6px',
      border: 'var(--bw) solid var(--line)',
    });
  });
});

describe('PopupItem styles', () => {
  // :809 (контекстное меню) и :442 (фильтр исполнителя): зазор 8, поля 8/10, 13px.
  it('draws the menu item of the prototype', () => {
    expect(scssDeclarations(rules, `.${popupClassNames.item}`)).toMatchObject({
      gap: '8px',
      padding: '8px 10px',
      'border-radius': 'var(--ri)',
      'font-size': '13px',
    });
  });

  // :2342 — у погашенного пункта нет подсветки наведением и курсор `default`.
  // `aria-disabled` гасит так же, как `disabled`: так выключен пункт меню,
  // оставшийся в фокусе. Фокус с клавиатуры фон даёт — иначе он невидим.
  it('does not highlight a disabled item on hover but shows the keyboard focus on it', () => {
    expect(
      scssDeclarations(
        rules,
        `.${popupClassNames.item}:hover:not(:disabled, [aria-disabled='true'])`,
      ),
    ).toStrictEqual({ background: 'var(--s2)' });
    expect(
      scssDeclarations(rules, `.${popupClassNames.item}:focus-visible:not(:disabled)`),
    ).toStrictEqual({ background: 'var(--s2)' });
    expect(scssDeclarations(rules, `.${popupClassNames.item}[aria-disabled='true']`)).toStrictEqual(
      { cursor: 'default' },
    );
  });

  // :2355, :2374 — погашенный пункт цветом --sub. Прозрачность .55 — записанное
  // отступление (решение владельца 14.09): без неё погашенный неотличим от muted.
  // Она на содержимом, а не на кнопке: иначе гасла бы и подсветка фокуса.
  it('keeps the recorded opacity of a disabled item apart from the muted tone', () => {
    expect(scssDeclarations(rules, `.${popupClassNames.itemDisabled}`)).toStrictEqual({
      color: 'var(--sub)',
    });
    expect(
      scssDeclarations(
        rules,
        `.${popupClassNames.itemDisabled} > :not(.${popupClassNames.itemText})`,
      ),
    ).toStrictEqual({ opacity: '0.55' });
    expect(scssDeclarations(rules, `.${popupClassNames.itemMuted}`)).toStrictEqual({
      color: 'var(--sub)',
    });
  });

  // Подсказка объясняет, почему пункт погашен, и держит 4.5:1 только без
  // прозрачности (ADR-034, расчёт у правила). Гаснет подпись в колонке, а не
  // колонка: прозрачность родителя ребёнок не отменит. Прозрачность стоит ровно
  // на двух селекторах — общий `> *` вернул бы её подсказке.
  it('dims the label of a disabled item but not its hint', () => {
    expect(
      scssDeclarations(
        rules,
        `.${popupClassNames.itemDisabled} > .${popupClassNames.itemText} > .${popupClassNames.itemLabel}`,
      ),
    ).toStrictEqual({ opacity: '0.55' });
    expect(
      rules.filter((rule) => 'opacity' in rule.declarations).map((rule) => rule.selector),
    ).toStrictEqual([
      `.${popupClassNames.itemDisabled} > :not(.${popupClassNames.itemText})`,
      `.${popupClassNames.itemDisabled} > .${popupClassNames.itemText} > .${popupClassNames.itemLabel}`,
    ]);
  });

  // Подсказка второй строкой — числа пояснения опции прототипа :792 (11.5px,
  // --sub, отступ 1) и межстрочный 1.4, как у `.ambt-select__option-hint`. В
  // отличие от `Select`, переносится, как у :792: причина первого потребителя в
  // одну строку панели 236 не помещается (замер у правила).
  // Подпись и подсказка — одна колонка на месте подписи.
  it('draws the hint under the label as the option hint of the prototype at :792', () => {
    expect(scssDeclarations(rules, `.${popupClassNames.itemHint}`)).toStrictEqual({
      display: 'block',
      'margin-top': '1px',
      color: 'var(--sub)',
      'font-size': '11.5px',
      'font-weight': '400',
      'line-height': '1.4',
      'overflow-wrap': 'anywhere',
    });
    expect(scssDeclarations(rules, `.${popupClassNames.itemText}`)).toStrictEqual({
      flex: '1 0 0',
      'min-width': '0',
    });
    expect(
      scssDeclarations(rules, `.${popupClassNames.itemText} > .${popupClassNames.itemLabel}`),
    ).toStrictEqual({ display: 'block' });
  });
});

/**
 * Слот точки выбранного — общий у `PopupItem`, `ActionSheetItem` и строк пикера
 * `Select`: колонка 8, точка 7 --accent (K-07, K-17).
 */
describe('selection slot styles', () => {
  it('reserves an 8px column with the dot centred in it', () => {
    expect(scssDeclarations(rules, `.${selectionClassNames.slot}`)).toStrictEqual({
      display: 'grid',
      flex: 'none',
      'place-items': 'center',
      width: '8px',
    });
  });

  it('draws a 7px dot in --accent', () => {
    expect(scssDeclarations(rules, `.${selectionClassNames.dot}`)).toStrictEqual({
      width: '7px',
      height: '7px',
      'border-radius': 'var(--rr)',
      background: 'var(--accent)',
    });
  });

  it('sets the label of the selected item in 600, with or without a hint', () => {
    const selected = `.${popupClassNames.itemSelected}`;

    expect(scssDeclarations(rules, `${selected} > .${popupClassNames.itemLabel}`)).toStrictEqual({
      'font-weight': '600',
    });
    expect(
      scssDeclarations(
        rules,
        `${selected} > .${popupClassNames.itemText} > .${popupClassNames.itemLabel}`,
      ),
    ).toStrictEqual({ 'font-weight': '600' });
  });
});
