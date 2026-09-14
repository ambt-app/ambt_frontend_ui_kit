import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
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
    expect(scssDeclarations(rules, `.${popupClassNames.itemDisabled} > *`)).toStrictEqual({
      opacity: '0.55',
    });
    expect(scssDeclarations(rules, `.${popupClassNames.itemMuted}`)).toStrictEqual({
      color: 'var(--sub)',
    });
  });
});
