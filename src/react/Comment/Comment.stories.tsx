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

const AI_TEXT = 'Прокси на стенде проверен: 502 больше нет, осталось обновить сертификат';

/** Комментарий агента в правке: метка остаётся (правка её не меняет). */
const AiEditing = () => {
  const [draft, setDraft] = useState(AI_TEXT);
  return (
    <Comment
      {...labels}
      author="К. Кузнецова"
      authorBadge="AI"
      authorBadgeLabel="через AI-агента"
      initials="КК"
      time="5 мин назад"
      timeTitle="10 октября 2026, 14:07"
      editing
      draft={draft}
      onDraftChange={setDraft}
      onCancel={() => undefined}
      onSave={() => undefined}
    >
      {AI_TEXT}
    </Comment>
  );
};

/**
 * K-32 (NF-07.28…07.31): метка «AI» после подписи — покой, изменён, подсвечен,
 * в правке, бывший участник. Подпись с меткой не разрывается переносом:
 * узкая колонка переносит время, а не «AI».
 */
const AuthorBadgeStates = () => (
  <div style={{ width: 360, padding: '0 20px', display: 'flex', flexDirection: 'column', gap: 6 }}>
    <Comment
      {...labels}
      author="К. Кузнецова"
      authorBadge="AI"
      authorBadgeLabel="через AI-агента"
      initials="КК"
      time="5 мин назад"
      timeTitle="10 октября 2026, 14:07"
    >
      {AI_TEXT}
    </Comment>
    <Comment
      {...labels}
      author="К. Кузнецова"
      authorBadge="AI"
      authorBadgeLabel="через AI-агента"
      initials="КК"
      time="5 мин назад"
      timeTitle="10 октября 2026, 14:07"
      edited
    >
      {AI_TEXT}
    </Comment>
    <Comment
      {...labels}
      author="К. Кузнецова"
      authorBadge="AI"
      authorBadgeLabel="через AI-агента"
      initials="КК"
      time="5 мин назад"
      timeTitle="10 октября 2026, 14:07"
      highlighted
    >
      {AI_TEXT}
    </Comment>
    <AiEditing />
    <Comment
      {...labels}
      author="Бывший участник"
      authorBadge="AI"
      authorBadgeLabel="через AI-агента"
      initials="ББ"
      former
      time="12 авг 2025"
      timeTitle="12 августа 2025, 10:15"
    >
      Старый кластер выводим после переезда.
    </Comment>
  </div>
);

/**
 * Фото для сторис — рисунок в data-URI, без сети; `/broken-photo.png` не
 * грузится и показывает откат на инициалы (AMBT-481).
 */
const PHOTO = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="#8fa89a"/><circle cx="48" cy="38" r="18" fill="#e9dccb"/><path d="M14 96c4-22 18-32 34-32s30 10 34 32z" fill="#3d5a4c"/></svg>',
)}`;
const BROKEN_PHOTO = '/broken-photo.png';

/** AMBT-481: фото автора в плашке 28; битая ссылка — инициалы; у бывшего фото нет. */
const Photos = () => (
  <div style={{ width: 520, display: 'flex', flexDirection: 'column', gap: 16 }}>
    <Comment {...labels} author="Д. Соколова" initials="ДС" avatarSrc={PHOTO} time="12 мин назад">
      Фото загрузилось — плашка с картинкой.
    </Comment>
    <Comment {...labels} author="Т. Алиев" initials="ТА" avatarSrc={BROKEN_PHOTO} time="час назад">
      Ссылка битая — инициалы, без повторных запросов.
    </Comment>
    <Comment
      {...labels}
      author="Бывший участник"
      initials="БУ"
      avatarSrc={PHOTO}
      former
      time="12 авг 2025"
    >
      Ушёл из организации — плашка приглушённая, без фото.
    </Comment>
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

/** AMBT-481: фото автора, откат на инициалы, бывший — без фото. */
export const AuthorPhotos: Story = { render: () => <Photos /> };

/** K-32: метка автора «AI» (`authorBadge`) во всех состояниях комментария. */
export const AuthorBadge: Story = { render: () => <AuthorBadgeStates /> };

const replyLabels = {
  ...labels,
  replyLabel: 'Ответить',
  replyPrefix: 'Ответ',
  deletedLabel: 'Комментарий удалён',
};

/**
 * NF-21.1, NF-21.10: корень с веткой (превью — три последних, «Показать ещё 1
 * ответ»), поле ответа под веткой, заглушка удалённого корня. Колонка 700 с
 * полями 30 — тело шторки на 1440.
 */
const Thread = ({ layout }: { layout?: 'wide' | 'narrow' }) => {
  const [busy, setBusy] = useState(false);
  const reply = (author: string, initials: string, time: string, text: string) => (
    <Comment
      {...replyLabels}
      layout={layout}
      reply
      author={author}
      initials={initials}
      time={time}
      timeTitle={`5 октября 2026, ${time}`}
      onReply={() => undefined}
      onDelete={() => undefined}
    >
      {text}
    </Comment>
  );
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Comment
        {...replyLabels}
        layout={layout}
        author="Д. Соколова"
        initials="ДС"
        time="12 мин назад"
        timeTitle="5 октября 2026, 14:20"
        onReply={() => undefined}
        onDelete={() => undefined}
        moreRepliesLabel="Показать ещё 1 ответ"
        moreRepliesLoading={busy}
        onShowMoreReplies={() => setBusy(true)}
        replies={
          <>
            {reply(
              'Т. Алиев',
              'ТА',
              '14:23',
              'На тесте то же самое: после входа редирект на auth.taiga.team, сессия теряется.',
            )}
            {reply(
              'К. Кузнецова',
              'КК',
              '14:26',
              'Нашла: в nginx остался старый server_name. Поправлю и выложу через час.',
            )}
            {reply(
              'Д. Соколова',
              'ДС',
              '14:30',
              'Спасибо! Проверю вход с телефона после выкладки.',
            )}
          </>
        }
        replyField={
          <textarea
            aria-label="Ответ"
            placeholder="Ответ…"
            rows={3}
            style={{ width: '100%', boxSizing: 'border-box' }}
          />
        }
      >
        <CommentMention>@К. Кузнецова</CommentMention>, посмотри конфиг прокси — после переезда
        редирект уходит на старый домен.
      </Comment>
      <Comment
        {...replyLabels}
        layout={layout}
        deleted
        author=""
        time=""
        replies={reply('М. Орлов', 'МО', '14:21', 'Посмотрю логи балансировщика.')}
      />
    </div>
  );
};

/** NF-21: ветка ответов, «Показать ещё», поле ответа, заглушка. */
export const Replies: Story = {
  render: () => (
    <div style={{ width: 700, padding: '0 30px' }}>
      <Thread layout="wide" />
    </div>
  ),
};

/** NF-21.3: 375 — ветка с малым отступом, действия строкой под текстом. */
export const RepliesNarrow: Story = {
  render: () => (
    <div style={{ width: 343, padding: '0 16px' }}>
      <Thread layout="narrow" />
    </div>
  ),
};
