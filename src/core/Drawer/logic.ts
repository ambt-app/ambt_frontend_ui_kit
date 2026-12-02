import { drawerClassNames } from './classNames';
import type { DrawerView, DrawerViewInput } from './model/types';

export const resolveDrawerView = ({
  side = 'right',
  width = 'default',
  flush = false,
  closing,
  hasOverline = false,
  hasHeading = false,
  hasActions = false,
  hasActionsStart = false,
  hasDock = false,
  className,
}: DrawerViewInput): DrawerView => ({
  className: [
    drawerClassNames.layer,
    side === 'left' ? drawerClassNames.layerLeft : '',
    width === 'narrow' && side !== 'left' ? drawerClassNames.layerNarrow : '',
    closing ? drawerClassNames.layerClosing : '',
    className,
  ]
    .filter(Boolean)
    .join(' '),
  panelClassName: flush
    ? `${drawerClassNames.panel} ${drawerClassNames.panelFlush}`
    : drawerClassNames.panel,
  contentClassName: drawerClassNames.content,
  headerClassName: [drawerClassNames.header, hasOverline ? drawerClassNames.headerOverline : '']
    .filter(Boolean)
    .join(' '),
  overlineClassName: drawerClassNames.overline,
  showOverline: hasOverline,
  infoClassName: drawerClassNames.info,
  titleClassName: drawerClassNames.title,
  subtitleClassName: drawerClassNames.subtitle,
  closeClassName: drawerClassNames.close,
  bodyClassName: drawerClassNames.body,
  dockClassName: drawerClassNames.dock,
  showDock: hasDock,
  // Без шапки называть панель нечем, кроме строки `title`.
  labelledByHeading: !hasHeading && !flush,
  actionsClassName: drawerClassNames.actions,
  actionsStartClassName: drawerClassNames.actionsStart,
  actionsSpacerClassName: drawerClassNames.actionsSpacer,
  showActions: !flush && (hasActions || hasActionsStart),
  showActionsStart: hasActionsStart,
  showChrome: !flush,
});

/**
 * Открыт ли поверх шторки модальный диалог.
 *
 * Шторка не закрывается по Esc, пока над ней открыта модалка второго слоя
 * (ADR-013 решение 2, ADR-027). Диалог закрывается по Esc силами платформы, но
 * событие доходит и до шторки — без этой проверки одно нажатие схлопнуло бы обе.
 *
 * Селектор `dialog:modal`, а не `dialog[open]`: второй матчит и немодальный
 * диалог, открытый через `show()`, — такой попап заблокировал бы Esc шторки
 * навсегда, хотя ничего модального на экране нет (ADR-028, следствия).
 *
 * Живёт в ките, а не у потребителя: правило одно на всех, а вторая копия
 * разошлась бы с первой молча — расхождение видно только руками на стенде.
 * Цена — тестируемость: jsdom `<dialog>` не реализует, `:modal` там не совпадёт
 * никогда, и проверять это правило приходится браузером.
 */
export const hasModalDialogOpen = (): boolean => {
  if (typeof document === 'undefined') {
    return false;
  }
  try {
    return document.querySelector('dialog:modal') !== null;
  } catch {
    // `:modal` — сравнительно новый селектор. Движок, который его не знает,
    // бросает SyntaxError на querySelector; считаем, что модалки нет, — иначе
    // шторка перестала бы закрываться по Esc вообще.
    return false;
  }
};

/**
 * Куда по умолчанию монтировать слой шторки (AMBT-327).
 *
 * Портал в `body` выносит слой из предка со стеклом или `transform`, но при
 * открытой модалке всё вне верхнего слоя инертно. Поэтому по порядку:
 *
 * 1. `<dialog>`, внутри которого шторка стоит в документе (`anchor` — её узел на
 *    месте). Правило по строению, а не по состоянию: модалка, открытая в том же
 *    обновлении, что и шторка, зовёт `showModal()` позже, и `:modal` её в этот
 *    момент ещё не видит (ревью #143). Так шторка остаётся там, где жила до
 *    портала. Тот же приём у `Popover` (`resolveSelectDropdownTarget`).
 * 2. Открытый модальный `<dialog>`, где фокус, иначе последний в документе:
 *    шторка открыта из модалки, но стоит вне её.
 * 3. `document.body`.
 *
 * Читается при открытии шторки; посреди показа слой не переезжает.
 */
export const resolveDrawerContainer = (anchor?: Node | null): HTMLElement => {
  const own = anchor?.parentElement?.closest('dialog');
  if (own) {
    return own;
  }
  const isModal = (dialog: Element): boolean => {
    try {
      return dialog.matches(':modal');
    } catch {
      // Движок без `:modal` — модалок не видим, как и `hasModalDialogOpen`.
      return false;
    }
  };
  const modals = Array.from(document.querySelectorAll('dialog')).filter(isModal);
  const active = document.activeElement;
  return modals.find((dialog) => dialog.contains(active)) ?? modals.at(-1) ?? document.body;
};

/**
 * Играет ли элемент кадры прямо сейчас.
 *
 * Читать нужно с УЖЕ применённым классом выхода: до него `animationName` вернёт
 * анимацию входа, которая непуста всегда, и «кадров нет» не определится никогда.
 *
 * Кадров не бывает по двум причинам: `prefers-reduced-motion` снимает их
 * медиазапросом, и потребитель вправе переопределить `--ovOut` в `none`. В обоих
 * случаях `animationend` не придёт, и ждать его значило бы не закрыть шторку
 * совсем.
 *
 * В jsdom стили пакета не применены, и ответ там — `none`: значит в тестах выход
 * завершается сразу, а страховочный таймер адаптера не заводится вовсе. Это
 * удобно потребителям (закрытая шторка исчезает из разметки синхронно), но
 * означает, что сам таймер и гонки вокруг него юнит-тестом не проверяются —
 * только браузером.
 */
export const isDrawerAnimated = (panel: Element | null): boolean => {
  if (!panel || typeof getComputedStyle === 'undefined') {
    return false;
  }
  return getComputedStyle(panel).animationName !== 'none';
};

/**
 * Куда вернуть фокус, когда шторка ушла: на узел, который был в фокусе до
 * открытия, — обычно её кнопку («Страницы» вики, WK-03.4, AMBT-133). У модалки
 * это делает `<dialog>`, а шторка сознательно не он (ADR-030, решение 1) и
 * возвращает фокус сама.
 *
 * Только если фокус ушёл вместе с панелью: браузер, у которого сняли узел с
 * фокусом, отдаёт его `body`. Если к концу выхода фокус стоит на живом узле,
 * его туда перевёл потребитель (в `onExited` или раньше), и отнимать его
 * нельзя. И только если тот узел ещё в документе: кнопку могли снять вместе со
 * списком, который шторка правила.
 */
export const resolveDrawerFocusReturn = (opener: Element | null): HTMLElement | null => {
  if (!opener?.isConnected || opener === opener.ownerDocument.body) {
    return null;
  }
  if (typeof (opener as HTMLElement).focus !== 'function') {
    return null;
  }
  const active = opener.ownerDocument.activeElement;
  return active === null || active === opener.ownerDocument.body ? (opener as HTMLElement) : null;
};

/** Сколько раз ждать, пока кнопка открытия выйдет из `inert` (~16 мс на раз). */
const FOCUS_RETURN_ATTEMPTS = 10;
const FOCUS_RETURN_STEP_MS = 16;

/**
 * Вернуть фокус после выхода шторки (`resolveDrawerFocusReturn`) — когда кнопка
 * открытия снова может его принять.
 *
 * Потребитель держит `inert` фона до `onExited` и снимает его там же, но в DOM
 * это попадёт только со следующей отрисовкой: React применяет `setInert(false)`
 * следующим коммитом, Vue — следующим проходом. А `focus()` узла внутри
 * `inert` молча ничего не делает. Поэтому, пока кнопка под `inert`, ждём шаг и
 * пробуем снова — не дольше десяти шагов; если за это время фокус перевёл
 * кто-то другой или кнопку сняли, возвращать нечего. Отдаёт отмену: шторку
 * открыли снова или сняли.
 */
export const returnDrawerFocus = (opener: Element | null): (() => void) => {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const attempt = (left: number): void => {
    timer = null;
    const target = resolveDrawerFocusReturn(opener);
    if (!target) {
      return;
    }
    if (target.closest('[inert]') !== null) {
      if (left > 0) {
        timer = setTimeout(() => attempt(left - 1), FOCUS_RETURN_STEP_MS);
      }
      return;
    }
    target.focus();
  };
  attempt(FOCUS_RETURN_ATTEMPTS);
  return () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };
};
