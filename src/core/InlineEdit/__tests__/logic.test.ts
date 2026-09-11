import { describe, expect, it } from 'vitest';
import { inlineEditClassNames } from '../classNames';
import {
  resolveInlineEditCommitValue,
  resolveInlineEditKey,
  resolveInlineEditView,
} from '../logic';
import type { InlineEditKeyInput } from '../model/types';

describe('resolveInlineEditView', () => {
  it('defaults to the title role', () => {
    expect(resolveInlineEditView({ value: 'Импорт' }).rootClassName).toBe(
      `${inlineEditClassNames.root} ${inlineEditClassNames.title}`,
    );
  });

  it('applies the body role and the multiline modifier', () => {
    const { rootClassName } = resolveInlineEditView({
      value: 'Импорт',
      variant: 'body',
      multiline: true,
    });

    expect(rootClassName).toContain(inlineEditClassNames.body);
    expect(rootClassName).toContain(inlineEditClassNames.multiline);
  });

  it('shows the value at rest', () => {
    const view = resolveInlineEditView({ value: 'Импорт', emptyText: 'Описание не заполнено' });

    expect(view.displayText).toBe('Импорт');
    expect(view.isEmpty).toBe(false);
    expect(view.rootClassName).not.toContain(inlineEditClassNames.empty);
  });

  // Заглушка пустого описания красится `--sub` (прототип :2612, :2677).
  it('shows the empty text in place of an empty value', () => {
    const view = resolveInlineEditView({ value: '', emptyText: 'Описание не заполнено' });

    expect(view.displayText).toBe('Описание не заполнено');
    expect(view.isEmpty).toBe(true);
    expect(view.rootClassName).toContain(inlineEditClassNames.empty);
  });

  // Одни пробелы в покое дали бы пустую кнопку без имени.
  it('treats a whitespace-only value as empty', () => {
    expect(resolveInlineEditView({ value: '  \n ', emptyText: 'Пусто' }).displayText).toBe('Пусто');
  });

  // Кнопка без текста высотой в одни поля и рамку, 8px: мышью её не найти.
  it('falls back to the placeholder when there is no empty text', () => {
    const view = resolveInlineEditView({ value: '', placeholder: 'Название задачи' });

    expect(view.displayText).toBe('Название задачи');
    expect(view.rootClassName).toContain(inlineEditClassNames.empty);
  });

  it('prefers the empty text over the placeholder', () => {
    expect(
      resolveInlineEditView({ value: '', emptyText: 'Пусто', placeholder: 'Название задачи' })
        .displayText,
    ).toBe('Пусто');
  });

  it('keeps the value over the placeholder', () => {
    expect(
      resolveInlineEditView({ value: 'Импорт', placeholder: 'Название задачи' }).displayText,
    ).toBe('Импорт');
  });

  // Имя кнопки — видимый текст, подпись правки идёт описанием.
  it('describes a trigger that has visible text with the edit label', () => {
    const view = resolveInlineEditView({ value: 'Импорт', editLabel: 'Изменить название' });

    expect(view.describeTrigger).toBe(true);
  });

  // У кнопки без текста подпись — уже имя (через `title`): описание прочло бы её дважды.
  it('does not describe a trigger without visible text', () => {
    const view = resolveInlineEditView({ value: '', editLabel: 'Изменить описание' });

    expect(view.describeTrigger).toBe(false);
  });

  it('appends the consumer className last', () => {
    expect(
      resolveInlineEditView({ value: 'Импорт', className: 'task-title' }).rootClassName.endsWith(
        'task-title',
      ),
    ).toBe(true);
  });
});

describe('resolveInlineEditKey', () => {
  const press = (input: Partial<InlineEditKeyInput>) =>
    resolveInlineEditKey({
      key: 'Enter',
      multiline: false,
      metaKey: false,
      ctrlKey: false,
      isComposing: false,
      ...input,
    });

  // Прототип :2683.
  it('commits a single-line field on Enter', () => {
    expect(press({})).toBe('commit');
  });

  // Прототип :2684: простой Enter в описании — перенос строки.
  it('leaves a plain Enter to a multiline field as a line break', () => {
    expect(press({ multiline: true })).toBe('none');
  });

  it.each<[string, Partial<InlineEditKeyInput>]>([
    ['Cmd', { metaKey: true }],
    ['Ctrl', { ctrlKey: true }],
  ])('commits a multiline field on %s+Enter', (_, modifier) => {
    expect(press({ multiline: true, ...modifier })).toBe('commit');
  });

  it.each([false, true])('cancels on Escape (multiline: %s)', (multiline) => {
    expect(press({ key: 'Escape', multiline })).toBe('cancel');
  });

  it.each(['Enter', 'Escape'])('leaves %s to a running IME composition', (key) => {
    expect(press({ key, isComposing: true })).toBe('none');
  });

  // Safari подтверждает набор Enter'ом уже после `compositionend`.
  it('leaves the Safari IME confirmation (keyCode 229) alone', () => {
    expect(press({ keyCode: 229 })).toBe('none');
  });

  it('ignores other keys', () => {
    expect(press({ key: 'a' })).toBe('none');
  });
});

describe('resolveInlineEditCommitValue', () => {
  // Прототип :2682: пустой после trim заголовок откатывается к снимку.
  it('reverts an empty required value to the snapshot', () => {
    expect(resolveInlineEditCommitValue({ value: '   ', snapshot: 'Импорт', required: true })).toBe(
      'Импорт',
    );
  });

  it('keeps an empty value when it is not required', () => {
    expect(resolveInlineEditCommitValue({ value: '', snapshot: 'Импорт', required: false })).toBe(
      '',
    );
  });

  it('keeps a non-empty value as typed, without trimming', () => {
    expect(
      resolveInlineEditCommitValue({ value: ' Импорт  ', snapshot: 'Импорт', required: true }),
    ).toBe(' Импорт  ');
  });
});
