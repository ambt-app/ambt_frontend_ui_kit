import { act, render, screen, waitFor } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { RichTextDocument } from '../model/types';
import { RichTextEditor } from '../RichTextEditor';

// Клавиатура выехала: у остальных профилей на 375 панель встаёт над ней (AMBT-319).
vi.mock('../useKeyboardInset', () => ({ useKeyboardInset: () => 300 }));

const layout = {
  rects: Range.prototype.getClientRects,
  rect: Range.prototype.getBoundingClientRect,
  point: document.elementFromPoint,
};
beforeAll(() => {
  Range.prototype.getClientRects = () =>
    Object.assign([] as DOMRect[], { item: () => null }) as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
  document.elementFromPoint = () => null;
});
afterAll(() => {
  Range.prototype.getClientRects = layout.rects;
  Range.prototype.getBoundingClientRect = layout.rect;
  document.elementFromPoint = layout.point;
});

const DOC: RichTextDocument = {
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Релиз' }] }],
};

describe('RichTextEditor — toolbar over the keyboard on 375', () => {
  it('docks the toolbar for the tracker profile', async () => {
    const { container } = render(
      <RichTextEditor content={DOC} label="Поле" profile="tracker" presentation="sheet" />,
    );
    act(() => screen.getByRole('textbox', { name: 'Поле' }).focus());

    await waitFor(() =>
      expect(container.querySelector('.ambt-rich-text__toolbar-dock')).not.toBeNull(),
    );
  });

  // CH-4.10.9: в чате панель — часть нижнего блока потребителя, над клавиатурой её не стыкуют.
  it('leaves the chat toolbar in the flow above the field', async () => {
    const { container } = render(
      <RichTextEditor content={DOC} label="Поле" profile="chat" presentation="sheet" />,
    );
    act(() => screen.getByRole('textbox', { name: 'Поле' }).focus());

    await waitFor(() => expect(screen.getByRole('toolbar')).toBeInTheDocument());
    expect(container.querySelector('.ambt-rich-text__toolbar-dock')).toBeNull();
    expect(container.querySelector('.ambt-rich-text__toolbar-bar')).not.toBeNull();
  });
});
