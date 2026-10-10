import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import { onBeforeUnmount } from 'vue';
import CopyField from './CopyField.vue';
import type { CopyFieldProps } from './model/types';

const TOKEN = 'ambt_pat_6V3QK7RZTW2MJXN4HF7PBDC5YAGQRM2KD';
const NOTICE = 'Буфер обмена недоступен. Скопируйте токен вручную — второй раз он не покажется.';

const token = {
  label: 'Токен',
  copyLabel: 'Копировать',
  copiedLabel: 'Скопировано',
  copyAriaLabel: 'Копировать токен',
  copiedAriaLabel: 'Токен скопирован',
  clipboardErrorText: NOTICE,
  value: TOKEN,
};

const address = {
  label: 'Адрес MCP-сервера',
  copyLabel: 'Копировать',
  copiedLabel: 'Скопировано',
  copyAriaLabel: 'Копировать адрес',
  copiedAriaLabel: 'Адрес скопирован',
  value: 'https://ambt.app/api/mcp',
};

/**
 * Окно «Токен выпущен» (NF-13.13): токен и адрес MCP-сервера. `broken` — буфер
 * недоступен на время стори, как на странице без TLS (NF-13.17).
 */
const issued = (width: number, broken = false) => ({
  components: { CopyField },
  setup: () => {
    if (broken) {
      const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
      onBeforeUnmount(() => {
        if (original) {
          Object.defineProperty(navigator, 'clipboard', original);
        } else {
          Reflect.deleteProperty(navigator, 'clipboard');
        }
      });
    }
    return { token, address, width };
  },
  template: `
    <div :style="{ width: width + 'px', display: 'flex', flexDirection: 'column', gap: '16px' }">
      <CopyField v-bind="token" />
      <CopyField v-bind="address" />
    </div>
  `,
});

const meta = {
  title: 'UI/CopyField',
  component: CopyField,
  parameters: { layout: 'centered' },
} satisfies Meta<CopyFieldProps>;

export default meta;

type Story = StoryObj<typeof meta>;

/** K-34: покой; нажатие — «Скопировано» с галочкой --ok на 2 секунды. */
export const TokenAndAddress: Story = { args: token, render: () => issued(480) };

/** K-34, NF-13.17: буфер недоступен — значение выделено и в фокусе. */
export const ClipboardUnavailable: Story = { args: token, render: () => issued(480, true) };

/** K-34 · узко (NF-13.15, лист 375): значение переносится, кнопка остаётся рядом. */
export const Narrow: Story = { args: token, render: () => issued(343) };
