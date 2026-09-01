import {
  type FC,
  type MouseEvent,
  type SyntheticEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import {
  createSheetDrag,
  isSheetLayout,
  playSheetExit,
  prefersReducedMotion,
  resetSheetTransform,
  resolveModalView,
  SHEET_EXIT_MS,
  syncModalDialog,
} from '../../core';
import type { ModalProps } from './model/types';

export const Modal: FC<ModalProps> = ({
  open,
  title,
  closeLabel,
  size = 'default',
  actions,
  closeIcon = '✕',
  onClose,
  className,
  children,
  ...rest
}) => {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const grabberRef = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);
  /** Нажатие пришло на затемнение, а не в панель — см. `onMouseDown`. */
  const pressedOnBackdrop = useRef(false);
  const view = resolveModalView({ size, hasActions: actions != null, closing, className });

  /**
   * Закрытие листа проигрывает выезд вниз и только потом отдаёт диалог
   * платформе. У диалога по центру выхода нет: в прототипе анимируется лист,
   * не модалка.
   */
  useEffect(() => {
    if (open) {
      setClosing(false);
      resetSheetTransform(panelRef.current);
      syncModalDialog(dialogRef.current, true);
      return;
    }

    if (!isSheetLayout(grabberRef.current) || prefersReducedMotion()) {
      syncModalDialog(dialogRef.current, false);
      return;
    }

    setClosing(true);
    playSheetExit(panelRef.current);
    const timer = setTimeout(() => {
      setClosing(false);
      syncModalDialog(dialogRef.current, false);
      resetSheetTransform(panelRef.current);
    }, SHEET_EXIT_MS - 10);

    return () => {
      clearTimeout(timer);
    };
  }, [open]);

  useEffect(
    () =>
      createSheetDrag(panelRef.current, {
        isSheet: () => isSheetLayout(grabberRef.current),
        onDismiss: onClose,
      }),
    [onClose],
  );

  useEffect(() => {
    // Узел захватываем в замыкание, а не читаем из ref в клинапе: React
    // отвязывает ссылки раньше пассивных клинапов, и `dialogRef.current` там
    // уже null — диалог остался бы открытым, а страница инертной. Верхний слой
    // снимает не размонтирование узла, а `close()`.
    const dialog = dialogRef.current;
    return () => {
      syncModalDialog(dialog, false);
    };
  }, []);

  /**
   * Esc закрывает диалог силами платформы, но состояние снаружи об этом не знает:
   * без синхронизации повторное открытие не сработает. Именно `cancel`, а не
   * `close`: `close` приходит и на программное закрытие — на то самое, которым
   * потребитель УЖЕ ответил на просьбу.
   */
  const onCancel = (event: SyntheticEvent<HTMLDialogElement>): void => {
    event.preventDefault();
    onClose();
  };

  /**
   * Клик мимо панели закрывает: у `<dialog>` подложка — это его собственный
   * `::backdrop`, поэтому клик по ней приходит на сам диалог, а не на обёртку.
   *
   * Одного `click` мало. Если выделять текст в форме и отпустить кнопку над
   * затемнением, браузер шлёт `click` ближайшему общему предку нажатия и
   * отпускания — то есть самому диалогу, и модалка закрылась бы вместе с
   * набранным. Поэтому закрываем, только если и нажатие было на затемнении.
   */
  const onMouseDown = (event: MouseEvent<HTMLDialogElement>): void => {
    pressedOnBackdrop.current = event.target === dialogRef.current;
  };

  const onClick = (event: MouseEvent<HTMLDialogElement>): void => {
    const startedOnBackdrop = pressedOnBackdrop.current;
    pressedOnBackdrop.current = false;
    if (startedOnBackdrop && event.target === dialogRef.current) {
      onClose();
    }
  };

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: клик по `::backdrop` закрывает диалог, клавиатурный путь — Esc, и его отдаёт платформа событием cancel
    <dialog
      {...rest}
      ref={dialogRef}
      aria-labelledby={titleId}
      className={view.className}
      onCancel={onCancel}
      onClick={onClick}
      onMouseDown={onMouseDown}
    >
      {/* Поверхность — на вложенной панели: у самого диалога не должно быть ни
          `backdrop-filter`, ни `transform` от `--mAnim`, иначе он становится
          содержащим блоком для портала списка `Select` (см. styles.scss). */}
      <div ref={panelRef} className={view.panelClassName}>
        <div ref={grabberRef} className={view.grabberClassName}>
          <span className={view.handleClassName} />
        </div>

        <div className={view.headerClassName}>
          <h2 id={titleId} className={view.titleClassName}>
            {title}
          </h2>
          <button
            type="button"
            className={view.closeClassName}
            aria-label={closeLabel}
            onClick={onClose}
          >
            {closeIcon}
          </button>
        </div>

        <div className={view.bodyClassName}>{children}</div>

        {view.showActions ? <div className={view.actionsClassName}>{actions}</div> : null}
      </div>
    </dialog>
  );
};
