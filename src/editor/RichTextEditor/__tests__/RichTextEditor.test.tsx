import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Editor } from '@tiptap/core';
import { useState } from 'react';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { RichTextDocument } from '../model/types';
import { RichTextEditor } from '../RichTextEditor';

const DOC: RichTextDocument = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Сервисы' }] },
    { type: 'paragraph', content: [{ type: 'text', text: 'svc-tracker держит доски.' }] },
  ],
};

const field = (): HTMLElement => screen.getByRole('textbox', { name: 'Текст страницы' });

/**
 * ProseMirror меряет каретку (`coordsAtPos`, `posAtCoords`), а jsdom раскладки
 * не знает: у `Range` нет `getClientRects`, у документа — `elementFromPoint`.
 * Пустые прямоугольники — как у скрытого узла: каретка есть, координат нет.
 */
const emptyRects = (): DOMRectList =>
  Object.assign([] as DOMRect[], { item: () => null }) as unknown as DOMRectList;
const layout = {
  rects: Range.prototype.getClientRects,
  rect: Range.prototype.getBoundingClientRect,
  point: document.elementFromPoint,
};
beforeAll(() => {
  Range.prototype.getClientRects = emptyRects;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
  document.elementFromPoint = () => null;
});
afterAll(() => {
  Range.prototype.getClientRects = layout.rects;
  Range.prototype.getBoundingClientRect = layout.rect;
  document.elementFromPoint = layout.point;
});

describe('RichTextEditor (react)', () => {
  it('renders the document headings one step under the page title', () => {
    render(<RichTextEditor content={DOC} label="Текст страницы" />);
    expect(field()).toHaveAttribute('contenteditable', 'true');
    expect(field()).toHaveAttribute('aria-multiline', 'true');
    expect(field().querySelector('h2')).toHaveTextContent('Сервисы');
    expect(field().querySelector('h1')).toBeNull();
  });

  it('reports the edited document, but not the opening', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<RichTextEditor content={DOC} label="Текст страницы" onChange={onChange} />);
    expect(onChange).not.toHaveBeenCalled();

    // Каретку jsdom ставит в начало документа: щелчок без раскладки её не двигает.
    await user.click(field());
    await user.keyboard('!');
    expect(onChange).toHaveBeenCalledTimes(1);
    const edited = onChange.mock.calls[0]?.[0] as RichTextDocument;
    expect(edited.content?.[0]).toEqual({
      type: 'heading',
      attrs: { level: 1 },
      content: [{ type: 'text', text: '!Сервисы' }],
    });
    expect(edited.content?.[1]).toEqual(DOC.content?.[1]);
  });

  it('reads with the same component', () => {
    render(<RichTextEditor content={DOC} label="Текст страницы" editable={false} />);
    expect(field()).toHaveAttribute('contenteditable', 'false');
  });

  // Документ вне схемы (h5, чужой узел) — сбой без правки: TipTap открыл бы
  // пустой документ, и правка записала бы его поверх настоящего.
  it('shows the failure and stays read-only for a document outside the schema', async () => {
    const onChange = vi.fn();
    const outside: RichTextDocument = {
      type: 'doc',
      content: [{ type: 'callout', content: [{ type: 'text', text: 'Чужой блок' }] }],
    };
    render(
      <RichTextEditor
        content={outside}
        label="Текст страницы"
        onChange={onChange}
        errorTitle="Документ не открылся"
      />,
    );
    expect(await screen.findByText('Документ не открылся')).toBeInTheDocument();
    expect(field()).toHaveAttribute('contenteditable', 'false');
    await act(async () => {
      field().dispatchEvent(new InputEvent('input', { bubbles: true }));
    });
    expect(onChange).not.toHaveBeenCalled();
  });
});

const PERSON = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c11';
const FORMER = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c99';
const IMAGE = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c21';

const NODES: RichTextDocument = {
  type: 'doc',
  content: [
    {
      type: 'paragraph',
      content: [
        { type: 'mention', attrs: { id: PERSON } },
        { type: 'text', text: ' и ' },
        { type: 'mention', attrs: { id: FORMER } },
        { type: 'text', text: ': ' },
        { type: 'taskRef', attrs: { key: 'DEV-14' } },
        { type: 'text', text: ', ' },
        { type: 'taskRef', attrs: { key: 'NOPE-1' } },
        { type: 'text', text: ' ' },
        {
          type: 'text',
          marks: [{ type: 'link', attrs: { href: 'https://ambt.app' } }],
          text: 'ссылка',
        },
      ],
    },
    { type: 'image', attrs: { attachmentId: IMAGE, width: 'small', caption: 'Схема потоков' } },
    {
      type: 'taskList',
      content: [
        {
          type: 'taskItem',
          attrs: { checked: false },
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Фикстуры' }] }],
        },
      ],
    },
  ],
};

const resolvers = {
  resolvePerson: (id: string) => (id === PERSON ? { label: 'Д. Соколова' } : null),
  resolveTask: (key: string) =>
    key === 'DEV-14' ? { title: 'Схема документа', status: 'В работе', href: '/t/DEV-14' } : null,
  resolveImage: (id: string) => (id === IMAGE ? { src: '/a/schema.png', name: 'схема.png' } : null),
};

describe('RichTextEditor (react) — nodes', () => {
  // NodeView React рисуются порталами после монтирования — первый взгляд через `findBy`.
  it('draws people, task chips, links and images from the consumer', async () => {
    render(
      <RichTextEditor
        content={NODES}
        label="Текст страницы"
        editable={false}
        labels={{ formerPerson: 'Бывший участник' }}
        {...resolvers}
      />,
    );
    expect(await screen.findByText('@Д. Соколова')).toBeInTheDocument();
    expect(screen.getByText('@Бывший участник')).toHaveClass('ambt-rich-text__mention--former');
    expect(screen.getByRole('link', { name: /DEV-14/ })).toHaveAttribute('href', '/t/DEV-14');
    // Задачи нет — ключ остаётся текстом (WK-09.1).
    expect(screen.queryByRole('link', { name: /NOPE-1/ })).toBeNull();
    expect(field()).toHaveTextContent('NOPE-1');
    const link = screen.getByRole('link', { name: 'ссылка' });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    const figure = field().querySelector('figure');
    expect(figure).toHaveClass('ambt-rich-text__image--small');
    expect(screen.getByRole('img', { name: 'Схема потоков' })).toHaveAttribute(
      'src',
      '/a/schema.png',
    );
    expect(figure).toHaveTextContent('Схема потоков');
  });

  it('opens the image in reading and keeps the checklist read-only', async () => {
    const user = userEvent.setup();
    const onOpenImage = vi.fn();
    const onChange = vi.fn();
    render(
      <RichTextEditor
        content={NODES}
        label="Текст страницы"
        editable={false}
        onOpenImage={onOpenImage}
        onChange={onChange}
        {...resolvers}
      />,
    );
    await user.click(await screen.findByRole('button', { name: 'Схема потоков' }));
    expect(onOpenImage).toHaveBeenCalledWith(IMAGE);
    await user.click(screen.getByRole('checkbox'));
    expect(screen.getByRole('checkbox')).not.toBeChecked();
    expect(onChange).not.toHaveBeenCalled();
  });

  // ADR-074: упоминание в чтении открывает карточку человека, в правке — нет.
  it('opens the person card from a mention while reading', async () => {
    const user = userEvent.setup();
    const onOpenPerson = vi.fn();
    const props = {
      content: NODES,
      label: 'Текст страницы',
      ...resolvers,
      resolvePerson: (id: string) =>
        id === PERSON ? { label: 'Д. Соколова', href: `/wiki/p/12?user=${PERSON}` } : null,
      onOpenPerson,
    };
    const { rerender } = render(<RichTextEditor {...props} editable={false} />);

    const link = await screen.findByRole('link', { name: '@Д. Соколова' });
    expect(link).toHaveAttribute('href', `/wiki/p/12?user=${PERSON}`);
    await user.click(link);
    expect(onOpenPerson).toHaveBeenCalledWith(PERSON);
    // Бывший участник не кликается: ни ссылки, ни кнопки, хотя onOpenPerson передан.
    const former = screen.getByText('@Former member');
    expect(former.tagName).toBe('SPAN');
    expect(former).not.toHaveClass('ambt-rich-text__mention--link');
    expect(screen.queryByRole('button', { name: '@Former member' })).toBeNull();

    rerender(<RichTextEditor {...props} editable />);
    await waitFor(() => expect(screen.queryByRole('link', { name: '@Д. Соколова' })).toBeNull());
  });

  // Ревью #124: упоминание под меткой link не рисует второй якорь.
  it('keeps a mention inside a link as text and leaves the outer link alone', async () => {
    const onOpenPerson = vi.fn();
    render(
      <RichTextEditor
        content={{
          type: 'doc',
          content: [
            {
              type: 'paragraph',
              content: [
                {
                  type: 'mention',
                  attrs: { id: PERSON },
                  marks: [{ type: 'link', attrs: { href: 'https://wiki.taiga.team/a' } }],
                },
              ],
            },
          ],
        }}
        label="Текст страницы"
        editable={false}
        {...resolvers}
        resolvePerson={(id: string) =>
          id === PERSON ? { label: 'Д. Соколова', href: `/wiki/p/12?user=${PERSON}` } : null
        }
        onOpenPerson={onOpenPerson}
      />,
    );

    const mention = await screen.findByText('@Д. Соколова');
    expect(mention.tagName).toBe('SPAN');
    expect(mention.closest('a')).toHaveAttribute('href', 'https://wiki.taiga.team/a');
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });

  // K-41 и WK-12.23…12.29: в правке ссылки — только с linksWhileEditing.
  it('keeps mentions and task chips plain while editing unless links are allowed', async () => {
    const user = userEvent.setup();
    const onOpenPerson = vi.fn();
    const props = {
      content: NODES,
      label: 'Текст страницы',
      ...resolvers,
      resolvePerson: (id: string) =>
        id === PERSON ? { label: 'Д. Соколова', href: `/wiki/p/12?user=${PERSON}` } : null,
      onOpenPerson,
    };
    const { rerender } = render(<RichTextEditor {...props} editable />);

    expect(await screen.findByText('@Д. Соколова')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: '@Д. Соколова' })).toBeNull();
    expect(screen.queryByRole('link', { name: /DEV-14/ })).toBeNull();

    rerender(<RichTextEditor {...props} editable linksWhileEditing />);
    const mention = await screen.findByRole('link', { name: '@Д. Соколова' });
    await user.click(mention);
    expect(onOpenPerson).toHaveBeenCalledWith(PERSON);
    expect(screen.getByRole('link', { name: /DEV-14/ })).toHaveAttribute('href', '/t/DEV-14');
  });

  // TipTap сам `disabled` не ставит: флажок оставался в обходе Tab, и Space
  // переключал его и тут же откатывал. Режим меняется без пересоздания пунктов.
  it('takes the checklist checkbox out of reach while reading', async () => {
    const props = { content: NODES, label: 'Текст страницы', ...resolvers };
    const { rerender } = render(<RichTextEditor {...props} editable={false} />);
    expect(await screen.findByRole('checkbox')).toBeDisabled();
    rerender(<RichTextEditor {...props} editable />);
    await waitFor(() => expect(screen.getByRole('checkbox')).toBeEnabled());
    rerender(<RichTextEditor {...props} editable={false} />);
    await waitFor(() => expect(screen.getByRole('checkbox')).toBeDisabled());
  });

  it('shows a deleted image as a placeholder', async () => {
    render(
      <RichTextEditor
        content={NODES}
        label="Текст страницы"
        editable={false}
        labels={{ imageMissing: 'Картинка удалена' }}
        resolveImage={() => null}
      />,
    );
    expect(await screen.findByRole('img', { name: 'Картинка удалена' })).toBeInTheDocument();
  });
});

describe('RichTextEditor (react) — attributes outside the whitelist', () => {
  // Документ приходит JSON-ом мимо разбора HTML: адрес ссылки и прочие атрибуты
  // сверяются с белым списком при открытии и при отрисовке.
  it('never draws a javascript: link and refuses to edit such a document', async () => {
    const onChange = vi.fn();
    const evil: RichTextDocument = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }],
              text: 'открыть',
            },
          ],
        },
      ],
    };
    render(
      <RichTextEditor
        content={evil}
        label="Текст страницы"
        onChange={onChange}
        errorTitle="Документ не открылся"
      />,
    );
    expect(await screen.findByText('Документ не открылся')).toBeInTheDocument();
    // Правка гаснет эффектом после отрисовки сбоя — ждём, а не смотрим сразу.
    await waitFor(() => expect(field()).toHaveAttribute('contenteditable', 'false'));
    expect(screen.queryByRole('link')).toBeNull();
    expect(field().querySelector('[href]')).toBeNull();
    expect(field()).toHaveTextContent('открыть');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('refuses a javascript: link on an inline atom', async () => {
    render(
      <RichTextEditor
        content={{
          type: 'doc',
          content: [
            {
              type: 'paragraph',
              content: [
                {
                  type: 'mention',
                  attrs: { id: PERSON },
                  marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }],
                },
              ],
            },
          ],
        }}
        label="Текст страницы"
        errorTitle="Документ не открылся"
      />,
    );
    expect(await screen.findByText('Документ не открылся')).toBeInTheDocument();
  });

  it('refuses a heading level the schema does not know', async () => {
    render(
      <RichTextEditor
        content={{
          type: 'doc',
          content: [
            { type: 'heading', attrs: { level: 5 }, content: [{ type: 'text', text: 'h' }] },
          ],
        }}
        label="Текст страницы"
        errorTitle="Документ не открылся"
      />,
    );
    expect(await screen.findByText('Документ не открылся')).toBeInTheDocument();
  });
});

describe('RichTextEditor (react) — mentions', () => {
  it('asks the consumer for people after «@» and inserts the chosen one', async () => {
    const user = userEvent.setup();
    const onMentionQuery = vi.fn();
    const onChange = vi.fn();
    render(
      <RichTextEditor
        content={{ type: 'doc', content: [{ type: 'paragraph' }] }}
        label="Текст страницы"
        onChange={onChange}
        onMentionQuery={onMentionQuery}
        mentionOptions={[{ value: PERSON, label: 'Д. Соколова', hint: 'd.sokolova@taiga.team' }]}
        labels={{ mentionList: 'Упомянуть' }}
        {...resolvers}
      />,
    );
    await user.click(field());
    await user.keyboard('@со');
    expect(onMentionQuery).toHaveBeenLastCalledWith('со');
    expect(screen.getByRole('listbox', { name: 'Упомянуть' })).toBeInTheDocument();

    await user.keyboard('{Enter}');
    expect(onMentionQuery).toHaveBeenLastCalledWith(null);
    const last = onChange.mock.calls.at(-1)?.[0] as RichTextDocument;
    expect(JSON.stringify(last)).toContain(`"type":"mention","attrs":{"id":"${PERSON}"}`);
    expect(screen.getByText('@Д. Соколова')).toBeInTheDocument();
  });

  // AMBT-651: «фамилия имя» — два слова. Раньше подсказка закрывалась на пробеле, и «скворцов вяч»
  // до фильтра потребителя не доходил.
  describe('a query with a space', () => {
    const PEOPLE = [{ value: PERSON, label: 'Вячеслав Скворцов' }];
    const setup = (
      props: { options?: typeof PEOPLE; status?: 'ready' | 'loading' | 'error' } = {},
    ) => {
      const onMentionQuery = vi.fn();
      render(
        <RichTextEditor
          content={{ type: 'doc', content: [{ type: 'paragraph' }] }}
          label="Текст страницы"
          onMentionQuery={onMentionQuery}
          mentionOptions={props.options ?? PEOPLE}
          mentionStatus={props.status}
          labels={{ mentionList: 'Упомянуть', mentionEmpty: 'Никого нет' }}
          {...resolvers}
        />,
      );
      return onMentionQuery;
    };
    const list = () => screen.queryByRole('listbox', { name: 'Упомянуть' });

    it('passes both words to the consumer and keeps the list open', async () => {
      const user = userEvent.setup();
      const onMentionQuery = setup();
      await user.click(field());
      await user.keyboard('@скворцов вяч');

      expect(onMentionQuery).toHaveBeenLastCalledWith('скворцов вяч');
      expect(list()).toBeInTheDocument();
    });

    it('closes at the second space in a row and stays closed', async () => {
      const user = userEvent.setup();
      const onMentionQuery = setup();
      await user.click(field());
      await user.keyboard('@скворцов ');
      expect(onMentionQuery).toHaveBeenLastCalledWith('скворцов ');

      await user.keyboard(' ');
      expect(onMentionQuery).toHaveBeenLastCalledWith(null);
      expect(list()).not.toBeInTheDocument();

      await user.keyboard('и дальше обычный текст');
      expect(onMentionQuery).toHaveBeenLastCalledWith(null);
      expect(list()).not.toBeInTheDocument();
    });

    it('does not open for «@» followed by a space', async () => {
      const user = userEvent.setup();
      const onMentionQuery = setup();
      await user.click(field());
      await user.keyboard('@ ');

      expect(onMentionQuery).toHaveBeenLastCalledWith(null);
      expect(list()).not.toBeInTheDocument();
    });

    it('closes once the list is empty after a space and does not stick to plain text', async () => {
      const user = userEvent.setup();
      const onMentionQuery = setup({ options: [] });
      await user.click(field());
      // Без пробела пустая выдача остаётся подсказкой «никого нет», как была.
      await user.keyboard('@ничего');
      expect(onMentionQuery).toHaveBeenLastCalledWith('ничего');
      expect(screen.getByText('Никого нет')).toBeInTheDocument();

      await user.keyboard(' ещё');
      expect(onMentionQuery).toHaveBeenLastCalledWith(null);
      expect(screen.queryByText('Никого нет')).not.toBeInTheDocument();

      await user.keyboard(' слово');
      expect(onMentionQuery).toHaveBeenLastCalledWith(null);
    });

    // Пока выдача грузится или не пришла (ошибка), пустой список — не ответ: подсказка с её
    // состоянием («Загрузка», «Не удалось») остаётся, а не закрывается как пустая.
    it.each(['loading', 'error'] as const)(
      'does not close on an empty list while the consumer status is «%s»',
      async (status) => {
        const user = userEvent.setup();
        const onMentionQuery = setup({ options: [], status });
        await user.click(field());
        await user.keyboard('@скворцов вяч');

        expect(onMentionQuery).toHaveBeenLastCalledWith('скворцов вяч');
        expect(list()).toBeInTheDocument();
      },
    );

    // Опечатка во втором слове: «вяв» — выдача пуста, подсказка закрыта. Стирание до «вя» — поправка
    // запроса, и подсказка возвращается (без этого закрытая над тем же «@» оставалась бы закрытой).
    it('reopens after Backspace fixes a typo that had emptied the list', async () => {
      const user = userEvent.setup();
      const queries: (string | null)[] = [];
      const Harness = () => {
        const [query, setQuery] = useState<string | null>(null);
        return (
          <RichTextEditor
            content={{ type: 'doc', content: [{ type: 'paragraph' }] }}
            label="Текст страницы"
            onMentionQuery={(next) => {
              queries.push(next);
              setQuery(next);
            }}
            mentionOptions={query?.includes('вяв') ? [] : PEOPLE}
            labels={{ mentionList: 'Упомянуть', mentionEmpty: 'Никого нет' }}
            {...resolvers}
          />
        );
      };
      render(<Harness />);
      await user.click(field());
      await user.keyboard('@скворцов вяв');
      expect(queries.at(-1)).toBeNull();
      expect(list()).not.toBeInTheDocument();

      // Backspace из user-event ProseMirror в jsdom не стирает (ввод идёт через DOM, а не клавишу):
      // стирание задаём транзакцией у самого редактора — ровно то, что делает клавиша.
      const { editor } = field() as HTMLElement & { editor: Editor };
      const caret = editor.state.selection.from;
      act(() => {
        editor.view.dispatch(editor.state.tr.delete(caret - 1, caret));
      });
      expect(field().textContent).toBe('@скворцов вя');
      await waitFor(() => expect(queries.at(-1)).toBe('скворцов вя'));
      expect(list()).toBeInTheDocument();
    });

    it('stays closed while text is typed after the list was emptied', async () => {
      const user = userEvent.setup();
      const onMentionQuery = setup({ options: [] });
      await user.click(field());
      await user.keyboard('@скворцов вяв');
      expect(onMentionQuery).toHaveBeenLastCalledWith(null);

      await user.keyboard('ы');
      expect(onMentionQuery).toHaveBeenLastCalledWith(null);
    });

    it('inserts the person chosen after a two-word query', async () => {
      const user = userEvent.setup();
      const onMentionQuery = setup();
      await user.click(field());
      await user.keyboard('@скворцов вяч{Enter}');

      expect(onMentionQuery).toHaveBeenLastCalledWith(null);
      expect(screen.getByText('@Д. Соколова')).toBeInTheDocument();
    });
  });
});

/**
 * Подсказка пустого пункта чек-листа в шаблоне «Протокол встречи» (WK-21.5,
 * AMBT-140): своя подсказка узла видна без каретки, общая — только под ней.
 */
describe('RichTextEditor (react) — empty hints', () => {
  const PROTOCOL: RichTextDocument = {
    type: 'doc',
    content: [
      { type: 'paragraph' },
      {
        type: 'taskList',
        content: [
          { type: 'taskItem', attrs: { checked: false }, content: [{ type: 'paragraph' }] },
        ],
      },
      { type: 'paragraph' },
    ],
  };
  const HINT = 'упомяните задачу ключом, например DEV-14';
  const placeholders = (): (string | null)[] =>
    Array.from(field().querySelectorAll('p')).map((p) => p.getAttribute('data-placeholder'));

  it('shows the hint of a checklist item without the caret and the common one under it', () => {
    render(
      <RichTextEditor
        content={PROTOCOL}
        label="Текст страницы"
        labels={{ placeholder: 'Введите «/», чтобы выбрать блок' }}
        emptyHints={{ taskItem: HINT }}
      />,
    );

    // Каретка — в первой строке: у неё общая подсказка, у пункта — своя, у
    // последней строки подсказки нет.
    expect(placeholders()).toEqual(['Введите «/», чтобы выбрать блок', HINT, null]);
  });

  it('keeps the checklist item quiet without emptyHints', () => {
    render(
      <RichTextEditor
        content={PROTOCOL}
        label="Текст страницы"
        labels={{ placeholder: 'Введите «/», чтобы выбрать блок' }}
      />,
    );

    expect(placeholders()).toEqual(['Введите «/», чтобы выбрать блок', null, null]);
  });

  it('shows no hints in reading', () => {
    render(
      <RichTextEditor
        content={PROTOCOL}
        label="Текст страницы"
        editable={false}
        emptyHints={{ taskItem: HINT }}
      />,
    );

    expect(placeholders()).toEqual([null, null, null]);
  });
});

/**
 * Блок кода в чтении прокручивается вбок (AMBT-108) — до него доходит
 * клавиатура: фокус, роль `region` и имя (WCAG 2.1.1, ревью #112).
 */
describe('RichTextEditor (react) — code block in reading', () => {
  const CODE: RichTextDocument = {
    type: 'doc',
    content: [
      {
        type: 'codeBlock',
        attrs: { language: 'go' },
        content: [{ type: 'text', text: 'func main() { veryLongLine() }' }],
      },
    ],
  };

  it('makes the code block a focusable region in reading', () => {
    render(
      <RichTextEditor
        content={CODE}
        label="Текст страницы"
        editable={false}
        labels={{ actions: { codeBlock: 'Блок кода' } }}
      />,
    );

    const code = screen.getByRole('region', { name: 'Блок кода' });
    expect(code.tagName).toBe('PRE');
    expect(code).toHaveAttribute('tabindex', '0');
  });

  it('leaves the code block to the editor in editing', () => {
    render(<RichTextEditor content={CODE} label="Текст страницы" />);

    expect(field().querySelector('pre')).not.toHaveAttribute('tabindex');
    expect(screen.queryByRole('region')).toBeNull();
  });
});

/**
 * WK-12.23…12.29: в правке с `linksWhileEditing` чип и упоминание — ссылки.
 * Нажатие по ним не трогает каретку и выделение, клавиатура в фокусе на них —
 * их, а не редактора: черновик не рвётся и не стирается (заметка 13b).
 */
describe('RichTextEditor (react) — links while editing keep the draft', () => {
  const sokolova = {
    label: 'Д. Соколова',
    href: `/wiki/p/12?user=${PERSON}`,
    ariaLabel: 'Открыть карточку: Д. Соколова',
  };

  const renderLinks = ({ href = true }: { href?: boolean } = {}) => {
    const onChange = vi.fn();
    const onOpenPerson = vi.fn();
    const onOpenTask = vi.fn();
    render(
      <RichTextEditor
        content={NODES}
        label="Текст страницы"
        editable
        linksWhileEditing
        onChange={onChange}
        resolvePerson={(id: string) =>
          id === PERSON ? { ...sokolova, href: href ? sokolova.href : undefined } : null
        }
        resolveTask={(key: string) =>
          key === 'DEV-14'
            ? {
                title: 'Схема документа',
                status: 'В работе',
                href: '/t/DEV-14',
                // Шторка задачи вместо перехода — как у вики.
                onClick: (event: { preventDefault: () => void }) => {
                  event.preventDefault();
                  onOpenTask(key);
                },
              }
            : null
        }
        onOpenPerson={onOpenPerson}
      />,
    );
    return { onChange, onOpenPerson, onOpenTask };
  };

  it('keeps the focus and the caret on mousedown over a chip and a mention', async () => {
    renderLinks();

    const mention = await screen.findByRole('link', { name: 'Открыть карточку: Д. Соколова' });
    expect(fireEvent.mouseDown(mention)).toBe(false);
    const chip = screen.getByRole('link', { name: /DEV-14/ });
    expect(fireEvent.mouseDown(chip)).toBe(false);
  });

  // WK-12.26 «чип в фокусе», WK-12.29 «упоминание в фокусе»: Enter — шторка, а
  // не `splitBlock` по сохранённому выделению.
  it('opens a focused chip and mention on Enter and leaves the draft as it is', async () => {
    const user = userEvent.setup();
    const { onChange, onOpenPerson, onOpenTask } = renderLinks();

    const chip = await screen.findByRole('link', { name: /DEV-14/ });
    act(() => chip.focus());
    await user.keyboard('{Enter}');
    expect(onOpenTask).toHaveBeenCalledWith('DEV-14');

    const mention = screen.getByRole('link', { name: 'Открыть карточку: Д. Соколова' });
    act(() => mention.focus());
    await user.keyboard('{Enter}');
    expect(onOpenPerson).toHaveBeenCalledWith(PERSON);

    expect(onChange).not.toHaveBeenCalled();
    expect(field().querySelectorAll('p')).toHaveLength(2);
  });

  // Человек без адреса — кнопка: её жмут и Enter, и пробел.
  it('opens a focused mention button on Enter and Space', async () => {
    const user = userEvent.setup();
    const { onChange, onOpenPerson } = renderLinks({ href: false });

    const mention = await screen.findByRole('button', { name: 'Открыть карточку: Д. Соколова' });
    act(() => mention.focus());
    await user.keyboard('{Enter}');
    expect(onOpenPerson).toHaveBeenCalledTimes(1);
    await user.keyboard(' ');
    expect(onOpenPerson).toHaveBeenCalledTimes(2);

    expect(onChange).not.toHaveBeenCalled();
    expect(field().querySelectorAll('p')).toHaveLength(2);
  });

  // Ревью #126: в Chrome Enter на кнопке внутри атома не даёт click — его
  // нажимает узел; user-event синтезирует click сам, поэтому здесь — голый
  // keydown, а повторного нажатия нет.
  it('clicks a focused mention button on a bare Enter keydown once', async () => {
    const { onOpenPerson } = renderLinks({ href: false });
    const mention = await screen.findByRole('button', { name: 'Открыть карточку: Д. Соколова' });
    act(() => mention.focus());

    const enter = fireEvent.keyDown(mention, { key: 'Enter' });
    expect(enter).toBe(false);
    expect(onOpenPerson).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(mention, { key: 'Enter', shiftKey: true });
    expect(onOpenPerson).toHaveBeenCalledTimes(1);
  });

  // Выделение в тексте осталось, фокус — на ссылке: Backspace из раскладки
  // ProseMirror (`deleteSelection`) стёр бы выделенное.
  it('keeps the text on Backspace over a focused link', async () => {
    const user = userEvent.setup();
    const { onChange } = renderLinks();
    const chip = await screen.findByRole('link', { name: /DEV-14/ });
    await user.click(field());
    await user.keyboard('{Control>}a{/Control}');

    act(() => chip.focus());
    await user.keyboard('{Backspace}');

    expect(onChange).not.toHaveBeenCalled();
    expect(field()).toHaveTextContent('Фикстуры');
  });

  // ⌘A, затем Tab на ссылку: правку (`beforeinput`) Chrome применил бы к
  // выделению сам, мимо ProseMirror, — и тот прочёл бы изменённый DOM. Узел её
  // отменяет; правка в тексте остаётся браузеру и ProseMirror.
  it('cancels the native edit from a focused chip and mention', async () => {
    const { onChange } = renderLinks();
    const chip = await screen.findByRole('link', { name: /DEV-14/ });
    const mention = screen.getByRole('link', { name: 'Открыть карточку: Д. Соколова' });
    const edit = (target: Element): boolean => {
      const event = new InputEvent('beforeinput', {
        bubbles: true,
        cancelable: true,
        inputType: 'deleteContentBackward',
      });
      act(() => {
        target.dispatchEvent(event);
      });
      return event.defaultPrevented;
    };

    act(() => chip.focus());
    expect(edit(chip)).toBe(true);
    act(() => mention.focus());
    expect(edit(mention)).toBe(true);
    // Правка в тексте — как прежде: её ведут браузер и ProseMirror.
    expect(edit(field().querySelector('p') as Element)).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
  });

  /**
   * Было ли под нажатием по чипу NodeSelection: jsdom тут же меняет её на
   * каретку из выделения DOM, поэтому смотрим историю класса узла.
   */
  const pressSelects = async (
    user: ReturnType<typeof userEvent.setup>,
    chip: Element,
  ): Promise<boolean> => {
    chip.addEventListener('click', (event) => event.preventDefault());
    const classes: string[] = [];
    const record = (records: MutationRecord[]): void => {
      for (const { oldValue, target } of records) {
        classes.push(oldValue ?? '', (target as Element).getAttribute('class') ?? '');
      }
    };
    const observer = new MutationObserver(record);
    observer.observe(field(), {
      subtree: true,
      attributeFilter: ['class'],
      attributeOldValue: true,
    });
    // Узел под курсором ProseMirror ищет `elementFromPoint`: раскладки у jsdom нет.
    document.elementFromPoint = () => chip;
    try {
      await user.click(chip);
    } finally {
      document.elementFromPoint = () => null;
    }
    record(observer.takeRecords());
    observer.disconnect();
    return classes.some((name) => name.includes('ProseMirror-selectednode'));
  };

  // Нажатие по чипу не ставит NodeSelection — ни в правке, ни в чтении: иначе
  // первая буква после закрытия шторки заменила бы чип.
  it('never selects the chip node under a press', async () => {
    const user = userEvent.setup();
    const props = { content: NODES, label: 'Текст страницы', ...resolvers };
    const { rerender } = render(<RichTextEditor {...props} editable={false} />);

    expect(await pressSelects(user, await screen.findByRole('link', { name: /DEV-14/ }))).toBe(
      false,
    );
    rerender(<RichTextEditor {...props} editable linksWhileEditing />);
    expect(await pressSelects(user, await screen.findByRole('link', { name: /DEV-14/ }))).toBe(
      false,
    );
  });

  // Без `linksWhileEditing` чип в правке — текст, и нажатие по нему решает
  // умолчание TipTap (`NodeView.stopEvent` своего узла): узел выделяется, как
  // у любого атома, и без сбоев в обработчике.
  it('leaves a press on a plain chip to the default of TipTap', async () => {
    const user = userEvent.setup();
    const errors: unknown[] = [];
    const onError = (event: ErrorEvent): void => {
      errors.push(event.error);
    };
    window.addEventListener('error', onError);
    try {
      render(<RichTextEditor content={NODES} label="Текст страницы" editable {...resolvers} />);
      const chip = await waitFor(() => {
        const found = field().querySelector('[data-task-key="DEV-14"] .ambt-task-chip');
        expect(found).not.toBeNull();
        return found as Element;
      });

      expect(await pressSelects(user, chip)).toBe(true);
      expect(errors).toEqual([]);
    } finally {
      window.removeEventListener('error', onError);
    }
  });
});

/** Узел страницы вики — чип K-38 (ADR-074, решение 12, п. 2). */
describe('RichTextEditor (react) — page references', () => {
  const PAGES: RichTextDocument = {
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        content: [
          { type: 'pageRef', attrs: { number: '21' } },
          { type: 'text', text: ' ' },
          { type: 'pageRef', attrs: { number: '91' } },
          { type: 'text', text: ' ' },
          { type: 'pageRef', attrs: { number: '7' } },
          { type: 'text', text: ' ' },
          {
            type: 'pageRef',
            attrs: { number: '21' },
            marks: [{ type: 'link', attrs: { href: 'https://ambt.app' } }],
          },
        ],
      },
    ],
  };
  const resolvePage = (number: string) =>
    number === '21'
      ? { title: 'Протокол', space: 'Разработка', href: '/wiki/p/21?wiki=21' }
      : number === '91'
        ? { unavailable: 'noAccess' as const, pageLabel: 'Страница', noAccessLabel: 'нет доступа' }
        : null;

  it('draws page chips, an unavailable page and the token for the rest', async () => {
    const onClick = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(
      <RichTextEditor
        content={PAGES}
        label="Текст страницы"
        editable={false}
        resolvePage={(number) => {
          const page = resolvePage(number);
          return page && 'href' in page ? { ...page, onClick } : page;
        }}
      />,
    );
    const chip = await screen.findByRole('link', { name: /Протокол/ });
    expect(chip).toHaveAttribute('href', '/wiki/p/21?wiki=21');
    fireEvent.click(chip);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(field()).toHaveTextContent('Страница 91');
    // Сводки нет — токен текстом; узел под ссылкой — тоже токен, без второй ссылки.
    expect(field()).toHaveTextContent('[[wiki:7]]');
    expect(screen.getAllByRole('link')).toHaveLength(2);
    expect(screen.getByRole('link', { name: '[[wiki:21]]' })).toHaveAttribute(
      'href',
      'https://ambt.app',
    );
  });

  it('keeps the chip as text while editing unless links are on', async () => {
    const { unmount } = render(
      <RichTextEditor content={PAGES} label="Текст страницы" resolvePage={resolvePage} />,
    );
    expect(await screen.findByText('Протокол')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Протокол/ })).toBeNull();
    unmount();

    render(
      <RichTextEditor
        content={PAGES}
        label="Текст страницы"
        resolvePage={resolvePage}
        linksWhileEditing
      />,
    );
    expect(await screen.findByRole('link', { name: /Протокол/ })).toHaveAttribute(
      'href',
      '/wiki/p/21?wiki=21',
    );
  });

  // ADR-099, решение 7: чип сообщения K-63 в тексте страницы и задачи.
  describe('message chips', () => {
    const ID = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c11';
    const GONE = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c33';
    const OTHER = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c22';
    const MESSAGES: RichTextDocument = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'messageRef', attrs: { id: ID } },
            { type: 'text', text: ' ' },
            { type: 'messageRef', attrs: { id: GONE } },
            { type: 'text', text: ' ' },
            { type: 'messageRef', attrs: { id: OTHER } },
            { type: 'text', text: ' ' },
            {
              type: 'messageRef',
              attrs: { id: ID },
              marks: [{ type: 'link', attrs: { href: 'https://ambt.app' } }],
            },
          ],
        },
      ],
    };
    const resolveMessage = (id: string) =>
      id === ID
        ? { author: 'Т. Алиев', text: 'Беру', note: '#Релиз 1.6', href: `/chat/c/c-7/m/${id}` }
        : id === GONE
          ? {
              unavailable: 'notFound' as const,
              messageLabel: 'Сообщение',
              notFoundLabel: 'недоступно',
            }
          : null;

    it('draws a chip, an unavailable message and the token for the rest', async () => {
      render(
        <RichTextEditor
          content={MESSAGES}
          label="Текст страницы"
          editable={false}
          resolveMessage={resolveMessage}
        />,
      );

      const chip = await screen.findByRole('link', { name: /Беру/ });
      expect(chip).toHaveAttribute('href', `/chat/c/c-7/m/${ID}`);
      expect(field()).toHaveTextContent('Сообщение· недоступно');
      // Сводки нет — токен текстом; узел под ссылкой — тоже токен, без второй ссылки.
      expect(field()).toHaveTextContent(`[[chat:${OTHER}]]`);
      expect(screen.getByRole('link', { name: `[[chat:${ID}]]` })).toHaveAttribute(
        'href',
        'https://ambt.app',
      );
    });

    it('keeps the chip as text while editing unless links are on', async () => {
      const { unmount } = render(
        <RichTextEditor
          content={MESSAGES}
          label="Текст страницы"
          resolveMessage={resolveMessage}
        />,
      );
      expect(await screen.findByText('Беру')).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: /Беру/ })).toBeNull();
      unmount();

      render(
        <RichTextEditor
          content={MESSAGES}
          label="Текст страницы"
          resolveMessage={resolveMessage}
          linksWhileEditing
        />,
      );
      expect(await screen.findByRole('link', { name: /Беру/ })).toHaveAttribute(
        'href',
        `/chat/c/c-7/m/${ID}`,
      );
    });
  });
});
