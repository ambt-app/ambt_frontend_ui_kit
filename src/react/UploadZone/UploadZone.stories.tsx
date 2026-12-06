import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { UploadDropArea } from './UploadDropArea';
import { UploadZone } from './UploadZone';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof UploadZone> = {
  title: 'UI/UploadZone',
  component: UploadZone,
  parameters: { layout: 'padded' },
  args: {
    text: 'Перетащите файлы сюда или',
    actionText: 'выберите',
    unavailableText: 'Добавить файл можно с компьютера',
    onFiles: () => undefined,
  },
  decorators: [
    (Story) => (
      <div style={{ width: 720, maxWidth: '100%' }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof UploadZone>;

/** K-21, WK-10.2: перетащите файлы или нажмите — откроется выбор. */
export const Default: Story = {};

/** WK-10.8: файл над зоной — рамка --accT, тон 12 % --accent. */
export const DragOver: Story = { args: { dragOver: true } };

/** WK-12.10: на 375 загрузки нет — строка с замком. */
export const Unavailable: Story = { args: { unavailable: true } };

/**
 * NF-30.7: зона броска во всю шторку (`UploadDropArea`) — рамка поверх содержимого,
 * пока над ним тащат файлы. Здесь «над областью» включено принудительно; бросьте
 * файл на область без `dragOver`, чтобы проверить счётчик входов.
 */
export const DropArea: StoryObj<typeof UploadDropArea> = {
  render: (args) => (
    <UploadDropArea {...args}>
      <div
        style={{
          height: 420,
          padding: 24,
          boxSizing: 'border-box',
          border: 'var(--bw) solid var(--line)',
          borderRadius: 'var(--rc)',
          background: 'var(--sfM)',
          color: 'var(--ink)',
          fontFamily: 'var(--fb)',
        }}
      >
        DEV-14 · Перенести авторизацию на новый шлюз
      </div>
    </UploadDropArea>
  ),
  args: {
    text: 'Отпустите, чтобы прикрепить к задаче',
    label: 'Прикрепить файлы к задаче DEV-14',
    dragOver: true,
    onFiles: () => undefined,
  },
};
