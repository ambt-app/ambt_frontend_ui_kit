import { commentClassNames, commentReactionsClassNames } from '../../../core';

/**
 * Сколько ждать перерисовку после своего щелчка: потребитель кладёт реакцию в
 * кеш сразу или через тик-другой (трекер отменяет летящие запросы ленты), а не
 * через секунды.
 */
const REFOCUS_TTL_MS = 1000;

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

/**
 * Метка кнопки «Добавить реакцию» вида `button` (AMBT-700): это `Button` кита, у него
 * нет классов ряда. Без стилей — только чтобы запрос возврата фокуса узнал кнопку.
 */
export const REACTION_ADD_ATTR = 'data-ambt-reaction-add';

/** Ряд реакций или его кнопка — туда фокус и возвращает запрос. */
const isReactionNode = (node: Element): boolean =>
  node.closest(
    `.${commentReactionsClassNames.root}, .${commentReactionsClassNames.add}, [${REACTION_ADD_ATTR}]`,
  ) !== null;

/**
 * Человек ушёл из комментария сам или фокус встал внутри него не на реакции
 * (поле правки, «Изменить») — возвращать фокус незачем, и запрос снимается: он
 * не должен перебить чужой возврат фокуса (ревью #147).
 */
function onOutside(event: Event): void {
  const { target } = event;
  if (!pending || !(target instanceof Element)) {
    return;
  }
  if (!pending.scope.contains(target) || (event.type === 'focusin' && !isReactionNode(target))) {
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
 *
 * Область запроса — `scopeEl` потребителя (AMBT-700: кнопка в пузыре, ряд чипов после
 * него), иначе комментарий или родитель узла.
 */
export const requestReactionRefocus = (from: Element | null, scopeEl?: Element | null): void => {
  if (!from) {
    return;
  }
  release();
  pending = {
    scope: scopeEl ?? from.closest(`.${commentClassNames.root}`) ?? from.parentElement ?? from,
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
