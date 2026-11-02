import { wikiPageChipClassNames } from './classNames';
import type {
  WikiPageChipLabelInput,
  WikiPageChipView,
  WikiPageChipViewInput,
} from './model/types';

/**
 * Чип страницы вики в тексте задачи трекера (AMBT-171), по образцу чипа
 * задачи (K-25): иконка страницы, название и пространство. Нет доступа —
 * замок и подпись «Нет доступа» без названия; страница удалена — корзина,
 * пунктир и подпись «Удалено». Сведения о странице приносит потребитель: кит
 * в API не ходит (ADR-067, решение 7), подписи — тоже его (кит без i18n).
 */
export const resolveWikiPageChipView = ({
  unavailable,
  hasSpace,
  className,
}: WikiPageChipViewInput): WikiPageChipView => {
  const available = !unavailable;

  return {
    rootClassName: [
      wikiPageChipClassNames.root,
      unavailable === 'denied' && wikiPageChipClassNames.denied,
      unavailable === 'deleted' && wikiPageChipClassNames.deleted,
      className,
    ]
      .filter(Boolean)
      .join(' '),
    iconClassName: wikiPageChipClassNames.icon,
    titleClassName: wikiPageChipClassNames.title,
    spaceClassName: wikiPageChipClassNames.space,
    stateClassName: wikiPageChipClassNames.state,
    icon: unavailable === 'denied' ? 'lock' : unavailable === 'deleted' ? 'trash' : 'page',
    showTitle: available,
    showSpace: available && hasSpace,
    showState: !available,
  };
};

/**
 * Доступное имя ссылки: «Регламент релиза · Разработка». Недоступная
 * страница называется только подписью состояния: название в имя не попадает,
 * даже если потребитель его передал.
 */
export const resolveWikiPageChipLabel = ({
  title,
  space,
  unavailable,
  unavailableLabel,
}: WikiPageChipLabelInput): string =>
  unavailable ? (unavailableLabel ?? '') : [title, space].filter(Boolean).join(' · ');
