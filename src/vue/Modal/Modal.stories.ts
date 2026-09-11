import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import { ref } from 'vue';
import Button from '../Button';
import Modal from './Modal.vue';

/** Текст ровно затем, чтобы содержимое не помещалось и лист было чем прокручивать. */
const LONG_TEXT = [
  'Персональный доступ выдаётся человеку, а не должности: он не наследуется отделом и не переходит вместе с переводом.',
  'Пока доступ действует, человек видит доску целиком — задачи всех участников, ленту изменений и вложения.',
  'Отозвать доступ можно в любой момент. Задачи, которые человек успел создать, остаются на доске и переходят к владельцу продукта.',
  'Срок действия задаётся датой. За сутки до конца человек получит уведомление, продлить доступ может только администратор организации.',
  'Доступ к архиву выдаётся отдельно: закрытые задачи и удалённые колонки в него не входят.',
  'История доступов хранится год. В ней видно, кто выдал, кто отозвал и по какой причине — записи не удаляются.',
  'Если человек покидает организацию, все его персональные доступы снимаются в тот же момент, включая выданные в других продуктах.',
  'Гостевые доступы работают иначе: гость видит только те задачи, в которых он назван исполнителем или наблюдателем.',
  'Ограничение по адресу почты действует на приглашения, но не на уже выданные доступы — их придётся отозвать вручную.',
  'Массовая выдача доступов доступна из вкладки отделов: там же видно, у кого доступ уже есть, чтобы не выдавать его дважды.',
];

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

/**
 * Гард несохранённых изменений (прототип :1183–1193): ссылка-действие слева в
 * подвале — слот `actions-start`, «Вернуться» и «Сохранить» справа. Крестик
 * остаётся, как у любой модалки кита (ADR-028): он, Esc и затемнение значат
 * «Вернуться», поэтому и подпись у него однозначная.
 */
export const UnsavedChanges: Story = {
  args: { ...Default.args, title: 'Сохранить изменения?', closeLabel: 'Вернуться к задаче' },
  render: (args) => ({
    components: { Modal, Button },
    setup: () => ({ args }),
    template: `
      <Modal v-bind="args">
        <p>В задаче DEV-14 изменено: название, описание. Если закрыть без сохранения, правки пропадут.</p>
        <template #actions-start>
          <Button variant="link" tone="danger">Закрыть без сохранения</Button>
        </template>
        <template #actions>
          <Button variant="secondary">Вернуться</Button>
          <Button variant="primary">Сохранить</Button>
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
 * Живой прогон: модалка закрыта, открывается кнопкой, внутри — текст, который
 * не помещается. Нужна для листа снизу: на узком канвасе видно, как заголовок
 * уезжает вместе с содержимым, как ручка раскрывает лист до потолка и как он
 * закрывается протяжкой вниз. Остальные стори открыты с рендера и жест на них
 * не прогнать — закрыв лист, его нечем открыть обратно.
 */
export const LongContent: Story = {
  args: { ...Default.args, open: false, title: 'Персональные доступы' },
  render: (args) => ({
    components: { Modal, Button },
    setup: () => {
      const open = ref(false);
      return { args, open, paragraphs: LONG_TEXT };
    },
    template: `
      <Button variant="primary" @click="open = true">Открыть</Button>
      <Modal v-bind="args" :open="open" @close="open = false">
        <p v-for="text in paragraphs" :key="text">{{ text }}</p>
        <template #actions>
          <Button variant="secondary" @click="open = false">Отмена</Button>
          <Button variant="primary" @click="open = false">Сохранить</Button>
        </template>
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
