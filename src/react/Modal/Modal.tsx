import {
  type FC,
  type MouseEvent,
  type SyntheticEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import {
  createSheetDrag,
  focusModalOnOpen,
  hasContent,
  isSheetLayout,
  type ModalOverflowState,
  observeModalOverflow,
  playSheetExit,
  prefersReducedMotion,
  readSheetCeiling,
  resetSheetTransform,
  resolveModalView,
  returnModalFocus,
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
  meta,
  metaTone = 'muted',
  description,
  closeLabel,
  closeText,
  size = 'default',
  sheetActions = 'end',
  expandLabel = 'Развернуть',
  collapseLabel = 'Свернуть',
  actions,
  actionsStart,
  closeIcon,
  initialFocus,
  returnFocus,
  busy = false,
  replaced = false,
  onClose,
  onExited,
  className,
  children,
  'aria-describedby': ariaDescribedBy,
  ...rest
}) => {
  const titleId = useId();
  const subtitleId = useId();
  const descriptionId = useId();
  const hasDescription = hasContent(description);
  const hasCloseText = hasContent(closeText);
  /**
   * Знак кнопки закрытия: «×» кадра A2 при подписи, прежний «✕» кита без неё.
   * Сравнение с `undefined`, а не `??`: `closeIcon={null}` — это просьба убрать
   * знак совсем, и умолчание её перебивало бы.
   */
  const defaultCloseIcon = hasCloseText ? '×' : '✕';
  const icon = closeIcon === undefined ? defaultCloseIcon : closeIcon;
  // Описание потребителя не вытесняется подзаголовком и описанием кита, а
  // дополняется ими — как в `Input`, где к чужому идентификатору так же
  // приклеивается свой. Порядок — порядок чтения: шапка, затем тело.
  const describedBy =
    [ariaDescribedBy, subtitle ? subtitleId : undefined, hasDescription ? descriptionId : undefined]
      .filter(Boolean)
      .join(' ') || undefined;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const grabberRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);
  const [detent, setDetent] = useState<SheetDetent>('collapsed');
  const [overflow, setOverflow] = useState<ModalOverflowState>({ overflow: false, end: true });
  /** Высота свёрнутого листа: раскрытым её уже не измерить, а вернуться нужно в неё. */
  const collapsedHeight = useRef(0);
  const cancelDetent = useRef<(() => void) | null>(null);
  /** Нажатие пришло на затемнение, а не в панель — см. `onMouseDown`. */
  const pressedOnBackdrop = useRef(false);
  /**
   * Кит показал окно и ещё не отдал его: от `showModal()` до `onExited`. Снимается
   * раньше собственного `close()`, поэтому `close` от кита отличим от чужого — см.
   * `onDialogClose`.
   */
  const shown = useRef(false);
  // Группа передана, только если в ней есть что рисовать: `actions={dirty &&
  // <Button />}` при ложном условии даёт `false`, и проверка на `null`
  // нарисовала бы пустой подвал с полями. Одно правило для всех слотов — как у
  // слотов во Vue, где `<template v-if>` убирает слот целиком.
  const view = resolveModalView({
    size,
    sheetActions,
    hasActions: hasContent(actions),
    hasActionsStart: hasContent(actionsStart),
    hasMeta: hasContent(meta),
    metaTone,
    hasDescription,
    hasCloseText,
    busy,
    overflow: overflow.overflow,
    overflowEnd: overflow.end,
    closing,
    expanded: detent === 'expanded',
    className,
  });

  /**
   * Свежие пропы в ссылках: жест вешается один раз за жизнь панели, а
   * потребитель почти всегда передаёт инлайновую стрелку — эффект с ними в
   * зависимостях пересоздавал бы слушателей на каждый перерендер родителя и
   * ронял бы жест, начатый до него. Эффект по `open` читает остальное оттуда же:
   * он про смену `open`, а не про смену фокуса или признака замены.
   */
  const openRef = useRef(open);
  openRef.current = open;
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const exitedRef = useRef(onExited);
  exitedRef.current = onExited;
  const busyRef = useRef(busy);
  busyRef.current = busy;
  const replacedRef = useRef(replaced);
  replacedRef.current = replaced;
  const initialFocusRef = useRef(initialFocus);
  initialFocusRef.current = initialFocus;
  const returnFocusRef = useRef(returnFocus);
  returnFocusRef.current = returnFocus;
  /** По той же причине жест читает положение из ссылки, а не из замыкания. */
  const detentRef = useRef(detent);
  detentRef.current = detent;

  /** Просьба закрыть, которую занятое окно не принимает (В-5). */
  const requestClose = (): void => {
    if (!busyRef.current) {
      closeRef.current();
    }
  };

  /**
   * Показать диалог и поставить фокус. Фокус — только на настоящем открытии:
   * вернулся `open` посреди выезда — диалог и не закрывался, и фокус человека
   * трогать нельзя. Всё читает из ссылок, поэтому стабильна и не перезапускает
   * эффект по `open`.
   */
  const showDialog = useCallback((): void => {
    const dialog = dialogRef.current;
    const opening = dialog !== null && !dialog.open;
    syncModalDialog(dialog, true);
    if (opening) {
      shown.current = true;
      const target = initialFocusRef.current;
      focusModalOnOpen({
        panel: panelRef.current,
        body: bodyRef.current,
        initialFocus: typeof target === 'string' ? target : target?.current,
      });
    }
  }, []);

  /**
   * Закрытие листа проигрывает выезд вниз и только потом отдаёт диалог
   * платформе. У диалога по центру выхода нет: в прототипе анимируется лист,
   * не модалка. У окна, закрытого заменой, выхода нет тоже.
   */
  useEffect(() => {
    const dialog = dialogRef.current;
    if (open) {
      setClosing(false);
      // Лист всегда открывается свёрнутым: раскрытие — намерение пользователя,
      // а не состояние, которое компонент помнит между показами.
      setDetent('collapsed');
      collapsedHeight.current = 0;
      cancelDetent.current?.();
      cancelDetent.current = null;
      resetSheetTransform(panelRef.current);
      showDialog();
      return;
    }

    /** Диалог отдан платформе: вернуть фокус и сообщить, что окно ушло. */
    const finish = (): void => {
      if (!shown.current) {
        return;
      }
      shown.current = false;
      syncModalDialog(dialog, false);
      returnModalFocus(returnFocusRef.current?.current);
      exitedRef.current?.();
    };

    // Диалог уже закрыла платформа (`onDialogClose`): уезжать нечему.
    if (
      replacedRef.current ||
      !dialog?.open ||
      !isSheetLayout(grabberRef.current) ||
      prefersReducedMotion()
    ) {
      finish();
      return;
    }

    setClosing(true);
    playSheetExit(panelRef.current);
    const timer = setTimeout(() => {
      setClosing(false);
      finish();
      resetSheetTransform(panelRef.current);
    }, SHEET_EXIT_MS - 10);

    return () => {
      clearTimeout(timer);
    };
  }, [open, showDialog]);

  useEffect(
    () =>
      createSheetDrag(panelRef.current, {
        isSheet: () => isSheetLayout(grabberRef.current),
        grabZone: () => grabberRef.current?.getBoundingClientRect().height ?? 0,
        detent: () => detentRef.current,
        ceiling: () => readSheetCeiling(dialogRef.current, panelRef.current),
        collapsed: () => collapsedHeight.current,
        onDismiss: () => {
          if (!busyRef.current) {
            closeRef.current();
          }
        },
        onDetent: (next, collapsed) => {
          collapsedHeight.current = collapsed;
          setDetent(next);
        },
      }),
    [],
  );

  /** Тело не помещается — шапка и подвал получают рамки, внизу затухание (A2). */
  useEffect(() => observeModalOverflow(bodyRef.current, setOverflow), []);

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
   * потребитель УЖЕ ответил на просьбу. Занятое окно Esc гасит, но не закрывает.
   */
  const onCancel = (event: SyntheticEvent<HTMLDialogElement>): void => {
    event.preventDefault();
    requestClose();
  };

  /**
   * Диалог закрыли помимо кита, пока окно у потребителя открыто. `preventDefault`
   * в `onCancel` спасает не всегда: без активации пользователя между запросами
   * Chromium (CloseWatcher) шлёт `cancel` некапельным и закрывает диалог сам —
   * хватает двух-трёх Esc подряд. `open` снаружи остался бы true: окно не открыть
   * тем же действием, а `onExited` не пришёл бы вовсе.
   *
   * Занятое окно показывается снова — Esc его не закрывает (В-5). Свободное просит
   * закрыть, и `onExited` придёт, когда `open` упадёт. Своё закрытие кит узнаёт по
   * `shown`, окно на выезде — по `open`: просьба закрыть уже отправлена.
   */
  const onDialogClose = (): void => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open || !shown.current || !openRef.current) {
      return;
    }
    if (busyRef.current) {
      showDialog();
      return;
    }
    closeRef.current();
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
      requestClose();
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
      onClose={onDialogClose}
      onClick={onClick}
      onMouseDown={onMouseDown}
    >
      {/* Поверхность — на вложенной панели: у самого диалога не должно быть ни
          `backdrop-filter`, ни `transform` от `--mAnim`, иначе он становится
          содержащим блоком для портала списка `Select` (см. styles.scss).
          `tabIndex={-1}` — место фокуса при открытии (`focusModalOnOpen`). */}
      <div ref={panelRef} className={view.panelClassName} tabIndex={-1}>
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
            <div className={view.headingClassName}>
              <h2 id={titleId} className={view.titleClassName}>
                {title}
              </h2>
              {subtitle ? (
                <p id={subtitleId} className={view.subtitleClassName}>
                  {subtitle}
                </p>
              ) : null}
            </div>
            {view.showMeta ? <span className={view.metaClassName}>{meta}</span> : null}
            {/* Имя кнопки всегда даёт `closeLabel`: знак от скринридера скрыт, и
                подпись имя не заменяет — потому она и обязана в него входить
                (WCAG 2.5.3). Пробел между подписью и знаком — из «Закрыть ×»
                кадра A2 (:1677). */}
            <button
              type="button"
              className={view.closeClassName}
              aria-label={closeLabel}
              disabled={busy}
              onClick={onClose}
            >
              {view.showCloseText ? <>{closeText} </> : null}
              <span aria-hidden="true">{icon}</span>
            </button>
          </div>

          <div ref={bodyRef} className={view.bodyClassName}>
            {view.showDescription ? (
              <div id={descriptionId} className={view.descriptionClassName}>
                {description}
              </div>
            ) : null}
            {children}
          </div>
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
