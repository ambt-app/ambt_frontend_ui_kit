import { describe, expect, it } from 'vitest';
import { attachmentRowClassNames } from '../classNames';
import { resolveAttachmentKind, resolveAttachmentRowView, splitAttachmentName } from '../logic';

describe('resolveAttachmentKind', () => {
  it('takes the kind from the MIME type first and from the extension otherwise', () => {
    expect(resolveAttachmentKind({ name: 'scan', mime: 'application/pdf' })).toBe('pdf');
    expect(resolveAttachmentKind({ name: 'схема-потоков.png' })).toBe('image');
    expect(resolveAttachmentKind({ name: 'photo', mime: 'image/heic' })).toBe('image');
    expect(resolveAttachmentKind({ name: 'требования.DOCX' })).toBe('doc');
    expect(resolveAttachmentKind({ name: 'метрики.xlsx' })).toBe('sheet');
    expect(resolveAttachmentKind({ name: 'логи.tar.gz' })).toBe('archive');
    expect(resolveAttachmentKind({ name: 'дамп.sql' })).toBe('other');
    expect(resolveAttachmentKind({ name: 'README' })).toBe('other');
  });
});

describe('splitAttachmentName', () => {
  // WikiDoc :228 — хвост девять знаков.
  it('keeps the last nine characters visible', () => {
    expect(splitAttachmentName('svc-tracker-архитектура.pdf')).toEqual({
      head: 'svc-tracker-архите',
      tail: 'ктура.pdf',
    });
    expect(splitAttachmentName('логи-стенда-07-10.zip')).toEqual({
      head: 'логи-стенда-',
      tail: '07-10.zip',
    });
  });

  it('never cuts a long extension and leaves a short name whole', () => {
    expect(splitAttachmentName('отчёт.numbers-template').tail).toBe('.numbers-template');
    expect(splitAttachmentName('a.pdf')).toEqual({ head: '', tail: 'a.pdf' });
  });

  it('splits by code points, not halves of a surrogate pair', () => {
    const { head, tail } = splitAttachmentName('🗂🗂🗂🗂🗂🗂🗂🗂🗂🗂.md');
    expect(Array.from(tail)).toHaveLength(9);
    expect(`${head}${tail}`).toBe('🗂🗂🗂🗂🗂🗂🗂🗂🗂🗂.md');
  });
});

describe('resolveAttachmentRowView', () => {
  it('shows the meta, the progress or the failure by status', () => {
    expect(resolveAttachmentRowView({})).toMatchObject({ showMeta: true, showProgress: false });
    expect(resolveAttachmentRowView({ status: 'uploading' })).toMatchObject({
      rootClassName: `${attachmentRowClassNames.root} ${attachmentRowClassNames.uploading}`,
      showMeta: false,
      showProgress: true,
    });
    expect(resolveAttachmentRowView({ status: 'error' })).toMatchObject({
      showProgress: false,
      showError: true,
    });
  });
});
