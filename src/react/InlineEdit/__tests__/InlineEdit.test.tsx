import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, type Ref, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { inlineEditClassNames } from '../../../core';
import { Comment } from '../../Comment';
import { Drawer } from '../../Drawer';
import { InlineEdit } from '../InlineEdit';
import type { InlineEditProps } from '../model/types';

const TITLE = 'Починить импорт CSV';
const EDIT_TITLE = 'Нажмите, чтобы изменить название';

type HarnessProps = Partial<Omit<InlineEditProps, 'value' | 'editing'>> & {
  initialValue?: string;
  initialEditing?: boolean;
};

/** Потребитель в миниатюре: держит черновик и режим, как карточка задачи. */
const Harness = ({
  initialValue = TITLE,
  initialEditing = false,
  onChange,
  onEditingChange,
  ...props
}: HarnessProps) => {
  const [value, setValue] = useState(initialValue);
  const [editing, setEditing] = useState(initialEditing);
  return (
    <InlineEdit
      {...props}
      value={value}
      editing={editing}
      onChange={(next) => {
        onChange?.(next);
        setValue(next);
      }}
      onEditingChange={(next) => {
        onEditingChange?.(next);
        setEditing(next);
      }}
    />
  );
};

describe('InlineEdit', () => {
  describe('at rest', () => {
    // Покой — кнопка, а не `div` прототипа (:1099): её достать с клавиатуры.
    it('is a button named by the visible value and described by the edit label', () => {
      render(<Harness editLabel={EDIT_TITLE} />);
      const trigger = screen.getByRole('button', { name: TITLE });

      expect(trigger).toHaveAccessibleDescription(EDIT_TITLE);
      expect(trigger).toHaveAttribute('title', EDIT_TITLE);
      // Описание — связью, а не одним `title`: jsdom, как и часть скринридеров, берёт
      // `title` запасным описанием, и без этой проверки пропажа связи прошла бы молча.
      const description = document.getElementById(trigger.getAttribute('aria-describedby') ?? '');
      expect(description).toHaveTextContent(EDIT_TITLE);
    });

    it('shows the empty text for an empty value', () => {
      const { container } = render(
        <Harness initialValue="" variant="body" multiline emptyText="Описание не заполнено" />,
      );

      expect(screen.getByRole('button', { name: 'Описание не заполнено' })).toBeInTheDocument();
      expect(container.firstChild).toHaveClass(inlineEditClassNames.empty);
    });

    // Имя пустой кнопке даёт `title`: описание той же строкой прочлось бы дважды.
    it('names a trigger without visible text by the edit label', () => {
      render(<Harness initialValue="" editLabel="Нажмите, чтобы изменить описание" />);

      expect(
        screen.getByRole('button', { name: 'Нажмите, чтобы изменить описание' }),
      ).toBeInTheDocument();
    });

    // Кнопка без текста — одни поля и рамка, 8px: мышью её не найти.
    it('falls back to the placeholder for an empty value without an empty text', () => {
      const { container } = render(<Harness initialValue="" placeholder="Название задачи" />);

      expect(screen.getByRole('button', { name: 'Название задачи' })).toBeInTheDocument();
      expect(container.firstChild).toHaveClass(inlineEditClassNames.empty);
    });

    it('passes the ref and the className to the root', () => {
      const ref = createRef<HTMLDivElement>();
      render(
        <InlineEdit
          ref={ref}
          className="task-title"
          value={TITLE}
          editing={false}
          onChange={vi.fn()}
          onEditingChange={vi.fn()}
        />,
      );

      expect(ref.current).toHaveClass(inlineEditClassNames.root, 'task-title');
    });

    // Архив: только текст, `editing` ничего не открывает.
    it('renders plain text when read-only', () => {
      render(<Harness readOnly initialEditing />);

      expect(screen.getByText(TITLE)).toHaveClass(inlineEditClassNames.text);
      expect(screen.queryByRole('button')).toBeNull();
      expect(screen.queryByRole('textbox')).toBeNull();
    });
  });

  describe('entering', () => {
    // Прототип :2066: фокус и каретка в конец. Поле — `textarea`: в `input` jsdom сам
    // ставит каретку в конец при записи значения, и работу компонента не было бы видно.
    it('opens the field on click with the caret at the end', async () => {
      const user = userEvent.setup();
      const onEditingChange = vi.fn();
      render(<Harness variant="body" multiline onEditingChange={onEditingChange} />);

      await user.click(screen.getByRole('button', { name: TITLE }));
      const field = screen.getByRole('textbox') as HTMLTextAreaElement;

      expect(onEditingChange).toHaveBeenLastCalledWith(true);
      expect(field).toHaveFocus();
      expect(field.selectionStart).toBe(TITLE.length);
      expect(field.selectionEnd).toBe(TITLE.length);
    });

    it('opens the field from the keyboard', async () => {
      const user = userEvent.setup();
      render(<Harness />);

      await user.tab();
      await user.keyboard('{Enter}');

      expect(screen.getByRole('textbox')).toHaveFocus();
    });

    it('focuses a field that mounts already editing', () => {
      render(<Harness initialEditing />);

      expect(screen.getByRole('textbox')).toHaveFocus();
    });

    it('shows the hint only while editing and describes the field with it', async () => {
      const user = userEvent.setup();
      const hint = '⌘↵ сохранить · Esc отменить';
      render(<Harness variant="body" multiline hint={hint} />);

      expect(screen.queryByText(hint)).toBeNull();

      await user.click(screen.getByRole('button'));

      expect(screen.getByRole('textbox')).toHaveAccessibleDescription(hint);
    });
  });

  describe('editing', () => {
    it('reports every keystroke', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<Harness onChange={onChange} />);

      await user.click(screen.getByRole('button'));
      await user.keyboard('!!');

      expect(onChange.mock.calls).toEqual([[`${TITLE}!`], [`${TITLE}!!`]]);
    });

    // Выход без правки: значение то же — наружу оно не уходит, закрывается только поле.
    it.each(['{Enter}', '{Escape}'])('does not report an unchanged value on %s', async (key) => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      const onEditingChange = vi.fn();
      render(<Harness onChange={onChange} onEditingChange={onEditingChange} />);

      await user.click(screen.getByRole('button'));
      await user.keyboard(key);

      expect(onEditingChange).toHaveBeenLastCalledWith(false);
      expect(onChange).not.toHaveBeenCalled();
    });

    // Без `fieldLabel` поле называл бы только `placeholder`, а без него — никто.
    it('names the field by the field label', () => {
      render(<Harness initialEditing fieldLabel="Название задачи" />);

      expect(screen.getByRole('textbox', { name: 'Название задачи' })).toHaveFocus();
    });

    // Прототип :2683.
    it('commits a single-line field on Enter and returns the focus to the trigger', async () => {
      const user = userEvent.setup();
      const onEditingChange = vi.fn();
      render(<Harness onEditingChange={onEditingChange} />);

      await user.click(screen.getByRole('button'));
      await user.keyboard(' с BOM{Enter}');

      expect(onEditingChange).toHaveBeenLastCalledWith(false);
      expect(screen.getByRole('button', { name: `${TITLE} с BOM` })).toHaveFocus();
    });

    // Прототип :2683; `defaultPrevented` — контракт кита: шторка такой Esc пропускает.
    it('cancels on Escape back to the snapshot and marks the key as handled', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<Harness onChange={onChange} />);

      await user.click(screen.getByRole('button'));
      await user.keyboard(' черновик');
      const notPrevented = fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });

      expect(notPrevented).toBe(false);
      expect(onChange).toHaveBeenLastCalledWith(TITLE);
      expect(screen.getByRole('button', { name: TITLE })).toHaveFocus();
    });

    it('keeps the drawer open on the Escape it handled', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      render(
        <Drawer open title="Задача" closeLabel="Закрыть" onClose={onClose}>
          <Harness />
        </Drawer>,
      );

      await user.click(screen.getByRole('button', { name: TITLE }));
      await user.keyboard('{Escape}');

      expect(screen.queryByRole('textbox')).toBeNull();
      expect(onClose).not.toHaveBeenCalled();

      await user.keyboard('{Escape}');
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    // Прототип :2682. Фокус остаётся там, куда щёлкнули: плашка, поповер.
    it('commits on blur without taking the focus back', async () => {
      const user = userEvent.setup();
      const onEditingChange = vi.fn();
      render(
        <>
          <Harness onEditingChange={onEditingChange} />
          <button type="button">Рядом</button>
        </>,
      );

      await user.click(screen.getByRole('button', { name: TITLE }));
      await user.keyboard('!');
      await user.click(screen.getByRole('button', { name: 'Рядом' }));

      expect(onEditingChange).toHaveBeenLastCalledWith(false);
      expect(screen.getByRole('button', { name: `${TITLE}!` })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Рядом' })).toHaveFocus();
    });

    // Флаг выхода сбрасывается на входе: иначе вторая правка уходом фокуса не фиксировалась бы.
    it('commits on blur in a later editing session too', async () => {
      const user = userEvent.setup();
      render(
        <>
          <Harness />
          <button type="button">Рядом</button>
        </>,
      );

      await user.click(screen.getByRole('button', { name: TITLE }));
      await user.keyboard('{Enter}');
      await user.click(screen.getByRole('button', { name: TITLE }));
      await user.keyboard('!');
      await user.click(screen.getByRole('button', { name: 'Рядом' }));

      expect(screen.queryByRole('textbox')).toBeNull();
      expect(screen.getByRole('button', { name: `${TITLE}!` })).toBeInTheDocument();
    });

    // Прототип :2682: пустой заголовок не сохраняется.
    it('reverts an emptied required value to the snapshot', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<Harness required onChange={onChange} />);

      await user.click(screen.getByRole('button'));
      await user.clear(screen.getByRole('textbox'));
      await user.keyboard('   {Enter}');

      expect(onChange).toHaveBeenLastCalledWith(TITLE);
      expect(screen.getByRole('button', { name: TITLE })).toBeInTheDocument();
    });

    it('keeps an emptied value that is not required', async () => {
      const user = userEvent.setup();
      render(<Harness emptyText="Без названия" />);

      await user.click(screen.getByRole('button'));
      await user.clear(screen.getByRole('textbox'));
      await user.keyboard('{Enter}');

      expect(screen.getByRole('button', { name: 'Без названия' })).toBeInTheDocument();
    });

    it('keeps a non-empty value as typed, without trimming', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<Harness required onChange={onChange} />);

      await user.click(screen.getByRole('button'));
      await user.keyboard('  {Enter}');

      expect(onChange).toHaveBeenLastCalledWith(`${TITLE}  `);
    });

    // Прототип :2684: простой Enter в описании — перенос строки.
    it('breaks the line on Enter in a multiline field', async () => {
      const user = userEvent.setup();
      const onEditingChange = vi.fn();
      render(<Harness variant="body" multiline onEditingChange={onEditingChange} />);

      await user.click(screen.getByRole('button'));
      await user.keyboard('{Enter}');

      expect(screen.getByRole('textbox')).toHaveValue(`${TITLE}\n`);
      expect(onEditingChange).not.toHaveBeenCalledWith(false);
    });

    it.each([
      ['Cmd', '{Meta>}{Enter}{/Meta}'],
      ['Ctrl', '{Control>}{Enter}{/Control}'],
    ])('commits a multiline field on %s+Enter', async (_, keys) => {
      const user = userEvent.setup();
      render(<Harness variant="body" multiline />);

      await user.click(screen.getByRole('button'));
      await user.keyboard(keys);

      expect(screen.queryByRole('textbox')).toBeNull();
      expect(screen.getByRole('button', { name: TITLE })).toHaveFocus();
    });

    it.each([
      ['a running composition', { isComposing: true }],
      ['the Safari confirmation', { keyCode: 229 }],
    ])('leaves Enter of %s to the IME', (_, init) => {
      render(<Harness initialEditing />);

      const notPrevented = fireEvent.keyDown(screen.getByRole('textbox'), {
        key: 'Enter',
        ...init,
      });

      expect(notPrevented).toBe(true);
      expect(screen.getByRole('textbox')).toBeInTheDocument();
    });

    // Снимок — значение на входе в правку (прототип :2678), а не на монтировании.
    it('takes the snapshot when editing starts', () => {
      const onChange = vi.fn();
      const props = { onChange, onEditingChange: vi.fn() };
      const { rerender } = render(<InlineEdit {...props} value="Было" editing={false} />);

      rerender(<InlineEdit {...props} value="На входе" editing={false} />);
      rerender(<InlineEdit {...props} value="На входе" editing />);
      rerender(<InlineEdit {...props} value="Набрано" editing />);
      fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });

      expect(onChange).toHaveBeenCalledExactlyOnceWith('На входе');
    });

    // Поле снимают, пока оно в фокусе, и часть браузеров отдаёт на это `blur`.
    it('ignores the blur of a field it has already left', () => {
      const props = { onChange: vi.fn(), onEditingChange: vi.fn() };
      const { rerender } = render(<InlineEdit {...props} value="На входе" editing />);
      rerender(<InlineEdit {...props} value="Набрано" editing />);
      const field = screen.getByRole('textbox');

      fireEvent.keyDown(field, { key: 'Escape' });
      fireEvent.blur(field);

      expect(props.onEditingChange).toHaveBeenCalledOnce();
      expect(props.onChange).toHaveBeenCalledExactlyOnceWith('На входе');
    });
  });
  // K-33, TW-14.41: ошибка правки блокирует фиксацию.
  describe('with an error', () => {
    const TOO_LONG = 'Не длиннее 10 000 символов.';

    it('marks the field invalid and reads the error before the hint', () => {
      const { container } = render(
        <Harness
          initialEditing
          variant="body"
          multiline
          fieldLabel="Описание"
          hint="Esc отменить"
          error={TOO_LONG}
        />,
      );
      const field = screen.getByRole('textbox', { name: 'Описание' });

      expect(field).toHaveAttribute('aria-invalid', 'true');
      expect(field).toHaveAccessibleDescription(`${TOO_LONG} Esc отменить`);
      expect(screen.getByRole('alert')).toHaveTextContent(TOO_LONG);
      expect(screen.getByRole('alert')).toHaveClass(inlineEditClassNames.errorMessage);
      expect(container.firstChild).toHaveClass(inlineEditClassNames.error);
    });

    it('does not commit on Cmd/Ctrl+Enter or Enter', () => {
      const onEditingChange = vi.fn();
      render(
        <>
          <Harness
            initialEditing
            multiline
            fieldLabel="Описание"
            error={TOO_LONG}
            onEditingChange={onEditingChange}
          />
          <Harness initialEditing fieldLabel="Название" error={TOO_LONG} />
        </>,
      );
      const body = screen.getByRole('textbox', { name: 'Описание' });
      const title = screen.getByRole('textbox', { name: 'Название' });

      expect(fireEvent.keyDown(body, { key: 'Enter', metaKey: true })).toBe(false);
      expect(fireEvent.keyDown(body, { key: 'Enter', ctrlKey: true })).toBe(false);
      expect(fireEvent.keyDown(title, { key: 'Enter' })).toBe(false);

      expect(onEditingChange).not.toHaveBeenCalled();
      expect(body).toBeInTheDocument();
      expect(title).toBeInTheDocument();
    });

    it('stays open when the focus leaves', () => {
      const onEditingChange = vi.fn();
      render(<Harness initialEditing error={TOO_LONG} onEditingChange={onEditingChange} />);

      fireEvent.blur(screen.getByRole('textbox'));

      expect(onEditingChange).not.toHaveBeenCalled();
      expect(screen.getByRole('alert')).toHaveTextContent(TOO_LONG);
    });

    it('still cancels on Escape', () => {
      const onChange = vi.fn();
      const props = { onChange, onEditingChange: vi.fn() };
      const { rerender } = render(<InlineEdit {...props} value="Было" editing error={TOO_LONG} />);
      rerender(<InlineEdit {...props} value="Набрано" editing error={TOO_LONG} />);

      fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });

      expect(onChange).toHaveBeenCalledExactlyOnceWith('Было');
      expect(props.onEditingChange).toHaveBeenCalledExactlyOnceWith(false);
    });

    // Ревью #101: после щелчка по ошибке фокус не в поле, а Esc обещан подсказкой.
    it('cancels on Escape outside the field and keeps the drawer open', () => {
      const onChange = vi.fn();
      const onClose = vi.fn();
      const props = { onChange, onEditingChange: vi.fn() };
      const { rerender } = render(
        <Drawer open title="Задача" closeLabel="Закрыть" onClose={onClose}>
          <InlineEdit {...props} value="Было" editing error={TOO_LONG} />
        </Drawer>,
      );
      rerender(
        <Drawer open title="Задача" closeLabel="Закрыть" onClose={onClose}>
          <InlineEdit {...props} value="Набрано" editing error={TOO_LONG} />
        </Drawer>,
      );
      fireEvent.blur(screen.getByRole('textbox'));

      const notPrevented = fireEvent.keyDown(screen.getByRole('alert'), { key: 'Escape' });

      expect(notPrevented).toBe(false);
      expect(onChange).toHaveBeenCalledExactlyOnceWith('Было');
      expect(props.onEditingChange).toHaveBeenCalledExactlyOnceWith(false);
      expect(onClose).not.toHaveBeenCalled();
    });

    it('handles Escape in the field once', () => {
      const onChange = vi.fn();
      const props = { onChange, onEditingChange: vi.fn() };
      const { rerender } = render(<InlineEdit {...props} value="Было" editing error={TOO_LONG} />);
      rerender(<InlineEdit {...props} value="Набрано" editing error={TOO_LONG} />);

      fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });

      expect(onChange).toHaveBeenCalledExactlyOnceWith('Было');
      expect(props.onEditingChange).toHaveBeenCalledOnce();
    });

    // Гард над шторкой закрывается своим Esc — правку под ним он не откатывает.
    it('leaves Escape in another dialog to that dialog', () => {
      const props = { onChange: vi.fn(), onEditingChange: vi.fn() };
      render(
        <>
          <InlineEdit {...props} value="Набрано" editing error={TOO_LONG} />
          <div role="dialog" aria-label="Гард">
            <button type="button">Вернуться</button>
          </div>
        </>,
      );

      fireEvent.keyDown(screen.getByRole('button', { name: 'Вернуться' }), { key: 'Escape' });

      expect(props.onChange).not.toHaveBeenCalled();
      expect(props.onEditingChange).not.toHaveBeenCalled();
    });

    // Ревью #101, раунд 2: список `Select` в портале, фокус на поле выбора —
    // Esc закрывает список, а не откатывает правку под ним.
    it('leaves Escape to an open listbox or menu elsewhere', () => {
      const props = { onChange: vi.fn(), onEditingChange: vi.fn() };
      const { rerender } = render(
        <>
          <InlineEdit {...props} value="Набрано" editing error={TOO_LONG} />
          <button type="button" aria-expanded="true">
            Исполнитель
          </button>
          <div role="listbox" aria-label="Исполнитель" />
        </>,
      );

      fireEvent.keyDown(screen.getByRole('button', { name: 'Исполнитель' }), { key: 'Escape' });
      expect(props.onEditingChange).not.toHaveBeenCalled();

      rerender(
        <>
          <InlineEdit {...props} value="Набрано" editing error={TOO_LONG} />
          <div role="menu" aria-label="Ещё" />
        </>,
      );
      fireEvent.keyDown(document.body, { key: 'Escape' });
      expect(props.onEditingChange).not.toHaveBeenCalled();

      // Слой закрылся — следующий Esc отменяет правку.
      rerender(<InlineEdit {...props} value="Набрано" editing error={TOO_LONG} />);
      fireEvent.keyDown(document.body, { key: 'Escape' });
      expect(props.onEditingChange).toHaveBeenCalledExactlyOnceWith(false);
    });

    // Ревью #101, раунд 3: Esc в правке комментария отменяет только её.
    it('leaves Escape in a comment editor to that editor', () => {
      const props = { onChange: vi.fn(), onEditingChange: vi.fn() };
      const onCancel = vi.fn();
      render(
        <>
          <InlineEdit {...props} value="Набрано" editing error={TOO_LONG} />
          <Comment
            author="К. Кузнецова"
            time="5 мин назад"
            editing
            draft="Правка комментария"
            onDraftChange={() => undefined}
            onCancel={onCancel}
            editFieldLabel="Изменить комментарий"
          >
            Комментарий
          </Comment>
        </>,
      );

      fireEvent.keyDown(screen.getByRole('textbox', { name: 'Изменить комментарий' }), {
        key: 'Escape',
      });

      expect(onCancel).toHaveBeenCalledOnce();
      expect(props.onChange).not.toHaveBeenCalled();
      expect(props.onEditingChange).not.toHaveBeenCalled();
    });

    // Название сверх предела, Esc в поле описания — отменяется только описание.
    it('leaves Escape in a second inline edit to that edit', () => {
      const title = { onChange: vi.fn(), onEditingChange: vi.fn() };
      const body = { onChange: vi.fn(), onEditingChange: vi.fn() };
      render(
        <>
          <InlineEdit {...title} value="Набрано" editing error={TOO_LONG} fieldLabel="Название" />
          <InlineEdit {...body} value="Описание" editing multiline fieldLabel="Описание" />
        </>,
      );

      fireEvent.keyDown(screen.getByRole('textbox', { name: 'Описание' }), { key: 'Escape' });

      expect(body.onEditingChange).toHaveBeenCalledExactlyOnceWith(false);
      expect(title.onChange).not.toHaveBeenCalled();
      expect(title.onEditingChange).not.toHaveBeenCalled();
    });

    it('commits again once the error is gone', () => {
      const onEditingChange = vi.fn();
      const props = { value: 'Текст', onChange: vi.fn(), onEditingChange };
      const { rerender } = render(<InlineEdit {...props} editing error={TOO_LONG} />);
      rerender(<InlineEdit {...props} editing />);

      fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });

      expect(onEditingChange).toHaveBeenCalledExactlyOnceWith(false);
    });
  });

  // Без ошибки Esc вне поля не наш: поле и так закрылось бы уходом фокуса.
  it('ignores Escape outside the field without an error', () => {
    const props = { onChange: vi.fn(), onEditingChange: vi.fn() };
    render(<InlineEdit {...props} value="Текст" editing />);

    expect(fireEvent.keyDown(document.body, { key: 'Escape' })).toBe(true);
    expect(props.onEditingChange).not.toHaveBeenCalled();
  });

  // TW-14.40, TW-14.43: поле правки растёт до высоты тела шторки.
  describe('autoGrow', () => {
    it('grows a multiline field by its text up to the scrolling container', () => {
      const { container } = render(
        <div data-testid="body" style={{ overflowY: 'auto' }}>
          <Harness initialEditing variant="body" multiline autoGrow fieldLabel="Описание" />
        </div>,
      );
      const body = screen.getByTestId('body');
      const field = screen.getByRole('textbox', { name: 'Описание' }) as HTMLTextAreaElement;
      Object.defineProperty(field, 'scrollHeight', { configurable: true, value: 900 });
      Object.defineProperty(body, 'clientHeight', { configurable: true, value: 600 });
      // Рамка своя у поля: `scrollHeight` её не включает.
      field.style.borderWidth = '1px';

      // Новый ввод — новый расчёт.
      fireEvent.change(field, { target: { value: `${TITLE} и ещё` } });

      expect(container.querySelector(`.${inlineEditClassNames.autoGrow}`)).not.toBeNull();
      expect(field.style.height).toBe('902px');
      expect(field.style.maxHeight).toBe('600px');
    });

    it('leaves the height to the styles without a layout', () => {
      render(<Harness initialEditing multiline autoGrow fieldLabel="Описание" />);
      const field = screen.getByRole('textbox', { name: 'Описание' }) as HTMLTextAreaElement;

      expect(field.style.height).toBe('');
      expect(field.style.maxHeight).toBe('');
    });

    it('does not grow a single-line field', () => {
      const { container } = render(<Harness initialEditing autoGrow fieldLabel="Название" />);

      expect(container.querySelector(`.${inlineEditClassNames.autoGrow}`)).toBeNull();
    });
  });
});

/** Оформленный покой (K-45, X-TW.1): текст со ссылками, вход — «Изменить». */
describe('InlineEdit (react) — rich view', () => {
  const Rich = ({
    fieldRef,
    editButtonLabel,
    onEditingChange,
  }: {
    fieldRef?: Ref<HTMLTextAreaElement | HTMLInputElement>;
    editButtonLabel?: string;
    onEditingChange?: (editing: boolean) => void;
  }) => {
    const [value, setValue] = useState('Схема — в [[wiki:42]]');
    const [editing, setEditing] = useState(false);
    return (
      <InlineEdit
        variant="body"
        multiline
        value={value}
        onChange={setValue}
        editing={editing}
        onEditingChange={(next) => {
          onEditingChange?.(next);
          setEditing(next);
        }}
        label="Описание"
        editButtonText="Изменить"
        editButtonLabel={editButtonLabel}
        fieldLabel="Описание задачи"
        fieldRef={fieldRef}
        renderValue={(text) => (
          <>
            {text.replace(/\[\[wiki:\d+\]\]/, '')}
            <a href="?wiki=42">Комментарии к задачам</a>
          </>
        )}
      />
    );
  };

  it('keeps the links of the rest clickable and enters editing by the button', async () => {
    const user = userEvent.setup();
    const fieldRef = createRef<HTMLTextAreaElement | HTMLInputElement>();
    render(<Rich fieldRef={fieldRef} />);

    expect(screen.getByRole('link', { name: 'Комментарии к задачам' })).toBeInTheDocument();
    expect(screen.getByText('Описание')).toHaveClass(inlineEditClassNames.label);
    const edit = screen.getByRole('button', { name: 'Изменить: Описание' });
    expect(edit.querySelector('svg')).not.toBeNull();

    await user.click(edit);
    const field = screen.getByRole('textbox', { name: 'Описание задачи' });
    expect(field).toHaveValue('Схема — в [[wiki:42]]');
    expect(fieldRef.current).toBe(field);
    expect(screen.queryByRole('button', { name: /Изменить/ })).toBeNull();

    await user.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'Изменить: Описание' })).toHaveFocus();
    expect(fieldRef.current).toBeNull();
  });

  // TaskDrawer: кнопка «Изменить» названа «Изменить описание», а не склейкой.
  it('names the edit button by editButtonLabel', () => {
    render(<Rich editButtonLabel="Изменить описание" />);

    const edit = screen.getByRole('button', { name: 'Изменить описание' });
    expect(edit).toHaveTextContent('Изменить');
    expect(screen.queryByRole('button', { name: 'Изменить: Описание' })).toBeNull();
  });

  // Покой — не кнопка: нажатие на ссылку в тексте открывает её, а не правку.
  it('stays at rest on a press on a link of the text', async () => {
    const user = userEvent.setup();
    const onEditingChange = vi.fn();
    render(<Rich onEditingChange={onEditingChange} />);
    const link = screen.getByRole('link', { name: 'Комментарии к задачам' });
    link.addEventListener('click', (event) => event.preventDefault());

    await user.click(link);

    expect(onEditingChange).not.toHaveBeenCalled();
    expect(screen.queryByRole('textbox')).toBeNull();
  });
});
