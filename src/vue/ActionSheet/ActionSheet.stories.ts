import { ArchiveIcon, BoardIcon } from '@ambt-app/icons/vue';
import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import Separator from '../Separator';
import ActionSheet from './ActionSheet.vue';
import ActionSheetItem from './ActionSheetItem.vue';
import type { ActionSheetProps } from './model/types';

type ActionSheetArgs = ActionSheetProps;

const components = { ActionSheet, ActionSheetItem, Separator, ArchiveIcon, BoardIcon };

/** Ширина телефона: лист снизу занимает экран целиком, иначе его не прочитать. */
const phone = (inner: string) =>
  `<div style="width: 375px; padding-top: 80px; background: var(--bg)">${inner}</div>`;

const meta = {
  title: 'UI/ActionSheet',
  component: ActionSheet,
  parameters: { layout: 'centered' },
  args: { title: 'DEV-14 · Починить импорт CSV' },
  render: (args) => ({
    components,
    setup: () => ({ args }),
    template: phone(`
      <ActionSheet v-bind="args">
        <ActionSheetItem><template #icon><BoardIcon /></template>Перенести в колонку</ActionSheetItem>
        <ActionSheetItem><template #icon><BoardIcon /></template>Перенести в колонку</ActionSheetItem>
        <ActionSheetItem><template #icon><BoardIcon /></template>Перенести в колонку</ActionSheetItem>
        <Separator />
        <ActionSheetItem tone="danger"><template #icon><ArchiveIcon /></template>В архив</ActionSheetItem>
      </ActionSheet>
    `),
  }),
} satisfies Meta<ActionSheetArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Меню «…» над задачей: перенос по колонкам, дальше — архив. */
export const Default: Story = {};

export const WithoutTitle: Story = {
  args: { title: undefined },
  render: (args) => ({
    components,
    setup: () => ({ args }),
    template: phone(`
      <ActionSheet v-bind="args">
        <ActionSheetItem><template #icon><BoardIcon /></template>Перенести в колонку</ActionSheetItem>
        <Separator />
        <ActionSheetItem tone="danger"><template #icon><ArchiveIcon /></template>В архив</ActionSheetItem>
      </ActionSheet>
    `),
  }),
};

/** Нет прав на архив — пункт выключен, но остаётся на месте. */
export const Disabled: Story = {
  render: (args) => ({
    components,
    setup: () => ({ args }),
    template: phone(`
      <ActionSheet v-bind="args">
        <ActionSheetItem><template #icon><BoardIcon /></template>Перенести в колонку</ActionSheetItem>
        <Separator />
        <ActionSheetItem tone="danger" disabled><template #icon><ArchiveIcon /></template>В архив</ActionSheetItem>
      </ActionSheet>
    `),
  }),
};

/** Список выбора в листе — ось `selected`, как у `PopupItem` (K-07, K-17). */
export const Selection: Story = {
  args: { title: 'Исполнитель' },
  render: (args) => ({
    components,
    setup: () => ({ args }),
    template: phone(`
      <ActionSheet v-bind="args">
        <ActionSheetItem :selected="true">Т. Алиев</ActionSheetItem>
        <ActionSheetItem :selected="false">К. Кузнецова</ActionSheetItem>
        <ActionSheetItem :selected="false">Не назначен</ActionSheetItem>
      </ActionSheet>
    `),
  }),
};
