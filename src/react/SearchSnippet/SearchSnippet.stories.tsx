import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { TaskChip } from '../TaskChip';
import { SearchSnippet } from './SearchSnippet';

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof SearchSnippet> = {
  title: 'UI/SearchSnippet',
  component: SearchSnippet,
  parameters: { layout: 'padded' },
  args: {
    segments: [
      { text: 'Согласовал ' },
      { text: 'релиз', hit: true },
      { text: '-ноты с продуктом, анонс завтра.' },
    ],
  },
  decorators: [
    (Story) => (
      <div style={{ width: 408, color: 'var(--ink)' }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof SearchSnippet>;

export const Default: Story = {};

/** Чип задачи внутри строки — узел потребителя (CH-12.2.1: «Итоги релиза — в DEV-41»). */
export const WithChip: Story = {
  args: {
    segments: [
      { text: 'Я. Окно — завтра с 10:00. Итоги ' },
      { text: 'релиза', hit: true },
      { text: ' — в ' },
      {
        node: (
          <TaskChip
            href="#DEV-41"
            taskKey="DEV-41"
            title="Сборка 1.6-rc2"
            type="task"
            status="В работе"
            statusTone="progress"
          />
        ),
      },
    ],
  },
};

/** Упоминание: `@К. Кузнецова` подсвечено как совпадение запроса «Упоминает меня» (CH-12.3.3). */
export const Mention: Story = {
  args: {
    segments: [
      { text: 'Нашла регрессию в форме входа на Safari — завела DEV-48. ' },
      { text: '@К. Кузнецова', hit: true },
      { text: ', посмотрите?' },
    ],
  },
};

/** Подпись вложения «во вложении: релиз-ноты-1.6.png»: 12.5, подсвечена часть имени. */
export const AttachmentName: Story = {
  args: {
    size: 'sm',
    segments: [{ text: 'релиз', hit: true }, { text: '-ноты-1.6.png' }],
  },
};

/** Длинное слово не растягивает строку: перенос где угодно. */
export const LongWord: Story = {
  args: {
    segments: [
      { text: 'https://ambt.app/chat/c/very-long-channel/m/' },
      { text: 'release', hit: true },
      { text: '-notes-of-the-first-quarter-of-the-year-two-thousand-twenty-six-final-v2' },
    ],
  },
};

/** Строка выдачи собрана ремоутом: адрес, автор и время — его, фрагмент — кит (CH-12.2.1). */
export const ResultRow: Story = {
  render: () => (
    <a
      href="#row"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
        padding: '10px 16px',
        borderTop: 'var(--bw) solid var(--line)',
        color: 'var(--ink)',
        textDecoration: 'none',
      }}
    >
      <span style={{ fontSize: 12, color: 'var(--sub)' }}>
        <b style={{ color: 'var(--ink)' }}>#Релиз 1.6 · Разработка</b> · К. Кузнецова{' '}
        <span style={{ fontFamily: 'var(--fm)', fontSize: 11 }}>10:02</span>
      </span>
      <SearchSnippet
        segments={[
          { text: 'Ноты к ' },
          { text: 'релизу', hit: true },
          { text: ' 1.6 — во вложении.' },
        ]}
      />
      <span style={{ fontSize: 12.5, color: 'var(--sub)' }}>
        во вложении:{' '}
        <SearchSnippet
          size="sm"
          style={{ color: 'var(--ink)' }}
          segments={[{ text: 'релиз', hit: true }, { text: '-ноты-1.6.png' }]}
        />
      </span>
    </a>
  ),
};
