import { actionSheetClassNames } from '../ActionSheet/classNames';
import { prefersReducedMotion, SHEET_DETENT_MS, type SheetDetent } from '../Modal/sheet';
import {
  findSheetSurface,
  holdSheetHeight,
  resolveSheetKeyboardInset,
  SHEET_CEILING,
  SHEET_COLLAPSED_CEILING,
  sheetClassNames,
} from './sheet';

/**
 * Положения листа, ручка и смахивание — у листов `Select`, `Popover` и `Menu`
 * (L3-15, L3-24g; ADR-058, ADR-061 решение 7). Логика здесь, в ядре: адаптеры
 * React и Vue держат только состояние положения и рисуют ручку.
 *
 * Модель — та же, что у листа модалки (ADR-028, решение 4). Свёрнутый лист
 * высок по содержимому, но не выше половины слоя; раскрытый занимает потолок
 * 92%, сколько бы содержимого ни было. Нажатие на ручку переключает положения:
 * в браузере тянуть ручку мешает его собственная обработка касаний (решение
 * владельца 09.10). Протяжка за ручку или заголовок — вторая дорога к тому же:
 * вверх раскрывает, вниз из раскрытого сворачивает, из свёрнутого закрывает —
 * с той же причиной, что щелчок мимо листа.
 *
 * Лист модалки (`core/Modal/sheet.ts`) не переиспользуется: он держится на
 * классах модалки и `<dialog>` (ADR-058, решение 2), а здесь лист — слой кита
 * `.ambt-sheet*`. Общие у них длительность перехода и пороги.
 */

/** Сколько нужно протащить ниже свёрнутого листа, чтобы он закрылся (как у модалки). */
export const SHEET_DISMISS_PX = 96;

/** Сколько нужно протащить, чтобы лист сменил положение (как у модалки). */
export const SHEET_SNAP_PX = 64;

/**
 * Скорость броска, px/мс: быстрый короткий взмах решает так же, как длинная
 * протяжка. 0.5 px/мс — полсантиметра за десятую секунды на телефоне, медленнее
 * человек уже тянет, а не смахивает.
 */
export const SHEET_FLICK_SPEED = 0.5;

/**
 * Дрожь пальца на ручке: пока сдвиг меньше, это нажатие, а не протяжка, и
 * лист не двигается.
 */
export const SHEET_TAP_SLOP_PX = 8;

const SHEET_DETENT_EASING = 'cubic-bezier(.2,.9,.25,1)';

/** Ручка и заголовок — зона жеста: ниже начинается содержимое, оно прокручивается. */
const SWIPE_ZONE_SELECTOR = `.${actionSheetClassNames.grabber}, .${actionSheetClassNames.title}`;

/** Ручка-кнопка листа: по ней нажатие переключает положение. */
const GRABBER_SELECTOR = `.${sheetClassNames.grabber}`;

/** Класс поверхности для положения. */
export const resolveSheetDetentClassName = (detent: SheetDetent): string =>
  detent === 'expanded' ? sheetClassNames.surfaceExpanded : sheetClassNames.surfaceCollapsed;

export interface SheetHandleViewInput {
  detent: SheetDetent;
  /** Подпись ручки у свёрнутого листа — что сделает нажатие. */
  expandLabel: string;
  /** Подпись ручки у раскрытого листа. */
  collapseLabel: string;
}

/** Ручка листа: кнопка с `aria-expanded` и подписью действия. */
export interface SheetHandleView {
  className: string;
  handleClassName: string;
  expanded: boolean;
  label: string;
}

export const resolveSheetHandleView = ({
  detent,
  expandLabel,
  collapseLabel,
}: SheetHandleViewInput): SheetHandleView => ({
  className: `${actionSheetClassNames.grabber} ${sheetClassNames.grabber}`,
  handleClassName: actionSheetClassNames.handle,
  expanded: detent === 'expanded',
  label: detent === 'expanded' ? collapseLabel : expandLabel,
});

export interface SheetDragInput {
  /** Высота листа на нажатии. */
  startHeight: number;
  /** Сдвиг пальца от нажатия, вниз — положительный. */
  delta: number;
  /** Высота свёрнутого листа. */
  collapsed: number;
  /** Потолок раскрытого листа. */
  ceiling: number;
}

export interface SheetDragFrame {
  height: number;
  /** Сдвиг листа вниз целиком. */
  shift: number;
}

/**
 * Где лист под пальцем. Одна ось на весь жест, как у модалки: верхний край
 * листа идёт за пальцем. Выше свёрнутой высоты лист растёт до потолка, ниже —
 * уезжает вниз целиком.
 */
export const resolveSheetDrag = ({
  startHeight,
  delta,
  collapsed,
  ceiling,
}: SheetDragInput): SheetDragFrame => {
  const reach = startHeight - delta;
  if (reach >= collapsed) {
    return { height: Math.min(reach, Math.max(ceiling, collapsed)), shift: 0 };
  }
  return { height: collapsed, shift: collapsed - reach };
};

export interface SheetReleaseInput extends SheetDragFrame {
  /** Положение, из которого начали тянуть. */
  detent: SheetDetent;
  collapsed: number;
  ceiling: number;
  /** Скорость в конце жеста, px/мс, вниз — положительная. */
  velocity: number;
}

/** Чем кончилась протяжка. `stay` — лист возвращается в прежнее положение. */
export type SheetRelease = 'dismiss' | SheetDetent | 'stay';

/**
 * Итог протяжки — по смещению и по скорости. Чистая функция: пороги
 * проверяются юнитами без указателя и раскладки.
 */
export const resolveSheetRelease = ({
  detent,
  height,
  shift,
  collapsed,
  ceiling,
  velocity,
}: SheetReleaseInput): SheetRelease => {
  if (shift > SHEET_DISMISS_PX) {
    return 'dismiss';
  }
  if (velocity > SHEET_FLICK_SPEED) {
    // Бросок вниз из раскрытого только сворачивает, даже проскочив свёрнутую
    // высоту: закрыть одним взмахом можно лист, который был свёрнут в начале
    // жеста. Иначе закрытие зависело бы от того, на сколько пикселей взмах
    // перелетел границу; дальний дотяг закрывает и так (порог выше).
    return detent === 'expanded' ? 'collapsed' : 'dismiss';
  }
  if (velocity < -SHEET_FLICK_SPEED) {
    return detent === 'collapsed' ? 'expanded' : 'stay';
  }
  if (detent === 'expanded' && height < ceiling - SHEET_SNAP_PX) {
    return 'collapsed';
  }
  if (detent === 'collapsed' && height > collapsed + SHEET_SNAP_PX) {
    return 'expanded';
  }
  return 'stay';
};

/** Доля области слоя без его полей (над клавиатурой): потолок в пикселях. */
const readLayerShare = (layer: HTMLElement, share: string): number => {
  const style = layer.ownerDocument.defaultView?.getComputedStyle(layer);
  const top = Number.parseFloat(style?.paddingTop ?? '') || 0;
  const bottom = Number.parseFloat(style?.paddingBottom ?? '') || 0;
  return ((layer.clientHeight - top - bottom) * Number.parseFloat(share)) / 100;
};

/**
 * Входная анимация листа (`--mAnim`) ведёт `transform` сама и перебивает
 * инлайновый сдвиг. Протяжка в её первые сотни миллисекунд иначе стояла бы на
 * месте. Доигрываем её сразу; снять `animation` нельзя — вернув её, лист въехал
 * бы второй раз.
 */
const finishEntrance = (surface: HTMLElement): void => {
  // Сама поверхность и лист в ней (у `Select` и меню поверхность — обёртка).
  // Не всё поддерево: там бывают бесконечные анимации (спиннер загрузки), их
  // `finish()` бросает исключение.
  const sheet = surface.querySelector<HTMLElement>(`:scope > .${actionSheetClassNames.root}`);
  for (const node of [surface, sheet]) {
    if (!node || typeof node.getAnimations !== 'function') {
      continue;
    }
    for (const animation of node.getAnimations()) {
      try {
        animation.finish();
      } catch {
        // Бесконечная анимация доиграть не может — она и не входная.
      }
    }
  }
};

export interface SheetControlOptions {
  /** Положение сейчас — его держит адаптер: он рисует класс и `aria-expanded`. */
  detent: () => SheetDetent;
  /** Ручка или жест просят другое положение: адаптер кладёт его в состояние. */
  onDetent: (next: SheetDetent) => void;
  /** Свёрнутый лист смахнули вниз: закрыть, как щелчком мимо. */
  onDismiss: () => void;
  /**
   * Держать достигнутую высоту свёрнутого листа (`holdSheetHeight`) — у листа
   * выбора: выдача сужается с каждым символом поиска.
   */
  hold?: boolean;
}

export interface SheetControl {
  /** Переключить положение — нажатие на ручку. */
  toggle: () => void;
  /**
   * Адаптер применил новое положение (класс поверхности уже в документе) —
   * лист доезжает до него переходом. Зовётся после каждого коммита положения.
   */
  settle: () => void;
  /** Снять жест, удержание и все инлайновые следы. */
  release: () => void;
}

const noopControl: SheetControl = {
  toggle: () => undefined,
  settle: () => undefined,
  release: () => undefined,
};

/**
 * Повесить на открытый лист положения, ручку и смахивание.
 *
 * Слой — `.ambt-sheet`, поверхность — его прямой ребёнок. Ядро двигает лист
 * инлайновыми стилями и только на время движения; положение в покое даёт класс
 * поверхности (`resolveSheetDetentClassName`), его рисует адаптер. Поэтому
 * смена положения — два шага: `onDetent` (адаптер меняет состояние) и
 * `settle` после коммита (лист доезжает от прежней высоты до новой).
 *
 * Экранная клавиатура раскрывает свёрнутый лист: строке поиска над ней
 * осталась бы половина и без того короткой видимой области.
 */
export const controlSheet = (
  layer: HTMLElement | null,
  { detent, onDetent, onDismiss, hold = false }: SheetControlOptions,
): SheetControl => {
  const surface = findSheetSurface(layer);
  if (!layer || !surface) {
    return noopControl;
  }

  /** Лист едет переходом или за пальцем — удержанию эти высоты не в счёт. */
  let moving = false;
  /** Откуда доезжать после смены положения: высота и сдвиг до неё. */
  let pending: { height: number; shift: number } | null = null;
  /** Высота свёрнутого листа — раскрытым её не измерить, а тянуть от неё нужно. */
  let collapsedHeight = 0;
  let glideTimer: ReturnType<typeof setTimeout> | null = null;

  const clearMotion = (): void => {
    if (glideTimer !== null) {
      clearTimeout(glideTimer);
      glideTimer = null;
    }
    surface.style.transition = '';
    surface.style.height = '';
    surface.style.maxHeight = '';
    surface.style.transform = '';
    moving = false;
  };

  /**
   * Довести лист от высоты и сдвига до его места в покое. Цель меряется по
   * классам, а не считается: свёрнутый лист — по содержимому, и знает его
   * только раскладка. Без движения (система просит меньше анимации) лист
   * встаёт на место сразу.
   */
  const glide = (from: number, fromShift: number): void => {
    clearMotion();
    const to = surface.getBoundingClientRect().height;
    if (prefersReducedMotion() || (Math.abs(to - from) < 1 && fromShift === 0)) {
      return;
    }
    moving = true;
    surface.style.transition = 'none';
    surface.style.maxHeight = 'none';
    surface.style.height = `${from}px`;
    surface.style.transform = `translateY(${fromShift}px)`;
    // Пересчёт: без него движок склеит обе высоты в один кадр, и перехода не будет.
    void surface.offsetHeight;
    surface.style.transition = `height ${SHEET_DETENT_MS}ms ${SHEET_DETENT_EASING}, transform ${SHEET_DETENT_MS}ms ${SHEET_DETENT_EASING}`;
    surface.style.height = `${to}px`;
    surface.style.transform = 'translateY(0)';
    glideTimer = setTimeout(clearMotion, SHEET_DETENT_MS);
  };

  const request = (next: SheetDetent, from: number, shift: number): void => {
    pending = { height: from, shift };
    onDetent(next);
  };

  /**
   * Свёрнутую высоту ядро запоминает, пока лист свёрнут и стоит в покое: у
   * нажатия — перед раскрытием, у протяжки — на её начале (`beginDrag`). Не
   * из высоты отпускания: лист, раскрытый протяжкой, отпущен где угодно ниже
   * потолка, и такая «свёрнутая» высота не дала бы свернуть его обратно.
   */
  const toggle = (): void => {
    const height = surface.getBoundingClientRect().height;
    const expanding = detent() === 'collapsed';
    if (expanding) {
      collapsedHeight = height;
    }
    request(expanding ? 'expanded' : 'collapsed', height, 0);
  };

  const settle = (): void => {
    if (pending === null) {
      return;
    }
    const { height, shift } = pending;
    pending = null;
    glide(height, shift);
  };

  // --- Протяжка ---------------------------------------------------------------

  let pointerId: number | null = null;
  let startY = 0;
  let startHeight = 0;
  let startDetent: SheetDetent = 'collapsed';
  let dragging = false;
  let frame: SheetDragFrame = { height: 0, shift: 0 };
  let ceilingPx = 0;
  let collapsedPx = 0;
  let lastY = 0;
  let lastTime = 0;
  let velocity = 0;
  /** Протяжка кончилась — щелчок, который браузер пришлёт за ней, не наш. */
  let swallowClick = false;

  const now = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  const onPointerDown = (event: PointerEvent): void => {
    swallowClick = false;
    if (event.button !== 0 || pointerId !== null) {
      return;
    }
    const target = event.target as Element | null;
    const zone = target?.closest?.(SWIPE_ZONE_SELECTOR);
    if (!zone) {
      return;
    }
    pointerId = event.pointerId;
    startY = event.clientY;
    lastY = startY;
    lastTime = now();
    velocity = 0;
    dragging = false;
    // Захват — сразу, на самой ручке или заголовке. Ручка — полоса 20 у верхнего
    // края листа: взмах вверх уводит палец на затемнение раньше, чем наберётся
    // порог протяжки, и без захвата движение туда до листа бы не дошло. Захват
    // на зоне, а не на поверхности: цель щелчка остаётся ручкой, и нажатие
    // переключает положение. Где захвата нет (jsdom), тянуть всё равно можно.
    if (typeof zone.setPointerCapture === 'function') {
      try {
        zone.setPointerCapture(event.pointerId);
      } catch {
        // Указатель уже отпущен — жест доиграет без захвата.
      }
    }
  };

  const beginDrag = (): void => {
    dragging = true;
    moving = true;
    if (glideTimer !== null) {
      clearTimeout(glideTimer);
      glideTimer = null;
    }
    finishEntrance(surface);
    // Высота — до снятия инлайна: прерванный переход оставил лист посреди пути.
    startHeight = surface.getBoundingClientRect().height;
    startDetent = detent();
    if (startDetent === 'collapsed') {
      collapsedHeight = startHeight;
    }
    ceilingPx = readLayerShare(layer, SHEET_CEILING);
    // Раскрытым свёрнутую высоту не измерить. Не запомнили (лист раскрыли до
    // того, как ядро его видело) — берём потолок свёрнутого: выше он не бывает.
    collapsedPx =
      startDetent === 'collapsed'
        ? startHeight
        : collapsedHeight || Math.min(startHeight, readLayerShare(layer, SHEET_COLLAPSED_CEILING));
    surface.style.transition = 'none';
  };

  const onPointerMove = (event: PointerEvent): void => {
    if (pointerId === null || event.pointerId !== pointerId) {
      return;
    }
    const delta = event.clientY - startY;
    if (!dragging && Math.abs(delta) < SHEET_TAP_SLOP_PX) {
      return;
    }
    if (!dragging) {
      beginDrag();
    }
    const time = now();
    if (time > lastTime) {
      velocity = (event.clientY - lastY) / (time - lastTime);
    }
    lastY = event.clientY;
    lastTime = time;
    frame = resolveSheetDrag({ startHeight, delta, collapsed: collapsedPx, ceiling: ceilingPx });
    surface.style.maxHeight = 'none';
    surface.style.height = `${frame.height}px`;
    surface.style.transform = `translateY(${frame.shift}px)`;
  };

  const onPointerUp = (event: PointerEvent): void => {
    if (pointerId === null || event.pointerId !== pointerId) {
      return;
    }
    pointerId = null;
    if (!dragging) {
      return;
    }
    dragging = false;
    swallowClick = true;
    // Палец остановился перед отпусканием — броска не было.
    if (now() - lastTime > 100) {
      velocity = 0;
    }
    const outcome = resolveSheetRelease({
      detent: startDetent,
      height: frame.height,
      shift: frame.shift,
      collapsed: collapsedPx,
      ceiling: ceilingPx,
      velocity,
    });
    if (outcome === 'dismiss') {
      // Лист возвращается на место, а закрывает потребитель: он вправе не
      // закрыть, и уехавший лист остался бы за краем при открытой роли. Закроет —
      // слой снимут в том же кадре, и возврата никто не увидит.
      glide(frame.height, frame.shift);
      onDismiss();
      return;
    }
    if (outcome === 'stay' || outcome === startDetent) {
      glide(frame.height, frame.shift);
      return;
    }
    request(outcome, frame.height, frame.shift);
  };

  /**
   * Нажатие на ручку переключает положение. Щелчок, пришедший за протяжкой, —
   * не нажатие: он переключил бы лист второй раз. Клик с клавиатуры (Enter,
   * пробел; `detail` равен нулю) — всегда нажатие.
   */
  const onClick = (event: MouseEvent): void => {
    const target = event.target as Element | null;
    if (!target?.closest?.(GRABBER_SELECTOR)) {
      return;
    }
    if (swallowClick && event.detail > 0) {
      swallowClick = false;
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    swallowClick = false;
    toggle();
  };

  surface.addEventListener('pointerdown', onPointerDown);
  surface.addEventListener('pointermove', onPointerMove);
  surface.addEventListener('pointerup', onPointerUp);
  surface.addEventListener('pointercancel', onPointerUp);
  surface.addEventListener('click', onClick, true);
  // Страховка: отпускание, которое до листа не дошло (захват потерян), не должно
  // клинить жест до закрытия листа. Дошедшее сюда уже обработано листом —
  // `pointerId` к этому моменту снят.
  const win = layer.ownerDocument.defaultView;
  win?.addEventListener('pointerup', onPointerUp);
  win?.addEventListener('pointercancel', onPointerUp);

  // --- Клавиатура раскрывает свёрнутый лист -------------------------------------

  // Только на появлении клавиатуры, а не на каждом событии области: лист,
  // который человек свернул сам при открытой клавиатуре, ядро обратно не
  // раскрывает.
  const view = layer.ownerDocument.defaultView;
  const viewport = view?.visualViewport;
  let keyboardShown = false;
  const onViewport = (): void => {
    if (!view || !viewport) {
      return;
    }
    const shown = resolveSheetKeyboardInset(view.innerHeight, viewport) > 0;
    const appeared = shown && !keyboardShown;
    keyboardShown = shown;
    if (appeared && detent() === 'collapsed' && pending === null && !dragging) {
      toggle();
    }
  };
  viewport?.addEventListener('resize', onViewport);
  onViewport();

  // --- Удержание высоты свёрнутого листа ------------------------------------------

  const releaseHold = hold
    ? holdSheetHeight(layer, {
        ceiling: () => SHEET_COLLAPSED_CEILING,
        paused: () => moving || pending !== null || detent() === 'expanded',
      })
    : () => undefined;

  return {
    toggle,
    settle,
    release: () => {
      surface.removeEventListener('pointerdown', onPointerDown);
      surface.removeEventListener('pointermove', onPointerMove);
      surface.removeEventListener('pointerup', onPointerUp);
      surface.removeEventListener('pointercancel', onPointerUp);
      surface.removeEventListener('click', onClick, true);
      win?.removeEventListener('pointerup', onPointerUp);
      win?.removeEventListener('pointercancel', onPointerUp);
      viewport?.removeEventListener('resize', onViewport);
      releaseHold();
      pending = null;
      clearMotion();
    },
  };
};
