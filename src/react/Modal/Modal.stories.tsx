import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Button } from '../Button';
import { Modal } from './Modal';

const meta = {
  title: 'UI/Modal',
  component: Modal,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof Modal>;

export default meta;

type Story = StoryObj<typeof meta>;

const noop = (): void => {};

/**
 * Диалог открыт с самого рендера: `showModal()` кладёт его в верхний слой, и
 * канвас сторибука остаётся под затемнением — это и есть проверяемое состояние.
 */
export const Default: Story = {
  args: {
    open: true,
    title: 'Исключить участника?',
    closeLabel: 'Закрыть',
    onClose: noop,
    children: <p>Он потеряет доступ к данным организации.</p>,
  },
};

export const WithActions: Story = {
  args: {
    ...Default.args,
    actions: (
      <>
        <Button variant="secondary">Отмена</Button>
        <Button variant="primary">Исключить</Button>
      </>
    ),
  },
};

export const Wide: Story = {
  args: {
    ...Default.args,
    size: 'wide',
    title: 'Персональные доступы',
    children: <p>Широкая панель — для форм с таблицей внутри.</p>,
  },
};

/**
 * Лист снизу — это та же модалка на узком экране: раскладку переключает
 * медиазапрос, поэтому отдельной стори у него нет, достаточно сузить канвас.
 */
export const Narrow: Story = {
  args: {
    ...Default.args,
    size: 'narrow',
    title: 'Отозвать ссылку?',
    children: <p>Ссылка перестанет работать сразу.</p>,
  },
};
