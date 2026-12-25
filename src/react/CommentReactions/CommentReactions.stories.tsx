import { useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import type { CommentReactionCode, CommentReactionSummary } from '../../core';
import { Button } from '../Button';
import { Comment } from '../Comment';
import { CommentReactions } from './CommentReactions';
import type { CommentReactionsAddAppearance, CommentReactionsLabelsInput } from './model/types';

/** Тексты ADR-083 (решение 9) — так их передаёт трекер из своего i18n. */
const ru: CommentReactionsLabelsInput = {
  group: 'Реакции',
  add: 'Добавить реакцию',
  close: 'Закрыть',
  expand: 'Развернуть',
  collapse: 'Свернуть',
  loading: 'Загрузка…',
  reactions: {
    thumbs_up: 'Нравится',
    thumbs_down: 'Не нравится',
    ok_hand: 'Хорошо',
    hundred: 'Сто процентов',
    check: 'Готово',
    x: 'Нет',
    heart: 'Сердце',
    pray: 'Спасибо',
    clap: 'Браво',
    tada: 'Ура',
    fire: 'Огонь',
    rocket: 'Поехали',
    smile: 'Смешно',
    open_mouth: 'Ого',
    cry: 'Грустно',
    thinking: 'Хм',
    eyes: 'Смотрю',
    hourglass: 'Ждём',
  },
  more: (count) => `Показать ещё ${count} реакций`,
  chip: (label, count, mine) => `${label}: ${count}${mine ? ', вы среди них' : ''}`,
  who: (people, count) =>
    `${people.slice(0, 2).join(', ')}${count > 2 ? ` и ещё ${count - 2}` : ''}`,
  whoAll: (people, count) =>
    `${people.join(', ')}${count > people.length ? ` и ещё ${count - people.length}` : ''}`,
};

/** Данные кадров NF-22: комментарий Т. Алиева — 👍 5 (своя), 🎉 2, 🚀 1. */
const START: CommentReactionSummary[] = [
  {
    code: 'thumbs_up',
    count: 5,
    reactedByMe: true,
    people: ['Д. Соколова', 'К. Кузнецова', 'М. Орлов', 'Е. Васильева', 'П. Никитин'],
  },
  { code: 'tada', count: 2, reactedByMe: false, people: ['М. Орлов', 'Бывший участник'] },
  { code: 'rocket', count: 1, reactedByMe: false, people: ['Д. Соколова'] },
];

/** Имена, которые «чат» отдаёт по требованию: в выдаче — трое, остальные — отдельным запросом. */
const ROSTER = [
  'Д. Соколова',
  'К. Кузнецова',
  'М. Орлов',
  'Е. Васильева',
  'П. Никитин',
  'Т. Алиев',
  'Бывший участник',
];

/** Оптимистичная постановка, как у трекера: чип меняется сразу. */
const toggle = (
  list: CommentReactionSummary[],
  code: CommentReactionCode,
  reacted: boolean,
): CommentReactionSummary[] => {
  const found = list.find((item) => item.code === code);
  if (!found) {
    return reacted
      ? [...list, { code, count: 1, reactedByMe: true, people: ['К. Кузнецова'] }]
      : list;
  }
  return list
    .map((item) =>
      item.code === code
        ? {
            ...item,
            reactedByMe: reacted,
            count: item.count + (reacted ? 1 : -1),
            people: reacted
              ? [...(item.people ?? []), 'К. Кузнецова']
              : (item.people ?? []).filter((name) => name !== 'К. Кузнецова'),
          }
        : item,
    )
    .filter((item) => item.count > 0);
};

const Live = ({
  initial,
  archived = false,
  layout,
  addAppearance,
}: {
  initial: CommentReactionSummary[];
  archived?: boolean;
  layout?: 'wide' | 'narrow';
  addAppearance?: CommentReactionsAddAppearance;
}) => {
  const [reactions, setReactions] = useState(initial);
  const empty = reactions.length === 0;
  return (
    <Comment
      author="Т. Алиев"
      initials="ТА"
      time="вчера, 09:10"
      timeTitle="4 октября 2026, 09:10"
      replyLabel="Ответить"
      deleteLabel="Удалить"
      layout={layout}
      onReply={archived ? undefined : () => undefined}
      onDelete={archived ? undefined : () => undefined}
      reactionsInActions={empty}
      reactions={
        <CommentReactions
          reactions={reactions}
          labels={ru}
          addAppearance={addAppearance}
          onToggle={
            archived
              ? undefined
              : (code, reacted) => setReactions((list) => toggle(list, code, reacted))
          }
        />
      }
    >
      Стенд готов, остался прокси. Сертификат выпущу сегодня.
    </Comment>
  );
};

/** AMBT-497: семь реакций 👍, в сводке — трое; полный список приходит «запросом» через секунду. */
const OnDemand = ({ layout }: { layout?: 'wide' | 'narrow' }) => {
  const [reactions, setReactions] = useState<CommentReactionSummary[]>([
    { code: 'thumbs_up', count: 7, reactedByMe: false, people: ROSTER.slice(0, 3) },
    { code: 'tada', count: 2, reactedByMe: false, people: ROSTER.slice(0, 2) },
  ]);
  const request = (code: string, _source: 'tooltip' | 'sheet') => {
    const patch = (change: Partial<CommentReactionSummary>) =>
      setReactions((list) =>
        list.map((item) => (item.code === code ? { ...item, ...change } : item)),
      );
    patch({ peopleLoading: true });
    setTimeout(() => patch({ people: ROSTER, peopleLoading: false }), 1000);
  };
  return (
    <Comment
      author="Т. Алиев"
      initials="ТА"
      time="вчера, 09:10"
      timeTitle="4 октября 2026, 09:10"
      replyLabel="Ответить"
      layout={layout}
      onReply={() => undefined}
      reactions={
        <CommentReactions
          reactions={reactions}
          labels={ru}
          onToggle={() => undefined}
          onPeopleRequest={request}
        />
      }
    >
      Наведите на 👍: имена догружаются по требованию.
    </Comment>
  );
};

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof CommentReactions> = {
  title: 'UI/CommentReactions',
  component: CommentReactions,
  parameters: { layout: 'centered' },
  args: { reactions: START },
};

export default meta;

type Story = StoryObj<typeof CommentReactions>;

/** NF-22.1, NF-22.4: ряд чипов, своя нажата; меню 6×3, подсказка «кто». */
export const Row: Story = {
  render: () => (
    <div
      style={{ width: 700, padding: '0 30px', display: 'flex', flexDirection: 'column', gap: 12 }}
    >
      <Live initial={START} />
      <Live initial={[]} />
    </div>
  ),
};

/** NF-21.14, NF-22.8: задача в архиве — чипы неактивны, кнопки нет. */
export const Archived: Story = {
  render: () => (
    <div style={{ width: 700, padding: '0 30px' }}>
      <Live initial={START} archived />
    </div>
  ),
};

/** NF-21.3, NF-22.3: 375 — чипы 32, действия строкой; меню — лист снизу. */
export const Narrow: Story = {
  render: () => (
    <div
      style={{ width: 343, padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 12 }}
    >
      <Live initial={START} layout="narrow" />
      <Live initial={[]} layout="narrow" />
    </div>
  ),
};

/** AMBT-497: «кто» по требованию — наведение и фокус на чип, на 375 — открытие листа. */
export const PeopleOnDemand: Story = {
  render: () => (
    <div style={{ width: 700, padding: '0 30px' }}>
      <OnDemand />
    </div>
  ),
};

export const PeopleOnDemandNarrow: Story = {
  render: () => (
    <div style={{ width: 343, padding: '0 16px' }}>
      <OnDemand layout="narrow" />
    </div>
  ),
};

/** CH-6.6.2: «Читает» — чипы неактивны, на 375 нажатие открывает лист «кто» без сетки. */
export const ReadOnlyWho: Story = {
  render: () => (
    <div style={{ width: 343, padding: '0 16px' }}>
      <Comment
        author="Т. Алиев"
        initials="ТА"
        time="вчера, 09:10"
        timeTitle="4 октября 2026, 09:10"
        replyLabel="Ответить"
        layout="narrow"
        reactions={<CommentReactions reactions={START} labels={ru} presentation="sheet" whoOnTap />}
      >
        Канал только для чтения: нажмите на чип, чтобы увидеть, кто поставил.
      </Comment>
    </div>
  ),
};

/**
 * AMBT-700, CH-6.4.1: кнопка реакции чата — Button кита secondary small iconOnly, тот же
 * квадрат 28, что у кнопки треда (справа для сравнения); меню — панелью под кнопкой.
 * Сверху вид по умолчанию (`bare`) — трекер и вики.
 */
export const AddAsButton: Story = {
  render: () => (
    <div
      style={{ width: 700, padding: '0 30px', display: 'flex', flexDirection: 'column', gap: 16 }}
    >
      <Live initial={[]} addAppearance="bare" />
      <Live initial={[]} addAppearance="button" />
      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        <Button
          variant="secondary"
          size="small"
          iconOnly
          aria-label="В тред"
          icon={<span>↩</span>}
        />
        <span style={{ fontSize: 12 }}>— кнопка треда, тот же квадрат</span>
      </div>
    </div>
  ),
};

/** AMBT-700: на 375 меню открывается листом, кнопка того же размера. */
export const AddAsButtonNarrow: Story = {
  render: () => (
    <div style={{ width: 343, padding: '0 16px' }}>
      <Live initial={[]} layout="narrow" addAppearance="button" />
    </div>
  ),
};
