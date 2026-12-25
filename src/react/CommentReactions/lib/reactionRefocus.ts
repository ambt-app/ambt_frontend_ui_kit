import { commentClassNames, commentReactionsClassNames } from '../../../core';

/**
 * Предохранитель, а не расчёт: запрос снимается по уходу человека (нажатие или фокус
 * мимо реакций, см. `onOutside`), а срок лишь не даёт ему висеть вечно, если ряд так и
 * не перерисовался. Секунды не хватало (AMBT-703, AMBT-704): кеш потребителя и сама
 * перерисовка на медленном устройстве или в dev-сборке идут 1,5–7 с, и фокус падал в
 * `body`. Запас — с лихвой выше замеров, на ложный возврат он не влияет: любой уход
 * человека запрос уже снял.
 */
const REFOCUS_TTL_MS = 15_000;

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
 * Человек ушёл из комментария сам или нажал/встал внутри него не на реакции (поле
 * правки, «Изменить», текст) — возвращать фокус незачем, и запрос снимается: он не
 * должен перебить чужой возврат фокуса (ревью #147) и не вернуть фокус, который человек
 * сам снял. Нажатие по тексту фокуса не ставит, но уводит его в `body` — без снятия
 * запрос сработал бы на ближайшей перерисовке ряда (AMBT-704: срок теперь не секунда).
 */
function onOutside(event: Event): void {
  const { target } = event;
  if (!pending || !(target instanceof Element)) {
    return;
  }
  if (!pending.scope.contains(target) || !isReactionNode(target)) {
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
