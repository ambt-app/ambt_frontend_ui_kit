import { describe, expect, it } from 'vitest';
import { messageChipClassNames } from '../classNames';
import { readMessageLinkTarget, resolveMessageChipNote, resolveMessageChipView } from '../logic';

const LABELS = { deleted: 'удалено', notFound: 'недоступно' };

/** Чип сообщения чата (K-63, MessageChip; ADR-099, решение 7). */
describe('resolveMessageChipView', () => {
  it('links a live message with the chat icon and its excerpt', () => {
    const view = resolveMessageChipView({ className: 'extra' });

    expect(view.rootClassName).toBe(`${messageChipClassNames.root} extra`);
    expect(view).toMatchObject({ icon: 'chat', interactive: true, showExcerpt: true });
  });

  it('keeps the link of a deleted message and dashes it', () => {
    const view = resolveMessageChipView({ unavailable: 'deleted' });

    expect(view.rootClassName).toBe(`${messageChipClassNames.root} ${messageChipClassNames.off}`);
    expect(view).toMatchObject({ icon: 'deleted', interactive: true, showExcerpt: false });
  });

  it('shows a lock and drops the link of an unavailable message', () => {
    expect(resolveMessageChipView({ unavailable: 'notFound' })).toMatchObject({
      icon: 'lock',
      interactive: false,
      showExcerpt: false,
    });
  });

  it('drops the link and the excerpt without the chat grant', () => {
    expect(resolveMessageChipView({ unavailable: 'noGrant' })).toMatchObject({
      icon: 'chat',
      interactive: false,
      showExcerpt: false,
    });
  });
});

describe('resolveMessageChipNote', () => {
  it('names the conversation of a live message', () => {
    expect(resolveMessageChipNote({ note: '#Релиз 1.6', labels: LABELS })).toBe('#Релиз 1.6');
    expect(resolveMessageChipNote({ labels: LABELS })).toBe('');
  });

  it('replaces the conversation with the state and never reveals it', () => {
    expect(
      resolveMessageChipNote({ note: '#Закрытый', unavailable: 'deleted', labels: LABELS }),
    ).toBe('удалено');
    expect(
      resolveMessageChipNote({ note: '#Закрытый', unavailable: 'notFound', labels: LABELS }),
    ).toBe('недоступно');
    expect(
      resolveMessageChipNote({ note: '#Закрытый', unavailable: 'noGrant', labels: LABELS }),
    ).toBe('');
  });
});

// ADR-099, решение 7: адрес сообщения своего стенда — чип, как адрес задачи (ADR-074, решение 11).
describe('readMessageLinkTarget', () => {
  const ORIGIN = 'https://ambt.dev';
  const CHANNEL = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c10';
  const MESSAGE = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c11';
  const href = (path: string) => `${ORIGIN}${path}`;

  it('reads the conversation and the message of an own-stand address', () => {
    expect(readMessageLinkTarget(href(`/chat/c/${CHANNEL}/m/${MESSAGE}`), ORIGIN)).toEqual({
      channelId: CHANNEL,
      messageId: MESSAGE,
    });
  });

  it('takes the origin of the window without an explicit one', () => {
    expect(
      readMessageLinkTarget(`${window.location.origin}/chat/c/${CHANNEL}/m/${MESSAGE}`),
    ).toEqual({ channelId: CHANNEL, messageId: MESSAGE });
  });

  it.each([
    ['чужой origin', `https://evil.dev/chat/c/${CHANNEL}/m/${MESSAGE}`],
    ['чужая схема', `ftp://ambt.dev/chat/c/${CHANNEL}/m/${MESSAGE}`],
    ['параметр', href(`/chat/c/${CHANNEL}/m/${MESSAGE}?around=1`)],
    ['фрагмент', href(`/chat/c/${CHANNEL}/m/${MESSAGE}#x`)],
    ['лишний сегмент', href(`/chat/c/${CHANNEL}/m/${MESSAGE}/thread`)],
    ['беседа без сообщения', href(`/chat/c/${CHANNEL}`)],
    ['id не UUID', href(`/chat/c/${CHANNEL}/m/42`)],
    ['id в верхнем регистре', href(`/chat/c/${CHANNEL}/m/${MESSAGE.toUpperCase()}`)],
    ['логин в адресе', `https://u:p@ambt.dev/chat/c/${CHANNEL}/m/${MESSAGE}`],
    ['не адрес', 'не ссылка'],
  ])('leaves an ordinary link alone: %s', (_name, value) => {
    expect(readMessageLinkTarget(value, ORIGIN)).toBeNull();
  });
});
