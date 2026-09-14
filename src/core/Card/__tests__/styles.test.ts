import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations, scssRuleIndex } from '../../../../test/scssRules';
import { cardClassNames } from '../classNames';

const rules = readScssRules('src/core/Card/styles.scss');

/** Медиазапрос прототипа: `hov` на :2229 — ровно эта строка. */
const FINE_HOVER = '@media (hover: hover) and (pointer: fine)';
const REDUCED_MOTION = '@media (prefers-reduced-motion: reduce)';
const HAS = '@supports selector(:has(*))';
const NO_HAS = '@supports not selector(:has(*))';

const onHover = `.${cardClassNames.actionsOnHover}`;
const actions = `.${cardClassNames.actions}`;

/** Действия под осью — и слот шапки, и `CardActions`: класс у них один. */
const hidden = `${onHover} ${actions}`;

/**
 * Ось `actionsOnHover` по прототипу: «⋯» карточки задачи :482/:487 и доски
 * :159/:167, переменная `--mo` :2241. jsdom стилей не применяет, поэтому
 * охраняем исходник: откат любого литерала обязан ронять тест (ADR-032).
 */
describe('Card actions-on-hover styles', () => {
  it('прячет действия при точном указателе с наведением (прототип :2241, :487, :167)', () => {
    const { opacity, transition } = scssDeclarations(rules, `${FINE_HOVER} ${hidden}`);

    expect({ opacity, transition }).toStrictEqual({
      opacity: '0',
      transition: 'opacity 0.12s',
    });
  });

  // Прозрачность меньше 1 делает обёртку слоем наложения, и `z-index` кнопки
  // потребителя внутри него уже не поднимает её над растянутым `::after`
  // заголовка или ссылки: клик в первые 0.12s проявления открывал карточку.
  // Подъём обязан стоять в том же правиле, что прозрачность, — не шире и не
  // уже: вне медиазапроса слоя нет, и трогать наложение там незачем.
  it('держит прозрачные действия над растянутой ссылкой карточки', () => {
    expect(scssDeclarations(rules, `${FINE_HOVER} ${hidden}`)).toStrictEqual({
      opacity: '0',
      transition: 'opacity 0.12s',
      position: 'relative',
      'z-index': '1',
    });
    expect(
      rules.filter((rule) => 'z-index' in rule.declarations).map((rule) => rule.selector),
    ).toStrictEqual([`${FINE_HOVER} ${hidden}`]);
  });

  // Прототип :2241: вне `hov` переменная `--mo` равна '1'. Правило вне
  // медиазапроса спрятало бы кнопку и на таче, где навести на карточку нечем.
  it('не прячет действия вне медиазапроса — на таче они видны всегда', () => {
    expect(scssDeclarations(rules, hidden)).toStrictEqual({});
    expect(
      rules.filter((rule) => !rule.selector.startsWith('@media') && 'opacity' in rule.declarations),
    ).toStrictEqual([]);
  });

  // Наведение на КАРТОЧКУ, а не на сами действия: `style-hover` с `--mo:1`
  // стоит на корне (:482, :159), и кнопка проявляется, как только указатель
  // вошёл в карточку, а не когда добрался до неё.
  it('проявляет действия наведением на карточку (прототип :482, :159)', () => {
    expect(scssDeclarations(rules, `${FINE_HOVER} ${onHover}:hover ${actions}`)).toStrictEqual({
      opacity: '1',
    });
  });

  // `:has(:focus-visible)`, а не `:focus-within`: второй держал бы «⋯» видимой
  // после клика мышью, когда указатель уже ушёл, — та же конвенция, что у оси
  // `interactive` выше в этом файле.
  it('проявляет действия клавиатурным фокусом внутри (прототип :487, :167)', () => {
    expect(
      scssDeclarations(rules, `${FINE_HOVER} ${HAS} ${hidden}:has(:focus-visible)`),
    ).toStrictEqual({
      opacity: '1',
    });
  });

  // Браузер без `:has` выбрасывает весь список селекторов, и в одном списке с
  // фокусом наведение умерло бы вместе с ним — действия остались бы
  // невидимыми навсегда. Соседнее правило не спасает: сборщик CSS склеивает
  // соседей с одинаковыми декларациями обратно в список. Держит только граница
  // `@supports`, и наведение обязано стоять вне её.
  it('держит фокус через :has под @supports, а наведение — вне его', () => {
    // Фокус оси `interactive` на корне — своя история, здесь только действия.
    const withHas = rules.filter((rule) => rule.selector.includes(`${actions}:has(`));
    const hover = rules.filter((rule) => rule.selector.includes(`${onHover}:hover`));

    expect(withHas.map((rule) => rule.selector)).toStrictEqual([
      `${FINE_HOVER} ${HAS} ${hidden}:has(:focus-visible)`,
    ]);
    expect(hover.map((rule) => rule.selector)).toStrictEqual([
      `${FINE_HOVER} ${onHover}:hover ${actions}`,
    ]);
  });

  // Без `:has` клавиатура иначе попадала бы на невидимую кнопку. `:focus-within`
  // живёт ТОЛЬКО там, где `:has` нет: в остальных браузерах он оставлял бы «⋯»
  // висеть после клика мышью.
  it('ловит фокус через :focus-within только там, где :has нет', () => {
    expect(scssDeclarations(rules, `${FINE_HOVER} ${NO_HAS} ${hidden}:focus-within`)).toStrictEqual(
      {
        opacity: '1',
      },
    );
    expect(
      rules.filter((rule) => rule.selector.includes(':focus-within')).map((rule) => rule.selector),
    ).toStrictEqual([`${FINE_HOVER} ${NO_HAS} ${hidden}:focus-within`]);
  });

  // Медиазапрос специфичность не повышает: при равной решает порядок, и страж
  // покоя обязан стоять после правила, которое гасит.
  it('снимает переход проявления тем, кто просил покоя, и стоит после правила', () => {
    expect(scssDeclarations(rules, `${REDUCED_MOTION} ${hidden}`)).toStrictEqual({
      transition: 'none',
    });
    expect(scssRuleIndex(rules, `${REDUCED_MOTION} ${hidden}`)).toBeGreaterThan(
      scssRuleIndex(rules, `${FINE_HOVER} ${hidden}`),
    );
  });

  // Ось не должна трогать остальные: карточка без неё прежняя.
  it('не меняет слот действий и оси interactive и compact', () => {
    expect(scssDeclarations(rules, actions)).toStrictEqual({
      display: 'flex',
      'flex-shrink': '0',
      'align-items': 'center',
      gap: '16px',
    });
    expect(scssDeclarations(rules, `.${cardClassNames.compact}`)).toStrictEqual({
      padding: '12px 13px',
    });
    expect(scssDeclarations(rules, `.${cardClassNames.interactive}`)).toStrictEqual({
      cursor: 'pointer',
      transition: 'var(--chTr)',
    });
  });
});
