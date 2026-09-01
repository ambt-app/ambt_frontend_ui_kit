import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import Button from '../Button';
import Modal from './Modal.vue';

const meta = {
  title: 'UI/Modal',
  component: Modal,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof Modal>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Диалог открыт с самого рендера: `showModal()` кладёт его в верхний слой, и
 * канвас сторибука остаётся под затемнением — это и есть проверяемое состояние.
 */
export const Default: Story = {
  args: { open: true, title: 'Исключить участника?', closeLabel: 'Закрыть' },
  render: (args) => ({
    components: { Modal },
    setup: () => ({ args }),
    template: `
      <Modal v-bind="args">
        <p>Он потеряет доступ к данным организации. Вернуть его можно только новым приглашением.</p>
      </Modal>
    `,
  }),
};

export const WithActions: Story = {
  args: { ...Default.args },
  render: (args) => ({
    components: { Modal, Button },
    setup: () => ({ args }),
    template: `
      <Modal v-bind="args">
        <p>Он потеряет доступ к данным организации.</p>
        <template #actions>
          <Button variant="secondary">Отмена</Button>
          <Button variant="primary">Исключить</Button>
        </template>
      </Modal>
    `,
  }),
};

export const Wide: Story = {
  args: { ...Default.args, size: 'wide', title: 'Персональные доступы' },
  render: (args) => ({
    components: { Modal },
    setup: () => ({ args }),
    template: `
      <Modal v-bind="args">
        <p>Широкая панель — для форм с таблицей внутри.</p>
      </Modal>
    `,
  }),
};

/**
 * Лист снизу — это та же модалка на узком экране: раскладку переключает
 * медиазапрос, поэтому отдельной стори у него нет, достаточно сузить канвас.
 */
export const Narrow: Story = {
  args: { ...Default.args, size: 'narrow', title: 'Отозвать ссылку?' },
  render: (args) => ({
    components: { Modal },
    setup: () => ({ args }),
    template: `
      <Modal v-bind="args">
        <p>Ссылка перестанет работать сразу.</p>
      </Modal>
    `,
  }),
};
