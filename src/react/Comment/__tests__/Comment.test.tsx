import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, type MouseEvent, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { avatarClassNames, badgeClassNames, commentClassNames } from '../../../core';
import { Comment, CommentLink, CommentMention } from '../Comment';
import type { CommentProps } from '../model/types';

const base: CommentProps = {
  author: 'Д. Соколова',
  initials: 'ДС',
  time: '12 мин назад',
  timeTitle: '5 октября 2026, 14:20',
};

/** Правка, как у трекера: черновик держит потребитель. */
const Editable = (props: Partial<CommentProps> & { onSaved?: (text: string) => void }) => {
  const { onSaved, ...rest } = props;
  const [text, setText] = useState('Посмотрю конфиг после обеда.');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  return (
    <Comment
      {...base}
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
        onSaved?.(draft);
      }}
      editLabel="Изменить"
      deleteLabel="Удалить"
      saveLabel="Сохранить"
      cancelLabel="Отмена"
      editHint="Esc — отменить"
      editFieldLabel="Изменить комментарий"
      {...rest}
    >
      {text}
    </Comment>
  );
};

describe('Comment (react)', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  // K-16: плашка 28, имя, время с точным в подсказке, текст.
  it('draws the header and the text and names the comment by the exact time', () => {
    render(<Comment {...base}>Посмотрю конфиг после обеда.</Comment>);

    const article = screen.getByRole('article', { name: 'Д. Соколова, 5 октября 2026, 14:20' });
    expect(article).toHaveClass(commentClassNames.root);
    expect(article.querySelector(`.${avatarClassNames.size28}`)).toHaveTextContent('ДС');
    expect(screen.getByText('12 мин назад')).toHaveAttribute('title', '5 октября 2026, 14:20');
    expect(article).toHaveTextContent('Посмотрю конфиг после обеда.');
    // Без обработчиков действий нет (NF-07.19: участник на чужом).
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('marks an edited comment, a former member and a live one', () => {
    render(
      <Comment {...base} author="Бывший участник" former edited editedLabel="изменён" highlighted>
        Старый кластер выводим после переезда.
      </Comment>,
    );

    const article = screen.getByRole('article');
    expect(article).toHaveClass(commentClassNames.former);
    expect(article).toHaveClass(commentClassNames.highlighted);
    expect(screen.getByText('· изменён')).toHaveClass(commentClassNames.edited);
  });

  // K-32, NF-07.28: метка «AI» после подписи, в одной неразрывной группе с именем.
  it('draws the author badge next to the name and names the comment with it', () => {
    render(
      <Comment
        {...base}
        author="К. Кузнецова"
        authorBadge="AI"
        authorBadgeLabel="через AI-агента"
        time="5 мин назад"
        timeTitle="10 октября 2026, 14:07"
        edited
        editedLabel="изменён"
      >
        Прокси на стенде проверен: 502 больше нет, осталось обновить сертификат
      </Comment>,
    );

    const article = screen.getByRole('article', {
      name: 'К. Кузнецова через AI-агента, 10 октября 2026, 14:07',
    });
    const badge = screen.getByText('AI');
    expect(badge).toHaveClass(badgeClassNames.root, badgeClassNames.neutral);
    const group = badge.parentElement;
    expect(group).toHaveClass(commentClassNames.authorGroup);
    expect(group).toHaveTextContent('К. КузнецоваAI');
    expect(article).toHaveTextContent('· изменён');
  });

  it('reads the badge itself when no wording is given', () => {
    render(
      <Comment {...base} authorBadge="AI">
        Текст
      </Comment>,
    );

    expect(
      screen.getByRole('article', { name: 'Д. Соколова AI, 5 октября 2026, 14:20' }),
    ).toBeInTheDocument();
  });

  it('keeps the plain header without a badge', () => {
    render(<Comment {...base}>Текст</Comment>);

    expect(
      screen.getByRole('article').querySelector(`.${commentClassNames.authorGroup}`),
    ).toBeNull();
  });

  it('offers only the actions it got', async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();
    render(
      <Comment {...base} onDelete={onDelete} deleteLabel="Удалить">
        Текст
      </Comment>,
    );

    expect(screen.queryByRole('button', { name: 'Изменить' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Удалить' }));
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  // Правка на месте: поле с текстом и фокусом, действия спрятаны.
  it('edits in place with the focus at the end of the text', async () => {
    const user = userEvent.setup();
    render(<Editable />);

    await user.click(screen.getByRole('button', { name: 'Изменить' }));

    const field = screen.getByRole('textbox', { name: 'Изменить комментарий' });
    expect(field).toHaveValue('Посмотрю конфиг после обеда.');
    expect(field).toHaveFocus();
    expect((field as HTMLTextAreaElement).selectionStart).toBe(
      'Посмотрю конфиг после обеда.'.length,
    );
    expect(screen.queryByRole('button', { name: 'Изменить' })).toBeNull();
    expect(screen.getByText('Esc — отменить')).toBeInTheDocument();
  });

  it('saves the edit', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    render(<Editable onSaved={onSaved} />);
    await user.click(screen.getByRole('button', { name: 'Изменить' }));

    await user.type(screen.getByRole('textbox'), ' И алерты.');
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));

    expect(onSaved).toHaveBeenCalledWith('Посмотрю конфиг после обеда. И алерты.');
    expect(screen.getByRole('article')).toHaveTextContent('Посмотрю конфиг после обеда. И алерты.');
  });

  // Пустым сохранить нельзя.
  it('keeps Save off for a blank edit', async () => {
    const user = userEvent.setup();
    render(<Editable />);
    await user.click(screen.getByRole('button', { name: 'Изменить' }));

    await user.clear(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), '   ');

    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeDisabled();
  });

  // Esc отменяет правку и не доходит до шторки вокруг.
  it('cancels on Esc and keeps it from the drawer around', async () => {
    const user = userEvent.setup();
    const onDocumentKey = vi.fn();
    document.addEventListener('keydown', onDocumentKey);
    render(<Editable />);
    await user.click(screen.getByRole('button', { name: 'Изменить' }));

    await user.type(screen.getByRole('textbox'), ' черновик');
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByRole('article')).toHaveTextContent('Посмотрю конфиг после обеда.');
    expect(onDocumentKey).not.toHaveBeenCalledWith(expect.objectContaining({ key: 'Escape' }));
    document.removeEventListener('keydown', onDocumentKey);
  });

  // С клавиатуры: Tab на «Изменить», Esc — фокус возвращается на «Изменить», а
  // не падает в `body` за пределы шторки.
  it('returns the focus to Edit once the edit ends', async () => {
    const user = userEvent.setup();
    render(<Editable />);
    screen.getByRole('button', { name: 'Изменить' }).focus();

    await user.keyboard('{Enter}');
    expect(screen.getByRole('textbox')).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'Изменить' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Изменить' }));
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));
    expect(screen.getByRole('button', { name: 'Изменить' })).toHaveFocus();
  });

  // Пока сохранение идёт, «Сохранить» погашена — фокус с неё уходит в поле, и Esc
  // по-прежнему отменяет правку, а не закрывает шторку. После неудачи — так же.
  it('keeps the focus in the edit while it saves', async () => {
    const user = userEvent.setup();
    const onDocumentKey = vi.fn();
    const onCancel = vi.fn();
    const props = { ...base, editing: true, draft: 'Черновик', onSave: () => undefined, onCancel };
    const { rerender } = render(<Comment {...props} saveLabel="Сохранить" />);
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));
    expect(screen.getByRole('button', { name: 'Сохранить' })).toHaveFocus();

    rerender(<Comment {...props} saveLabel="Сохранить" saving />);
    expect(screen.getByRole('textbox')).toHaveFocus();

    rerender(<Comment {...props} saveLabel="Сохранить" saving={false} />);
    expect(screen.getByRole('textbox')).toHaveFocus();
    document.addEventListener('keydown', onDocumentKey);
    await user.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalled();
    expect(onDocumentKey).not.toHaveBeenCalledWith(expect.objectContaining({ key: 'Escape' }));
    document.removeEventListener('keydown', onDocumentKey);
  });

  // Способ отменить — в описании поля.
  it('describes the field by the cancel hint', async () => {
    const user = userEvent.setup();
    render(<Editable />);
    await user.click(screen.getByRole('button', { name: 'Изменить' }));

    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('Esc — отменить');
  });

  it('cancels on the Cancel button', async () => {
    const user = userEvent.setup();
    render(<Editable />);
    await user.click(screen.getByRole('button', { name: 'Изменить' }));

    await user.click(screen.getByRole('button', { name: 'Отмена' }));

    expect(screen.queryByRole('textbox')).toBeNull();
  });

  // Ошибка под полем и погашенная «Сохранить»: такой текст потребитель не отправит.
  it('shows the error of the edit under the field and keeps Save off', async () => {
    const user = userEvent.setup();
    render(<Editable editError="Не длиннее 10 000 символов." />);
    await user.click(screen.getByRole('button', { name: 'Изменить' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Не длиннее 10 000 символов.');
    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeDisabled();
  });

  // Поле правки — якорь подсказки упоминаний у потребителя.
  it('hands the edit field to the consumer', async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLTextAreaElement>();
    render(<Editable editFieldRef={ref} />);
    await user.click(screen.getByRole('button', { name: 'Изменить' }));

    expect(ref.current).toBe(screen.getByRole('textbox', { name: 'Изменить комментарий' }));
    expect(ref.current).toHaveFocus();
  });
});

describe('CommentMention and CommentLink (react)', () => {
  afterEach(cleanup);

  it('styles a mention', () => {
    render(<CommentMention>@К. Кузнецова</CommentMention>);

    expect(screen.getByText('@К. Кузнецова')).toHaveClass(commentClassNames.mention);
  });

  // ADR-074: упоминание — ссылка на карточку человека; обычный клик открывает
  // шторку, с модификатором браузер ведёт по href (новая вкладка).
  it('opens the person card on a plain click and leaves modified clicks to the browser', () => {
    const onOpen = vi.fn();
    render(
      <CommentMention href="/tracker/boards/7?user=u1" onOpen={onOpen}>
        @К. Кузнецова
      </CommentMention>,
    );

    const link = screen.getByRole('link', { name: '@К. Кузнецова' });
    expect(link).toHaveAttribute('href', '/tracker/boards/7?user=u1');
    expect(link).toHaveClass(commentClassNames.mention, commentClassNames.mentionLink);
    const plain = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    link.dispatchEvent(plain);
    expect(plain.defaultPrevented).toBe(true);
    expect(onOpen).toHaveBeenCalledTimes(1);

    const modified = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      button: 0,
      ctrlKey: true,
    });
    link.dispatchEvent(modified);
    expect(modified.defaultPrevented).toBe(false);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('is a button without an address and plain text without both', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const { rerender } = render(<CommentMention onOpen={onOpen}>@К. Кузнецова</CommentMention>);

    await user.click(screen.getByRole('button', { name: '@К. Кузнецова' }));
    expect(onOpen).toHaveBeenCalledTimes(1);

    rerender(<CommentMention>@Бывший участник</CommentMention>);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });

  // Ревью #124: onClick потребителя остаётся в типе и зовётся первым;
  // его preventDefault() отменяет открытие карточки.
  it('calls the onClick of the consumer first and lets it cancel opening', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const onClick = vi.fn((event: MouseEvent<HTMLSpanElement>) => event.preventDefault());
    const { rerender } = render(
      <CommentMention onOpen={onOpen} onClick={onClick}>
        @К. Кузнецова
      </CommentMention>,
    );

    await user.click(screen.getByRole('button', { name: '@К. Кузнецова' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();

    const plain = vi.fn();
    rerender(<CommentMention onClick={plain}>@Бывший участник</CommentMention>);
    await user.click(screen.getByText('@Бывший участник'));
    expect(plain).toHaveBeenCalledTimes(1);
  });

  // ADR-064: http(s) — ссылка в новой вкладке без доступа к открывшему окну.
  it('opens an http(s) link in a new tab', () => {
    render(<CommentLink href="https://wiki.taiga.team/ops/stand" />);

    const link = screen.getByRole('link', { name: 'https://wiki.taiga.team/ops/stand' });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link).toHaveClass(commentClassNames.link);
  });

  // Другая схема — текст, а не ссылка.
  it('keeps any other scheme as plain text', () => {
    // Схема — строкой из частей: так её и пришлёт разбор текста потребителя.
    const href = ['javascript', 'alert(1)'].join(':');
    render(<CommentLink href={href} />);

    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByText(href)).toBeInTheDocument();
  });

  // TW-14.53, TW-14.56: упоминание в описании — тон 12 %, бывший — плашка и не ссылка.
  it('tints a mention for the description and keeps a former member plain', () => {
    const { rerender } = render(
      <CommentMention tone="tint" href="?user=u1" onOpen={vi.fn()}>
        @Д. Соколова
      </CommentMention>,
    );

    expect(screen.getByRole('link', { name: '@Д. Соколова' })).toHaveClass(
      commentClassNames.mentionTint,
    );

    rerender(
      <CommentMention tone="tint" former href="?user=u1" onOpen={vi.fn()}>
        @Бывший участник
      </CommentMention>,
    );
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('@Бывший участник')).toHaveClass(
      commentClassNames.mentionTint,
      commentClassNames.mentionFormer,
    );
  });
});
