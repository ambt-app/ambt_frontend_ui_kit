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
});
