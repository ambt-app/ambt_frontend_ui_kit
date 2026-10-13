import { useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import all from '../fixtures/all.json';
import type { RichTextDocument, RichTextEditorProps } from './model/types';
import { RichTextEditor } from './RichTextEditor';

/**
 * Оформленный текст вики (K-29; ADR-067, решения 6 и 7) — подпуть `./editor`.
 * Документ — сводная фикстура схемы (`src/editor/fixtures/all.json`): все узлы
 * и метки белого списка. Колонка текста: 720 на 1440 (WikiDoc), 640 на 768,
 * 343 на 375. Панель K-23 и меню «/» K-24 — следующим шагом.
 */

const PEOPLE: Record<string, string> = {
  '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c11': 'Д. Соколова',
  '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c12': 'М. Орлов',
};

const SCHEMA_PNG = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="420"><rect width="960" height="420" fill="#e9e6df"/><g fill="none" stroke="#8a8579" stroke-width="3"><rect x="60" y="150" width="200" height="120" rx="10"/><rect x="380" y="150" width="200" height="120" rx="10"/><rect x="700" y="150" width="200" height="120" rx="10"/><path d="M260 210h120M580 210h120"/></g></svg>',
)}`;

const consumer: Pick<
  RichTextEditorProps,
  'resolvePerson' | 'resolveTask' | 'resolveImage' | 'labels'
> = {
  resolvePerson: (id) => (PEOPLE[id] ? { label: PEOPLE[id] } : null),
  resolveTask: (key) =>
    key === 'DEV-14'
      ? {
          href: '#DEV-14',
          title: 'Перевести шлюз на новый маршрут',
          status: 'В работе',
          statusTone: 'progress',
          type: 'task',
        }
      : null,
  resolveImage: () => ({ src: SCHEMA_PNG, name: 'схема-потоков-v2.png' }),
  labels: {
    formerPerson: 'Бывший участник',
    imageWidth: 'Ширина картинки',
    imageWidthFull: 'Во всю ширину',
    imageWidthSmall: 'Меньше',
    imageCaption: 'Подпись — необязательно',
    imageMissing: 'Картинка удалена',
    mentionList: 'Упомянуть',
    mentionEmpty: 'Никого не нашли. Человек появится здесь, когда впервые откроет вики',
    mentionLoading: 'Загружаем людей…',
    mentionError: 'Не удалось загрузить людей',
  },
};

interface PageProps {
  /** Колонка текста страницы. */
  width: 720 | 640 | 343;
  editable: boolean;
  content: RichTextDocument;
}

/** Страница вики: колонка текста и подсказка упоминаний по набранному. */
const Page = ({ width, editable, content }: PageProps) => {
  const [query, setQuery] = useState<string | null>(null);
  const options = Object.entries(PEOPLE)
    .filter(([, name]) => query !== null && name.toLowerCase().includes(query.toLowerCase()))
    .map(([value, label]) => ({
      value,
      label,
      hint: `${label.slice(3).toLowerCase()}@taiga.team`,
    }));
  return (
    <div style={{ width, maxWidth: '100%' }}>
      <RichTextEditor
        content={content}
        label="Текст страницы"
        editable={editable}
        onMentionQuery={setQuery}
        mentionOptions={options}
        onOpenImage={() => undefined}
        {...consumer}
      />
    </div>
  );
};

const meta = {
  title: 'Editor/RichTextEditor',
  component: Page,
  args: { width: 720, editable: false, content: all as RichTextDocument },
  argTypes: {
    width: { control: 'inline-radio', options: [720, 640, 343] },
  },
} satisfies Meta<typeof Page>;

export default meta;
type Story = StoryObj<typeof meta>;

/** K-29, WK-07: чтение на 1440. */
export const Reading: Story = {};

/** Правка на 1440: упоминание по «@», чипы задач по ключу, картинка — выбор ширины и подпись. */
export const Editing: Story = { args: { editable: true } };

/** 768: колонка 640. */
export const Tablet: Story = { args: { width: 640, editable: true } };

/** 375: таблица и код прокручиваются вбок, «Меньше» — во всю ширину. */
export const Narrow: Story = { args: { width: 343 } };

/** Документ вне схемы: сбой без правки (`enableContentCheck`). */
export const OutsideSchema: Story = {
  render: () => (
    <div style={{ width: 720 }}>
      <RichTextEditor
        content={{
          type: 'doc',
          content: [{ type: 'callout', content: [{ type: 'text', text: '?' }] }],
        }}
        label="Текст страницы"
        errorTitle="Документ не открылся"
        errorText="В нём есть блоки, которые эта версия не показывает. Ничего не изменено."
      />
    </div>
  ),
};
