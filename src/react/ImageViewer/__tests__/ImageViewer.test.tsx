import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { imageViewerClassNames } from '../../../core';
import { ImageViewer } from '../ImageViewer';

/** Строка вложения с «Открыть», как у продукта: просмотр — по нажатию. */
const Page = ({ onExited }: { onExited?: () => void }) => {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={opener} type="button" onClick={() => setOpen(true)}>
        Открыть схема-потоков.png
      </button>
      <ImageViewer
        open={open}
        src="/files/7"
        alt="Схема потоков svc-tracker"
        name="схема-потоков.png"
        meta="640 КБ · Т. Алиев · вчера, 18:10"
        label="Просмотр картинки схема-потоков.png"
        downloadLabel="Скачать"
        downloadHref="/files/7?download"
        closeLabel="Закрыть"
        returnFocus={opener}
        onClose={() => setOpen(false)}
        onExited={onExited}
      />
    </>
  );
};

const openViewer = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('button', { name: 'Открыть схема-потоков.png' }));
  return screen.getByRole('dialog', { name: 'Просмотр картинки схема-потоков.png' });
};

describe('ImageViewer (react)', () => {
  it('opens a modal window with the picture, the meta and the download', async () => {
    const user = userEvent.setup();
    render(<Page />);

    const dialog = await openViewer(user);
    expect(dialog).toHaveAttribute('open');
    expect(screen.getByRole('img', { name: 'Схема потоков svc-tracker' })).toHaveAttribute(
      'src',
      '/files/7',
    );
    expect(dialog).toHaveTextContent('640 КБ · Т. Алиев · вчера, 18:10');
    const download = screen.getByRole('link', { name: 'Скачать' });
    expect(download).toHaveAttribute('href', '/files/7?download');
    expect(download).toHaveAttribute('download', 'схема-потоков.png');
    expect(dialog.querySelector(`.${imageViewerClassNames.window}`)).toHaveFocus();
  });

  it('closes with «Закрыть ✕» and gives the focus back to the opener', async () => {
    const user = userEvent.setup();
    const onExited = vi.fn();
    render(<Page onExited={onExited} />);
    const dialog = await openViewer(user);

    // Знак ✕ скрыт от скринридера: имя — «Закрыть».
    await user.click(screen.getByRole('button', { name: 'Закрыть' }));
    expect(dialog).not.toHaveAttribute('open');
    expect(onExited).toHaveBeenCalledTimes(1);
    await Promise.resolve();
    expect(screen.getByRole('button', { name: 'Открыть схема-потоков.png' })).toHaveFocus();
  });

  it('closes on Esc and on a press on the dim layer, but not inside the window', async () => {
    const user = userEvent.setup();
    render(<Page />);
    let dialog = await openViewer(user);

    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    expect(dialog).not.toHaveAttribute('open');

    dialog = await openViewer(user);
    const picture = screen.getByRole('img');
    fireEvent.mouseDown(picture);
    fireEvent.click(picture);
    expect(dialog).toHaveAttribute('open');

    fireEvent.mouseDown(dialog);
    fireEvent.click(dialog);
    expect(dialog).not.toHaveAttribute('open');
  });
});
