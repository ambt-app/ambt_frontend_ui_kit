import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';

/**
 * Скрытая для глаз подпись (`position: absolute` + `clip-path: inset(50%)`)
 * отсчитывается от ближайшего позиционированного предка. Если его нет до самого
 * окна, она выходит из-под `overflow` прокручиваемой области потребителя и
 * растягивает документ: на /wiki/p/26 четыре имени вложений дали документу вторую
 * полосу прокрутки поверх `main` хоста (AMBT-97). Поэтому у каждой такой подписи
 * кит сам держит блок отсчёта — свой корень с `position: relative`.
 *
 * Ключ — селектор подписи, значение — её позиционированный предок в том же файле.
 * Новая подпись без записи здесь роняет тест: предка надо выбрать осознанно.
 */
const HIDDEN_WITH_ANCHOR: Record<string, { file: string; anchor: string | null }> = {
  '.ambt-attachment-row__full-name': {
    file: 'AttachmentRow',
    anchor: '.ambt-attachment-row',
  },
  '.ambt-tree__status': { file: 'Tree', anchor: '.ambt-tree' },
  '.ambt-code-block__status': { file: 'CodeBlock', anchor: '.ambt-code-block' },
  '.ambt-version-list__status': { file: 'VersionList', anchor: '.ambt-version-list' },
  '.ambt-copy-field__status': { file: 'CopyField', anchor: '.ambt-copy-field' },
  '.ambt-spinner__label': { file: 'Spinner', anchor: '.ambt-spinner' },
  '.ambt-rich-text__image-widths-legend': {
    file: 'RichText',
    anchor: '.ambt-rich-text__image-widths',
  },
  '.ambt-radio__input': { file: 'Radio', anchor: '.ambt-radio' },
  '.ambt-switch__input': { file: 'Switch', anchor: '.ambt-switch' },
  // Направление в имени кнопки сортируемого заголовка (K-51): кнопка — relative.
  '.ambt-table__sort-hint': { file: 'Table', anchor: '.ambt-table__sort' },
  // Подпись загрузки подсказки страниц (K-44): на экране скелет, корень — fixed.
  '.ambt-mention__status--hidden': { file: 'MentionSuggest', anchor: '.ambt-mention' },
  // Кнопка выхода листа живёт внутри листа, а он `position: fixed`.
  '.ambt-sheet__exit': { file: 'ActionSheet', anchor: '.ambt-sheet' },
  // Паузы доступного имени строки уведомления (K-15): строка-кнопка — relative.
  '.ambt-notification-row__pause': { file: 'NotificationRow', anchor: '.ambt-notification-row' },
  // Крестик модалки — внутри `<dialog>`: модальный диалог браузер сам ставит
  // `position: fixed` в верхний слой, своего правила у кита для этого нет.
  '.ambt-modal__close @media (max-width: 767px)': { file: 'Modal', anchor: null },
};

const CORE = join(process.cwd(), 'src/core');

const hiddenSelectors = (): string[] =>
  readdirSync(CORE, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => {
      try {
        return readScssRules(`src/core/${entry.name}/styles.scss`);
      } catch {
        return [];
      }
    })
    .filter(
      (rule) =>
        rule.declarations.position === 'absolute' &&
        rule.declarations['clip-path'] === 'inset(50%)',
    )
    .map((rule) => rule.selector);

describe('visually hidden labels', () => {
  it('lists every hidden label of the kit', () => {
    expect(hiddenSelectors().sort()).toStrictEqual(Object.keys(HIDDEN_WITH_ANCHOR).sort());
  });

  it.each(Object.entries(HIDDEN_WITH_ANCHOR).filter(([, { anchor }]) => anchor !== null))(
    'keeps %s inside a positioned ancestor',
    (_selector, { file, anchor }) => {
      const rules = readScssRules(`src/core/${file}/styles.scss`);
      expect(['relative', 'absolute', 'fixed', 'sticky']).toContain(
        scssDeclarations(rules, anchor as string).position,
      );
    },
  );
});
