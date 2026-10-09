import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { textareaClassNames } from '../classNames';

const rules = readScssRules('src/core/Textarea/styles.scss');

/**
 * Литералы поля из прототипа (ADR-032). jsdom стилей не применяет, поэтому
 * охраняем исходник: откат числа обязан ронять тест.
 */
describe('Textarea hint styles', () => {
  // Роль общая с `Input` (:1271, :1753, :1757): 12px --sub, 8px под полем.
  it('набирает подсказку 12px --sub в 8px под полем', () => {
    expect(scssDeclarations(rules, `.${textareaClassNames.hint}`)).toStrictEqual({
      margin: '2px 0 0',
      'font-family': 'var(--fb)',
      'font-size': '12px',
      'line-height': '1.4',
      color: 'var(--sub)',
    });
    expect(scssDeclarations(rules, `.${textareaClassNames.root}`)).toMatchObject({ gap: '6px' });
  });
});

describe('Textarea focus and error styles', () => {
  // Лист Textarea «Фокус — рамка Brand/Text» (:1666), описание новой задачи (:1238).
  it('обводит поле в фокусе рамкой --accT', () => {
    expect(scssDeclarations(rules, `.${textareaClassNames.field}:focus-within`)).toStrictEqual({
      'border-color': 'var(--accT)',
    });
  });

  // Ошибка поля — 12.5px, как у `Input` (В-13).
  it('набирает ошибку 12.5px --err', () => {
    expect(scssDeclarations(rules, `.${textareaClassNames.errorMessage}`)).toMatchObject({
      margin: '0',
      'font-size': '12.5px',
      color: 'var(--err)',
    });
  });
});

describe('Textarea autoGrow styles', () => {
  // Нижний предел даёт `rows`, высоту — ядро; ручного ресайза нет.
  it('drops the fixed floor and the manual resize of a growing control', () => {
    expect(scssDeclarations(rules, `.${textareaClassNames.controlAutoGrow}`)).toStrictEqual({
      'min-height': '0',
      resize: 'none',
      'overflow-y': 'auto',
    });
  });

  // NF-07.1 и NF-07.18: пустое поле комментария — 44, правка — 64, с рамкой обёртки.
  it('starts the comment field at 44 and the edit at 64', () => {
    expect(
      scssDeclarations(rules, `.${textareaClassNames.controlAutoGrow}[rows='1']`),
    ).toStrictEqual({ 'min-height': 'calc(44px - 2 * var(--bw))' });
    expect(
      scssDeclarations(rules, `.${textareaClassNames.controlAutoGrow}[rows='2']`),
    ).toStrictEqual({ 'min-height': 'calc(64px - 2 * var(--bw))' });
  });
});
