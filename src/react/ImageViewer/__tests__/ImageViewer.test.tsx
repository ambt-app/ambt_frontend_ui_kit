import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type KeyboardEvent, useRef, useState } from 'react';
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

const PICTURES = [
  { src: '/files/1', alt: 'Первая', name: 'мониторинг-1.png', meta: '412 КБ · М. Орлов' },
  {
    src: '/files/2',
    alt: 'Вторая',
    name: 'мониторинг-2.png',
    meta: '388 КБ · М. Орлов',
    caption: 'График после перезапуска',
    downloadHref: '/files/2?download',
  },
  { src: '/files/3', alt: 'Третья', name: 'мониторинг-3.png', downloadHref: '/files/3?download' },
];

/** Просмотр с листанием: индекс ведёт страница, как `open`. */
const Gallery = ({
  start = 0,
  onIndex,
  onKeyDown,
}: {
  start?: number;
  onIndex?: (index: number) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLDialogElement>) => void;
}) => {
  const [index, setIndex] = useState(start);
  return (
    <ImageViewer
      open
      items={PICTURES}
      index={index}
      onIndexChange={(next) => {
        onIndex?.(next);
        setIndex(next);
      }}
      label="Просмотр картинки"
      onKeyDown={onKeyDown}
      downloadLabel="Скачать"
      closeLabel="Закрыть"
      prevLabel="Предыдущая картинка"
      nextLabel="Следующая картинка"
      formatCounter={(position, total) => `${position} из ${total}`}
      onClose={() => undefined}
    />
  );
};

describe('ImageViewer (react), листание', () => {
  it('shows the first picture with the counter and the arrows', () => {
    render(<Gallery />);

    expect(screen.getByRole('img', { name: 'Первая' })).toHaveAttribute('src', '/files/1');
    expect(screen.getByRole('status')).toHaveTextContent('1 из 3');
    expect(screen.getByText('мониторинг-1.png')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Следующая картинка' })).not.toHaveAttribute(
      'aria-disabled',
    );
    // На краю стрелка остаётся в потоке фокуса, но не действует.
    expect(screen.getByRole('button', { name: 'Предыдущая картинка' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('pages with the arrows and updates the name, the caption and the download', async () => {
    const user = userEvent.setup();
    const onIndex = vi.fn();
    render(<Gallery onIndex={onIndex} />);

    await user.click(screen.getByRole('button', { name: 'Следующая картинка' }));

    expect(onIndex).toHaveBeenCalledWith(1);
    expect(screen.getByRole('img', { name: 'Вторая' })).toHaveAttribute('src', '/files/2');
    expect(screen.getByRole('status')).toHaveTextContent('2 из 3');
    expect(screen.getByText('График после перезапуска')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Скачать' })).toHaveAttribute(
      'href',
      '/files/2?download',
    );

    await user.click(screen.getByRole('button', { name: 'Следующая картинка' }));
    expect(screen.queryByText('График после перезапуска')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Скачать' })).toHaveAttribute(
      'href',
      '/files/3?download',
    );
  });

  it('stops at the edges instead of wrapping', async () => {
    const user = userEvent.setup();
    const onIndex = vi.fn();
    render(<Gallery start={2} onIndex={onIndex} />);

    const next = screen.getByRole('button', { name: 'Следующая картинка' });
    expect(next).toHaveAttribute('aria-disabled', 'true');
    await user.click(next);
    await user.keyboard('{ArrowRight}');
    expect(onIndex).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent('3 из 3');

    await user.keyboard('{ArrowLeft}');
    expect(onIndex).toHaveBeenCalledWith(1);
  });

  it('pages with ← and → on the keyboard', async () => {
    const user = userEvent.setup();
    render(<Gallery />);

    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('status')).toHaveTextContent('2 из 3');
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('status')).toHaveTextContent('1 из 3');
  });

  it('does not page on a shortcut with a modifier (Alt+← is «Back» in the browser)', async () => {
    const user = userEvent.setup();
    const onIndex = vi.fn();
    render(<Gallery start={1} onIndex={onIndex} />);

    for (const modifier of ['Alt', 'Control', 'Meta', 'Shift']) {
      await user.keyboard(`{${modifier}>}{ArrowRight}{ArrowLeft}{/${modifier}}`);
    }
    expect(onIndex).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent('2 из 3');
  });

  it('does not page when the consumer already handled the key', async () => {
    const user = userEvent.setup();
    const onIndex = vi.fn();
    render(<Gallery onIndex={onIndex} onKeyDown={(event) => event.preventDefault()} />);

    await user.keyboard('{ArrowRight}');
    expect(onIndex).not.toHaveBeenCalled();
  });

  it('draws a new <img> for every step, so the old frame does not stay under the new caption', async () => {
    const user = userEvent.setup();
    render(<Gallery />);
    const first = screen.getByRole('img');

    await user.click(screen.getByRole('button', { name: 'Следующая картинка' }));

    const second = screen.getByRole('img', { name: 'Вторая' });
    expect(second).not.toBe(first);
    expect(first.isConnected).toBe(false);
  });

  it('does not take a second finger or a foreign pointer for a swipe', () => {
    render(<Gallery />);
    const area = screen.getByRole('img').parentElement as HTMLElement;
    const touch = { pointerType: 'touch', clientY: 300 };

    // Щипок: к первому пальцу пришёл второй — жест сброшен, первый ушёл вбок.
    fireEvent.pointerDown(area, { ...touch, pointerId: 1, isPrimary: true, clientX: 200 });
    fireEvent.pointerDown(area, { ...touch, pointerId: 2, isPrimary: false, clientX: 260 });
    fireEvent.pointerUp(area, { ...touch, pointerId: 1, isPrimary: true, clientX: 100 });
    expect(screen.getByRole('status')).toHaveTextContent('1 из 3');

    // Второй палец сам по себе жеста не начинает.
    fireEvent.pointerDown(area, { ...touch, pointerId: 2, isPrimary: false, clientX: 200 });
    fireEvent.pointerUp(area, { ...touch, pointerId: 2, isPrimary: false, clientX: 100 });
    expect(screen.getByRole('status')).toHaveTextContent('1 из 3');

    // Отпускание чужого указателя не заканчивает чужой жест.
    fireEvent.pointerDown(area, { ...touch, pointerId: 1, isPrimary: true, clientX: 200 });
    fireEvent.pointerUp(area, { ...touch, pointerId: 3, isPrimary: true, clientX: 100 });
    expect(screen.getByRole('status')).toHaveTextContent('1 из 3');
  });

  it('pages with a swipe of a finger, but not with a mouse drag or a vertical move', () => {
    render(<Gallery />);
    const picture = screen.getByRole('img');
    const area = picture.parentElement as HTMLElement;
    const swipe = (dx: number, dy: number, pointerType: string) => {
      fireEvent.pointerDown(area, {
        pointerId: 1,
        isPrimary: true,
        pointerType,
        clientX: 200,
        clientY: 300,
      });
      fireEvent.pointerUp(area, {
        pointerId: 1,
        isPrimary: true,
        pointerType,
        clientX: 200 + dx,
        clientY: 300 + dy,
      });
    };

    swipe(-90, 0, 'mouse');
    expect(screen.getByRole('status')).toHaveTextContent('1 из 3');
    swipe(-90, 80, 'touch');
    expect(screen.getByRole('status')).toHaveTextContent('1 из 3');

    swipe(-90, 6, 'touch');
    expect(screen.getByRole('status')).toHaveTextContent('2 из 3');
    swipe(90, -6, 'touch');
    expect(screen.getByRole('status')).toHaveTextContent('1 из 3');
  });

  it('shows no counter, arrows or keys for a single picture, and the caption if there is one', async () => {
    const user = userEvent.setup();
    const onIndex = vi.fn();
    render(
      <ImageViewer
        open
        items={[PICTURES[1] as (typeof PICTURES)[number]]}
        index={0}
        onIndexChange={onIndex}
        label="Просмотр картинки"
        onClose={() => undefined}
      />,
    );

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /image/i })).not.toBeInTheDocument();
    await user.keyboard('{ArrowRight}');
    expect(onIndex).not.toHaveBeenCalled();
    expect(screen.getByText('График после перезапуска')).toBeInTheDocument();
  });

  it('keeps the old single-picture form: no counter, no caption unless given', () => {
    render(<Page />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('brings a wrong index to the nearest picture', () => {
    render(
      <ImageViewer
        open
        items={PICTURES}
        index={42}
        onIndexChange={() => undefined}
        label="Просмотр картинки"
        onClose={() => undefined}
      />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('3 of 3');
  });

  it('gives the current picture to the download handler when there is no address', async () => {
    const user = userEvent.setup();
    const onDownload = vi.fn();
    render(
      <ImageViewer
        open
        items={PICTURES}
        index={0}
        onIndexChange={() => undefined}
        label="Просмотр картинки"
        downloadLabel="Скачать"
        onDownload={onDownload}
        onClose={() => undefined}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Скачать' }));
    expect(onDownload).toHaveBeenCalledWith(PICTURES[0]);
  });
});

describe('ImageViewer (react), файл недоступен', () => {
  it('puts the consumer panel instead of the picture and drops the download and the caption', () => {
    render(
      <ImageViewer
        open
        items={[
          {
            ...(PICTURES[1] as (typeof PICTURES)[number]),
            state: <p>Файл недоступен</p>,
          },
        ]}
        index={0}
        onIndexChange={() => undefined}
        label="Просмотр картинки"
        downloadLabel="Скачать"
        onClose={() => undefined}
      />,
    );

    expect(screen.getByText('Файл недоступен')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Скачать' })).not.toBeInTheDocument();
    expect(screen.queryByText('График после перезапуска')).not.toBeInTheDocument();
    expect(screen.getByText('мониторинг-2.png')).toBeInTheDocument();
  });

  it('tells the consumer that the picture did not load', () => {
    const onImageError = vi.fn();
    render(
      <ImageViewer
        open
        items={PICTURES}
        index={1}
        onIndexChange={() => undefined}
        onImageError={onImageError}
        label="Просмотр картинки"
        onClose={() => undefined}
      />,
    );

    fireEvent.error(screen.getByRole('img'));
    expect(onImageError).toHaveBeenCalledWith(PICTURES[1]);
  });
});
