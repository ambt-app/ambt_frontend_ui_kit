import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations, scssRuleIndex } from '../../../../test/scssRules';
import { messageChipClassNames } from '../../MessageChip';
import { taskChipClassNames } from '../../TaskChip';
import { wikiPageChipClassNames } from '../../WikiPageChip';
import { richTextClassNames } from '../classNames';

const rules = readScssRules('src/core/RichText/styles.scss');

const narrow = '@media (max-width: 767px)';

/** Значение длины из исходника: `calc(…)` из чисел, px и `var(--bw)` (1 px) → число px. */
const px = (value = ''): number => {
  const expression = value.replace(/var\(--bw\)/g, '1').replace(/calc|px/g, '');
  if (!/^[\d.\s+\-*/()]+$/.test(expression)) {
    throw new Error(`unsupported length: ${value}`);
  }
  return Function(`return (${expression})`)() as number;
};

/** Строка абзаца поля чата: кегль × межстрочный из исходника, px. */
const lineHeightPx = (selector: string): number => {
  const own = scssDeclarations(rules, selector);
  const base = scssDeclarations(rules, `${chatContent} p`);
  return px(own['font-size']) * Number.parseFloat(own['line-height'] ?? base['line-height'] ?? '');
};
const chatContent = '.ambt-rich-text--chat .ambt-rich-text__content';

/**
 * jsdom стилей не применяет и CSS TipTap в документ не дописывает, поэтому
 * охраняем исходник: откат правила оставлял бы CI зелёным.
 */
describe('RichText styles', () => {
  // TipTap дописывает `.ProseMirror pre { white-space: pre-wrap }` (0,1,1) в конец
  // head. Правило кита обязано быть специфичнее, иначе код переносится (AMBT-108).
  it('keeps code blocks unwrapped over the CSS of TipTap', () => {
    expect(scssDeclarations(rules, '.ambt-rich-text .ambt-rich-text__content pre')).toStrictEqual({
      'white-space': 'pre',
    });
  });

  // K-41: упоминание-ссылка в покое без подчёркивания — правило сильнее
  // `.ambt-rich-text__content a`; подчёркивание — только при наведении.
  it('держит упоминание-ссылку без подчёркивания в покое и подчёркивает при наведении', () => {
    expect(
      scssDeclarations(rules, '.ambt-rich-text__mention.ambt-rich-text__mention--link'),
    ).toMatchObject({ 'text-decoration': 'none' });
    expect(
      scssDeclarations(rules, '.ambt-rich-text__mention.ambt-rich-text__mention--link:hover'),
    ).toStrictEqual({
      'text-decoration': 'underline',
      'text-decoration-thickness': '1px',
      'text-underline-offset': '3px',
    });
  });

  // Кнопка-упоминание: подложка по тексту, а не во всю высоту строки. Правило
  // упоминания-ссылки (0-2-0) возвращает `line-height: inherit` — кнопке нужно
  // 0-2-1, иначе `normal` не доходит (проверка AMBT-180).
  it('gives the mention button its own line height over the mention link rule', () => {
    expect(
      scssDeclarations(rules, '.ambt-rich-text__mention.ambt-rich-text__mention--link'),
    ).toMatchObject({ 'line-height': 'inherit' });
    expect(
      scssDeclarations(rules, 'button.ambt-rich-text__mention.ambt-rich-text__mention--link'),
    ).toStrictEqual({ 'line-height': 'normal' });
    expect(scssDeclarations(rules, 'button.ambt-rich-text__mention--link')).toStrictEqual({});
  });

  // Чипы задачи (K-25), страницы и сообщения (K-63) в тексте — ссылки со своим
  // видом (--ink, без подчёркивания) и в чтении, и в правке: правило ссылок
  // текста (0-1-1) сильнее их класса (0-1-0) и красило бы их --accT с
  // подчёркнутыми автором и подписью (AMBT-495, K2). Исключение — `:where`:
  // специфичность не растёт, упоминание-ссылка (0-2-0) остаётся сильнее.
  it('leaves every link chip out of the text links', () => {
    const chips = [
      taskChipClassNames.root,
      wikiPageChipClassNames.root,
      messageChipClassNames.root,
    ];
    expect(scssDeclarations(rules, '.ambt-rich-text__content a')).toStrictEqual({});
    expect(
      scssDeclarations(
        rules,
        `.ambt-rich-text__content a:where(:not(${chips.map((name) => `.${name}`).join(', ')}))`,
      ),
    ).toStrictEqual({
      color: 'var(--accT)',
      'text-decoration': 'underline',
      'text-decoration-thickness': '1px',
      'text-underline-offset': '3px',
    });
  });

  // CH-4.10.5, K-64: строка набора растёт до 8 строк и прокручивается — на восьмой строке полосы
  // ещё нет, на девятой есть (в кадре 184 / 196 считались без рамки и срезали восьмую).
  it('grows the chat field to exactly eight lines and scrolls from the ninth', () => {
    const wide = scssDeclarations(rules, chatContent);
    const narrowBox = scssDeclarations(rules, `${narrow} ${chatContent}`);
    const wideLine = lineHeightPx(`${chatContent} p`);
    const narrowLine = lineHeightPx(`${narrow} ${chatContent} p`);

    expect(wide['overflow-y']).toBe('auto');
    for (const [box, line, padding] of [
      [wide, wideLine, 8 * 2],
      [{ ...wide, ...narrowBox }, narrowLine, 44 - narrowLine - 2],
    ] as const) {
      const max = px(box['max-height']);
      const height = (lines: number) => lines * line + padding + 2;
      expect(height(8)).toBeLessThanOrEqual(max);
      expect(height(9)).toBeGreaterThan(max);
    }
    expect(px(wide['max-height'])).toBe(186);
    expect(px(narrowBox['max-height'])).toBe(201.5);
  });

  // CH-4.5.1…4.5.3: счётчик виден — поле ужато до 72, на 375 — до 96.
  it('narrows the chat field while the counter is shown: 72, 96 on 375, after the base rules', () => {
    const counter = `.${richTextClassNames.rootChat}.${richTextClassNames.rootCounter} .${richTextClassNames.content}`;
    expect(scssDeclarations(rules, counter)).toStrictEqual({ 'max-height': '72px' });
    expect(scssDeclarations(rules, `${narrow} ${counter}`)).toStrictEqual({ 'max-height': '96px' });
    // Равная специфичность 0-3-0: узкое 96 обязано стоять после широкого 72.
    expect(scssRuleIndex(rules, `${narrow} ${counter}`)).toBeGreaterThan(
      scssRuleIndex(rules, counter),
    );
    expect(scssRuleIndex(rules, counter)).toBeGreaterThan(scssRuleIndex(rules, chatContent));
  });

  // AMBT-635, CH-4.5.x: поле — коробка от 40 (375 — от 44) на --s2 с рамкой --line, как Textarea.
  it('draws the chat field as a box from 40, 44 on 375', () => {
    expect(scssDeclarations(rules, chatContent)).toMatchObject({
      'box-sizing': 'border-box',
      'min-height': '40px',
      padding: '8px 12px',
      border: 'var(--bw) solid var(--line)',
      'border-radius': 'var(--ri)',
      background: 'var(--s2)',
      'box-shadow': 'var(--shI)',
    });
    expect(scssDeclarations(rules, `${narrow} ${chatContent}`)).toMatchObject({
      'min-height': '44px',
      padding: 'calc((44px - 22.5px - 2 * var(--bw)) / 2) 12px',
    });
  });

  // Жалоба «разной высоты»: поле в одну строку и кнопки ряда (`Button size="composer"`) — одно число.
  // 1440: 14/1.5 = 21 + поля 2 × 8 + рамка 2 = 39, `min-height` 40 добирает до кнопки;
  // 375: 15/1.5 = 22.5 + поля до 44 − 22.5 − рамка — ровно 44, а не 44,5 (поля 10).
  it('keeps the one-line chat field as tall as the composer buttons on both widths', () => {
    const button = readScssRules('src/core/Button/styles.scss');
    const buttonWide = scssDeclarations(button, '.ambt-button--composer')['min-height'];
    const buttonNarrow = scssDeclarations(button, `${narrow} .ambt-button--composer`)['min-height'];
    const line = (size = '', height = '') => Number.parseFloat(size) * Number.parseFloat(height);
    const wide = scssDeclarations(rules, `${chatContent} p`);
    const narrowLine = line(
      scssDeclarations(rules, `${narrow} ${chatContent} p`)['font-size'],
      wide['line-height'],
    );

    // 1440: строка + поля 8 + 8 + рамка 1 + 1 не выше кнопки, `min-height` совпадает с ней.
    expect(line(wide['font-size'], wide['line-height']) + 16 + 2).toBeLessThanOrEqual(40);
    expect(scssDeclarations(rules, chatContent)['min-height']).toBe(buttonWide);
    // 375: поля считаются так, чтобы строка + поля + рамка дали ровно высоту кнопки.
    expect(buttonNarrow).toBe('44px');
    expect(scssDeclarations(rules, `${narrow} ${chatContent}`)).toMatchObject({
      'min-height': buttonNarrow,
      padding: `calc((${buttonNarrow} - ${narrowLine}px - 2 * var(--bw)) / 2) 12px`,
    });
  });

  it('highlights the focused chat field with --accT and the over-limit one with --err', () => {
    expect(scssDeclarations(rules, `${chatContent}:focus`)).toStrictEqual({
      'border-color': 'var(--accT)',
    });
    const over = `.${richTextClassNames.rootChat}.${richTextClassNames.rootOverLimit} .${richTextClassNames.content}`;
    expect(scssDeclarations(rules, over)).toStrictEqual({ 'border-color': 'var(--err)' });
    expect(scssDeclarations(rules, `${over}:focus`)).toStrictEqual({
      'border-color': 'var(--err)',
    });
  });

  it('sets the chat paragraph 14/1.5, 15 on 375, after the tracker block', () => {
    for (const tag of ['p', 'li']) {
      expect(scssDeclarations(rules, `${chatContent} ${tag}`)).toMatchObject({
        'font-size': '14px',
        'line-height': '1.5',
      });
      expect(scssDeclarations(rules, `${narrow} ${chatContent} ${tag}`)).toStrictEqual({
        'font-size': '15px',
      });
    }
    // Селекторы равны (0-2-1), у чата оба класса: абзац побеждает порядком — после трекера.
    expect(scssRuleIndex(rules, `${chatContent} p`)).toBeGreaterThan(
      scssRuleIndex(rules, '.ambt-rich-text--tracker .ambt-rich-text__content p'),
    );
  });

  // «Существующие профили не задевать»: рамка, фон и высота — только у чата.
  it('leaves wiki and tracker fields without a box', () => {
    for (const selector of [
      '.ambt-rich-text__content',
      '.ambt-rich-text--tracker .ambt-rich-text__content',
    ]) {
      const declarations = scssDeclarations(rules, selector);
      for (const property of ['border', 'background', 'min-height', 'max-height', 'padding']) {
        expect(declarations).not.toHaveProperty(property);
      }
    }
  });

  // CH-4.10.6: панелька над выделением поверх всего, как поповеры кита.
  it('floats the selection toolbar over the page', () => {
    expect(scssDeclarations(rules, '.ambt-rich-text__toolbar-bubble')).toMatchObject({
      position: 'fixed',
      'z-index': '120',
    });
  });

  // CH-4.10.20: на 375 восемь кнопок по 44 с зазором 2 дали бы 382 — шире экрана.
  it('packs the eight chat tools of 375 without gaps', () => {
    expect(
      scssDeclarations(rules, '.ambt-rich-text__toolbar--chat.ambt-rich-text__toolbar--compact'),
    ).toStrictEqual({ gap: '0' });
  });

  // AMBT-537: лист меню «/» на узкой ширине лежит над текстом правки, а не над скримом. В «Стекле»
  // `--sfM` — 7–80 % белого, и строки описания просвечивали сквозь пункты; `--sheet` непрозрачен.
  it('paints the slash sheet with the opaque sheet token, not the translucent overlay one', () => {
    const sheet = scssDeclarations(rules, '.ambt-rich-text__slash--sheet');

    expect(sheet.background).toBe('var(--sheet)');
    // Плавающее меню десктопа — та же поверхность, что у Popover и Menu (`--sfDD` с размытием).
    expect(scssDeclarations(rules, '.ambt-rich-text__slash').background).toBe('var(--sfDD)');
    // Лист стоит после базового правила: равная специфичность, побеждает порядок.
    expect(scssRuleIndex(rules, '.ambt-rich-text__slash--sheet')).toBeGreaterThan(
      scssRuleIndex(rules, '.ambt-rich-text__slash'),
    );
  });
});
