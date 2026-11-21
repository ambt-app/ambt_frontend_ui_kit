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

const consumer: Pick<
  RichTextViewProps,
  'resolvePerson' | 'resolveTask' | 'resolvePage' | 'labels'
> = {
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
  labels: {
    formerPerson: 'Бывший участник',
    codeBlock: 'Блок кода',
    emptyTaskItem: 'Пустой пункт',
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
