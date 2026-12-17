import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { messageChipClassNames } from '../../../core';
import { MessageChip } from '../MessageChip';

const HREF = '/chat/c/c-7/m/m-31';

describe('MessageChip (react)', () => {
  it('links to the message with the author, the excerpt and the conversation', () => {
    render(
      <MessageChip
        href={HREF}
        author="Т. Алиев"
        text="Беру, к обеду будет фикс"
        note="#Релиз 1.6"
        aria-label="Открыть сообщение: Т. Алиев: Беру, к обеду будет фикс · #Релиз 1.6"
      />,
    );

    const chip = screen.getByRole('link', { name: /Открыть сообщение/ });
    expect(chip).toHaveAttribute('href', HREF);
    expect(chip).toHaveTextContent('Т. Алиев:Беру, к обеду будет фикс· #Релиз 1.6');
    expect(chip.querySelector(`.${messageChipClassNames.icon} svg`)).not.toBeNull();
  });

  it('keeps the link of a deleted message and marks it', () => {
    render(
      <MessageChip
        href={HREF}
        unavailable="deleted"
        deletedLabel="удалено"
        messageLabel="Сообщение"
      />,
    );

    const chip = screen.getByRole('link', { name: /Сообщение/ });
    expect(chip).toHaveClass(messageChipClassNames.off);
    expect(chip).toHaveTextContent('Сообщение· удалено');
    expect(chip.querySelector(`.${messageChipClassNames.author}`)).toBeNull();
  });

  it('shows an unavailable message as text, without the excerpt, the conversation and handlers', async () => {
    const onClick = vi.fn();
    const { container } = render(
      <MessageChip
        href={HREF}
        author="Т. Алиев"
        text="секрет"
        note="#Закрытый"
        unavailable="notFound"
        notFoundLabel="недоступно"
        messageLabel="Сообщение"
        onClick={onClick}
        aria-label="лишнее имя"
      />,
    );

    const chip = container.firstElementChild as HTMLElement;
    expect(chip.tagName).toBe('SPAN');
    expect(chip).not.toHaveAttribute('href');
    expect(chip).not.toHaveAttribute('aria-label');
    expect(chip).toHaveTextContent('Сообщение· недоступно');
    expect(chip).not.toHaveTextContent('секрет');
    expect(chip).not.toHaveTextContent('Закрытый');
    await userEvent.click(chip);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('shows the word alone without the chat grant', () => {
    const { container } = render(
      <MessageChip href={HREF} unavailable="noGrant" note="#Закрытый" messageLabel="Сообщение" />,
    );

    const chip = container.firstElementChild as HTMLElement;
    expect(chip.tagName).toBe('SPAN');
    expect(chip).toHaveTextContent(/^Сообщение$/);
  });

  it('is plain text without an address', () => {
    const { container } = render(<MessageChip author="Т. Алиев" text="привет" />);

    expect((container.firstElementChild as HTMLElement).tagName).toBe('SPAN');
  });

  it('puts handlers of a live chip on the link', async () => {
    const onClick = vi.fn((event: { preventDefault: () => void }) => {
      event.preventDefault();
    });
    render(<MessageChip href={HREF} text="привет" onClick={onClick} />);

    await userEvent.click(screen.getByRole('link'));

    expect(onClick).toHaveBeenCalledOnce();
  });
});
