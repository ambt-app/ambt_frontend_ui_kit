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

/**
 * K-30, WK-11.1…11.2: окно 72/48 от экрана на --sfM, на 375 — во весь экран;
 * закрывают «Закрыть ✕», Esc и нажатие на затемнение.
 */
export const Default: Story = {};
