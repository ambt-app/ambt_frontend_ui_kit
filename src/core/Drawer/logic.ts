import { drawerClassNames } from './classNames';
import type { DrawerView, DrawerViewInput } from './model/types';

export const resolveDrawerView = ({ closing, className }: DrawerViewInput): DrawerView => ({
  className: [drawerClassNames.layer, closing ? drawerClassNames.layerClosing : '', className]
    .filter(Boolean)
    .join(' '),
  panelClassName: drawerClassNames.panel,
  headerClassName: drawerClassNames.header,
  infoClassName: drawerClassNames.info,
  titleClassName: drawerClassNames.title,
  subtitleClassName: drawerClassNames.subtitle,
  closeClassName: drawerClassNames.close,
  bodyClassName: drawerClassNames.body,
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
 * При `prefers-reduced-motion` медиазапрос снимает анимацию, `animationend` не
 * придёт никогда, и ждать его значило бы не закрыть шторку совсем.
 */
export const isDrawerAnimated = (panel: Element | null): boolean => {
  if (!panel || typeof getComputedStyle === 'undefined') {
    return false;
  }
  return getComputedStyle(panel).animationName !== 'none';
};
