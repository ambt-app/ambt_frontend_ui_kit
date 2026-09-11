import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import Button from '../Button';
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
 * Правка названия: поле лежит в слоте `heading`, внутри того же h2. Шторка при
 * этом называется строкой `title` — имя не меняется, пока в поле набирают текст.
 *
 * Стиль поля — прототип :1096, кроме нижнего поля. `margin: -4px -8px` со всех
 * сторон забирает поля 3/7 и рамку 1, и текст стоит там же, где строка `title`.
 * От рамки поля до тела выходит 16 − 4 = 12, как `margin-bottom:12px` у :1096:
 * 16 от текста до тела даёт кит. Поставишь снизу 12, как в прототипе, — зазор
 * станет 28; поставишь 0 — 16.
 */
export const TaskCardTitleField: Story = {
  args: { title: 'Починить импорт CSV с BOM' },
  render: (args) => ({
    components: { Drawer, Button, KeyChip, Text },
    setup: () => ({ args }),
    template: `
      <Drawer v-bind="args">
        <template #heading>
          <input
            aria-label="Название задачи"
            value="Починить импорт CSV с BOM"
            style="display: block; box-sizing: border-box; width: calc(100% + 16px); margin: -4px -8px; padding: 3px 7px; border: var(--bw) solid var(--accT); border-radius: var(--ri); outline: none; background: var(--s2); box-shadow: var(--shI); color: inherit; font: inherit; text-transform: inherit"
          />
        </template>
        ${taskSlots}
        <p style="margin: 0">
          При импорте CSV с BOM-маркером первая колонка получает «кривое» имя, и маппинг полей
          слетает.
        </p>
      </Drawer>
    `,
  }),
};
