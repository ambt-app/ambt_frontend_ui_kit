import { useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Button } from '../Button';
import { ImageViewer } from './ImageViewer';

/** Картинка-заглушка 1600 × 900: штриховка и подпись, как в кадре WK-11.1. */
const PICTURE = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><defs><pattern id="p" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="16" fill="#d8d3c8"/></pattern></defs><rect width="1600" height="900" fill="#efebe3"/><rect width="1600" height="900" fill="url(#p)"/><text x="800" y="460" font-family="monospace" font-size="40" text-anchor="middle" fill="#6b665c">схема-потоков.png · 1600 × 900</text></svg>',
)}`;

const Demo = () => {
  const [open, setOpen] = useState(true);
  return (
    <>
      <Button variant="link" onClick={() => setOpen(true)}>
        Открыть
      </Button>
      <ImageViewer
        open={open}
        src={PICTURE}
        alt="Схема потоков svc-tracker"
        name="схема-потоков.png"
        meta="640 КБ · Т. Алиев · вчера, 18:10"
        label="Просмотр картинки схема-потоков.png"
        downloadLabel="Скачать"
        downloadHref={PICTURE}
        closeLabel="Закрыть"
        onClose={() => setOpen(false)}
      />
    </>
  );
};

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Demo> = {
  title: 'UI/ImageViewer',
  component: Demo,
  parameters: { layout: 'fullscreen' },
};

export default meta;

type Story = StoryObj<typeof Demo>;

/** Семь картинок одного сообщения: имена и размеры, как в кадре CH-5.6.1. */
const GALLERY_ITEMS = Array.from({ length: 7 }, (_, index) => ({
  src: PICTURE,
  alt: `Мониторинг, снимок ${index + 1}`,
  name: `мониторинг-${index + 1}.png`,
  meta: '412 КБ · М. Орлов · сегодня, 09:52',
  downloadHref: PICTURE,
}));

const GalleryDemo = () => {
  const [open, setOpen] = useState(true);
  const [index, setIndex] = useState(2);
  return (
    <>
      <Button variant="link" onClick={() => setOpen(true)}>
        Открыть
      </Button>
      <ImageViewer
        open={open}
        items={GALLERY_ITEMS}
        index={index}
        onIndexChange={setIndex}
        label={`Просмотр картинки ${GALLERY_ITEMS[index]?.name ?? ''}`}
        downloadLabel="Скачать"
        closeLabel="Закрыть"
        prevLabel="Предыдущая картинка"
        nextLabel="Следующая картинка"
        formatCounter={(position, total) => `${position} из ${total}`}
        onClose={() => setOpen(false)}
      />
    </>
  );
};

const CaptionDemo = () => {
  const [open, setOpen] = useState(true);
  return (
    <ImageViewer
      open={open}
      src={PICTURE}
      alt="Форма входа на Safari с ошибкой 502"
      name="вход-safari.png"
      meta="640 КБ · Т. Алиев · сегодня, 09:20"
      caption="Форма входа на Safari с ошибкой 502"
      label="Просмотр картинки вход-safari.png"
      downloadLabel="Скачать"
      downloadHref={PICTURE}
      closeLabel="Закрыть"
      onClose={() => setOpen(false)}
    />
  );
};

/**
 * K-30, WK-11.1…11.2: окно 72/48 от экрана на --sfM, на 375 — во весь экран;
 * закрывают «Закрыть ✕», Esc и нажатие на затемнение.
 */
export const Default: Story = {};

/**
 * CH-5.6.1 и 5.6.4: листание по картинкам сообщения — счётчик «3 из 7» в шапке,
 * стрелки по краям, ← и →, на касаниях — свайп. На краю стрелка не действует.
 */
export const Gallery: Story = { render: () => <GalleryDemo /> };

/** CH-5.6.2: одна картинка с описанием автора под ней; листания и счётчика нет. */
export const WithCaption: Story = { render: () => <CaptionDemo /> };
