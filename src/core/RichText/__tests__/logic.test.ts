import { describe, expect, it } from 'vitest';
import { RICH_TEXT_HEADING_LEVELS, resolveRichTextHeadingTag, resolveRichTextView } from '../logic';

describe('rich text logic', () => {
  it('maps the document headings one step under the page title', () => {
    expect(RICH_TEXT_HEADING_LEVELS.map(resolveRichTextHeadingTag)).toEqual(['h2', 'h3', 'h4']);
  });

  it('edits only a valid document', () => {
    expect(resolveRichTextView({ editable: true, invalid: false })).toMatchObject({
      rootClassName: 'ambt-rich-text',
      editable: true,
      showError: false,
    });
    expect(resolveRichTextView({ editable: true, invalid: true, className: 'x' })).toMatchObject({
      rootClassName: 'ambt-rich-text ambt-rich-text--read-only x',
      editable: false,
      showError: true,
    });
    expect(resolveRichTextView({ editable: false, invalid: false }).editable).toBe(false);
  });

  // K-64: строка набора чата — те же стили текста, что у трекера, плюс свой рост поля.
  it('gives the chat profile the tracker text and its own field class', () => {
    const { rootClassName } = resolveRichTextView({
      editable: true,
      invalid: false,
      profile: 'chat',
    });

    expect(rootClassName).toBe('ambt-rich-text ambt-rich-text--tracker ambt-rich-text--chat');
    expect(
      resolveRichTextView({ editable: true, invalid: false, profile: 'tracker' }).rootClassName,
    ).not.toContain('--chat');
  });

  // AMBT-635: рамка --err у предела — только у поля набора чата в правке.
  it('puts the over-limit class on the editable chat field only', () => {
    const chat = { editable: true, invalid: false, profile: 'chat', overLimit: true } as const;

    expect(resolveRichTextView(chat).rootClassName).toContain('ambt-rich-text--over-limit');
    expect(resolveRichTextView({ ...chat, overLimit: false }).rootClassName).not.toContain(
      'over-limit',
    );
    expect(resolveRichTextView({ ...chat, profile: 'tracker' }).rootClassName).not.toContain(
      'over-limit',
    );
    expect(resolveRichTextView({ ...chat, editable: false }).rootClassName).not.toContain(
      'over-limit',
    );
  });

  // CH-4.5.1…4.5.3: счётчик виден или предел превышен — поле ужато; только чат в правке.
  it('puts the counter class on the editable chat field while the counter is shown or over', () => {
    const chat = { editable: true, invalid: false, profile: 'chat' } as const;

    expect(resolveRichTextView({ ...chat, counterShown: true }).rootClassName).toContain(
      'ambt-rich-text--counter',
    );
    expect(resolveRichTextView({ ...chat, overLimit: true }).rootClassName).toContain(
      'ambt-rich-text--counter',
    );
    expect(resolveRichTextView(chat).rootClassName).not.toContain('--counter');
    expect(
      resolveRichTextView({ ...chat, profile: 'tracker', counterShown: true }).rootClassName,
    ).not.toContain('--counter');
    expect(
      resolveRichTextView({ ...chat, editable: false, counterShown: true }).rootClassName,
    ).not.toContain('--counter');
  });

  // Рост и прокрутка поля — только у правки: сообщение в ленте показывается целиком.
  it('does not put the field class on a read-only or invalid chat view', () => {
    for (const input of [
      { editable: false, invalid: false },
      { editable: true, invalid: true },
    ]) {
      expect(resolveRichTextView({ ...input, profile: 'chat' }).rootClassName).toBe(
        'ambt-rich-text ambt-rich-text--read-only ambt-rich-text--tracker',
      );
    }
  });
});
