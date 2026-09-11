import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import { ref } from 'vue';
import Button from '../Button';
import InlineEdit from '../InlineEdit';
import KeyChip from '../KeyChip';
import Text from '../Text';
import Drawer from './Drawer.vue';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Drawer> = {
  title: 'UI/Drawer',
  component: Drawer,
  parameters: {
    // Шторка сама себе раскладка: слой `fixed` от правого края и до `--ovL`.
    layout: 'fullscreen',
  },
  args: {
    open: true,
    title: 'Ambt Dev',
    closeLabel: 'Закрыть',
  },
};

export default meta;

type Story = StoryObj<typeof Drawer>;

/** Шторка организации: заголовок и метастрока. */
export const Organization: Story = {
  args: { subtitle: 'Организация · 12 человек · 3 отдела' },
  render: (args) => ({
    components: { Drawer },
    setup: () => ({ args }),
    template: `
      <Drawer v-bind="args">
        <p v-for="index in 30" :key="index" style="margin: 0 0 12px">
          Строка состава {{ index }}
        </p>
      </Drawer>
    `,
  }),
};

/**
 * Ряд над заголовком (прототип :1085–1092) и левая группа подвала (:1134–1135).
 * Краска и отступ 8 слева у пометки «не сохранено» — раскладка потребителя.
 */
const taskSlots = `
  <template #overline>
    <KeyChip variant="plain" :size="12.5">DEV-14</KeyChip>
    <Button variant="link" tone="muted" aria-label="Скопировать ссылку на задачу">⧉</Button>
    <Button size="small" variant="secondary">В работе</Button>
  </template>
  <template #actions-start>
    <Button variant="link" tone="muted">→ В архив</Button>
    <Text as="span" variant="mono-caps" role="status" style="margin-left: 8px; color: var(--warn)">
      не сохранено
    </Text>
  </template>
  <template #actions>
    <Button variant="secondary">Отмена</Button>
    <Button>Сохранить</Button>
  </template>
`;

/**
 * Карточка задачи (прототип :1082–1139): над заголовком ряд — ключ, ⧉, статус и
 * «Закрыть ✕» у правого края; заголовок под рядом на всю ширину. Подвал кит
 * собирает сам: «→ В архив» и «не сохранено» — слот `actions-start`, «Отмена» и
 * «Сохранить» — `actions`. Подвал прибит к низу: прокручивается только тело.
 */
export const TaskCard: Story = {
  args: { title: 'Починить импорт CSV с BOM' },
  render: (args) => ({
    components: { Drawer, Button, KeyChip, Text },
    setup: () => ({ args }),
    template: `
      <Drawer v-bind="args">
        ${taskSlots}
        <p v-for="index in 24" :key="index" style="margin: 0 0 12px">Событие {{ index }}</p>
      </Drawer>
    `,
  }),
};

/**
 * Правка на месте: `InlineEdit` названия лежит в слоте `heading`, описания — в
 * теле. Заголовок с полем — `div` с ролью heading уровня 2: у `h2` модель
 * содержимого только фразовая. Шторка называется строкой `title` — сохранённым
 * названием, — и имя не меняется, пока в поле набирают текст.
 *
 * Коробка названия гасит свои поле и рамку со всех сторон (`-4px -8px`, прототип
 * :1096, :1099), поэтому от текста до тела 16 — и в покое, и в правке. Нижние
 * поля описания — 18 в покое, 6 + подсказка + 18 в правке (:1102–:1106) —
 * раскладка потребителя.
 */
export const TaskCardEditing: Story = {
  args: { title: 'Починить импорт CSV с BOM' },
  render: (args) => ({
    components: { Drawer, Button, InlineEdit, KeyChip, Text },
    setup: () => ({
      args,
      title: ref('Починить импорт CSV с BOM'),
      editingTitle: ref(false),
      description: ref(
        'При импорте CSV с BOM-маркером первая колонка получает «кривое» имя, и маппинг полей слетает.',
      ),
      editingDescription: ref(false),
    }),
    template: `
      <Drawer v-bind="args">
        <template #heading>
          <InlineEdit
            v-model="title"
            v-model:editing="editingTitle"
            placeholder="Название задачи"
            field-label="Название задачи"
            edit-label="Нажмите, чтобы изменить название"
            required
          />
        </template>
        ${taskSlots}
        <InlineEdit
          v-model="description"
          v-model:editing="editingDescription"
          variant="body"
          multiline
          placeholder="Контекст, ссылки, критерии готовности"
          field-label="Описание задачи"
          empty-text="Описание не заполнено"
          hint="⌘↵ сохранить · Esc отменить"
          edit-label="Нажмите, чтобы изменить описание"
          style="margin-bottom: 18px"
        />
      </Drawer>
    `,
  }),
};
