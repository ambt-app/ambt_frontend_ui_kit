import { modalClassNames } from './classNames';
import type { ModalSize, ModalView, ModalViewInput } from './model/types';

const sizeClass: Record<ModalSize, string> = {
  narrow: modalClassNames.sizeNarrow,
  default: modalClassNames.sizeDefault,
  wide: modalClassNames.sizeWide,
};

export const resolveModalView = ({
  size = 'default',
  hasActions = false,
  hasActionsStart = false,
  closing = false,
  expanded = false,
  className,
}: ModalViewInput): ModalView => ({
  className: [
    modalClassNames.root,
    sizeClass[size],
    closing ? modalClassNames.closing : null,
    expanded ? modalClassNames.expanded : null,
    className,
  ]
    .filter(Boolean)
    .join(' '),
  panelClassName: modalClassNames.panel,
  grabberClassName: modalClassNames.grabber,
  handleClassName: modalClassNames.handle,
  scrollClassName: modalClassNames.scroll,
  headerClassName: modalClassNames.header,
  titleClassName: modalClassNames.title,
  subtitleClassName: modalClassNames.subtitle,
  closeClassName: modalClassNames.close,
  bodyClassName: modalClassNames.body,
  actionsClassName: modalClassNames.actions,
  actionsStartClassName: modalClassNames.actionsStart,
  actionsSpacerClassName: modalClassNames.actionsSpacer,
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
