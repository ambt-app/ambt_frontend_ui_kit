/**
 * Поведение листа снизу: выход и жест «ручки». Живёт в ядре, а не в адаптерах,
 * — обе обёртки делают ровно это, и числа порогов разъезжаться не должны.
 *
 * Все значения из прототипа: выезд 110% за 220мс, зона захвата — верхние 42px
 * панели, порог закрытия — 96px, движение вверх гасится делением на 6.
 */

/** Длительность выезда листа; состояние меняется на 10мс раньше конца. */
export const SHEET_EXIT_MS = 220;

const SHEET_EXIT_EASING = 'cubic-bezier(.4,0,.9,.6)';
const SHEET_RETURN_EASING = 'cubic-bezier(.2,.9,.25,1)';
const SHEET_RETURN_MS = 300;

/** Верхняя полоса панели, за которую лист тянут. Ниже неё жест не начинается. */
const GRAB_ZONE_PX = 42;

/** Сколько нужно протащить, чтобы лист закрылся, а не вернулся на место. */
const DISMISS_PX = 96;

/** Во сколько раз гасится движение вверх: лист не улетает за свой край. */
const UPWARD_DAMPING = 6;

/**
 * Увести лист вниз. Инлайновый переход, а не кадры: жест мог оставить панель
 * на середине пути, и анимация от нуля дала бы скачок.
 */
export const playSheetExit = (panel: HTMLElement | null): void => {
  if (!panel) {
    return;
  }
  panel.style.animation = 'none';
  panel.style.transition = `transform ${SHEET_EXIT_MS}ms ${SHEET_EXIT_EASING}`;
  panel.style.transform = 'translateY(110%)';
};

/** Убрать следы выхода и жеста — панель снова принадлежит стилям. */
export const resetSheetTransform = (panel: HTMLElement | null): void => {
  if (!panel) {
    return;
  }
  panel.style.animation = '';
  panel.style.transition = '';
  panel.style.transform = '';
};

/**
 * Лист сейчас или диалог — решает CSS, а не число в скрипте: грабер показан
 * только в мобильной ветке медиазапроса. Так брейкпоинт остаётся в одном месте,
 * и скрипт не разъедется со стилями при его правке.
 */
export const isSheetLayout = (grabber: HTMLElement | null): boolean =>
  Boolean(grabber) && getComputedStyle(grabber as HTMLElement).display !== 'none';

/** Выход не играем, если система просит меньше движения. */
export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface SheetDragOptions {
  /** Жест живёт только там, где панель — лист снизу. */
  isSheet: () => boolean;
  /** Протащили дальше порога: закрытие остаётся решением потребителя. */
  onDismiss: () => void;
}

/**
 * Повесить жест на панель. Возвращает функцию снятия — адаптеры зовут её при
 * размонтировании.
 */
export const createSheetDrag = (
  panel: HTMLElement | null,
  { isSheet, onDismiss }: SheetDragOptions,
): (() => void) => {
  if (!panel) {
    return () => undefined;
  }

  let startY: number | null = null;
  let shift = 0;

  const onPointerDown = (event: PointerEvent): void => {
    if (!isSheet() || event.button !== 0) {
      return;
    }
    // Только верхняя полоса: ниже начинается содержимое, и жест там означал бы
    // прокрутку, а не перетаскивание.
    if (event.clientY - panel.getBoundingClientRect().top > GRAB_ZONE_PX) {
      return;
    }
    startY = event.clientY;
    shift = 0;
    // Захват — усиление, а не условие: без него жест теряется, если палец ушёл
    // за край панели, но там, где его нет (jsdom, старые движки), тянуть всё
    // равно можно.
    if (typeof panel.setPointerCapture === 'function') {
      panel.setPointerCapture(event.pointerId);
    }
    panel.style.animation = 'none';
    panel.style.transition = 'none';
  };

  const onPointerMove = (event: PointerEvent): void => {
    if (startY === null) {
      return;
    }
    const delta = event.clientY - startY;
    shift = delta < 0 ? delta / UPWARD_DAMPING : delta;
    panel.style.transform = `translateY(${shift}px)`;
  };

  const onPointerUp = (): void => {
    if (startY === null) {
      return;
    }
    startY = null;

    if (shift > DISMISS_PX) {
      playSheetExit(panel);
      onDismiss();
      return;
    }

    panel.style.transition = `transform ${SHEET_RETURN_MS}ms ${SHEET_RETURN_EASING}`;
    panel.style.transform = 'translateY(0)';
  };

  panel.addEventListener('pointerdown', onPointerDown);
  panel.addEventListener('pointermove', onPointerMove);
  panel.addEventListener('pointerup', onPointerUp);
  panel.addEventListener('pointercancel', onPointerUp);

  return () => {
    panel.removeEventListener('pointerdown', onPointerDown);
    panel.removeEventListener('pointermove', onPointerMove);
    panel.removeEventListener('pointerup', onPointerUp);
    panel.removeEventListener('pointercancel', onPointerUp);
  };
};
