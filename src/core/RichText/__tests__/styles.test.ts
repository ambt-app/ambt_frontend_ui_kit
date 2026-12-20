import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { messageChipClassNames } from '../../MessageChip';
import { taskChipClassNames } from '../../TaskChip';
import { wikiPageChipClassNames } from '../../WikiPageChip';

const rules = readScssRules('src/core/RichText/styles.scss');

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

  // CH-4.10.5, K-64: строка набора растёт до 8 строк и прокручивается — 184, на 375 — 196.
  it('limits the chat field to eight lines and scrolls it', () => {
    expect(scssDeclarations(rules, '.ambt-rich-text--chat .ambt-rich-text__content')).toMatchObject(
      { 'max-height': '184px', 'overflow-y': 'auto' },
    );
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
      scssDeclarations(rules, '.ambt-rich-text--chat .ambt-rich-text__toolbar--compact'),
    ).toStrictEqual({ gap: '0' });
  });
});
