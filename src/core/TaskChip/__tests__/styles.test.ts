import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { taskChipClassNames } from '../classNames';

const rules = readScssRules('src/core/TaskChip/styles.scss');

/** Чип задачи (K-25; `WikiDoc.dc.html` :26). jsdom стилей не применяет. */
describe('TaskChip styles', () => {
  it('ставит чип 24 в строку текста: --s2, рамка --line, радиус --rb', () => {
    expect(scssDeclarations(rules, `.${taskChipClassNames.root}`)).toMatchObject({
      display: 'inline-flex',
      gap: '5px',
      height: '24px',
      padding: '0 7px',
      border: 'var(--bw) solid var(--line)',
      'border-radius': 'var(--rb)',
      background: 'var(--s2)',
      'font-size': '13px',
      'vertical-align': '-3px',
    });
  });

  it('рисует архив пунктиром без подложки', () => {
    expect(scssDeclarations(rules, `.${taskChipClassNames.archived}`)).toStrictEqual({
      'border-style': 'dashed',
      background: 'transparent',
    });
  });

  it('рисует недоступную и удалённую задачу пунктиром, ключ — --sub, наведение — --ink', () => {
    expect(
      scssDeclarations(
        rules,
        `a.${taskChipClassNames.root}:not(.${taskChipClassNames.archived}):hover`,
      ),
    ).toStrictEqual({ 'border-color': 'var(--ink)' });
    expect(scssDeclarations(rules, `.${taskChipClassNames.noAccess}`)).toStrictEqual({
      'border-style': 'dashed',
      background: 'transparent',
    });
    expect(scssDeclarations(rules, `.${taskChipClassNames.deleted}`)).toStrictEqual({
      'border-style': 'dashed',
      background: 'transparent',
    });
    expect(
      scssDeclarations(rules, `.${taskChipClassNames.noAccess} .${taskChipClassNames.key}`),
    ).toStrictEqual({ color: 'var(--sub)' });
  });

  it('набирает ключ моно 12/500 --accT и режет название на 220 (375 — 120)', () => {
    expect(scssDeclarations(rules, `.${taskChipClassNames.key}`)).toMatchObject({
      color: 'var(--accT)',
      'font-family': 'var(--fm)',
      'font-size': '12px',
      'font-weight': '500',
    });
    expect(scssDeclarations(rules, `.${taskChipClassNames.title}`)).toMatchObject({
      'max-width': '220px',
      'text-overflow': 'ellipsis',
    });
    expect(
      scssDeclarations(rules, `@media (max-width: 767px) .${taskChipClassNames.title}`),
    ).toStrictEqual({ 'max-width': '120px' });
  });
});
