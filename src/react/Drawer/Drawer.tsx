import {
  type FC,
  type MouseEvent,
  type PropsWithChildren,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  hasContent,
  hasModalDialogOpen,
  isDrawerAnimated,
  resolveDrawerContainer,
  resolveDrawerView,
  returnDrawerFocus,
  trackSheetKeyboardInset,
} from '../../core';
import { DrawerChromeContext, DrawerContent } from './DrawerContent';
import type { DrawerProps } from './model/types';

/**
 * Страховка на случай, если `animationend` не придёт: кадры мог снять
 * `prefers-reduced-motion` или переопределить потребитель. Без неё шторка
 * осталась бы в DOM навсегда, перехватывая щелчки по странице.
 *
 * Заведомо длиннее самой долгой стилистики (Иней — 0.3s).
 */
const EXIT_FALLBACK_MS = 600;

/**
 * Шторка справа (ADR-030).
 *
 * НЕ `<dialog>` намеренно: правило «Esc поверх модалки второго слоя не
 * закрывает шторку» проверяется селектором `dialog:modal`, и будь шторка сама
 * модальным диалогом, селектор находил бы её — Esc не закрывал бы её никогда.
 * Диалог она ролью (`role="dialog"`), но немодальный: фокус не запирает
 * (ADR-013, решение 2; ADR-027) — рейл хоста не затемнён и остаётся доступен с
 * клавиатуры, у шторки есть Esc и «Закрыть». Фокус после выхода возвращает
 * сама — туда, где он был до открытия.
 *
 * Слой монтируется порталом в `document.body` (или в `container`): `fixed` внутри
 * предка со стеклом (`backdrop-filter`) или `transform` отсчитывался бы от этого
 * предка, а не от окна (AMBT-326, AMBT-327). При открытой модалке — в неё: вне
 * верхнего слоя шторка была бы инертной (`resolveDrawerContainer`).
 */
export const Drawer: FC<PropsWithChildren<DrawerProps>> = ({
  open,
  side,
  width,
  flush = false,
  title,
  heading,
  subtitle,
  overline,
  closeLabel,
  closeAriaLabel,
  actions,
  actionsStart,
  dock,
  onClose,
  onExited,
  container,
  className,
  children,
  ...rest
}) => {
  const [mounted, setMounted] = useState(open);
  /**
   * Куда монтировать слой без `container`: `<dialog>`, внутри которого шторка
   * стоит, открытая модалка или `body` (`resolveDrawerContainer`). Выбирается
   * после коммита открытия — по якорю на месте шторки, — а не при каждой
   * отрисовке: посреди показа слой не переезжает.
   */
  const [autoContainer, setAutoContainer] = useState<HTMLElement | null>(null);
  /**
   * Якорь на месте шторки в документе: по нему видно, стоит ли она внутри
   * `<dialog>`. `<template>` — невидимый и допустимый в любом родителе, включая
   * таблицу и список.
   */
  const anchorRef = useRef<HTMLTemplateElement>(null);
  const [closing, setClosing] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  /** Слой шторки: его поля поднимают панель над экранной клавиатурой. */
  const layerRef = useRef<HTMLDivElement>(null);
  /** Смонтирована ли шторка — эффекту по `open` это нужно, а в зависимостях не нужно. */
  const mountedRef = useRef(open);
  mountedRef.current = mounted;
  /** Нажатие пришло на затемнение, а не в панель — см. `onMouseDown`. */
  const pressedOnBackdrop = useRef(false);
  /**
   * Что было в фокусе до открытия: туда фокус вернётся после выхода
   * (`resolveDrawerFocusReturn`). Запоминается один раз на показ — повторное
   * открытие посреди выхода оставляет прежний узел, ведь фокус уже в панели.
   */
  const openerRef = useRef<Element | null>(null);
  /**
   * Отмена отложенного возврата фокуса (`returnDrawerFocus`) — при новом
   * открытии. При снятии шторки не отменяем: потребитель вправе снять её в
   * `onExited`, а возврат и так ограничен по времени и чужой фокус не трогает.
   */
  const cancelFocusReturnRef = useRef<(() => void) | null>(null);
  const titleId = useId();
  const subtitleId = useId();
  /**
   * Слот передан, только если в нём есть что рисовать (`hasContent`), а не
   * когда он не `null`: `heading={editing && <input />}` при `editing === false`
   * даёт `false`, и проверка на `null` спрятала бы строку `title`, а ложный
   * `overline` переложил бы шапку в ряд с одним «Закрыть».
   */
  const hasHeading = hasContent(heading);
  const view = resolveDrawerView({
    side,
    width,
    flush,
    closing,
    hasOverline: hasContent(overline),
    hasHeading,
    hasActions: hasContent(actions),
    hasActionsStart: hasContent(actionsStart),
    hasDock: hasContent(dock),
    className,
  });

  /**
   * Свежий `onClose` в ссылке: слушатель Esc вешается один раз за жизнь панели,
   * а потребитель почти всегда передаёт инлайновую стрелку — эффект с ним в
   * зависимостях пересоздавал бы слушателя на каждый перерендер родителя.
   */
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  /** По той же причине в ссылке: `onExited` зовётся из таймера и из эффекта. */
  const exitedRef = useRef(onExited);
  exitedRef.current = onExited;

  useEffect(() => {
    if (open) {
      cancelFocusReturnRef.current?.();
      cancelFocusReturnRef.current = null;
      openerRef.current ??= document.activeElement;
      setMounted(true);
      setClosing(false);
      return;
    }
    // Закрывать нечего: шторка и так не смонтирована.
    if (!mountedRef.current) {
      return;
    }
    setClosing(true);
  }, [open]);

  /**
   * Выход: ждём кадры, а если их нет — исчезаем сразу.
   *
   * Проверка живёт ЗДЕСЬ, а не в эффекте по `open`, и это не перестановка ради
   * порядка. `animationName` читается с уже применённого класса выхода; до него
   * `getComputedStyle` вернул бы анимацию ВХОДА (`--mAnim`), которая непуста
   * всегда, и «кадров нет» не определилось бы никогда.
   *
   * Кадров может не быть по двум причинам: `prefers-reduced-motion` снимает их
   * медиазапросом, и потребитель вправе переопределить `--ovOut` в `none`. Обе
   * закрывает одна проверка.
   */
  useEffect(() => {
    if (!closing) {
      return;
    }
    if (!isDrawerAnimated(panelRef.current)) {
      setClosing(false);
      setMounted(false);
      return;
    }
    // Страховка от неприходящего `animationend`: кадры объявлены, но событие
    // может не дойти — например, если панель убрали из потока по ходу выхода.
    const timer = setTimeout(() => {
      setClosing(false);
      setMounted(false);
    }, EXIT_FALLBACK_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [closing]);

  /**
   * Конец выхода: панель и затемнение ушли из документа.
   *
   * Отдельный эффект по переходу `mounted` из `true` в `false`, а не вызов
   * рядом с двумя `setMounted(false)`: так событие уходит ровно один раз на
   * выход, откуда бы тот ни завершился — кадров не было, пришёл `animationend`
   * или сработала страховка. Заодно это переживает двойной прогон эффектов в
   * StrictMode: на повторе `wasMountedRef` уже равен `mounted`.
   */
  const wasMountedRef = useRef(mounted);
  useEffect(() => {
    if (wasMountedRef.current && !mounted) {
      exitedRef.current?.();
      // После `onExited`: если потребитель сам перевёл фокус, он и останется; а
      // снятый там `inert` фона дойдёт до DOM коммитом позже — возврат подождёт.
      cancelFocusReturnRef.current = returnDrawerFocus(openerRef.current);
      openerRef.current = null;
    }
    wasMountedRef.current = mounted;
  }, [mounted]);

  /**
   * Цель слоя — после коммита, когда якорь уже в документе, и до отрисовки
   * кадра: обновление из layout-эффекта синхронное, шторка без цели на экран не
   * попадает. Повторное открытие посреди выхода оставляет прежнюю цель (слой
   * ещё в ней); после выхода цель сбрасывается.
   */
  useLayoutEffect(() => {
    setAutoContainer((current) =>
      mounted ? (current ?? resolveDrawerContainer(anchorRef.current)) : null,
    );
  }, [mounted]);

  const target = container ?? autoContainer;

  /**
   * Фокус уходит на саму панель, а не на первый орган управления: элемент при
   * программном фокусе матчит `:focus-visible`, и кольцо загоралось бы при
   * каждом открытии мышью. Панель с `tabindex="-1"` объявляет себя по
   * заголовку, дальше Tab идёт внутрь по порядку.
   */
  useEffect(() => {
    if (mounted && !closing && target) {
      panelRef.current?.focus();
    }
  }, [mounted, closing, target]);

  // Полоса над подвалом — поле комментария: шторка держится над экранной
  // клавиатурой, и поле с подвалом остаются видны (NF-07.4). Слой — `fixed` от
  // окна, а клавиатура iOS ужимает только видимую область; поля слоя отдают
  // панели ровно её (`trackSheetKeyboardInset`, тот же приём, что у листов).
  // Только с полосой: шторке без поля ввода снизу подниматься незачем.
  useLayoutEffect(() => {
    if (!mounted || !view.showDock || !target) {
      return;
    }
    return trackSheetKeyboardInset(layerRef.current);
  }, [mounted, view.showDock, target]);

  useEffect(() => {
    if (!mounted) {
      return;
    }
    const onKeydown = (event: KeyboardEvent): void => {
      // Esc, который уже кто-то обработал, — не наш. Открытый `Select` внутри
      // шторки закрывает свой список на поле и зовёт `preventDefault` раньше,
      // чем событие доходит до документа: без этой проверки одно нажатие
      // закрывало бы и список, и шторку вместе с набранной правкой.
      if (event.key !== 'Escape' || event.defaultPrevented || hasModalDialogOpen()) {
        return;
      }
      event.preventDefault();
      closeRef.current();
    };
    document.addEventListener('keydown', onKeydown);
    return () => {
      document.removeEventListener('keydown', onKeydown);
    };
  }, [mounted]);

  const anchor = <template ref={anchorRef} />;
  if (!mounted || !target) {
    return anchor;
  }

  /**
   * Нажатие пришло на затемнение, а не в панель.
   *
   * Одной цели `click` недостаточно, и это не перестраховка: `click` приходит на
   * ОБЩЕГО предка целей нажатия и отпускания. Выделил текст в панели, отпустил
   * над затемнением — общим предком оказывается слой, и шторка закрылась бы
   * вместе с набранной правкой. Тот же флаг и по той же причине держит `Modal`.
   */
  const onMouseDown = (event: MouseEvent<HTMLDivElement>): void => {
    pressedOnBackdrop.current = event.target === event.currentTarget;
  };

  const onLayerClick = (event: MouseEvent<HTMLDivElement>): void => {
    const startedOnBackdrop = pressedOnBackdrop.current;
    pressedOnBackdrop.current = false;
    if (startedOnBackdrop && event.target === event.currentTarget) {
      onClose();
    }
  };

  /**
   * Имя панели — видимый заголовок, пока в нём строка `title`. С полем в
   * `heading` имя даёт сама строка: `aria-labelledby` на h2 с полем внутри брал
   * бы имя из значения поля, и шторка переименовывалась бы на каждый символ.
   */
  const panelName = view.labelledByHeading
    ? { 'aria-labelledby': titleId }
    : { 'aria-label': title };

  const layer = createPortal(
    // biome-ignore lint/a11y/noStaticElementInteractions: затемнение закрывает шторку щелчком, клавиатурный путь — Escape и «Закрыть»
    // biome-ignore lint/a11y/useKeyWithClickEvents: у затемнения нет своей клавиатурной роли
    <div
      {...rest}
      ref={layerRef}
      className={view.className}
      onMouseDown={onMouseDown}
      onClick={onLayerClick}
    >
      {/* Диалог ролью, а не элементом (ADR-030, решение 1), с именем (WK-03.4).
          Без `aria-modal` и без круга Tab: шторка фокус не запирает (ADR-013,
          решение 2; ADR-027) — рейл хоста рядом с затемнением остаётся доступен. */}
      <section
        ref={panelRef}
        className={view.panelClassName}
        role="dialog"
        tabIndex={-1}
        {...panelName}
        aria-describedby={subtitle ? subtitleId : undefined}
        onAnimationEnd={(event) => {
          // Панель играет две анимации за жизнь — появление и выход. Событие
          // появления приходит сюда же, поэтому решает флаг, а не сам факт
          // события. Чужие кадры изнутри панели отсекаем по цели: они всплывают
          // тем же событием.
          if (!closing || event.target !== panelRef.current) {
            return;
          }
          setClosing(false);
          setMounted(false);
        }}
      >
        {view.showChrome ? null : children}

        {view.showChrome ? (
          // Подъём над клавиатурой ведёт сама шторка (эффект выше по `showDock`).
          <DrawerChromeContext.Provider value={true}>
            <DrawerContent
              title={title}
              heading={heading}
              subtitle={subtitle}
              overline={overline}
              closeLabel={closeLabel}
              closeAriaLabel={closeAriaLabel}
              onClose={onClose}
              actions={actions}
              actionsStart={actionsStart}
              dock={dock}
              titleId={titleId}
              subtitleId={subtitleId}
            >
              {children}
            </DrawerContent>
          </DrawerChromeContext.Provider>
        ) : null}
      </section>
    </div>,
    target,
  );

  return (
    <>
      {anchor}
      {layer}
    </>
  );
};
