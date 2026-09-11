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
  hasContent,
  isSheetLayout,
  playSheetExit,
  prefersReducedMotion,
  readSheetCeiling,
  resetSheetTransform,
  resolveModalView,
  SHEET_EXIT_MS,
  type SheetDetent,
  syncModalDialog,
  toggleSheetDetent,
} from '../../core';
import type { ModalProps } from './model/types';

export const Modal: FC<ModalProps> = ({
  open,
  title,
  subtitle,
  closeLabel,
  size = 'default',
  expandLabel = 'Развернуть',
  collapseLabel = 'Свернуть',
  actions,
  actionsStart,
  closeIcon = '✕',
  onClose,
  className,
  children,
  'aria-describedby': ariaDescribedBy,
  ...rest
}) => {
  const titleId = useId();
  const subtitleId = useId();
  // Описание потребителя не вытесняется подзаголовком, а дополняется им — как в
  // `Input`, где к чужому идентификатору так же приклеивается свой.
  const describedBy =
    [ariaDescribedBy, subtitle ? subtitleId : undefined].filter(Boolean).join(' ') || undefined;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const grabberRef = useRef<HTMLButtonElement>(null);
  const [closing, setClosing] = useState(false);
  const [detent, setDetent] = useState<SheetDetent>('collapsed');
  /** Высота свёрнутого листа: раскрытым её уже не измерить, а вернуться нужно в неё. */
  const collapsedHeight = useRef(0);
  const cancelDetent = useRef<(() => void) | null>(null);
  /** Нажатие пришло на затемнение, а не в панель — см. `onMouseDown`. */
  const pressedOnBackdrop = useRef(false);
  // Группа передана, только если в ней есть что рисовать: `actions={dirty &&
  // <Button />}` при ложном условии даёт `false`, и проверка на `null`
  // нарисовала бы пустой подвал с полями. Одно правило для обеих групп — как у
  // слотов во Vue, где `<template v-if>` убирает слот целиком.
  const view = resolveModalView({
    size,
    hasActions: hasContent(actions),
    hasActionsStart: hasContent(actionsStart),
    closing,
    expanded: detent === 'expanded',
    className,
  });

  /**
   * Свежий `onClose` в ссылке: жест вешается один раз за жизнь панели, а
   * потребитель почти всегда передаёт инлайновую стрелку — эффект с ним в
   * зависимостях пересоздавал бы слушателей на каждый перерендер родителя и
   * ронял бы жест, начатый до него.
   */
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  /** По той же причине жест читает положение из ссылки, а не из замыкания. */
  const detentRef = useRef(detent);
  detentRef.current = detent;

  /**
   * Закрытие листа проигрывает выезд вниз и только потом отдаёт диалог
   * платформе. У диалога по центру выхода нет: в прототипе анимируется лист,
   * не модалка.
   */
  useEffect(() => {
    if (open) {
      setClosing(false);
      // Лист всегда открывается свёрнутым: раскрытие — намерение пользователя,
      // а не состояние, которое компонент помнит между показами.
      setDetent('collapsed');
      collapsedHeight.current = 0;
      cancelDetent.current?.();
      cancelDetent.current = null;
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
        grabZone: () => grabberRef.current?.getBoundingClientRect().height ?? 0,
        detent: () => detentRef.current,
        ceiling: () => readSheetCeiling(dialogRef.current, panelRef.current),
        collapsed: () => collapsedHeight.current,
        onDismiss: () => closeRef.current(),
        onDetent: (next, collapsed) => {
          collapsedHeight.current = collapsed;
          setDetent(next);
        },
      }),
    [],
  );

  /**
   * Нажатие на ручку — тот же переход между положениями, что и жест. Нужен не
   * только для мыши: жест недоступен ни с клавиатуры, ни скринридеру, а другого
   * органа у листа нет.
   */
  const onToggleDetent = (): void => {
    const result = toggleSheetDetent({
      panel: panelRef.current,
      dialog: dialogRef.current,
      detent,
      collapsedHeight: collapsedHeight.current,
    });
    cancelDetent.current?.();
    cancelDetent.current = result.cancel;
    collapsedHeight.current = result.collapsedHeight;
    setDetent(result.detent);
  };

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
      aria-describedby={describedBy}
      className={view.className}
      onCancel={onCancel}
      onClick={onClick}
      onMouseDown={onMouseDown}
    >
      {/* Поверхность — на вложенной панели: у самого диалога не должно быть ни
          `backdrop-filter`, ни `transform` от `--mAnim`, иначе он становится
          содержащим блоком для портала списка `Select` (см. styles.scss). */}
      <div ref={panelRef} className={view.panelClassName}>
        <button
          ref={grabberRef}
          type="button"
          className={view.grabberClassName}
          aria-expanded={detent === 'expanded'}
          aria-label={detent === 'expanded' ? collapseLabel : expandLabel}
          onClick={onToggleDetent}
        >
          <span className={view.handleClassName} />
        </button>

        <div className={view.scrollClassName}>
          <div className={view.headerClassName}>
            <div>
              <h2 id={titleId} className={view.titleClassName}>
                {title}
              </h2>
              {subtitle ? (
                <p id={subtitleId} className={view.subtitleClassName}>
                  {subtitle}
                </p>
              ) : null}
            </div>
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
        </div>

        {view.showActions ? (
          <div className={view.actionsClassName}>
            {/* [левая группа][распорка][кнопки] — ряд подвала прототипа (:1188–1192). */}
            {view.showActionsStart ? (
              <>
                <div className={view.actionsStartClassName}>{actionsStart}</div>
                <span className={view.actionsSpacerClassName} />
              </>
            ) : null}
            {actions}
          </div>
        ) : null}
      </div>
    </dialog>
  );
};
