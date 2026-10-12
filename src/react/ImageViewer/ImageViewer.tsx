import { type FC, type MouseEvent, type SyntheticEvent, useEffect, useRef } from 'react';
import {
  focusModalOnOpen,
  resolveButtonView,
  resolveImageViewerView,
  returnModalFocus,
  syncModalDialog,
} from '../../core';
import { Button } from '../Button';
import type { ImageViewerProps } from './model/types';

/** «Скачать» — ссылка-капс кита акцентом (`Button` link). */
const downloadClassName = resolveButtonView({ variant: 'link', tone: 'accent' }).className;

/**
 * Просмотр картинки (K-30). Логика — в ядре (`core/ImageViewer`), здесь —
 * жизнь модального `<dialog>`: платформа делает фон инертным и закрывает по
 * Esc, фокус при открытии встаёт на окно, после закрытия возвращается.
 */
export const ImageViewer: FC<ImageViewerProps> = ({
  open,
  src,
  alt,
  name,
  meta,
  label,
  downloadLabel = 'Download',
  downloadHref,
  downloadName,
  onDownload,
  closeLabel = 'Close',
  returnFocus,
  onClose,
  onExited,
  className,
  ...rest
}) => {
  const view = resolveImageViewerView({ className });
  const dialogRef = useRef<HTMLDialogElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  /** Нажатие пришло на затемнение, а не в окно — см. `onMouseDown`. */
  const pressedOnBackdrop = useRef(false);
  /** Кит показал окно и ещё не отдал его: от `showModal()` до `onExited`. */
  const shown = useRef(false);
  const openRef = useRef(open);
  openRef.current = open;
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const exitedRef = useRef(onExited);
  exitedRef.current = onExited;
  const returnFocusRef = useRef(returnFocus);
  returnFocusRef.current = returnFocus;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open) {
      if (dialog && !dialog.open) {
        syncModalDialog(dialog, true);
        shown.current = true;
        focusModalOnOpen({ panel: windowRef.current, body: null });
      }
      return;
    }
    if (!shown.current) {
      return;
    }
    shown.current = false;
    syncModalDialog(dialog, false);
    returnModalFocus(returnFocusRef.current?.current);
    exitedRef.current?.();
  }, [open]);

  // Размонтирование открытым: верхний слой снимает `close()`, а не уход узла.
  useEffect(() => {
    const dialog = dialogRef.current;
    return () => {
      syncModalDialog(dialog, false);
    };
  }, []);

  /** Esc: просьба закрыть, а закрывает потребитель, переводя `open` в `false`. */
  const onCancel = (event: SyntheticEvent<HTMLDialogElement>): void => {
    event.preventDefault();
    closeRef.current();
  };

  /** Диалог закрыли помимо кита (Esc без активации в Chromium) — синхронизировать. */
  const onDialogClose = (): void => {
    if (shown.current && openRef.current && !dialogRef.current?.open) {
      closeRef.current();
    }
  };

  /**
   * Нажатие мимо окна: диалог — слой во весь экран, и нажатие на затемнение
   * приходит в него самого. Закрываем, только если и нажатие, и отпускание —
   * на нём: выделение подписи в окне, отпущенное мимо, окно не закрывает.
   */
  const onMouseDown = (event: MouseEvent<HTMLDialogElement>): void => {
    pressedOnBackdrop.current = event.target === dialogRef.current;
  };

  const onClick = (event: MouseEvent<HTMLDialogElement>): void => {
    const startedOnBackdrop = pressedOnBackdrop.current;
    pressedOnBackdrop.current = false;
    if (startedOnBackdrop && event.target === dialogRef.current) {
      closeRef.current();
    }
  };

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: нажатие на затемнение закрывает, клавиатурный путь — Esc, его отдаёт платформа событием cancel
    <dialog
      {...rest}
      ref={dialogRef}
      className={view.rootClassName}
      aria-label={label}
      onCancel={onCancel}
      onClose={onDialogClose}
      onMouseDown={onMouseDown}
      onClick={onClick}
    >
      <div ref={windowRef} className={view.windowClassName} tabIndex={-1}>
        <div className={view.headerClassName}>
          <div className={view.infoClassName}>
            <span className={view.nameClassName}>{name}</span>
            {meta ? <span className={view.metaClassName}>{meta}</span> : null}
          </div>
          {downloadHref ? (
            <a className={downloadClassName} href={downloadHref} download={downloadName ?? name}>
              {downloadLabel}
            </a>
          ) : onDownload ? (
            <Button variant="link" tone="accent" onClick={onDownload}>
              {downloadLabel}
            </Button>
          ) : null}
          <Button variant="link" tone="muted" className={view.closeClassName} onClick={onClose}>
            {closeLabel} <span aria-hidden="true">✕</span>
          </Button>
        </div>
        <div className={view.areaClassName}>
          {open ? <img className={view.imageClassName} src={src} alt={alt} /> : null}
        </div>
      </div>
    </dialog>
  );
};
