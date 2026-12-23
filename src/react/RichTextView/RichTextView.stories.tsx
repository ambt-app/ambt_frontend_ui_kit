import { useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { type RichTextJSON, richTextFromPlainText } from '../../core/RichText';
import blocks from '../../editor/fixtures/tracker/projection/kit_blocks.json';
import checklist from './__tests__/checklist.json';
import type { RichTextViewProps } from './model/types';
import { RichTextView } from './RichTextView';

/**
 * Показ оформленного текста без редактора (K-55; ADR-078, решение 9):
 * описание задачи в покое, лента комментариев. Ширина колонки — шторка 760,
 * на 375 — 343. Документы — общие фикстуры трекера `src/editor/fixtures/tracker`.
 */

const PERSON = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c11';

const MESSAGE = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c44';

const IMAGE = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
const PICTURE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="420"><rect width="960" height="420" fill="#e9e6df"/><g fill="none" stroke="#8a8579" stroke-width="3"><rect x="60" y="150" width="200" height="120" rx="10"/><rect x="380" y="150" width="200" height="120" rx="10"/><path d="M260 210h120"/></g></svg>',
)}`;

const consumer: Pick<
  RichTextViewProps,
  | 'resolvePerson'
  | 'resolveTask'
  | 'resolvePage'
  | 'resolveMessage'
  | 'resolveImage'
  | 'onOpenImage'
  | 'labels'
> = {
  resolveImage: (id) => (id === IMAGE ? { src: PICTURE, name: 'вход-502.png' } : null),
  onOpenImage: () => undefined,
  resolvePerson: (id) => (id === PERSON ? { label: 'Д. Соколова', href: '#user' } : null),
  resolveTask: (key) =>
    key === 'DEV-31' || key === 'DEV-14'
      ? {
          href: `#${key}`,
          title: 'Отключить старый кластер',
          status: 'К выполнению',
          statusTone: 'todo',
          type: 'task',
        }
      : null,
  resolvePage: (number) =>
    number === '128' ? { href: '#wiki-128', title: 'Протокол встречи', space: 'Разработка' } : null,
  resolveMessage: (id) =>
    id === MESSAGE
      ? {
          href: '#chat-m',
          author: 'Т. Алиев',
          text: 'Беру на себя, выкачу к вечеру',
          note: '#Релиз 1.6',
        }
      : null,
  labels: {
    formerPerson: 'Бывший участник',
    codeBlock: 'Блок кода',
    emptyTaskItem: 'Пустой пункт',
    imageMissing: 'Картинка удалена',
    openImage: 'Открыть картинку',
  },
};

/** Флажки отмечаются: документ меняет потребитель, как после ответа сервера. */
const Live = (props: Omit<RichTextViewProps, 'content'> & { content: RichTextJSON }) => {
  const [content, setContent] = useState(props.content);
  const toggle = (index: number, checked: boolean) => {
    let at = 0;
    const walk = (node: RichTextJSON): RichTextJSON => {
      if (node.type === 'taskItem') {
        const next = at === index ? { ...node, attrs: { ...node.attrs, checked } } : node;
        at += 1;
        return next;
      }
      return node.content ? { ...node, content: node.content.map(walk) } : node;
    };
    setContent(walk(content));
  };
  return (
    <div style={{ width: 760, maxWidth: '100%' }}>
      <RichTextView {...consumer} {...props} content={content} onToggleTaskItem={toggle} />
    </div>
  );
};

const meta: Meta<typeof Live> = {
  title: 'UI/RichTextView',
  component: Live,
  args: { profile: 'tracker', content: blocks.doc as RichTextJSON },
  argTypes: {
    profile: { control: 'inline-radio', options: ['tracker', 'wiki'] },
    taskItems: { control: 'inline-radio', options: ['interactive', 'readOnly', 'disabled'] },
  },
};

export default meta;
type Story = StoryObj<typeof Live>;

/** TW-14.81: описание в покое — заголовки, чек-лист, цитата, код, таблица; флажки отмечаются. */
export const Description: Story = {};

/** Чек-листы в цитате и в пункте списка — индексы по обходу документа. */
export const Checklist: Story = { args: { content: checklist.doc as RichTextJSON } };

/** NF-07.47: чужой комментарий — флажки только для чтения. */
export const ReadOnlyChecklist: Story = {
  args: {
    content: checklist.doc as RichTextJSON,
    taskItems: 'readOnly',
    taskItemsNote: 'отмечает только автор',
  },
};

/** TW-14.85: задача в архиве — флажки неактивны. */
export const ArchivedChecklist: Story = {
  args: {
    content: checklist.doc as RichTextJSON,
    taskItems: 'disabled',
    taskItemsNote: 'задача в архиве',
  },
};

/** TW-14.88: старый текст без документа — «#», «*» и «- [ ]» знаками, ключ — чип. */
export const OldPlainText: Story = {
  args: {
    content: richTextFromPlainText(
      `# 1 — сначала логи *gateway*, потом DNS.\nСтенд поднят.\n\nПосле DEV-14 проверить редиректы; ISO-9001 — не ключ задачи, @[${PERSON}] в курсе.\n\n- [ ] перевыпустить сертификат — старый текст, это не чек-лист`,
    ),
  },
};

const figure = (attachmentId: string, caption: string, width: 'full' | 'small'): RichTextJSON => ({
  type: 'image',
  attrs: { attachmentId, width, caption },
});

/**
 * NF-30.10, NF-30.11 (ADR-090, решение 7): картинка в описании и в комментарии —
 * по списку файлов задачи, нажатие — просмотр K-30; файла нет — «Картинка
 * удалена» без запроса, подпись остаётся. Узкая ширина — 343.
 */
export const Images: Story = {
  args: {
    content: {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'После входа через старый шлюз — 502:' }],
        },
        figure(IMAGE, '502 после входа через старый шлюз', 'full'),
        figure(IMAGE, 'Меньше — половина колонки', 'small'),
        { type: 'paragraph', content: [{ type: 'text', text: 'Скриншот редиректа удалили:' }] },
        figure('9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6e', 'Редирект после входа', 'full'),
      ],
    },
  },
};

/**
 * AMBT-495, K2: чипы задачи (K-25), страницы и сообщения (K-63) в тексте —
 * цвет --ink и без подчёркивания, как вне текста: правило ссылок текста их не
 * красит --accT. Обычная ссылка рядом — для сравнения.
 */
export const Chips: Story = {
  args: {
    profile: 'chat',
    content: {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Обычная ' },
            {
              type: 'text',
              text: 'ссылка',
              marks: [{ type: 'link', attrs: { href: 'https://example.com' } }],
            },
            { type: 'text', text: ', задача ' },
            { type: 'taskRef', attrs: { key: 'DEV-31' } },
            { type: 'text', text: ', страница ' },
            { type: 'pageRef', attrs: { number: '128' } },
            { type: 'text', text: ', сообщение ' },
            { type: 'messageRef', attrs: { id: MESSAGE } },
          ],
        },
      ],
    },
  },
};

const DEPARTMENT = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c22';
const DELETED_DEPARTMENT = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c99';

const groupMentions: RichTextJSON = {
  type: 'doc',
  content: [
    {
      type: 'paragraph',
      content: [
        { type: 'channelMention' },
        { type: 'text', text: ', кто завтра дежурит? ' },
        { type: 'mention', attrs: { id: PERSON } },
        { type: 'text', text: ', ' },
        { type: 'departmentMention', attrs: { id: DEPARTMENT } },
        { type: 'text', text: ', проверьте миграции. Писали ' },
        { type: 'mention', attrs: { id: '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c55' } },
        { type: 'text', text: ' и ' },
        { type: 'departmentMention', attrs: { id: DELETED_DEPARTMENT } },
        { type: 'text', text: '.' },
      ],
    },
  ],
};

/**
 * AMBT-695 (K7a), CH-8.3: @канал, отдел и человек. Упоминание меня — заливка --accent, остальные —
 * тон 12 %; «@Бэкенд» нажимается (список участников), «@канал» и удалённый отдел — текст.
 */
export const GroupMentions: Story = {
  args: {
    profile: 'chat',
    content: groupMentions,
    resolvePerson: (id) =>
      id === PERSON
        ? { label: 'К. Кузнецова', self: true }
        : (consumer.resolvePerson?.(id) ?? null),
    resolveDepartment: (id) =>
      id === DEPARTMENT ? { label: 'Бэкенд', ariaLabel: 'Участники отдела: Бэкенд' } : null,
    onOpenDepartment: () => undefined,
    labels: { ...consumer.labels, deletedDepartment: 'Удалённый отдел', channelMention: 'канал' },
  },
};

/** CH-8.3: в своём пузыре (--accSoft) — без подложки 12 %, заливка «меня» остаётся. */
export const GroupMentionsOwnBubble: Story = {
  ...GroupMentions,
  args: { ...GroupMentions.args, ownBubble: true },
  decorators: [
    (Story) => (
      <div style={{ background: 'var(--accSoft)', padding: '8px 12px', borderRadius: 12 }}>
        <Story />
      </div>
    ),
  ],
};
