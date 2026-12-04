import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { taskChoiceListClassNames as c, SHEET_MEDIA_QUERY } from '../../../core';
import type { TaskChoiceListItem } from '../model/types';
import { TaskChoiceList } from '../TaskChoiceList';

const ITEMS: TaskChoiceListItem[] = [
  ['DEV-48', 'Не работает кнопка входа', 'К выполнению', false],
  ['OPS-17', 'Кнопка входа не реагирует в Safari на телефоне', 'В работе', false],
  ['PRD-3', 'Вход с телефона: кнопка под клавиатурой', 'Выпущено', true],
  ['DEV-16', 'Индикатор перехода на кнопках входа', 'Ревью', false],
  ['OPS-15', 'Разметка кнопок входа на мобильной версии', 'К выполнению', false],
  ['DEV-9', 'Шестая строка выдачи', 'К выполнению', false],
].map(([taskKey, title, column, done]) => ({
  taskKey: taskKey as string,
  title: title as string,
  column: column as string,
  done: done as boolean,
  href: `https://ambt.app/tracker/t/${taskKey}`,
}));

const ru = {
  label: 'Похожие задачи',
  hint: 'выберите, чтобы связать новую как дубль',
  emptyText: 'Похожих нет',
  doneLabel: 'Готово',
  openLabel: (key: string) => `Открыть ${key} в новой вкладке`,
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('TaskChoiceList', () => {
  it('рисует в окне 5 строк группой колец с именем блока', () => {
    render(<TaskChoiceList {...ru} items={ITEMS} presentation="panel" />);

    const section = screen.getByRole('region', { name: 'Похожие задачи' });
    expect(section).toHaveClass(c.root);
    expect(section).not.toHaveClass(c.sheet);
    expect(within(section).getByText(ru.hint)).toBeInTheDocument();
    const group = screen.getByRole('radiogroup', { name: 'Похожие задачи' });
    const radios = within(group).getAllByRole('radio');
    expect(radios).toHaveLength(5);
    expect(radios.every((radio) => !(radio as HTMLInputElement).checked)).toBe(true);
    expect(screen.queryByText('DEV-9')).toBeNull();
  });

  it('имя кольца — ключ, название, колонка и «Готово»', () => {
    render(<TaskChoiceList {...ru} items={ITEMS} presentation="panel" />);

    expect(
      screen.getByRole('radio', {
        name: 'PRD-3 Вход с телефона: кнопка под клавиатурой Выпущено Готово',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('radio', { name: 'DEV-48 Не работает кнопка входа К выполнению' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Готово')).toHaveLength(1);
  });

  it('ключ — ссылка в новую вкладку, вне подписи кольца', () => {
    const onValueChange = vi.fn();
    render(
      <TaskChoiceList {...ru} items={ITEMS} presentation="panel" onValueChange={onValueChange} />,
    );

    const link = screen.getByRole('link', { name: 'Открыть DEV-48 в новой вкладке' });
    expect(link).toHaveAttribute('href', 'https://ambt.app/tracker/t/DEV-48');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link.closest('label')).toBeNull();
    fireEvent.click(link);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('щелчок по названию, колонке или пометке выбирает строку', () => {
    const onValueChange = vi.fn();
    render(
      <TaskChoiceList {...ru} items={ITEMS} presentation="panel" onValueChange={onValueChange} />,
    );

    fireEvent.click(screen.getByText('Кнопка входа не реагирует в Safari на телефоне'));
    expect(onValueChange).toHaveBeenLastCalledWith('OPS-17');
    fireEvent.click(screen.getByText('Готово'));
    expect(onValueChange).toHaveBeenLastCalledWith('PRD-3');
    fireEvent.click(screen.getByText('Ревью'));
    expect(onValueChange).toHaveBeenLastCalledWith('DEV-16');
  });

  it('повторное нажатие мышью на выбранную — по кольцу и по подписи — снимает выбор', () => {
    const onValueChange = vi.fn();
    render(
      <TaskChoiceList
        {...ru}
        items={ITEMS}
        value="DEV-48"
        presentation="panel"
        onValueChange={onValueChange}
      />,
    );

    const radio = screen.getByRole('radio', { name: /^DEV-48 / });
    fireEvent.click(radio);
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    fireEvent.click(screen.getByText('Не работает кнопка входа'));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(onValueChange).toHaveBeenCalledTimes(2);
    expect(onValueChange.mock.calls.every(([key]) => key === null)).toBe(true);
  });

  it('Пробел на выбранном кольце снимает выбор без click и гасит действие браузера', () => {
    const onValueChange = vi.fn();
    render(
      <TaskChoiceList
        {...ru}
        items={ITEMS}
        value="DEV-48"
        presentation="panel"
        onValueChange={onValueChange}
      />,
    );

    const radio = screen.getByRole('radio', { name: /^DEV-48 / });
    radio.focus();
    // Браузер на выбранном радио click не шлёт — тест его и не досылает.
    expect(fireEvent.keyDown(radio, { key: ' ', code: 'Space' })).toBe(false);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith(null);
  });

  it('удержание Пробела на выбранной: выбор снят один раз и не возвращается', () => {
    const onValueChange = vi.fn();
    const Controlled = () => {
      const [value, setValue] = useState<string | null>('DEV-48');
      return (
        <TaskChoiceList
          {...ru}
          items={ITEMS}
          value={value}
          presentation="panel"
          onValueChange={(next) => {
            onValueChange(next);
            setValue(next);
          }}
        />
      );
    };
    render(<Controlled />);

    const radio = screen.getByRole('radio', { name: /^DEV-48 / });
    radio.focus();
    expect(fireEvent.keyDown(radio, { key: ' ', code: 'Space' })).toBe(false);
    // Автоповтор приходит, когда кольцо уже снято: гасится и значение не трогает.
    expect(fireEvent.keyDown(radio, { key: ' ', code: 'Space', repeat: true })).toBe(false);
    expect(fireEvent.keyDown(radio, { key: ' ', code: 'Space', repeat: true })).toBe(false);
    fireEvent.keyUp(radio, { key: ' ', code: 'Space' });
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith(null);
    expect(radio).not.toBeChecked();
  });

  it('Пробел (и удержание) на невыбранной выбирает её один раз', () => {
    const onValueChange = vi.fn();
    render(
      <TaskChoiceList
        {...ru}
        items={ITEMS}
        value="DEV-48"
        presentation="panel"
        onValueChange={onValueChange}
      />,
    );

    const other = screen.getByRole('radio', { name: /^OPS-17 / });
    expect(fireEvent.keyDown(other, { key: ' ', code: 'Space' })).toBe(false);
    expect(fireEvent.keyDown(other, { key: ' ', code: 'Space', repeat: true })).toBe(false);
    fireEvent.keyUp(other, { key: ' ', code: 'Space' });
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith('OPS-17');
  });

  it('стрелки — как у радиогруппы: keydown не гасится, выбор не снимается', () => {
    const onValueChange = vi.fn();
    render(
      <TaskChoiceList
        {...ru}
        items={ITEMS}
        value="DEV-48"
        presentation="panel"
        onValueChange={onValueChange}
      />,
    );

    const selected = screen.getByRole('radio', { name: /^DEV-48 / });
    expect(fireEvent.keyDown(selected, { key: 'ArrowDown', code: 'ArrowDown' })).toBe(true);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('нажатие на невыбранную выбирает её, а не снимает выбор', () => {
    const onValueChange = vi.fn();
    render(
      <TaskChoiceList
        {...ru}
        items={ITEMS}
        value="DEV-48"
        presentation="panel"
        onValueChange={onValueChange}
      />,
    );

    fireEvent.click(screen.getByRole('radio', { name: /^OPS-17 / }));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith('OPS-17');
  });

  it('выбранная строка отмечена кольцом и классом', () => {
    render(<TaskChoiceList {...ru} items={ITEMS} value="DEV-48" presentation="panel" />);

    const radio = screen.getByRole('radio', { name: /^DEV-48 / });
    expect(radio).toBeChecked();
    expect(radio.closest(`.${c.row}`)).toHaveClass(c.rowChecked);
    expect(
      screen.getAllByRole('radio').filter((r) => (r as HTMLInputElement).checked),
    ).toHaveLength(1);
  });

  it('на листе — 3 строки без колонки, выбранная за пределом — последней', () => {
    render(<TaskChoiceList {...ru} items={ITEMS} value="OPS-15" presentation="sheet" />);

    expect(screen.getByRole('region')).toHaveClass(c.sheet);
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(3);
    expect(radios[2]).toBeChecked();
    expect(radios[2]).toHaveAccessibleName('OPS-15 Разметка кнопок входа на мобильной версии');
    expect(screen.queryByText('К выполнению')).toBeNull();
  });

  it('auto переходит на лист по ширине окна', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({
          matches: query === SHEET_MEDIA_QUERY,
          media: query,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        }) as unknown as MediaQueryList,
    );
    render(<TaskChoiceList {...ru} items={ITEMS} />);

    expect(screen.getByRole('region')).toHaveClass(c.sheet);
    expect(screen.getAllByRole('radio')).toHaveLength(3);
  });

  it('пустая выдача — «Похожих нет»; подсказка держит место, но скрыта', () => {
    const { container } = render(<TaskChoiceList {...ru} items={[]} presentation="panel" />);

    expect(screen.getByRole('region', { name: 'Похожие задачи' })).toHaveClass(c.root);
    expect(container.querySelector(`.${c.body} .${c.empty}`)).toHaveTextContent('Похожих нет');
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByRole('radiogroup')).toBeNull();
    const hint = screen.getByText(ru.hint);
    expect(hint).toHaveClass(c.hint, c.hintHidden);
    expect(hint).toHaveAttribute('aria-hidden', 'true');
  });

  it('с выдачей подсказка видна, список — в области под заголовком', () => {
    const { container } = render(<TaskChoiceList {...ru} items={ITEMS} presentation="panel" />);

    expect(screen.getByText(ru.hint)).not.toHaveClass(c.hintHidden);
    expect(screen.getByText(ru.hint)).not.toHaveAttribute('aria-hidden');
    expect(container.querySelector(`.${c.body} [role="radiogroup"]`)).not.toBeNull();
  });

  it('тексты по умолчанию — английские', () => {
    render(<TaskChoiceList label="Similar tasks" items={ITEMS.slice(2, 3)} presentation="panel" />);

    expect(screen.getByRole('link', { name: 'Open PRD-3 in a new tab' })).toBeInTheDocument();
    expect(screen.getByText('Done')).toBeInTheDocument();
  });

  it('у двух списков на странице свои группы колец', () => {
    render(
      <>
        <TaskChoiceList {...ru} items={ITEMS} value="DEV-48" presentation="panel" />
        <TaskChoiceList {...ru} items={ITEMS} value="OPS-17" presentation="panel" />
      </>,
    );

    const names = new Set(
      screen.getAllByRole('radio').map((radio) => (radio as HTMLInputElement).name),
    );
    expect(names.size).toBe(2);
    expect(
      screen.getAllByRole('radio').filter((r) => (r as HTMLInputElement).checked),
    ).toHaveLength(2);
  });
});
