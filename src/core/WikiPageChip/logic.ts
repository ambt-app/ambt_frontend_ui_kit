import { wikiPageChipClassNames } from './classNames';
import type { WikiPageChipNoteInput, WikiPageChipView, WikiPageChipViewInput } from './model/types';

/**
 * Чип страницы вики в тексте задачи (K-38; компонент PageChip проекта,
 * NF-17.1…17.3): иконка 13, название и «· пространство». Наведение — рамка
 * --ink; в корзине и в архивном пространстве — пунктир и --sub, ссылка
 * остаётся; «нет доступа» (замок) и «удалена» — «Страница N», пунктир,
 * --sub и не ссылка. Сведения приносит потребитель: кит в API не ходит
 * (ADR-067, решение 7), подписи — тоже его (кит без i18n).
 */
export const resolveWikiPageChipView = ({
  size = 'default',
  unavailable,
  trashed = false,
  archived = false,
  className,
}: WikiPageChipViewInput): WikiPageChipView => {
  const off = Boolean(unavailable) || trashed || archived;

  return {
    rootClassName: [
      wikiPageChipClassNames.root,
      size === 'compact' && wikiPageChipClassNames.compact,
      off && wikiPageChipClassNames.off,
      className,
    ]
      .filter(Boolean)
      .join(' '),
    iconClassName: wikiPageChipClassNames.icon,
    titleClassName: wikiPageChipClassNames.title,
    noteClassName: wikiPageChipClassNames.note,
    icon: unavailable === 'noAccess' ? 'lock' : unavailable === 'deleted' ? 'deleted' : 'page',
    interactive: !unavailable,
    showNumber: Boolean(unavailable),
  };
};

/**
 * Подпись после «·» (PageChip): пространство; «нет доступа»; «удалена»;
 * «в корзине» вместо пространства; «пространство · в архиве». Пусто — без
 * подписи. Недоступная страница не показывает пространство, даже если его
 * передали.
 */
export const resolveWikiPageChipNote = ({
  space,
  unavailable,
  trashed = false,
  archived = false,
  labels,
}: WikiPageChipNoteInput): string => {
  if (unavailable === 'noAccess') {
    return labels.noAccess;
  }
  if (unavailable === 'deleted') {
    return labels.deleted;
  }
  if (trashed) {
    return labels.trashed;
  }
  if (archived) {
    return [space, labels.archived].filter(Boolean).join(' · ');
  }
  return space ?? '';
};
