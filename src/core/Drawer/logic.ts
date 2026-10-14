import { drawerClassNames } from './classNames';
import type { DrawerView, DrawerViewInput } from './model/types';

export const resolveDrawerView = ({
  side = 'right',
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
    closing ? drawerClassNames.layerClosing : '',
    className,
  ]
    .filter(Boolean)
    .join(' '),
  panelClassName: flush
    ? `${drawerClassNames.panel} ${drawerClassNames.panelFlush}`
    : drawerClassNames.panel,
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
