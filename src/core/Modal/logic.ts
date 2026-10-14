import { modalClassNames } from './classNames';
import type { ModalMetaTone, ModalSize, ModalView, ModalViewInput } from './model/types';

const sizeClass: Record<ModalSize, string> = {
  narrow: modalClassNames.sizeNarrow,
  default: modalClassNames.sizeDefault,
  medium: modalClassNames.sizeMedium,
  wide: modalClassNames.sizeWide,
};

const metaToneClass: Record<ModalMetaTone, string | null> = {
  muted: null,
  warning: modalClassNames.metaWarning,
};

const joinClasses = (...names: (string | null | undefined | false)[]): string =>
  names.filter(Boolean).join(' ');

export const resolveModalView = ({
  size = 'default',
  sheetActions = 'end',
  hasActions = false,
  hasActionsStart = false,
  hasMeta = false,
  metaTone = 'muted',
  hasDescription = false,
  hasCloseText = false,
  busy = false,
  overflow = false,
  overflowEnd = false,
  closing = false,
  expanded = false,
  className,
}: ModalViewInput): ModalView => ({
  className: joinClasses(
    modalClassNames.root,
    sizeClass[size],
    busy && modalClassNames.busy,
    overflow && modalClassNames.overflow,
    // Конец прокрутки без самой прокрутки ничего не значит: затухания и так нет.
    overflow && overflowEnd && modalClassNames.overflowEnd,
    closing && modalClassNames.closing,
    expanded && modalClassNames.expanded,
    className,
  ),
  panelClassName: modalClassNames.panel,
  grabberClassName: modalClassNames.grabber,
  handleClassName: modalClassNames.handle,
  scrollClassName: modalClassNames.scroll,
  headerClassName: modalClassNames.header,
  headingClassName: modalClassNames.heading,
  titleClassName: modalClassNames.title,
  subtitleClassName: modalClassNames.subtitle,
  metaClassName: joinClasses(modalClassNames.meta, metaToneClass[metaTone]),
  closeClassName: joinClasses(modalClassNames.close, hasCloseText && modalClassNames.closeText),
  bodyClassName: joinClasses(modalClassNames.body, hasDescription && modalClassNames.bodyDescribed),
  descriptionClassName: modalClassNames.description,
  actionsClassName: joinClasses(
    modalClassNames.actions,
    sheetActions === 'fill' && modalClassNames.actionsFill,
  ),
  actionsStartClassName: modalClassNames.actionsStart,
  actionsSpacerClassName: modalClassNames.actionsSpacer,
  showMeta: hasMeta,
  showDescription: hasDescription,
  showCloseText: hasCloseText,
  showActions: hasActions || hasActionsStart,
  showActionsStart: hasActionsStart,
});

/**
 * Свести намерение потребителя (`open`) с состоянием платформы (`dialog.open`).
 *
 * Живёт в ядре, а не в адаптерах: обе обёртки делают ровно это, и разъехаться
 * им нельзя — `showModal()` на уже открытом диалоге бросает исключение, а
 * `close()` на закрытом молча стреляет событием `close` в потребителя.
 */
export const syncModalDialog = (dialog: HTMLDialogElement | null, open: boolean): void => {
  if (!dialog) {
    return;
  }
  if (open && !dialog.open) {
    dialog.showModal();
    return;
  }
  if (!open && dialog.open) {
    dialog.close();
  }
};
