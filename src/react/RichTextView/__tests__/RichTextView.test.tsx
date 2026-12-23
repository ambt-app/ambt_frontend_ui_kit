import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  type RichTextJSON,
  richTextClassNames,
  richTextFromPlainText,
} from '../../../core/RichText';
import type { RichTextViewProps } from '../model/types';
import { RichTextView } from '../RichTextView';

const PERSON = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c11';
/** `blocks` — общая фикстура трекера; `checklist` — своя: чек-листы в цитате и в списке. */
const FILES: Record<string, string> = {
  blocks: 'src/editor/fixtures/tracker/projection/kit_blocks.json',
  checklist: 'src/react/RichTextView/__tests__/checklist.json',
};
const fixture = (name: string): RichTextJSON =>
  (
    JSON.parse(readFileSync(join(process.cwd(), FILES[name] ?? ''), 'utf8')) as {
      doc: RichTextJSON;
    }
  ).doc;

const resolvers: Pick<RichTextViewProps, 'resolvePerson' | 'resolveTask' | 'resolvePage'> = {
  resolvePerson: (id) =>
    id === PERSON
      ? { label: 'Д. Соколова', href: '/u/1', ariaLabel: 'Открыть карточку: Д. Соколова' }
      : null,
  resolveTask: (key) =>
    key === 'DEV-14' || key === 'DEV-31'
      ? { href: `#${key}`, title: 'Отключить старый кластер', status: 'К выполнению', type: 'task' }
      : null,
  resolvePage: (number) => (number === '128' ? { href: '#p128', title: 'Протокол встречи' } : null),
};

const p = (...content: RichTextJSON[]): RichTextJSON => ({ type: 'paragraph', content });
const doc = (...content: RichTextJSON[]): RichTextJSON => ({ type: 'doc', content });

describe('RichTextView (react, K-55)', () => {
  it('builds elements without HTML injection', () => {
    const source = readFileSync(
      join(process.cwd(), 'src/react/RichTextView/RichTextView.tsx'),
      'utf8',
    );
    expect(source).not.toMatch(/dangerouslySetInnerHTML|innerHTML/);

    const { container } = render(
      <RichTextView
        content={doc(p({ type: 'text', text: '<img src=x onerror=alert(1)><script>x</script>' }))}
      />,
    );
    expect(container.querySelector('img, script')).toBeNull();
    expect(container).toHaveTextContent('<img src=x onerror=alert(1)><script>x</script>');
  });

  it('renders the blocks with the editor classes and tags', () => {
    const { container } = render(<RichTextView content={fixture('blocks')} profile="tracker" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveClass(
      richTextClassNames.root,
      richTextClassNames.rootReadOnly,
      richTextClassNames.rootTracker,
    );
    const content = root.querySelector(`.${richTextClassNames.content}`) as HTMLElement;
    expect(content.querySelector('h2')).toHaveTextContent('Что делаем');
    expect(content.querySelector('h4')).toHaveTextContent('План');
    expect(content.querySelector('strong')).toHaveTextContent('проверку токена');
    expect(content.querySelector('p code')).toHaveTextContent('gateway');
    expect(content.querySelector('s')).toHaveTextContent('старое');
    expect(content.querySelector('em')).toHaveTextContent('новое');
    expect(content.querySelector('blockquote ul li')).toHaveTextContent('команда А');
    expect(screen.getByRole('region', { name: 'Code block' })).toHaveTextContent('# ждём 200');
    expect(content.querySelector('.tableWrapper th')).toHaveTextContent('Стенд');
    expect(content.querySelector('hr')).not.toBeNull();
    expect(content.querySelectorAll('ul[data-type="taskList"] > li[data-checked]')).toHaveLength(2);
  });

  it('keeps the list start and the http(s) links only', () => {
    render(
      <RichTextView
        content={doc(
          {
            type: 'orderedList',
            attrs: { start: 3 },
            content: [{ type: 'listItem', content: [p({ type: 'text', text: 'три' })] }],
          },
          p(
            {
              type: 'text',
              text: 'вики ',
              marks: [{ type: 'link', attrs: { href: 'https://x.example/a' } }],
            },
            {
              type: 'text',
              text: 'стенда',
              marks: [{ type: 'bold' }, { type: 'link', attrs: { href: 'https://x.example/a' } }],
            },
            { type: 'text', text: ' и ' },
            {
              type: 'text',
              text: 'опасная',
              marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }],
            },
          ),
        )}
      />,
    );
    expect(screen.getByRole('list')).toHaveAttribute('start', '3');
    const link = screen.getByRole('link', { name: 'вики стенда' });
    expect(link).toHaveAttribute('href', 'https://x.example/a');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.queryByRole('link', { name: 'опасная' })).toBeNull();
    expect(screen.getByText('опасная')).toBeInTheDocument();
  });

  it('draws chips for known keys and pages, text for unknown ones', () => {
    render(
      <RichTextView
        content={richTextFromPlainText(
          `DEV-14 и ISO-9001, [[wiki:128]] и [[wiki:9]], @[${PERSON}]`,
        )}
        {...resolvers}
      />,
    );
    expect(screen.getByRole('link', { name: /DEV-14/ })).toHaveAttribute('href', '#DEV-14');
    expect(screen.queryByRole('link', { name: /ISO-9001/ })).toBeNull();
    expect(screen.getByText(/ISO-9001/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Протокол встречи/ })).toHaveAttribute('href', '#p128');
    expect(screen.getByText(/\[\[wiki:9\]\]/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Открыть карточку: Д. Соколова' })).toHaveAttribute(
      'href',
      '/u/1',
    );
  });

  it('shows the old plain text as it was written', () => {
    const { container } = render(
      <RichTextView content={richTextFromPlainText('# 1 — логи *gateway*\n- [ ] не чек-лист')} />,
    );
    expect(container.querySelector('h2, h3, h4, em, input')).toBeNull();
    expect(container.querySelector('br')).not.toBeNull();
    expect(container).toHaveTextContent('# 1 — логи *gateway*- [ ] не чек-лист');
  });

  it('opens the person card on a plain click and keeps a former member as text', async () => {
    const user = userEvent.setup();
    const onOpenPerson = vi.fn();
    render(
      <RichTextView
        content={doc(
          p(
            { type: 'mention', attrs: { id: PERSON } },
            { type: 'text', text: ' и ' },
            { type: 'mention', attrs: { id: '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c99' } },
          ),
        )}
        resolvePerson={(id) => (id === PERSON ? { label: 'Д. Соколова' } : null)}
        onOpenPerson={onOpenPerson}
        labels={{ formerPerson: 'Бывший участник' }}
      />,
    );
    await user.click(screen.getByRole('button', { name: '@Д. Соколова' }));
    expect(onOpenPerson).toHaveBeenCalledWith(PERSON);
    expect(screen.getByText('@Бывший участник')).toHaveClass(richTextClassNames.mentionFormer);
  });
});

describe('RichTextView — checklist (ADR-078, decision 8)', () => {
  it('toggles an item with its document index and projection text', async () => {
    const user = userEvent.setup();
    const onToggleTaskItem = vi.fn();
    render(<RichTextView content={fixture('checklist')} onToggleTaskItem={onToggleTaskItem} />);
    const boxes = screen.getAllByRole('checkbox');
    expect(boxes).toHaveLength(5);
    expect(boxes[0]).toBeChecked();
    expect(boxes[1]).toHaveAccessibleName('Перенести проверку токена и заголовок');

    await user.click(boxes[1] as HTMLElement);
    expect(onToggleTaskItem).toHaveBeenLastCalledWith(
      1,
      true,
      'Перенести проверку токена\nи заголовок',
    );
    // Пункт в цитате — четвёртый в обходе документа.
    await user.click(boxes[3] as HTMLElement);
    expect(onToggleTaskItem).toHaveBeenLastCalledWith(3, false, '[[wiki：5]] в цитате');
  });

  it('keeps a foreign checklist read-only and focusable with a note', async () => {
    const user = userEvent.setup();
    const onToggleTaskItem = vi.fn();
    render(
      <RichTextView
        content={fixture('checklist')}
        onToggleTaskItem={onToggleTaskItem}
        taskItems="readOnly"
        taskItemsNote="отмечает только автор"
      />,
    );
    const box = screen.getByRole('checkbox', {
      name: 'Поднять шлюз на стенде · отмечает только автор',
    });
    expect(box).toHaveAttribute('aria-disabled', 'true');
    expect(box).toHaveClass(richTextClassNames.checkReadOnly);
    await user.click(box);
    expect(box).toBeChecked();
    expect(onToggleTaskItem).not.toHaveBeenCalled();
  });

  // Пустой пункт (пятый в `checklist.json`) — имя по номеру, а не флажок без
  // имени (ревью #134); с хвостом `taskItemsNote`, если не отмечается.
  it('names an empty item by its number', () => {
    const { rerender } = render(
      <RichTextView
        content={fixture('checklist')}
        onToggleTaskItem={vi.fn()}
        labels={{ emptyTaskItem: 'Пустой пункт' }}
      />,
    );
    expect(screen.getAllByRole('checkbox')[4]).toHaveAccessibleName('Пустой пункт 5');
    rerender(
      <RichTextView
        content={fixture('checklist')}
        taskItemsNote="задача в архиве"
        taskItems="disabled"
      />,
    );
    expect(screen.getAllByRole('checkbox')[4]).toHaveAccessibleName(
      'Empty item 5 · задача в архиве',
    );
  });

  it('is read-only without a handler and pale in the archive', () => {
    const { rerender } = render(<RichTextView content={fixture('checklist')} />);
    expect(screen.getAllByRole('checkbox')[0]).toHaveClass(richTextClassNames.checkReadOnly);
    rerender(<RichTextView content={fixture('checklist')} taskItems="disabled" />);
    const list = screen.getAllByRole('list')[0] as HTMLElement;
    expect(within(list).getAllByRole('checkbox')[0]).toHaveClass(richTextClassNames.checkDisabled);
  });
});

describe('RichTextView — image (ADR-090, decision 7)', () => {
  const ID = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
  const GONE = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6e';
  const img = (attachmentId: string, caption: string | null = null, width = 'full') => ({
    type: 'image',
    attrs: { attachmentId, width, caption },
  });
  const resolveImage = vi.fn((id: string) =>
    id === ID ? { src: '/api/tracker/attachments/1/content', name: 'вход-502.png' } : null,
  );
  const labels = { imageMissing: 'Картинка удалена', openImage: 'Открыть картинку' };

  it('draws a known image lazily, opens it with the viewer', async () => {
    const onOpenImage = vi.fn();
    render(
      <RichTextView
        profile="tracker"
        content={doc(p({ type: 'text', text: 'Вход:' }), img(ID, '502 после входа', 'small'))}
        resolveImage={resolveImage}
        onOpenImage={onOpenImage}
        labels={labels}
      />,
    );
    const button = screen.getByRole('button', {
      name: 'Открыть картинку вход-502.png · 502 после входа',
    });
    const picture = button.querySelector('img');
    expect(picture).toHaveAttribute('src', '/api/tracker/attachments/1/content');
    expect(picture).toHaveAttribute('loading', 'lazy');
    expect(picture).toHaveAttribute('alt', '');
    expect(button.closest('figure')).toHaveClass(richTextClassNames.imageSmall);
    expect(screen.getByText('502 после входа').tagName).toBe('FIGCAPTION');
    await userEvent.setup().click(button);
    expect(onOpenImage).toHaveBeenCalledWith(ID);
  });

  it('is a plain image without a viewer', () => {
    render(<RichTextView content={doc(img(ID))} resolveImage={resolveImage} labels={labels} />);
    expect(screen.getByRole('img', { name: 'вход-502.png' })).toHaveAttribute('loading', 'lazy');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('shows «Image deleted» without a request and keeps the caption', () => {
    const { container } = render(
      <RichTextView
        profile="tracker"
        content={doc(img(GONE, 'схема'))}
        resolveImage={resolveImage}
        labels={labels}
      />,
    );
    expect(screen.getByRole('img', { name: 'Картинка удалена' })).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText('схема')).toBeInTheDocument();
  });

  it('shows «Image deleted» in English by default and without a resolver', () => {
    render(<RichTextView content={doc(img(ID))} />);
    expect(screen.getByRole('img', { name: 'Image deleted' })).toBeInTheDocument();
  });

  // ADR-099, решение 7: узел `messageRef` — чип K-63, сводки нет — токен текстом.
  it('draws message chips, the state of an unavailable one and the token for the rest', () => {
    const ID = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c11';
    const OTHER = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c22';
    const GONE = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c33';
    const ref = (id: string, marks?: RichTextJSON['marks']): RichTextJSON =>
      marks ? { type: 'messageRef', attrs: { id }, marks } : { type: 'messageRef', attrs: { id } };
    const { container } = render(
      <RichTextView
        profile="chat"
        content={doc(
          p(
            ref(ID),
            { type: 'text', text: ' ' },
            ref(GONE),
            { type: 'text', text: ' ' },
            ref(OTHER),
            { type: 'text', text: ' ' },
            ref(ID, [{ type: 'code' }]),
          ),
        )}
        resolveMessage={(id) =>
          id === ID
            ? { href: `/chat/c/c-7/m/${id}`, author: 'Т. Алиев', text: 'Беру', note: '#Релиз 1.6' }
            : id === GONE
              ? { unavailable: 'notFound', messageLabel: 'Сообщение', notFoundLabel: 'недоступно' }
              : null
        }
      />,
    );

    expect(screen.getByRole('link', { name: /Беру/ })).toHaveAttribute(
      'href',
      `/chat/c/c-7/m/${ID}`,
    );
    expect(container).toHaveTextContent('Сообщение· недоступно');
    // Сводки нет и узел в коде — токен текстом.
    expect(container).toHaveTextContent(`[[chat:${OTHER}]]`);
    expect(container).toHaveTextContent(`[[chat:${ID}]]`);
    expect(container.querySelectorAll('a')).toHaveLength(1);
  });

  // ADR-104, решение 1; CH-8.3: упоминание отдела и @канал в тексте сообщения.
  describe('group mentions', () => {
    const DEPARTMENT = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c22';
    const GONE = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c99';
    const group = (...content: RichTextJSON[]) => doc(p(...content));
    const dept = (id: string, marks?: RichTextJSON['marks']): RichTextJSON =>
      marks
        ? { type: 'departmentMention', attrs: { id }, marks }
        : { type: 'departmentMention', attrs: { id } };
    const resolveDepartment: RichTextViewProps['resolveDepartment'] = (id) =>
      id === DEPARTMENT ? { label: 'Бэкенд', ariaLabel: 'Участники отдела: Бэкенд' } : null;

    it('opens the department list from the chip, with the id and the chip itself', async () => {
      const onOpenDepartment = vi.fn();
      render(
        <RichTextView
          profile="chat"
          content={group(dept(DEPARTMENT))}
          resolveDepartment={resolveDepartment}
          onOpenDepartment={onOpenDepartment}
        />,
      );

      const chip = screen.getByRole('button', { name: 'Участники отдела: Бэкенд' });
      expect(chip).toHaveTextContent('@Бэкенд');
      expect(chip).toHaveClass('ambt-rich-text__mention', 'ambt-rich-text__mention--link');
      await userEvent.click(chip);
      expect(onOpenDepartment).toHaveBeenCalledWith(DEPARTMENT, chip);
    });

    it('shows a department without a card as plain text, not a button', () => {
      render(
        <RichTextView
          profile="chat"
          content={group(dept(DEPARTMENT))}
          resolveDepartment={resolveDepartment}
        />,
      );

      expect(screen.queryByRole('button')).toBeNull();
      expect(screen.getByText('@Бэкенд')).not.toHaveClass('ambt-rich-text__mention--link');
    });

    it('shows a deleted department on --s2 without a transition', () => {
      const onOpenDepartment = vi.fn();
      render(
        <RichTextView
          profile="chat"
          content={group(dept(GONE), { type: 'text', text: ' ' }, dept(DEPARTMENT))}
          resolveDepartment={(id) =>
            id === DEPARTMENT ? { label: 'Бэкенд', deleted: true } : resolveDepartment(id)
          }
          onOpenDepartment={onOpenDepartment}
          labels={{ deletedDepartment: 'Удалённый отдел' }}
        />,
      );

      // Нет у резолвера и помеченный deleted — один вид: подпись кита, --s2, не кнопка.
      const chips = screen.getAllByText('@Удалённый отдел');
      expect(chips).toHaveLength(2);
      for (const chip of chips) {
        expect(chip).toHaveClass('ambt-rich-text__mention--former');
      }
      expect(screen.queryByRole('button')).toBeNull();
    });

    it('draws @channel as text, in English by default and in the language of the labels', () => {
      const { container, rerender } = render(
        <RichTextView profile="chat" content={group({ type: 'channelMention' })} />,
      );
      expect(screen.getByText('@channel')).toHaveClass('ambt-rich-text__mention');
      expect(container.querySelector('[data-channel-mention]')).not.toBeNull();

      rerender(
        <RichTextView
          profile="chat"
          content={group({ type: 'channelMention' })}
          labels={{ channelMention: 'канал' }}
          onOpenDepartment={vi.fn()}
        />,
      );
      expect(screen.getByText('@канал')).not.toHaveClass('ambt-rich-text__mention--link');
      expect(screen.queryByRole('button')).toBeNull();
    });

    it('shows a department under a link as text', () => {
      const linked: RichTextJSON['marks'] = [{ type: 'link', attrs: { href: 'https://ambt.app' } }];
      render(
        <RichTextView
          profile="chat"
          content={group(dept(DEPARTMENT, linked))}
          resolveDepartment={resolveDepartment}
          onOpenDepartment={vi.fn()}
        />,
      );

      expect(screen.queryByRole('button')).toBeNull();
      expect(screen.getByText('@Бэкенд')).not.toHaveClass('ambt-rich-text__mention--link');
    });
  });

  // CH-8.3.1: упоминание меня — заливка --accent; в своём пузыре остальные без подложки.
  describe('me and the own bubble', () => {
    const mention: RichTextJSON = { type: 'mention', attrs: { id: PERSON } };

    it('fills the mention of me and only it', () => {
      const { rerender } = render(
        <RichTextView
          profile="chat"
          content={doc(p(mention))}
          resolvePerson={() => ({ label: 'К. Кузнецова', self: true })}
        />,
      );
      expect(screen.getByText('@К. Кузнецова')).toHaveClass('ambt-rich-text__mention--self');

      rerender(
        <RichTextView
          profile="chat"
          content={doc(p(mention))}
          resolvePerson={() => ({ label: 'Т. Алиев' })}
        />,
      );
      expect(screen.getByText('@Т. Алиев')).not.toHaveClass('ambt-rich-text__mention--self');

      // Ушедшему заливки нет, даже если признак пришёл.
      rerender(
        <RichTextView
          profile="chat"
          content={doc(p(mention))}
          resolvePerson={() => ({ label: 'x', former: true, self: true })}
        />,
      );
      expect(screen.getByText('@Former member')).not.toHaveClass('ambt-rich-text__mention--self');
    });

    it('marks the text of the own bubble, and only when asked', () => {
      const { container, rerender } = render(
        <RichTextView profile="chat" content={doc(p(mention))} ownBubble />,
      );
      expect(container.firstElementChild).toHaveClass('ambt-rich-text--own-bubble');

      rerender(<RichTextView profile="chat" content={doc(p(mention))} />);
      expect(container.firstElementChild).not.toHaveClass('ambt-rich-text--own-bubble');
    });
  });

  it('gives the chat profile the compact text of the tracker', () => {
    const { container } = render(
      <RichTextView profile="chat" content={doc(p({ type: 'text', text: 'привет' }))} />,
    );

    expect(container.firstElementChild).toHaveClass('ambt-rich-text--tracker');
    // Лента: сообщение целиком, без роста и прокрутки поля набора.
    expect(container.firstElementChild).not.toHaveClass('ambt-rich-text--chat');
  });
});
