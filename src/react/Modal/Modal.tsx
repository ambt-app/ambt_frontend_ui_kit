import { type FC, type MouseEvent, type SyntheticEvent, useEffect, useId, useRef } from 'react';
import { resolveModalView, syncModalDialog } from '../../core';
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
  /** Нажатие пришло на затемнение, а не в панель — см. `onMouseDown`. */
  const pressedOnBackdrop = useRef(false);
  const view = resolveModalView({ size, hasActions: actions != null, className });

  useEffect(() => {
    syncModalDialog(dialogRef.current, open);
  }, [open]);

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
      <div className={view.panelClassName}>
        <div className={view.grabberClassName}>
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
