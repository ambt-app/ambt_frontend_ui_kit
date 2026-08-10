import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { toast } from '../../core';
import type { ToastLabels } from './model/types';
import { Toast } from './Toast';
import { ToastProvider } from './ToastProvider';

const demoLabels: ToastLabels = {
  regionLabel: 'Уведомления',
  defaultTitle: 'Уведомление',
  close: 'Закрыть',
  expand: 'Ещё',
  collapse: 'Скрыть',
};

const meta: Meta<typeof Toast> = {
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
};

export default meta;

type Story = StoryObj<typeof Toast>;

const Stack = ({ children }: { children: React.ReactNode }) => (
  <ul
    style={{
      display: 'flex',
      flexDirection: 'column',
      gap: 12,
      margin: 0,
      padding: 0,
      listStyle: 'none',
    }}
  >
    {children}
  </ul>
);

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
  render: () => (
    <Stack>
      <Toast
        type="success"
        title="Успех"
        description="Операция выполнена."
        closeLabel={demoLabels.close}
        expandLabel={demoLabels.expand}
        collapseLabel={demoLabels.collapse}
      />
      <Toast
        type="error"
        title="Ошибка"
        description="Что-то пошло не так."
        closeLabel={demoLabels.close}
        expandLabel={demoLabels.expand}
        collapseLabel={demoLabels.collapse}
      />
      <Toast
        type="warning"
        title="Внимание"
        description="Проверьте введённые данные."
        closeLabel={demoLabels.close}
        expandLabel={demoLabels.expand}
        collapseLabel={demoLabels.collapse}
      />
      <Toast
        type="info"
        title="Уведомление"
        description="Полезная информация."
        closeLabel={demoLabels.close}
        expandLabel={demoLabels.expand}
        collapseLabel={demoLabels.collapse}
      />
    </Stack>
  ),
};

/** Интерактив: кнопки шлют те же события, что и `toast.show` из ремоута. */
export const Interactive: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 360 }}>
      <ToastProvider labels={demoLabels} />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button type="button" onClick={() => toast.show({ type: 'success', title: 'Готово' })}>
          Success
        </button>
        <button
          type="button"
          onClick={() =>
            toast.show({
              type: 'error',
              title: 'Ошибка',
              description: 'Не удалось сохранить изменения.',
            })
          }
        >
          Error
        </button>
        <button
          type="button"
          onClick={() =>
            toast.show({
              type: 'warning',
              title: 'Внимание',
              description: 'Сессия скоро истечёт.',
              key: 'session-warn',
            })
          }
        >
          Warning (key)
        </button>
        <button
          type="button"
          onClick={() =>
            toast.show({
              type: 'info',
              description:
                'Длинный текст без заголовка. Нужен, чтобы проверить clamp на две строки и ссылку «Ещё» / «Скрыть» при раскрытии описания тоста в viewport.',
            })
          }
        >
          Info long
        </button>
        <button type="button" onClick={() => toast.clear()}>
          Clear
        </button>
      </div>
    </div>
  ),
};
