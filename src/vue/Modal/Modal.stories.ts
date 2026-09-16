import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import { ref } from 'vue';
import Button from '../Button';
import Input from '../Input';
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
 * Гард несохранённых изменений (прототип :1213–1226): ссылка-действие слева в
 * подвале — слот `actions-start`, «Вернуться» и «Сохранить» справа. Текст — слотом
 * `description`: 13.5/1.5 в 10px от заголовка (:1217). Крестик остаётся, как у
 * любой модалки кита (ADR-028): он, Esc и затемнение значат «Вернуться» — и
 * `close-label` говорит это скринридеру, в шапке оставаясь невидимым.
 */
export const UnsavedChanges: Story = {
  args: {
    ...Default.args,
    title: 'Сохранить изменения?',
    closeLabel: 'Вернуться к задаче',
  },
  render: (args) => ({
    components: { Modal, Button },
    setup: () => ({ args }),
    template: `
      <Modal v-bind="args">
        <template #description>В задаче DEV-14 изменено: название, описание. Если закрыть без сохранения, правки пропадут.</template>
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

/** Ступень 480 — «Новая задача» (прототип :1230); справа от заголовка — ключ будущей задачи. */
export const Medium: Story = {
  args: { ...Default.args, size: 'medium', title: 'Новая задача', initialFocus: 'first-field' },
  render: (args) => ({
    components: { Modal, Button, Input },
    setup: () => ({ args }),
    template: `
      <Modal v-bind="args">
        <template #meta>DEV-24</template>
        <Input label="Название" placeholder="Что нужно сделать" />
        <template #actions>
          <Button variant="secondary">Отмена</Button>
          <Button variant="primary">Создать</Button>
        </template>
      </Modal>
    `,
  }),
};

/** Счётчик на лимите — мета тоном `warning` (прототип :1853). */
export const MetaWarning: Story = {
  args: { ...Default.args, size: 'wide', title: 'Колонки доски', metaTone: 'warning' },
  render: (args) => ({
    components: { Modal },
    setup: () => ({ args }),
    template: `
      <Modal v-bind="args">
        <template #meta>20 из 20</template>
        <p>Достигнут предел в 20 колонок на доску.</p>
      </Modal>
    `,
  }),
};

/**
 * Подтверждение на отправке (прототип B6 :1758–1760): заголовок `.8` (описание
 * не гаснет — ADR-034), «Закрыть» погашен, Esc и затемнение не закрывают. Кнопки подвала гасит
 * потребитель — кит их не знает.
 */
export const Busy: Story = {
  args: { ...Default.args, title: 'Архивировать доску?', busy: true },
  render: (args) => ({
    components: { Modal, Button },
    setup: () => ({ args }),
    template: `
      <Modal v-bind="args">
        <template #description>Доска «Разработка» и все её 9 задач переедут в архив.</template>
        <template #actions>
          <Button variant="secondary" disabled>Отмена</Button>
          <Button variant="primary" loading>В архив</Button>
        </template>
      </Modal>
    `,
  }),
};

/**
 * Подпись у крестика — «Закрыть ×» кадра A2 (:1677). Умолчания у неё в ките нет:
 * без `close-text` в шапке остаётся один знак (см. остальные стори), а текст даёт
 * потребитель — пропом или одноимённым слотом. Имя кнопки подпись не заменяет —
 * его по-прежнему даёт `closeLabel`, и подпись обязана в него входить
 * (WCAG 2.5.3).
 */
export const WithCloseText: Story = {
  args: { ...Default.args, title: 'Персональные доступы', closeLabel: 'Закрыть' },
  render: (args) => ({
    components: { Modal },
    setup: () => ({ args }),
    template: `
      <Modal v-bind="args">
        <template #close-text>Закрыть</template>
        <p>В шапке — подпись перед знаком, как в кадре A2.</p>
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

/**
 * Замена окна — «Колонки доски» → форма колонки и обратно (прототип :2385). У
 * обоих окон `replaced`: на узком канвасе вниз не уезжает один лист, пока
 * въезжает другой. Форма возвращает фокус на кнопку строки (`return-focus`), а
 * имя колонки обнуляется только после выезда (`@exited`) — на выезде в
 * заголовке не мелькает «Переименовать «»».
 */
export const Replacement: Story = {
  args: { ...Default.args, open: false },
  render: (args) => ({
    components: { Modal, Button, Input },
    setup: () => {
      const screen = ref<'none' | 'list' | 'rename'>('none');
      const column = ref<string | null>(null);
      const renameRef = ref<HTMLButtonElement | null>(null);
      const openRename = (): void => {
        column.value = 'Ревью';
        screen.value = 'rename';
      };
      return { args, screen, column, renameRef, openRename };
    },
    template: `
      <Button variant="primary" @click="screen = 'list'">Колонки доски</Button>
      <Modal
        v-bind="args"
        size="wide"
        title="Колонки доски"
        :open="screen === 'list'"
        :replaced="screen === 'rename'"
        @close="screen = 'none'"
      >
        <template #meta>4 из 20</template>
        <button ref="renameRef" type="button" @click="openRename">Переименовать «Ревью»</button>
        <template #actions>
          <Button variant="primary" @click="screen = 'none'">Готово</Button>
        </template>
      </Modal>
      <Modal
        v-bind="args"
        :title="'Переименовать «' + (column ?? '') + '»'"
        :open="screen === 'rename'"
        :replaced="screen === 'list'"
        initial-focus="first-field"
        :return-focus="renameRef"
        @close="screen = 'list'"
        @exited="column = null"
      >
        <Input aria-label="Название" :model-value="column ?? ''" />
        <template #actions>
          <Button variant="secondary" @click="screen = 'list'">Отмена</Button>
          <Button variant="primary" @click="screen = 'list'">Сохранить</Button>
        </template>
      </Modal>
    `,
  }),
};
