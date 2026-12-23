import { ArrowIcon } from '@ambt-app/icons/react';
import {
  type FC,
  type MouseEvent as ReactMouseEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  hasContent,
  isMenuFocusLost,
  isMenuPoint,
  isSameMenuPlan,
  isTopOpenMenu,
  MENU_BACK_ATTRIBUTE,
  type MenuAnchorRectMemory,
  type MenuPlanPin,
  measureMenu,
  type PopoverPlan,
  raiseSelectDropdown,
  registerOpenMenu,
  rememberMenuAnchorRect,
  resolveMenuArrowTarget,
  resolveMenuInitialFocus,
  resolveMenuPanelStyle,
  resolveMenuPortalTarget,
  resolveMenuView,
  resolveSheetHandleView,
  shouldMenuCloseOnClick,
  shouldPopoverTakeEscape,
  shouldReturnPopoverFocus,
} from '../../core';
import { ActionSheetItem } from '../ActionSheet';
import { Separator } from '../Separator';
import { useSheetControl } from '../shared/useSheetControl';
import { useSheetPresentation } from '../shared/useSheetPresentation';
import { MenuPresentationContext } from './lib/MenuPresentationContext';
import type { MenuProps } from './model/types';

/** Атрибут «‹» — через константу ядра, по нему роль узнаёт возврат. */
const backAttribute = { [MENU_BACK_ATTRIBUTE]: '' };

/**
 * Системное меню браузера поверх своего не нужно (правый клик внутри панели).
 * Отступление от прототипа (ADR-032, решение 3) — требование задания роли: у
 * панели :801 обработчика нет, и правый клик по пункту открывал системное меню
 * поверх контекстного.
 */
const preventContextMenu = (event: ReactMouseEvent): void => {
  event.preventDefault();
};

/**
 * Меню карточек: у кнопки «⋯» или в точке правого клика (прототип :800–814,
 * :2203–2219), лист снизу на узком экране (:1392–1409). Облик `toolbar` — меню
 * кнопки в шапке экрана: «Ещё ▾» и фильтр исполнителя (:450, :440) — панель 210
 * содержимого на --surface без заголовка; поведение то же.
 *
 * ## Закрытие немодальное
 *
 * Перехватчика во весь экран нет (прототип :1916). Нажатие мимо панели
 * закрывает меню и доходит до того, что под ним: щелчок по соседней карточке
 * открывает её, правый клик переносит меню к ней. Механика — выпадашки `Select`:
 * `mousedown` на документе, Esc в захвате, прокрутка вне панели. Нажатие на сам
 * якорь меню не закрывает: кнопка «⋯» переключает его своим обработчиком, и
 * двойное закрытие открыло бы меню заново (меню трекера, `Menu.tsx:171–173`).
 * У точки якоря нет — там закрывает любое нажатие мимо панели.
 *
 * ## Клавиатура только у якоря
 *
 * Открытое от якоря меню ставит фокус на первый доступный пункт, ↑↓ ходят по
 * кругу, Esc закрывает и возвращает фокус на якорь — перенос меню трекера
 * (`Menu.tsx:145–191`). Погашенный пункт в обходе, в отличие от трекера: стрелка
 * встаёт на него, скринридер читает «недоступно», а выбрать его нельзя (решение
 * владельца 14.09, WAI-ARIA APG; `MenuItem`). Сменилось содержимое (подменю), и
 * пункт с фокусом ушёл из документа — фокус снова на первом доступном пункте.
 * Меню в точке фокус не трогает и стрелок не слушает (решение владельца 14.09);
 * Esc закрывает и его.
 *
 * ## Подменю на месте
 *
 * Подменю подменяет содержимое той же панели (прототип :2368–2369): потребитель
 * меняет `children` и `title` и передаёт `onBack`. Высота замеряется после
 * каждого рендера меню и на `resize`, так что панель встаёт по новой высоте, а
 * не по той, с которой открылась. Сторону и верх смена содержимого не меняет:
 * шапка с «‹» остаётся на месте, как `l` и `t` прототипа (`MenuPlanPin`).
 *
 * Слой и цель портала — те же, что у панели `Select`: ближайший `<dialog>` от
 * источника, иначе `body`, и верхний слой браузера (`popover="manual"`).
 *
 * Имя меню — заголовок шапки, пока он нарисован (`aria-labelledby`), иначе
 * `label`: так же называется лист (`ActionSheet`), и в подменю имя меняется
 * вместе с заголовком — «Перенести на доску», а не прежнее «Действия с задачей».
 * Панель облика `toolbar` заголовка не рисует и называется `label` всегда, в
 * подменю тоже; её лист заголовок рисует и называется им.
 *
 * События из панели всплывают по дереву компонентов, как у любого портала: меню,
 * отрисованное внутри кликабельной карточки, отдаст ей и щелчок по пункту.
 * Ставьте меню рядом с карточкой, а не в неё.
 */
export const Menu: FC<MenuProps> = ({
  open,
  anchor,
  label,
  title,
  onBack,
  backLabel = 'Back',
  note,
  sheetHeader,
  presentation = 'auto',
  variant = 'context',
  align = 'end',
  alignTo = null,
  closeLabel = 'Close',
  expandLabel = 'Expand',
  collapseLabel = 'Collapse',
  onClose,
  className,
  children,
  ...rest
}) => {
  /** Поверхность с пунктами: панель или обёртка листа. */
  const panelRef = useRef<HTMLDivElement>(null);
  /** Слой листа с затемнением. У панели слоя нет. */
  const layerRef = useRef<HTMLDivElement>(null);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
  const [plan, setPlan] = useState<PopoverPlan | null>(null);
  const noteId = useId();
  const titleId = useId();

  const resolved = useSheetPresentation(presentation);
  const shown = open && anchor !== null;
  const anchorElement = anchor !== null && !isMenuPoint(anchor) ? anchor : null;
  /** Клавиатурное ли меню: открыто от якоря. */
  const keyboard = shown && anchorElement !== null;
  const hasTitle = hasContent(title);
  const hasNote = hasContent(note);

  /**
   * Свежие значения в ссылках: документные слушатели вешаются на время открытия,
   * а потребитель почти всегда передаёт инлайновые `onClose` и точку — эффекты с
   * ними в зависимостях пересоздавали бы слушателей на каждый рендер родителя.
   */
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Положение листа, ручка и смахивание (L3-15, L3-24g). Смахнутый лист
  // закрывается с той же причиной, что нажатие на затемнение.
  const detent = useSheetControl({
    active: shown && portalTarget !== null && resolved === 'sheet',
    layerRef,
    onDismiss: () => closeRef.current('outside'),
  });
  const view = resolveMenuView({
    presentation: resolved,
    variant,
    hasTitle,
    hasBack: onBack !== undefined,
    hasNote,
    className,
    detent,
  });
  const anchorRef = useRef(anchor);
  anchorRef.current = anchor;
  const sheetRef = useRef(view.isSheet);
  sheetRef.current = view.isSheet;
  const variantRef = useRef(variant);
  variantRef.current = variant;
  const alignRef = useRef(align);
  alignRef.current = align;
  const alignToRef = useRef(alignTo);
  alignToRef.current = alignTo;
  /** Сторона и верх первого плана открытия — перемеры содержимого их держат. */
  const pinRef = useRef<MenuPlanPin | null>(null);
  /** Последний прямоугольник якоря — план не уводит панель в угол, когда якорь сняли. */
  const rectMemoryRef = useRef<MenuAnchorRectMemory | null>(null);
  /** Фокус этого открытия уже поставлен: перезамер его не отнимает. */
  const focusedRef = useRef(false);
  /** На прошлом коммите фокус был в меню — см. эффект возврата фокуса. */
  const focusInsideRef = useRef(false);

  // Цель портала — от источника и только пока меню открыто. Эффект стоит ПЕРВЫМ:
  // пока цели нет, панели в документе нет тоже, и мерить ниже было бы нечего.
  useLayoutEffect(() => {
    setPortalTarget(shown && anchor !== null ? resolveMenuPortalTarget(anchor) : null);
  }, [shown, anchor]);

  /**
   * Замер — после КАЖДОГО рендера меню, без списка зависимостей.
   *
   * Содержимое приходит детьми, заголовком и пояснением, и любая их смена —
   * рендер меню: подменю вместо списка, пояснение у списка досок. Сравнивать
   * детей по идентичности бессмысленно (инлайновая разметка новая на каждый
   * рендер родителя), а замер дёшев: несколько чтений стиля. Одинаковый план в
   * состояние не кладётся, так что лишнего прохода рендера нет и цикла тоже.
   *
   * useLayoutEffect, а не useEffect, — иначе кадр между вставкой и замером
   * успел бы показать панель без координат.
   */
  useLayoutEffect(() => {
    if (!shown || !portalTarget || anchor === null) {
      pinRef.current = null;
      rectMemoryRef.current = null;
      setPlan(null);
      return;
    }
    // В верхний слой — до замера: попадание туда снимает обрезку чужими
    // контекстами, а размеры от этого не меняются. У листа поднимается слой
    // целиком: затемнение обязано лечь поверх страницы.
    raiseSelectDropdown(view.isSheet ? layerRef.current : panelRef.current);
    const panel = panelRef.current;
    if (view.isSheet || !panel) {
      // Лист якорь не мерит, но помнит: на 768 он становится панелью, а якорь к
      // этому коммиту мог уйти из документа вместе со старым деревом страницы.
      pinRef.current = null;
      rectMemoryRef.current = rememberMenuAnchorRect(anchor, rectMemoryRef.current, alignTo);
      setPlan(null);
      return;
    }
    const {
      plan: next,
      pin,
      rectMemory,
    } = measureMenu(anchor, panel, {
      pin: pinRef.current,
      rectMemory: rectMemoryRef.current,
      variant,
      align,
      alignTo,
    });
    pinRef.current = pin;
    rectMemoryRef.current = rectMemory;
    setPlan((current) => (isSameMenuPlan(current, next) ? current : next));
  });

  /**
   * Перемер вне рендера меню.
   *
   * - Изменение окна — перемер, а не закрытие (конвенция кита: `Popover`,
   *   `Select`). Прототип не слушает `resize` вовсе (разведка CM-20). Это новая
   *   раскладка, а не смена содержимого: план с нуля, сторона выбирается заново.
   * - Размер самой панели — `ResizeObserver`. Содержимое меняется и без рендера
   *   меню: дочерний компонент сам дозагрузил пункты (подменю досок со своим
   *   запросом), и замер после рендера меню этого не увидел бы — панель ушла бы
   *   низом за край окна. Это смена содержимого: сторона и верх держатся
   *   (`MenuPlanPin`). Перестановка панели по новому плану даёт тот же план —
   *   цикла нет. Без `ResizeObserver` (jsdom) остаётся замер после рендера.
   */
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!shown || view.isSheet || !portalTarget || !panel) {
      return;
    }
    const remeasure = (fresh: boolean): void => {
      const current = anchorRef.current;
      if (current === null) {
        return;
      }
      const measured = measureMenu(current, panel, {
        pin: fresh ? null : pinRef.current,
        rectMemory: rectMemoryRef.current,
        variant: variantRef.current,
        align: alignRef.current,
        alignTo: alignToRef.current,
      });
      pinRef.current = measured.pin;
      rectMemoryRef.current = measured.rectMemory;
      setPlan((previous) => (isSameMenuPlan(previous, measured.plan) ? previous : measured.plan));
    };
    const onResize = (): void => {
      remeasure(true);
    };
    window.addEventListener('resize', onResize);
    const observer =
      typeof ResizeObserver === 'function' ? new ResizeObserver(() => remeasure(false)) : null;
    observer?.observe(panel);
    return () => {
      window.removeEventListener('resize', onResize);
      observer?.disconnect();
    };
  }, [shown, view.isSheet, portalTarget]);

  useEffect(() => {
    if (!shown) {
      return;
    }
    /**
     * Нажатие мимо закрывает и дальше идёт своим путём: ни отмены, ни остановки.
     * У листа «внутри» только сам лист: нажатие на затемнение закрывает — у
     * затемнения прототипа нет `stopDD` (:1393), и нажатие любой кнопкой доходит
     * до `_ddDoc` (:1916); так же закрывало меню трекера (`Menu.tsx:173`).
     * Щелчок по затемнению-кнопке остаётся путём клавиатуры.
     */
    const onMouseDown = (event: MouseEvent): void => {
      const target = event.target as Node | null;
      if (target === null || panelRef.current?.contains(target)) {
        return;
      }
      const current = anchorRef.current;
      if (current !== null && !isMenuPoint(current) && current.contains(target)) {
        return;
      }
      closeRef.current('outside');
    };
    /**
     * Esc — в захвате на документе и с `preventDefault`, как у списка `Select`:
     * шторка слушает документ во всплытии и пропускает обработанное нажатие
     * (1674fde), а модалка, внутри которой открыто меню, не закрывается тем же
     * нажатием. Чужая модалка поверх меню Esc забирает себе
     * (`shouldPopoverTakeEscape`). Из двух открытых меню Esc берёт последнее
     * (`registerOpenMenu`).
     */
    const token = {};
    const unregister = registerOpenMenu(token);
    const onEscape = (event: KeyboardEvent): void => {
      const within = panelRef.current ?? layerRef.current;
      if (!within || !isTopOpenMenu(token) || !shouldPopoverTakeEscape(event, within)) {
        return;
      }
      event.preventDefault();
      const current = anchorRef.current;
      // Снятому с документа якорю фокус не отдать — он упал бы в `body`.
      if (current !== null && !isMenuPoint(current) && current.isConnected) {
        current.focus();
      }
      closeRef.current('escape');
    };
    /** Стрелки — только у меню от якоря. */
    const onArrow = (event: KeyboardEvent): void => {
      const current = anchorRef.current;
      const panel = panelRef.current;
      if (current === null || isMenuPoint(current) || !panel) {
        return;
      }
      const target = resolveMenuArrowTarget(event, panel, current);
      if (!target) {
        return;
      }
      event.preventDefault();
      target.focus();
      focusInsideRef.current = true;
    };
    /**
     * Прокрутка страницы уводит карточку из-под панели, а панель стоит в
     * координатах окна — закрываем (прототип :1924). Прокрутка в самой панели
     * меню не закрывает. Лист от карточки не зависит и остаётся (там же).
     */
    const onScroll = (event: Event): void => {
      if (sheetRef.current || panelRef.current?.contains(event.target as Node)) {
        return;
      }
      closeRef.current('scroll');
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onEscape, true);
    document.addEventListener('keydown', onArrow);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      unregister();
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onEscape, true);
      document.removeEventListener('keydown', onArrow);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [shown]);

  /**
   * Возврат фокуса на якорь после закрытия — у меню от якоря, как у `Popover`
   * (`shouldReturnPopoverFocus`). Выбор пункта с клавиатуры снимает пункт с
   * фокусом вместе с панелью, и фокус падал в `body`: следующий Tab шёл от места
   * портала в конце документа, а не от карточки. Только если фокус потерян:
   * модалка, которую открыл пункт, или поле, по которому щёлкнули мимо, свой
   * фокус оставляют. Esc возвращает фокус сам, до закрытия. Меню в точке фокуса не
   * касается (решение владельца 14.09), снятому с документа якорю его не отдать.
   * `preventScroll` — закрытие прокруткой не должно дёрнуть страницу обратно.
   */
  useEffect(() => {
    if (!shown || anchorElement === null) {
      return;
    }
    const anchor = anchorElement;
    return () => {
      if (anchor.isConnected && shouldReturnPopoverFocus(anchor)) {
        anchor.focus({ preventScroll: true });
      }
    };
  }, [shown, anchorElement]);

  // Новый якорь — новое открытие: фокус ставится заново.
  // biome-ignore lint/correctness/useExhaustiveDependencies: сброс привязан к смене якоря, в теле он не читается
  useEffect(() => {
    focusedRef.current = false;
  }, [anchorElement]);

  /**
   * Фокус на первый доступный пункт — у меню от якоря. После замера: до него
   * панель скрыта (`visibility: hidden`), а скрытый элемент фокус не принимает.
   * Лист виден сразу. `preventScroll` — фокус не должен прокрутить страницу:
   * прокрутка закрыла бы меню тем же жестом, которым его открыли.
   */
  useEffect(() => {
    if (!shown) {
      focusedRef.current = false;
      focusInsideRef.current = false;
      return;
    }
    const panel = panelRef.current;
    // Цель портала — ради листа: плана у него нет, и только по ней видно, что
    // поверхность уже в документе.
    if (
      !keyboard ||
      focusedRef.current ||
      !portalTarget ||
      !panel ||
      (!view.isSheet && plan === null)
    ) {
      return;
    }
    focusedRef.current = true;
    resolveMenuInitialFocus(panel)?.focus({ preventScroll: true });
    focusInsideRef.current = panel.contains(document.activeElement);
  }, [shown, keyboard, view.isSheet, plan, portalTarget]);

  /**
   * Фокус, потерянный вместе с пунктом, возвращается на первый пункт.
   *
   * Подменю подменяет пункты: тот, на котором стоял фокус, уходит из документа,
   * и браузер отдаёт фокус `body` — стрелки дальше не с чего вести. Правило
   * срабатывает, только если на прошлом коммите фокус был в меню: увёл его
   * человек сам (Tab) — не отнимаем.
   *
   * Лист на 768 становится панелью — пункты тоже новые, но первый коммит
   * панели ещё без координат (`visibility: hidden`), и скрытый пункт фокус не
   * примет. Тогда ждём коммита с планом и отметку «фокус был в меню» не
   * сбрасываем: иначе клавиатурное меню осталось бы видимым без фокуса.
   */
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!keyboard || !focusedRef.current || !panel || (!view.isSheet && plan === null)) {
      return;
    }
    if (focusInsideRef.current && isMenuFocusLost(panel)) {
      resolveMenuInitialFocus(panel)?.focus({ preventScroll: true });
    }
    focusInsideRef.current = panel.contains(document.activeElement);
  });

  if (!shown || !portalTarget) {
    return null;
  }

  /** Выбор пункта: щелчок доходит сюда после обработчика пункта. */
  const onSurfaceClick = (event: ReactMouseEvent<HTMLDivElement>): void => {
    const panel = panelRef.current;
    if (panel && shouldMenuCloseOnClick(event, panel)) {
      onClose('select');
    }
  };

  if (view.isSheet) {
    const handle = resolveSheetHandleView({ detent, expandLabel, collapseLabel });
    return createPortal(
      <MenuPresentationContext.Provider value="sheet">
        {/* biome-ignore lint/a11y/noStaticElementInteractions: обработчик только гасит системное меню браузера над листом, действия у слоя нет */}
        <div ref={layerRef} className={view.sheetLayerClassName} onContextMenu={preventContextMenu}>
          <button
            type="button"
            className={view.sheetBackdropClassName}
            aria-label={closeLabel}
            onClick={() => onClose('outside')}
          />
          {/* biome-ignore lint/a11y/noStaticElementInteractions: щелчок всплывает сюда от пунктов листа — это выбор, клавиатура выбирает пункт Enter'ом на нём самом */}
          {/* biome-ignore lint/a11y/useKeyWithClickEvents: см. строку выше — у обёртки своего действия нет */}
          <div ref={panelRef} className={view.sheetClassName} onClick={onSurfaceClick}>
            {/* Лист — классы `ActionSheet`, а не сам компонент (как у `Select` и
                поповера, ADR-058): ручка — кнопка положения (L3-24g), а кнопке
                внутри `role="menu"` не место. Ручка и заголовок стоят над
                списком, вне роли; заголовок по-прежнему называет меню. */}
            <div className={view.sheetRootClassName}>
              <button
                type="button"
                className={handle.className}
                aria-expanded={handle.expanded}
                aria-label={handle.label}
              >
                <span className={handle.handleClassName} aria-hidden="true" />
              </button>
              {view.showTitle ? (
                <p id={titleId} className={view.sheetTitleClassName}>
                  {title}
                </p>
              ) : null}
              {hasContent(sheetHeader) ? (
                <div className={view.sheetHeaderClassName}>{sheetHeader}</div>
              ) : null}
              <div
                {...rest}
                className={view.sheetListClassName}
                role="menu"
                // Имя — заголовок, пока он нарисован, иначе `label`: оба сразу
                // скринридер не читает, `aria-labelledby` вытеснил бы `label`.
                aria-label={view.showTitle ? undefined : label}
                aria-labelledby={view.showTitle ? titleId : undefined}
                aria-describedby={hasNote ? noteId : undefined}
              >
                {onBack !== undefined ? (
                  <ActionSheetItem
                    {...backAttribute}
                    icon={<ArrowIcon aria-hidden className={view.sheetBackIconClassName} />}
                    onClick={onBack}
                  >
                    {backLabel}
                  </ActionSheetItem>
                ) : null}
                {children}
                {hasNote ? (
                  <div id={noteId} className={view.sheetNoteClassName}>
                    {note}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </MenuPresentationContext.Provider>,
      portalTarget,
    );
  }

  return createPortal(
    <MenuPresentationContext.Provider value="panel">
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: щелчок всплывает сюда от пунктов — это выбор; клавиатура выбирает Enter'ом на самом пункте, стрелки слушает документ */}
      <div
        {...rest}
        ref={panelRef}
        className={view.panelClassName}
        style={resolveMenuPanelStyle(plan)}
        role="menu"
        aria-label={view.showTitle ? undefined : label}
        aria-labelledby={view.showTitle ? titleId : undefined}
        aria-describedby={hasNote ? noteId : undefined}
        onClick={onSurfaceClick}
        onContextMenu={preventContextMenu}
      >
        {view.showHeader ? (
          <div className={view.headerClassName}>
            {view.showBack ? (
              <button
                {...backAttribute}
                type="button"
                role="menuitem"
                className={view.backClassName}
                aria-label={backLabel}
                onClick={onBack}
              >
                ‹
              </button>
            ) : null}
            {view.showTitle ? (
              <span id={titleId} className={view.titleClassName}>
                {title}
              </span>
            ) : null}
          </div>
        ) : null}
        {children}
        {view.showNote ? (
          <>
            <Separator />
            <div id={noteId} className={view.noteClassName}>
              {note}
            </div>
          </>
        ) : null}
      </div>
    </MenuPresentationContext.Provider>,
    portalTarget,
  );
};
