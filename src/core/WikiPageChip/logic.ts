import { wikiPageChipClassNames } from './classNames';
import type {
  WikiPageChipLabelInput,
  WikiPageChipView,
  WikiPageChipViewInput,
} from './model/types';

/**
 * Чип страницы вики в тексте задачи трекера (ADR-074, решения 5–6), по образцу
 * чипа задачи (K-25): иконка страницы, название и пространство. Нет доступа —
 * замок и подпись без названия; страницы нет — корзина, пунктир и «Удалено»;
 * в корзине — название, пунктир и пометка; пока грузится сводка — заглушка.
 * Сведения о странице приносит потребитель: кит в API не ходит (ADR-067,
 * решение 7).
 */
export const resolveWikiPageChipView = ({
  unavailable,
  trashed = false,
  loading = false,
  hasSpace,
  className,
}: WikiPageChipViewInput): WikiPageChipView => {
  // Состояние доступа сильнее загрузки и корзины: о странице без доступа не
  // известно и то, что она в корзине.
  const known = !unavailable && !loading;
  const inTrash = known && trashed;
  const stateClass =
    unavailable === 'noAccess'
      ? wikiPageChipClassNames.noAccess
      : unavailable === 'deleted'
        ? wikiPageChipClassNames.deleted
        : inTrash && wikiPageChipClassNames.trashed;

  return {
    rootClassName: [wikiPageChipClassNames.root, stateClass, className].filter(Boolean).join(' '),
    iconClassName: wikiPageChipClassNames.icon,
    titleClassName: wikiPageChipClassNames.title,
    spaceClassName: wikiPageChipClassNames.space,
    stateClassName: wikiPageChipClassNames.state,
    placeholderClassName: wikiPageChipClassNames.placeholder,
    icon: unavailable === 'noAccess' ? 'lock' : unavailable === 'deleted' ? 'trash' : 'page',
    showPlaceholder: !unavailable && loading,
    showTitle: known,
    showSpace: known && hasSpace,
    showState: Boolean(unavailable) || inTrash,
  };
};

/**
 * Доступное имя ссылки: «Регламент релиза · Разработка», в корзине — с
 * пометкой. Недоступная страница называется только подписью состояния:
 * название в имя не попадает, даже если потребитель его передал.
 */
export const resolveWikiPageChipLabel = ({
  title,
  space,
  stateLabel,
  unavailable,
}: WikiPageChipLabelInput): string =>
  (unavailable ? [stateLabel] : [title, space, stateLabel]).filter(Boolean).join(' · ');
