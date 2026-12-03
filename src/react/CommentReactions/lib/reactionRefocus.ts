import { commentClassNames } from '../../../core';

/**
 * Сколько ждать перерисовку после своего щелчка: потребитель кладёт реакцию в
 * кеш сразу или через тик-другой (трекер отменяет летящие запросы ленты), а не
 * через секунды.
 */
const REFOCUS_TTL_MS = 2000;

interface PendingRefocusType {
  /** Комментарий, в котором щёлкнули: ряд реакций в нём переезжает и пересоздаётся. */
  scope: Element;
  expires: number;
}

let pending: PendingRefocusType | null = null;

const release = (): void => {
  pending = null;
  document.removeEventListener('focusin', onOutside, true);
  document.removeEventListener('pointerdown', onOutside, true);
};

/** Человек ушёл из комментария сам — возвращать фокус некуда и незачем. */
function onOutside(event: Event): void {
  if (pending && event.target instanceof Node && !pending.scope.contains(event.target)) {
    release();
  }
}

/**
 * Свой щелчок по реакции (ревью #147): выбор в меню или снятие последней
 * реакции кода убирает элемент, на котором стоял фокус, — чип или кнопку
 * «Добавить реакцию», а `Comment` переносит слот между шапкой и текстом, и ряд
 * монтируется заново. Фокус падал в `body`: следующий Esc закрывал шторку, Tab
 * начинался с начала страницы. Запрос помнится вне компонента — его заберёт ряд,
 * смонтированный заново.
 */
export const requestReactionRefocus = (from: Element | null): void => {
  if (!from) {
    return;
  }
  release();
  pending = {
    scope: from.closest(`.${commentClassNames.root}`) ?? from.parentElement ?? from,
    expires: Date.now() + REFOCUS_TTL_MS,
  };
  document.addEventListener('focusin', onOutside, true);
  document.addEventListener('pointerdown', onOutside, true);
};

/**
 * Ряд после перерисовки: фокус потерян (`body`) и запрос — из этого комментария,
 * — значит, вернуть его на «Добавить реакцию». Запрос живёт до срока или до ухода
 * из комментария, а не до первого возврата: меню закрывается раньше, чем кеш
 * потребителя убирает кнопку, и ряд, смонтированный после, теряет фокус снова.
 */
export const takeReactionRefocus = (node: Element | null): boolean => {
  if (!pending || !node) {
    return false;
  }
  if (Date.now() > pending.expires) {
    release();
    return false;
  }
  if (!pending.scope.contains(node)) {
    return false;
  }
  const active = document.activeElement;
  return !(active && active !== document.body && active.isConnected);
};
