import { ArrowIcon } from '@ambt-app/icons/react';
import {
  type FC,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type SyntheticEvent,
  useEffect,
  useRef,
} from 'react';
import {
  clampImageViewerIndex,
  focusModalOnOpen,
  type ImageViewerStep,
  resolveButtonView,
  resolveImageViewerSwipe,
  resolveImageViewerView,
  returnModalFocus,
  syncModalDialog,
} from '../../core';
import { Button } from '../Button';
import type { ImageViewerGalleryProps, ImageViewerItem, ImageViewerProps } from './model/types';

/** Все поля обоих видов разом: разбираем один раз, а различаем по `items`. */
type AnyImageViewerProps = Omit<ImageViewerProps, 'items' | keyof ImageViewerItem> &
  Partial<ImageViewerItem> &
  Partial<Omit<ImageViewerGalleryProps, keyof ImageViewerItem>>;

const defaultCounter = (position: number, total: number): string => `${position} of ${total}`;

/** «Скачать» — ссылка-капс кита акцентом (`Button` link). */
const downloadClassName = resolveButtonView({ variant: 'link', tone: 'accent' }).className;

/**
 * Просмотр картинки (K-30). Логика — в ядре (`core/ImageViewer`), здесь —
 * жизнь модального `<dialog>`: платформа делает фон инертным и закрывает по
 * Esc, фокус при открытии встаёт на окно, после закрытия возвращается.
 *
 * С `items` — листание по картинкам одного сообщения (ADR-100, р. 6; CH-5.6):
 * стрелки, ← и →, свайп, счётчик в шапке. Индекс ведёт потребитель (`index`,
 * `onIndexChange`), как и `open`; на краях стрелка не действует, по кругу не идём.
 */
export const ImageViewer: FC<ImageViewerProps> = (props) => {
  const {
    open,
    src,
    alt,
    name,
    meta,
    caption,
    state,
    label,
    downloadLabel = 'Download',
    downloadHref,
    downloadName,
    onDownload,
    onImageError,
    closeLabel = 'Close',
    returnFocus,
    onClose,
    onExited,
    items,
    index = 0,
    onIndexChange,
    prevLabel = 'Previous image',
    nextLabel = 'Next image',
    formatCounter = defaultCounter,
    className,
    onKeyDown,
    ...rest
  } = props as AnyImageViewerProps & {
    onKeyDown?: (event: KeyboardEvent<HTMLDialogElement>) => void;
  };
  const view = resolveImageViewerView({ className });
  const total = items ? items.length : 1;
  const current = clampImageViewerIndex(index, total);
  const item: ImageViewerItem | undefined = items
    ? items[current]
    : ({ src, alt, name, meta, caption, downloadHref, downloadName, state } as ImageViewerItem);
  const paging = total > 1;
  const stepRef = useRef<(step: ImageViewerStep) => void>(() => undefined);
  stepRef.current = (step) => {
    const next = clampImageViewerIndex(current + step, total);
    if (step !== 0 && next !== current) {
      onIndexChange?.(next);
    }
  };
  /** Начало касания: от него считаем свайп; мышь листает стрелками, а не рывком. */
  const swipeStart = useRef<{ id: number; x: number; y: number } | null>(null);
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

  /** ← и → листают, когда есть куда; остальные клавиши — платформе и потребителю. */
  const onDialogKeyDown = (event: KeyboardEvent<HTMLDialogElement>): void => {
    onKeyDown?.(event);
    if (
      !paging ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    ) {
      return;
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      stepRef.current(event.key === 'ArrowRight' ? 1 : -1);
    }
  };

  const onSwipeStart = (event: PointerEvent<HTMLDivElement>): void => {
    if (!paging || event.pointerType === 'mouse') {
      return;
    }
    // Второй палец — щипок масштаба, а не свайп: начатый жест сбрасываем.
    if (!event.isPrimary) {
      swipeStart.current = null;
      return;
    }
    swipeStart.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  };

  const onSwipeEnd = (event: PointerEvent<HTMLDivElement>): void => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start || start.id !== event.pointerId) {
      return;
    }
    stepRef.current(
      resolveImageViewerSwipe({ dx: event.clientX - start.x, dy: event.clientY - start.y }),
    );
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
    <dialog
      {...rest}
      ref={dialogRef}
      className={view.rootClassName}
      aria-label={label}
      onCancel={onCancel}
      onClose={onDialogClose}
      onKeyDown={onDialogKeyDown}
      onMouseDown={onMouseDown}
      onClick={onClick}
    >
      <div ref={windowRef} className={view.windowClassName} tabIndex={-1}>
        <div className={view.headerClassName}>
          <div className={view.infoClassName}>
            <span className={view.nameClassName}>{item?.name}</span>
            {item?.meta ? <span className={view.metaClassName}>{item.meta}</span> : null}
          </div>
          {paging ? (
            <span className={view.counterClassName} role="status">
              {formatCounter(current + 1, total)}
            </span>
          ) : null}
          {item?.state ? null : item?.downloadHref ? (
            <a
              className={downloadClassName}
              href={item.downloadHref}
              download={item.downloadName ?? item.name}
            >
              {downloadLabel}
            </a>
          ) : onDownload && item ? (
            <Button variant="link" tone="accent" onClick={() => onDownload(item)}>
              {downloadLabel}
            </Button>
          ) : null}
          <Button variant="link" tone="muted" className={view.closeClassName} onClick={onClose}>
            {closeLabel} <span aria-hidden="true">✕</span>
          </Button>
        </div>
        <div
          className={
            paging ? `${view.areaClassName} ${view.areaGalleryClassName}` : view.areaClassName
          }
          onPointerDown={onSwipeStart}
          onPointerUp={onSwipeEnd}
          onPointerCancel={() => {
            swipeStart.current = null;
          }}
        >
          {item?.state ? (
            <div className={view.stateClassName}>{item.state}</div>
          ) : open && item ? (
            <img
              // Новый элемент на каждый шаг: пока следующая грузится, прежняя не рисуется
              // под чужими именем, счётчиком и подписью.
              key={current}
              className={view.imageClassName}
              src={item.src}
              alt={item.alt}
              onError={() => onImageError?.(item)}
            />
          ) : null}
          {paging ? (
            <>
              <NavButton
                className={`${view.navClassName} ${view.navPrevClassName}`}
                label={prevLabel}
                disabled={current === 0}
                onStep={() => stepRef.current(-1)}
              />
              <NavButton
                className={`${view.navClassName} ${view.navNextClassName}`}
                label={nextLabel}
                disabled={current === total - 1}
                onStep={() => stepRef.current(1)}
              />
            </>
          ) : null}
        </div>
        {item?.caption && !item.state ? (
          <div className={view.captionClassName}>{item.caption}</div>
        ) : null}
      </div>
    </dialog>
  );
};

/**
 * Стрелка листания. На краю — `aria-disabled`, а не `disabled`: фокус не должен
 * падать с нажатой стрелки на фон, пока окно открыто.
 */
const NavButton: FC<{
  className: string;
  label: string;
  disabled: boolean;
  onStep: () => void;
}> = ({ className, label, disabled, onStep }) => (
  <button
    type="button"
    className={className}
    aria-label={label}
    aria-disabled={disabled || undefined}
    onClick={() => {
      if (!disabled) {
        onStep();
      }
    }}
  >
    <ArrowIcon width={18} height={18} aria-hidden="true" />
  </button>
);
