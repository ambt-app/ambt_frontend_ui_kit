import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { drawerClassNames } from '../../Drawer/classNames';
import { messageChipClassNames } from '../../MessageChip/classNames';
import { taskChipClassNames } from '../../TaskChip/classNames';
import { wikiPageChipClassNames } from '../../WikiPageChip/classNames';
import { inlineEditClassNames } from '../classNames';

const rules = readScssRules('src/core/InlineEdit/styles.scss');

const { title, body, multiline, empty, trigger, text, field, hint } = inlineEditClassNames;

/** Покой, текст архива и поле — одна коробка: иначе вход в правку сдвигал бы текст. */
const boxes = [trigger, text, field];

/**
 * Литералы из прототипа (ADR-032): покой :1099 / :1106, поле :1096 / :1102,
 * подсказка :1103. jsdom стилей не применяет, поэтому охраняем исходник: откат
 * любого числа обязан ронять тест, а не проходить молча.
 */
describe('InlineEdit styles', () => {
  it.each(boxes)('%s — общая коробка: рамка --bw, радиус --ri, на 16px шире контента', (part) => {
    expect(scssDeclarations(rules, `.${part}`)).toMatchObject({
      display: 'block',
      'box-sizing': 'border-box',
      width: 'calc(100% + 16px)',
      border: 'var(--bw) solid transparent',
      'border-radius': 'var(--ri)',
    });
  });

  // Снизу −4, как сверху: коробка не прибавляет высоты строке заголовка, а шаг
  // 16 от текста до тела (:1099) несёт шторка — с нулём снизу он вышел бы 20.
  it.each(boxes)('%s заголовка — рецепт заголовка шторки (прототип :1096, :1099)', (part) => {
    expect(scssDeclarations(rules, `.${title} .${part}`)).toStrictEqual({
      margin: '-4px -8px',
      padding: '3px 7px',
      'font-family': 'var(--fd)',
      'font-size': 'calc(19px * var(--fdx))',
      'font-weight': 'var(--fwd)',
      'line-height': '1.35',
      'text-transform': 'var(--tt)',
    });
  });

  // Нижний отступ блока (18px) — раскладка потребителя, в кит не зашит.
  it.each(boxes)('%s описания — 13.5/1.55 (прототип :1102, :1106)', (part) => {
    expect(scssDeclarations(rules, `.${body} .${part}`)).toStrictEqual({
      margin: '-6px -8px 0',
      padding: '5px 7px',
      'font-family': 'var(--fb)',
      'font-size': '13.5px',
      'line-height': '1.55',
    });
  });

  it('подсвечивает покой под курсором подложкой --s2 и рамкой --line (прототип :1099)', () => {
    expect(scssDeclarations(rules, `.${trigger}:hover`)).toStrictEqual({
      background: 'var(--s2)',
      'border-color': 'var(--line)',
    });
  });

  it('держит кольцо фокуса покоя по конвенции кнопок кита', () => {
    expect(scssDeclarations(rules, `.${trigger}:focus-visible`)).toStrictEqual({
      outline: '2px solid var(--accent)',
      'outline-offset': '2px',
    });
  });

  it('красит поле подложкой --s2, рамкой --accT и тенью --shI (прототип :1096, :1102)', () => {
    expect(scssDeclarations(rules, `.${field}`)).toMatchObject({
      background: 'var(--s2)',
      'border-color': 'var(--accT)',
      'box-shadow': 'var(--shI)',
      outline: 'none',
    });
  });

  it.each([trigger, text])('красит заглушку в %s цветом --sub (прототип :2677)', (part) => {
    expect(scssDeclarations(rules, `.${empty} .${part}`)).toStrictEqual({ color: 'var(--sub)' });
  });

  it.each([trigger, text])(
    'сохраняет переносы многострочного текста в %s (прототип :1106)',
    (part) => {
      expect(scssDeclarations(rules, `.${multiline} .${part}`)).toStrictEqual({
        'white-space': 'pre-wrap',
      });
    },
  );

  it('даёт многострочному полю ручку только по вертикали (прототип :1102)', () => {
    expect(scssDeclarations(rules, `.${multiline} .${field}`)).toStrictEqual({
      resize: 'vertical',
    });
  });

  // Оформленный покой (K-45; TaskDrawer): без чипов и пустой — 13.5/1.55, как
  // простое описание; с чипом в строке — 1.7 (09: «текст без чипов — как было»).
  it('набирает оформленный покой 13.5/1.55, а с чипом задачи, страницы или сообщения в строке — 1.7 (TaskDrawer)', () => {
    expect(scssDeclarations(rules, `.${inlineEditClassNames.rich}`)).toMatchObject({
      'font-size': '13.5px',
      'line-height': '1.55',
    });
    expect(
      scssDeclarations(
        rules,
        `.${inlineEditClassNames.rich}:has(.${wikiPageChipClassNames.root}, .${taskChipClassNames.root}, .${messageChipClassNames.root})`,
      ),
    ).toStrictEqual({ 'line-height': '1.7' });
    expect(scssDeclarations(rules, `.${empty} .${inlineEditClassNames.rich}`)).toStrictEqual({
      color: 'var(--sub)',
    });
  });

  it('набирает подсказку моно 10.5px, трекинг 0.04em, --sub, в 6px от поля (прототип :1102–:1103)', () => {
    expect(scssDeclarations(rules, `.${hint}`)).toStrictEqual({
      margin: '6px 0 0',
      color: 'var(--sub)',
      'font-family': 'var(--fm)',
      'font-size': '10.5px',
      'letter-spacing': '0.04em',
      'line-height': 'normal',
    });
  });
});

/** Длина в пикселях из начала значения: `-8px` → −8, `2px solid …` → 2. */
const px = (value: string): number => Number.parseFloat(value);

/** Верх и бок из шортката `margin` / `padding`: `-4px -8px 0` → −4 и −8. */
const blockAndInline = (shorthand: string | undefined): { top: number; inline: number } => {
  const [top = 0, inline = top] = (shorthand ?? '0').split(' ').map(px);
  return { top, inline };
};

/**
 * Тело шторки кита — контейнер прокрутки, а `overflow-y: auto` даёт `auto` и по
 * горизонтали: без своего поля тело срезало бы выступ подложки, рамку поля правки
 * и кольцо фокуса, а вбок прокручивалось бы на 8px. Нужное место считается от
 * деклараций самого InlineEdit, поэтому тест падает и от отката поля шторки, и от
 * выступа, которому это поле стало мало.
 */
describe('InlineEdit в теле шторки кита', () => {
  const drawerBody = () =>
    scssDeclarations(readScssRules('src/core/Drawer/styles.scss'), `.${drawerClassNames.body}`);

  it.each([title, body])('вмещает выступ %s вместе с кольцом фокуса', (role) => {
    const overhang = blockAndInline(scssDeclarations(rules, `.${role} .${trigger}`).margin);
    const focus = scssDeclarations(rules, `.${trigger}:focus-visible`);
    const ring = px(focus.outline ?? '0') + px(focus['outline-offset'] ?? '0');
    const gutter = blockAndInline(drawerBody().padding);

    expect(gutter.inline).toBeGreaterThanOrEqual(-overhang.inline + ring);
    expect(gutter.top).toBeGreaterThanOrEqual(-overhang.top + ring);
  });

  // Отрицательные поля гасят паддинг: содержимое стоит там же, где стояло без поля.
  it('не сдвигает содержимое тела', () => {
    const gutter = blockAndInline(drawerBody().padding);

    expect(drawerBody()).toMatchObject({
      margin: `calc(14px - ${gutter.top}px) -${gutter.inline}px 0`,
      padding: `${gutter.top}px ${gutter.inline}px 0`,
    });
  });
});
