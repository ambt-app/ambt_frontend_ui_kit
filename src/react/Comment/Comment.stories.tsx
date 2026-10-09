import { useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { Comment, CommentLink, CommentMention } from './Comment';

const labels = {
  editedLabel: 'изменён',
  editLabel: 'Изменить',
  deleteLabel: 'Удалить',
  saveLabel: 'Сохранить',
  cancelLabel: 'Отмена',
  editHint: 'Esc — отменить',
  editFieldLabel: 'Изменить комментарий',
};

/** Свой комментарий с правкой на месте: черновик держит потребитель. */
const Own = () => {
  const [text, setText] = useState('Посмотрю конфиг после обеда.');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  return (
    <Comment
      {...labels}
      author="К. Кузнецова"
      initials="КК"
      time="сегодня, 11:02"
      timeTitle="9 октября 2026, 11:02"
      edited
      onEdit={() => {
        setDraft(text);
        setEditing(true);
      }}
      onDelete={() => undefined}
      editing={editing}
      draft={draft}
      onDraftChange={setDraft}
      onCancel={() => setEditing(false)}
      onSave={() => {
        setText(draft);
        setEditing(false);
      }}
    >
      {text}
    </Comment>
  );
};

/**
 * Лента NF-07: чужой со ссылкой, чужой с упоминанием (живой — подсветка),
 * бывший участник, свой с «Изменить / Удалить». Колонка 520 с полями 30 —
 * тело шторки задачи на 1440.
 */
const Feed = () => (
  <div style={{ width: 520, padding: '0 30px', display: 'flex', flexDirection: 'column', gap: 6 }}>
    <Comment
      {...labels}
      author="Т. Алиев"
      initials="ТА"
      time="вчера, 09:10"
      timeTitle="8 октября 2026, 09:10"
    >
      Стенд готов, остался прокси. Подробности в чек-листе:{' '}
      <CommentLink href="https://wiki.taiga.team/ops/stand" />
    </Comment>
    <Comment
      {...labels}
      author="Д. Соколова"
      initials="ДС"
      time="12 мин назад"
      timeTitle="9 октября 2026, 14:20"
      highlighted
      onDelete={() => undefined}
    >
      <CommentMention>@К. Кузнецова</CommentMention>, посмотри, пожалуйста, конфиг прокси — после
      переезда редирект уходит на старый домен и сессия теряется.
    </Comment>
    <Comment
      {...labels}
      author="Бывший участник"
      initials="ББ"
      former
      edited
      time="26 сен, 14:32"
      timeTitle="26 сентября 2026, 14:32"
    >
      Старый кластер выводим после переезда.
    </Comment>
    <Own />
  </div>
);

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Comment> = {
  title: 'UI/Comment',
  component: Comment,
  parameters: { layout: 'centered' },
};

export default meta;

type Story = StoryObj<typeof Comment>;

/** K-16 и NF-07: свой, чужой, «изменён», бывший участник, ссылка, упоминание, подсветка. */
export const FeedStates: Story = { render: () => <Feed /> };

/** K-16 «правка»: «Изменить» → поле на месте, «Отмена / Сохранить», Esc отменяет. */
export const Editing: Story = {
  render: () => (
    <div style={{ width: 520 }}>
      <Own />
    </div>
  ),
};
