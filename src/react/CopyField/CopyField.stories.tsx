import { type ReactNode, useLayoutEffect, useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { CopyField } from './CopyField';

const TOKEN = 'ambt_pat_6V3QK7RZTW2MJXN4HF7PBDC5YAGQRM2KD';
const NOTICE = 'Буфер обмена недоступен. Скопируйте токен вручную — второй раз он не покажется.';

const tokenLabels = {
  label: 'Токен',
  copyLabel: 'Копировать',
  copiedLabel: 'Скопировано',
  copyAriaLabel: 'Копировать токен',
  copiedAriaLabel: 'Токен скопирован',
  clipboardErrorText: NOTICE,
};

const addressLabels = {
  label: 'Адрес MCP-сервера',
  copyLabel: 'Копировать',
  copiedLabel: 'Скопировано',
  copyAriaLabel: 'Копировать адрес',
  copiedAriaLabel: 'Адрес скопирован',
};

/**
 * Буфер недоступен (NF-13.17): на время стори `navigator.clipboard` отказывает,
 * как на странице без TLS. Подмена снимается при уходе со стори.
 */
const BrokenClipboard = ({ children }: { children: ReactNode }) => {
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
    setReady(true);
    return () => {
      if (original) {
        Object.defineProperty(navigator, 'clipboard', original);
      } else {
        Reflect.deleteProperty(navigator, 'clipboard');
      }
    };
  }, []);
  return ready ? children : null;
};

/** Окно «Токен выпущен» (NF-13.13): токен и адрес MCP-сервера, ширина окна 480. */
const Issued = ({ width = 480 }: { width?: number }) => (
  <div style={{ width, display: 'flex', flexDirection: 'column', gap: 16 }}>
    <CopyField {...tokenLabels} value={TOKEN} />
    <CopyField {...addressLabels} value="https://ambt.app/api/mcp" />
  </div>
);

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof CopyField> = {
  title: 'UI/CopyField',
  component: CopyField,
  parameters: { layout: 'centered' },
};

export default meta;

type Story = StoryObj<typeof CopyField>;

/** K-34: покой; нажатие — «Скопировано» с галочкой --ok на 2 секунды. */
export const TokenAndAddress: Story = { render: () => <Issued /> };

/**
 * K-34, NF-13.17: буфер недоступен — «Копировать» выделяет значение и ставит
 * в него фокус; у токена над полем строка потребителя, у адреса строки нет.
 */
export const ClipboardUnavailable: Story = {
  render: () => (
    <BrokenClipboard>
      <Issued />
    </BrokenClipboard>
  ),
};

/** K-34 · узко (NF-13.15, лист 375): значение переносится, кнопка остаётся рядом. */
export const Narrow: Story = { render: () => <Issued width={343} /> };
