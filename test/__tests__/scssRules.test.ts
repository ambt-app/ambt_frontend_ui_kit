import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../scssRules';

/** Кладёт исходник во временный файл и разворачивает его: путь помощник ждёт от корня проекта. */
const rulesOf = (source: string) => {
  const file = join(mkdtempSync(join(tmpdir(), 'ambt-scss-')), 'styles.scss');
  writeFileSync(file, source, 'utf8');
  return readScssRules(relative(process.cwd(), file));
};

describe('readScssRules', () => {
  it('раскрывает список верхнего уровня в отдельные правила', () => {
    const rules = rulesOf('.a,\n.b {\n  color: red;\n}\n');

    expect(rules.map((rule) => rule.selector)).toStrictEqual(['.a', '.b']);
  });

  // Замятая запятая внутри `:not()` разрывала правило на `.x:hover:not(:disabled`
  // и `[aria-busy="true"])` — селектора, которого в файле нет, и тест-охранник
  // такого правила искал бы пустоту.
  it('не делит селектор по запятой внутри скобок', () => {
    const rules = rulesOf('.x:hover:not(:disabled, [aria-busy="true"]) {\n  color: red;\n}\n');

    expect(rules.map((rule) => rule.selector)).toStrictEqual([
      '.x:hover:not(:disabled, [aria-busy="true"])',
    ]);
    expect(scssDeclarations(rules, '.x:hover:not(:disabled, [aria-busy="true"])')).toStrictEqual({
      color: 'red',
    });
  });

  it('не делит селектор по запятой внутри кавычек', () => {
    const rules = rulesOf('[title="a,b"] {\n  color: red;\n}\n');

    expect(rules.map((rule) => rule.selector)).toStrictEqual(['[title="a,b"]']);
  });

  it('делит список верхнего уровня даже когда в его частях есть скобки', () => {
    const rules = rulesOf('.a:is(.p, .q),\n.b:not(.r) {\n  color: red;\n}\n');

    expect(rules.map((rule) => rule.selector)).toStrictEqual(['.a:is(.p, .q)', '.b:not(.r)']);
  });

  it('разворачивает вложенный список со скобками через родителя', () => {
    const rules = rulesOf(
      '.root {\n  &:hover:not(.a, .b),\n  &:focus {\n    color: red;\n  }\n}\n',
    );

    expect(rules.map((rule) => rule.selector)).toStrictEqual([
      '.root',
      '.root:hover:not(.a, .b)',
      '.root:focus',
    ]);
  });
});
