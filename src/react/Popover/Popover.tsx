import {
  type FC,
  type MouseEvent,
  type PropsWithChildren,
  type KeyboardEvent as ReactKeyboardEvent,
  type SyntheticEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  measurePopover,
  type PopoverPlan,
  raiseSelectDropdown,
  resolvePopoverPanelStyle,
  resolvePopoverTabTarget,
  resolvePopoverView,
  resolveSelectDropdownTarget,
  resolveSheetHandleView,
  resolveSheetTitle,
  SHEET_EXIT_GLYPH,
  shouldPopoverTakeEscape,
  shouldReturnPopoverFocus,
  trackSheetKeyboardInset,
} from '../../core';
import { useSheetControl } from '../shared/useSheetControl';
import { useSheetPresentation } from '../shared/useSheetPresentation';
import { PopoverPresentationContext } from './lib/PopoverPresentationContext';
import type { PopoverProps } from './model/types';

/**
 * Поповер выбора у якоря (прототип :1144–1146): прозрачный перехватчик во весь
 * экран и панель над ним. Внутрь кладут список с поиском или календарь.
 *
 * Слой и цель портала — те же, что у панели `Select`
 * (`resolveSelectDropdownTarget`, `raiseSelectDropdown`): ближайший `<dialog>`
 * от якоря, иначе `body`, и верхний слой браузера поверх чужих `z-index`.
 *
 * ## Контракт: поповер модален, и для клавиатуры тоже
 *
 * Пока поповер открыт, фокус не покидает панель: Tab с последнего органа
 * управления приводит к первому, Shift+Tab с первого — к последнему
 * (`resolvePopoverTabTarget`). Закрывают поповер Esc и щелчок мимо, и только
 * они; на закрытии фокус возвращается на якорь.
 *
 * Граница у круга одна: он ловит нажатия изнутри слоя, то есть держит фокус,
 * пока тот в панели. Сам поповер наружу его не отпускает, но потребитель,
 * уведший фокус на страницу своими руками, выходит и из круга — Esc там
 * работает (слушатель на `<html>`), Tab уже нет. Тащить фокус обратно
 * слушателем `focusin` на документе нельзя: под него попал бы и вложенный
 * поповер, уехавший своим порталом, — фокус выдёргивало бы из чужой открытой
 * панели.
 *
 * Выбрано это, а не «честно немодальный поповер, закрывающийся по уходу
 * фокуса», по трём причинам.
 *
 * 1. Немодальным поповер не станет: перехватчик щелчков во весь экран
 *    (прототип :1145) уже делает страницу под ним недоступной мыши. Убрать его
 *    нельзя — на нём держится закрытие щелчком мимо. Значит, выбор был не между
 *    модальным и немодальным поповером, а между модальным и наполовину
 *    модальным: мышь не проходит, Tab проходит. Клавиатурный путь остаётся
 *    вторым сортом ровно в том компоненте, который объявил себя `role="dialog"`.
 * 2. Закрытие по уходу фокуса теряет работу пользователя молча. Tab за
 *    последнюю строку списка — обычный промах, а не отказ от выбора: набранный
 *    в поиске фильтр исчез бы вместе с панелью, и почему — не видно.
 * 3. У кита уже есть модальная поверхность — `Modal`; там фокус держит сама
 *    платформа (`<dialog>` + `showModal()`). Поповеру этот механизм закрыт:
 *    модальный диалог попал бы в `dialog:modal`, а по этому селектору `Drawer`
 *    (`hasModalDialogOpen`) и сам поповер (`shouldPopoverTakeEscape`) узнают
 *    «поверх открыто что-то чужое» — Esc перестал бы закрывать и поповер, и
 *    шторку. Отсюда ручной круг табуляции: контракт тот же, что у `Modal`,
 *    механизм другой, потому что платформенный недоступен. Шторка (`Drawer`)
 *    фокус не держит и не должна: она не `<dialog>` и `role="dialog"` не
 *    объявляет (ADR-030) — там расхождения между мышью и клавиатурой нет.
 */
export const Popover: FC<PropsWithChildren<PopoverProps>> = ({
  open,
  anchor,
  width,
  label,
  sheetTitle,
  onClose,
  initialFocus,
  presentation = 'auto',
  closeLabel = 'Close',
  expandLabel = 'Expand',
  collapseLabel = 'Collapse',
  className,
  children,
  ...rest
}) => {
  const layerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  /** Затемнение листа: нажатие на него — то же «мимо панели», что на слой. */
  const backdropRef = useRef<HTMLDivElement>(null);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
  const [plan, setPlan] = useState<PopoverPlan | null>(null);
  /** Нажатие пришло на перехватчик, а не в панель — см. `onLayerMouseDown`. */
  const pressedOnLayer = useRef(false);
  /** Фокус этого открытия уже поставлен: перезамер на ресайзе его не отнимает. */
  const focusedRef = useRef(false);
  const shown = open && anchor !== null;
  const resolved = useSheetPresentation(presentation);
  const isSheet = resolved === 'sheet';

  /**
   * Свежий `onClose` в ссылке: слушатель Esc вешается на время открытия, а
   * потребитель почти всегда передаёт инлайновую стрелку — эффект с ним в
   * зависимостях пересоздавал бы слушателя на каждый перерендер родителя.
   */
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Положение листа, ручка и смахивание (L3-15, L3-24g). Открытый лист не
  // сжимается — держит достигнутую высоту: выдача списка с поиском внутри
  // сужается с каждым символом, месяц календаря бывает на неделю короче, а верх
  // листа со строкой поиска ехал бы вниз. Снимается на закрытии и на смене
  // вида — панель тот же узел, и высота листа осталась бы на ней. Смахнутый
  // лист закрывается с той же причиной, что щелчок мимо.
  const detent = useSheetControl({
    active: shown && portalTarget !== null && isSheet,
    layerRef,
    hold: true,
    onDismiss: () => closeRef.current('outside'),
  });
  const view = resolvePopoverView({ className, presentation: resolved, detent });
  const title = resolveSheetTitle(sheetTitle, label);
  const handle = resolveSheetHandleView({ detent, expandLabel, collapseLabel });

  // Цель портала берётся от якоря и только на открытии. Эффект стоит ПЕРВЫМ:
  // пока цели нет, панели в документе нет тоже, и мерить ниже было бы нечего.
  useLayoutEffect(() => {
    setPortalTarget(shown ? resolveSelectDropdownTarget(anchor) : null);
  }, [shown, anchor]);

  // Координаты: замер сразу после вставки в документ и на ресайзе.
  // useLayoutEffect, а не useEffect, — иначе кадр между вставкой и замером
  // успел бы показать панель без координат.
  useLayoutEffect(() => {
    if (!shown || !portalTarget || !anchor) {
      setPlan(null);
      return;
    }
    // В верхний слой — до замера: попадание туда снимает обрезку чужими
    // контекстами, а размеры панели от этого не меняются. Поднимается слой
    // целиком, а не панель: перехватчик обязан лечь поверх всего, что под ним.
    raiseSelectDropdown(layerRef.current);
    if (view.isSheet) {
      // Лист якорь не мерит: он прижат к низу экрана. Зато держится над
      // экранной клавиатурой — внутри бывает строка поиска.
      setPlan(null);
      return trackSheetKeyboardInset(layerRef.current);
    }
    const measure = (): void => {
      const panel = panelRef.current;
      if (panel) {
        setPlan(measurePopover(anchor, panel, width));
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('resize', measure);
    };
  }, [shown, portalTarget, anchor, width, view.isSheet]);

  /**
   * Esc, пришедший мимо панели, — запасной путь; основной — на самом слое
   * (`onLayerKeyDown`). Сюда попадает нажатие, когда фокус увёл из панели сам
   * потребитель: своими руками поповер фокус наружу не отдаёт — Tab держит
   * круг, а нажатие на перехватчик отменено (`onLayerMouseDown`). Нажатие
   * оттуда, куда фокус увели, всё равно наше.
   *
   * Слушатель на `<html>` в фазе всплытия, и место выбрано по порядку:
   * - после захвата на документе — там слушает открытый список `Select`, и его
   *   Esc закрывает список, а не весь поповер. Захват на документе здесь не
   *   годится: поповер открыт раньше списка, и его слушатель стоял бы первым;
   * - раньше всплытия на документе — там слушает шторка: поповер поверх неё
   *   закрывается первым, а его `preventDefault` она пропускает (1674fde).
   * Нажатие, которое уже взял слой, приходит сюда помеченным и пропускается.
   */
  useEffect(() => {
    if (!shown || !anchor) {
      return;
    }
    const root = anchor.ownerDocument.documentElement;
    const onKeydown = (event: KeyboardEvent): void => {
      if (!shouldPopoverTakeEscape(event, anchor)) {
        return;
      }
      event.preventDefault();
      closeRef.current('escape');
    };
    root.addEventListener('keydown', onKeydown);
    return () => {
      root.removeEventListener('keydown', onKeydown);
    };
  }, [shown, anchor]);

  /** Вид на прошлом коммите — по нему видна смена вида у открытого поповера. */
  const wasSheetRef = useRef(view.isSheet);
  // Выход листа (K-09) — первый в обходе Tab и есть только у листа. Смена вида
  // (поворот, граница 768) снимает его вместе с фокусом, и фокус падает в
  // `body` — вне модального поповера, и следующий Tab уходит со страницы. Тогда
  // фокус ставится заново тем же правилом, что при открытии (эффект ниже, после
  // замера панели). Фокус, оставшийся внутри (строка поиска), смена вида не
  // трогает: узлы содержимого те же.
  useLayoutEffect(() => {
    const wasSheet = wasSheetRef.current;
    wasSheetRef.current = view.isSheet;
    if (!shown || wasSheet === view.isSheet) {
      return;
    }
    const active = document.activeElement;
    if (active === null || active === document.body) {
      focusedRef.current = false;
    }
  }, [shown, view.isSheet]);

  // Фокус — после замера: до него панель скрыта (`visibility: hidden`), а
  // скрытый элемент фокус не принимает. Лист виден сразу — ему хватает того,
  // что он уже в документе (цель портала есть).
  useEffect(() => {
    if (!shown) {
      focusedRef.current = false;
      return;
    }
    const ready = view.isSheet ? portalTarget !== null : plan !== null;
    if (!ready || focusedRef.current) {
      return;
    }
    focusedRef.current = true;
    (initialFocus?.current ?? panelRef.current)?.focus();
  }, [shown, plan, initialFocus, view.isSheet, portalTarget]);

  // Возврат фокуса на якорь. Очистка эффекта бежит уже после коммита, в
  // котором панель сняли, — фокус к этому моменту либо упал в `body` вместе с
  // ней, либо стоит там, куда его перевёл потребитель.
  useEffect(() => {
    if (!shown || !anchor) {
      return;
    }
    return () => {
      if (shouldReturnPopoverFocus(anchor)) {
        anchor.focus();
      }
    };
  }, [shown, anchor]);

  if (!shown || !portalTarget) {
    return null;
  }

  /**
   * Нажатие пришло мимо панели: на сам перехватчик или на затемнение листа,
   * которое лежит поверх него во весь экран.
   */
  const isLayerPress = (event: SyntheticEvent<HTMLDivElement>): boolean =>
    event.target === event.currentTarget ||
    (backdropRef.current !== null && event.target === backdropRef.current);

  /**
   * Нажатие по самому перехватчику дальше не идёт — ни к предкам по дереву
   * React, ни к документу.
   *
   * Слой уехал порталом, но синтетические события React всплывают по дереву
   * компонентов, а не по DOM: без остановки щелчок мимо поповера доходил бы до
   * `onClick` строки задачи или `onPointerDown` перетаскиваемой карточки, в
   * которых стоит якорь. Останавливается вся цепочка щелчка — нажатие,
   * отпускание, `click`, — и только своя: события из панели идут своим путём,
   * как у любого портала.
   *
   * Документ её не видит тоже: `stopPropagation` синтетического события гасит и
   * нативное, а слой сидит в `body` или в `<dialog>`. Отдельно от всплытия по
   * дереву React это не остановить, и Vue гасит то же самое сам — адаптеры
   * ведут себя одинаково.
   */
  const swallowLayerPress = (event: SyntheticEvent<HTMLDivElement>): void => {
    if (isLayerPress(event)) {
      event.stopPropagation();
    }
  };

  /**
   * Нажатие пришло на перехватчик, а не в панель.
   *
   * Закрывает `click`, а не нажатие: сними слой по `mousedown` — и `click` от
   * пальца достался бы тому, что под ним (соседняя плашка открылась бы). Одной
   * цели `click` при этом мало: он приходит на ОБЩЕГО предка целей нажатия и
   * отпускания, и выделение текста в поиске, отпущенное над перехватчиком,
   * закрывало бы поповер. Тот же флаг и по той же причине держат шторка и
   * модалка.
   *
   * Своё нажатие ещё и отменяется: перехватчик не фокусируем, и по умолчанию
   * оно уронило бы фокус в `body`. Круг табуляции ловит нажатия только изнутри
   * слоя — из `body` Tab ушёл бы на страницу под открытым поповером, то есть
   * ровно туда, откуда его убрали. А закрытие щелчком мимо от этого не
   * страдает: `click` отменой `mousedown` не гасится (то же и по той же
   * причине делает список `Select`).
   */
  const onLayerMouseDown = (event: MouseEvent<HTMLDivElement>): void => {
    pressedOnLayer.current = isLayerPress(event);
    if (pressedOnLayer.current) {
      event.preventDefault();
    }
    swallowLayerPress(event);
  };

  const onLayerClick = (event: MouseEvent<HTMLDivElement>): void => {
    const startedOnLayer = pressedOnLayer.current;
    pressedOnLayer.current = false;
    swallowLayerPress(event);
    if (startedOnLayer && isLayerPress(event)) {
      onClose('outside');
    }
  };

  /**
   * Клавиатура на самом слое: сначала круг табуляции, потом Esc.
   *
   * Оба нажатия ловятся здесь, а не на документе: нажатие со страницы за
   * перехватчиком слою не принадлежит. Вложенность этим не закрывается —
   * портал уезжает из DOM, но синтетические события React всплывают по дереву
   * компонентов (на этом же держится `swallowLayerPress`), и Tab из панели
   * вложенного поповера приходит сюда тоже. Чужое нажатие отсекает круг
   * (`resolvePopoverTabTarget` берёт только цели внутри своей панели), а Esc,
   * взятый вложенным поповером, — `defaultPrevented`.
   *
   * Tab первым: он и Esc не пересекаются, а порядок проверок ставит более
   * частое нажатие вперёд. Круг замыкает `preventDefault` — иначе платформа
   * увела бы фокус ещё на шаг от того, куда мы его только что поставили.
   *
   * Esc — всплывая сюда, нажатие уже прошло всё, что внутри панели, и
   * обработчик внутри успевает первым: встроенный `Select`, вложенный поповер,
   * поле со своим Esc закрывают своё и зовут `preventDefault`, а поповер такое
   * нажатие пропускает (`shouldPopoverTakeEscape`). `stopPropagation` не нужен
   * и вреден: событие должно дойти до документа, иначе проверку
   * `defaultPrevented` у шторки нечему делать.
   */
  const onLayerKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    const panel = panelRef.current;
    if (panel) {
      const target = resolvePopoverTabTarget(event, panel, event.target as HTMLElement | null);
      if (target) {
        event.preventDefault();
        target.focus();
        return;
      }
    }
    if (!anchor || !shouldPopoverTakeEscape(event, anchor)) {
      return;
    }
    event.preventDefault();
    onClose('escape');
  };

  return createPortal(
    // biome-ignore lint/a11y/noStaticElementInteractions: перехватчик закрывает поповер щелчком мимо, клавиатурный путь — Escape
    <div
      ref={layerRef}
      className={view.layerClassName}
      onPointerDown={swallowLayerPress}
      onPointerUp={swallowLayerPress}
      onMouseDown={onLayerMouseDown}
      onMouseUp={swallowLayerPress}
      onClick={onLayerClick}
      onKeyDown={onLayerKeyDown}
    >
      {view.isSheet ? (
        <div ref={backdropRef} className={view.sheetBackdropClassName} aria-hidden="true" />
      ) : null}
      <div
        {...rest}
        ref={panelRef}
        className={view.panelClassName}
        style={view.isSheet ? undefined : resolvePopoverPanelStyle(plan)}
        role="dialog"
        // Модальность объявлена, а не подразумевается: под панелью перехватчик
        // щелчков, а круг табуляции не выпускает фокус наружу — screen reader
        // обязан знать то же, что мышь и клавиатура, иначе виртуальный курсор
        // остаётся единственным способом молча выйти из этого диалога.
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
      >
        {/* Ручка и заголовок листа — оформление `ActionSheet` (ADR-058). Ручка —
            кнопка положения (L3-24g): нажатие раскрывает и сворачивает лист,
            нажатие и протяжку ведёт ядро (`controlSheet`). Заголовок — та же
            подпись, что у диалога (`aria-label`), поэтому скринридеру он не
            дублируется. Оба стоят перед содержимым условными соседями: обёртка
            содержимого остаётся на том же месте дерева в обоих видах, и смена
            вида у открытого поповера его не пересоздаёт — набранный поиск, фокус
            и пролистанный месяц переживают поворот телефона. */}
        {view.isSheet ? (
          <button
            type="button"
            className={handle.className}
            aria-expanded={handle.expanded}
            aria-label={handle.label}
          >
            <span className={handle.handleClassName} aria-hidden="true" />
          </button>
        ) : null}
        {view.isSheet && title.text !== null ? (
          <p className={view.sheetTitleClassName} aria-hidden="true">
            {title.text}
          </p>
        ) : null}
        {/* Подписанный выход (K-09): видимой «Закрыть» у листа нет, а жест и
            затемнение скринридеру на таче недоступны. Кнопка скрыта визуально,
            но стоит в обходе и в дереве сразу после заголовка; нажатие — то же,
            что нажатие вне листа. */}
        {view.isSheet ? (
          <button
            type="button"
            className={view.sheetExitClassName}
            aria-label={closeLabel}
            onClick={() => onClose('outside')}
          >
            <span aria-hidden="true">{SHEET_EXIT_GLYPH}</span>
          </button>
        ) : null}
        <div className={view.bodyClassName}>
          {/* Вид — содержимому: строки пикера `Select` в листе ведут себя иначе (K-17). */}
          <PopoverPresentationContext.Provider value={view.isSheet ? 'sheet' : 'panel'}>
            {children}
          </PopoverPresentationContext.Provider>
        </div>
      </div>
    </div>,
    portalTarget,
  );
};
