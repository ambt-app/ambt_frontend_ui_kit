import { ArchiveIcon, BoardIcon } from '@ambt-app/icons/react';
import type { ReactNode } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Separator } from '../Separator';
import { ActionSheet } from './ActionSheet';
import { ActionSheetItem } from './ActionSheetItem';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof ActionSheet> = {
  title: 'UI/ActionSheet',
  component: ActionSheet,
  parameters: { layout: 'centered' },
};

export default meta;

type Story = StoryObj<typeof ActionSheet>;

/** Ширина телефона: лист снизу занимает экран целиком, иначе его не прочитать. */
const Phone = ({ children }: { children: ReactNode }) => (
  <div style={{ width: 375, paddingTop: 80, background: 'var(--bg)' }}>{children}</div>
);

/** Меню «…» над задачей: перенос по колонкам, дальше — архив. */
export const Default: Story = {
  render: () => (
    <Phone>
      <ActionSheet title="DEV-14 · Починить импорт CSV">
        <ActionSheetItem icon={<BoardIcon />}>Перенести в колонку</ActionSheetItem>
        <ActionSheetItem icon={<BoardIcon />}>Перенести в колонку</ActionSheetItem>
        <ActionSheetItem icon={<BoardIcon />}>Перенести в колонку</ActionSheetItem>
        <Separator />
        <ActionSheetItem tone="danger" icon={<ArchiveIcon />}>
          В архив
        </ActionSheetItem>
      </ActionSheet>
    </Phone>
  ),
};

export const WithoutTitle: Story = {
  render: () => (
    <Phone>
      <ActionSheet>
        <ActionSheetItem icon={<BoardIcon />}>Перенести в колонку</ActionSheetItem>
        <Separator />
        <ActionSheetItem tone="danger" icon={<ArchiveIcon />}>
          В архив
        </ActionSheetItem>
      </ActionSheet>
    </Phone>
  ),
};

/** Нет прав на архив — пункт выключен, но остаётся на месте. */
export const Disabled: Story = {
  render: () => (
    <Phone>
      <ActionSheet title="DEV-14 · Починить импорт CSV">
        <ActionSheetItem icon={<BoardIcon />}>Перенести в колонку</ActionSheetItem>
        <Separator />
        <ActionSheetItem tone="danger" icon={<ArchiveIcon />} disabled>
          В архив
        </ActionSheetItem>
      </ActionSheet>
    </Phone>
  ),
};

/** Список выбора в листе — ось `selected`, как у `PopupItem` (K-07, K-17). */
export const Selection: Story = {
  render: () => (
    <Phone>
      <ActionSheet title="Исполнитель">
        <ActionSheetItem selected>Т. Алиев</ActionSheetItem>
        <ActionSheetItem selected={false}>К. Кузнецова</ActionSheetItem>
        <ActionSheetItem selected={false}>Не назначен</ActionSheetItem>
      </ActionSheet>
    </Phone>
  ),
};
