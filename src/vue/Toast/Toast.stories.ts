import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import { h } from 'vue';
import { toast } from '../../core';
import type { ToastLabels, ToastProps } from './model/types';
import Toast from './Toast.vue';
import ToastProvider from './ToastProvider.vue';

const demoLabels: ToastLabels = {
  regionLabel: 'Уведомления',
  defaultTitle: 'Уведомление',
  close: 'Закрыть',
  expand: 'Ещё',
  collapse: 'Скрыть',
};

type ToastArgs = ToastProps;

const meta = {
  title: 'UI/Toast',
  component: Toast,
  parameters: {
    layout: 'centered',
  },
  args: {
    type: 'success',
    title: 'Заголовок',
    description: 'Текст уведомления с описанием события.',
    closeLabel: demoLabels.close,
    expandLabel: demoLabels.expand,
    collapseLabel: demoLabels.collapse,
  },
  argTypes: {
    type: {
      control: 'inline-radio',
      options: ['success', 'error', 'warning', 'info'],
    },
  },
  render: (args) => ({
    components: { Toast },
    setup: () => ({ args }),
    template: `<Toast v-bind="args" />`,
  }),
} satisfies Meta<ToastArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Success: Story = {
  args: { type: 'success', title: 'Заголовок' },
};

export const ErrorStatus: Story = {
  name: 'Error',
  args: { type: 'error', title: 'Ошибка' },
};

export const Warning: Story = {
  args: { type: 'warning', title: 'Внимание' },
};

export const Info: Story = {
  args: { type: 'info', title: 'Информация' },
};

export const DefaultTitle: Story = {
  args: {
    type: 'info',
    title: 'Уведомление',
    description: 'Вариант Has Title=false: подставляется дефолтный заголовок.',
  },
};

export const LongDescription: Story = {
  args: {
    type: 'info',
    title: 'Длинное описание',
    description:
      'Первая строка описания тоста. Вторая строка должна обрезаться clamp-ом, а ссылка «Ещё» появится, когда текст реально не помещается в две строки: продолжение текста для проверки раскрытия и паузы таймера при expand.',
    showExpandToggle: true,
    expanded: false,
  },
};

export const Expanded: Story = {
  args: {
    ...LongDescription.args,
    expanded: true,
    showExpandToggle: true,
  },
};

export const AllTypes: Story = {
  render: () => ({
    setup: () => () =>
      h(
        'ul',
        {
          style: {
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            margin: 0,
            padding: 0,
            listStyle: 'none',
          },
        },
        [
          h(Toast, {
            type: 'success',
            title: 'Успех',
            description: 'Операция выполнена.',
            closeLabel: demoLabels.close,
            expandLabel: demoLabels.expand,
            collapseLabel: demoLabels.collapse,
          }),
          h(Toast, {
            type: 'error',
            title: 'Ошибка',
            description: 'Что-то пошло не так.',
            closeLabel: demoLabels.close,
            expandLabel: demoLabels.expand,
            collapseLabel: demoLabels.collapse,
          }),
          h(Toast, {
            type: 'warning',
            title: 'Внимание',
            description: 'Проверьте введённые данные.',
            closeLabel: demoLabels.close,
            expandLabel: demoLabels.expand,
            collapseLabel: demoLabels.collapse,
          }),
          h(Toast, {
            type: 'info',
            title: 'Уведомление',
            description: 'Полезная информация.',
            closeLabel: demoLabels.close,
            expandLabel: demoLabels.expand,
            collapseLabel: demoLabels.collapse,
          }),
        ],
      ),
  }),
};

/** Интерактив: кнопки шлют те же события, что и `toast.show` из ремоута. */
export const Interactive: Story = {
  render: () => ({
    components: { ToastProvider },
    setup: () => ({
      labels: demoLabels,
      showSuccess: () => toast.show({ type: 'success', title: 'Готово' }),
      showError: () =>
        toast.show({
          type: 'error',
          title: 'Ошибка',
          description: 'Не удалось сохранить изменения.',
        }),
      showWarning: () =>
        toast.show({
          type: 'warning',
          title: 'Внимание',
          description: 'Сессия скоро истечёт.',
          key: 'session-warn',
        }),
      showInfoLong: () =>
        toast.show({
          type: 'info',
          description:
            'Длинный текст без заголовка. Нужен, чтобы проверить clamp на две строки и ссылку «Ещё» / «Скрыть» при раскрытии описания тоста в viewport.',
        }),
      clear: () => toast.clear(),
    }),
    template: `
      <div style="display: flex; flex-direction: column; gap: 12px; min-width: 360px">
        <ToastProvider :labels="labels" />
        <div style="display: flex; flex-wrap: wrap; gap: 8px">
          <button type="button" @click="showSuccess">Success</button>
          <button type="button" @click="showError">Error</button>
          <button type="button" @click="showWarning">Warning (key)</button>
          <button type="button" @click="showInfoLong">Info long</button>
          <button type="button" @click="clear">Clear</button>
        </div>
      </div>
    `,
  }),
};
