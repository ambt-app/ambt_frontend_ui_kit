import { hasModalDialogOpen } from '../../Drawer/logic';
import { raiseSelectDropdown } from '../../Select/utils/selectDropdownLayer';
import { planTooltipPosition, TOOLTIP_CLOSE_DELAY, TOOLTIP_OPEN_DELAY } from '../logic';
import type { TooltipControlInput } from '../model/types';
import { swallowGesture } from './swallowGesture';

/** Фокус с клавиатуры. Движок без `:focus-visible` считает таким любой. */
const isKeyboardFocus = (node: Element): boolean => {
  try {
    return node.matches(':focus-visible');
  } catch {
    return true;
  }
};

/** Из верхнего слоя — чтобы следующий показ лёг поверх открытого за это время. */
const lowerPanel = (panel: HTMLElement): void => {
  try {
    panel.hidePopover();
  } catch {
    // Движок без `popover` или панель не поднималась — снимать нечего.
  }
};

/** Дописывает id в `aria-describedby`, не трогая чужие; возвращает отмену. */
const describe = (node: Element, id: string): (() => void) => {
  const read = (): string[] =>
    (node.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((one) => one && one !== id);
  node.setAttribute('aria-describedby', [...read(), id].join(' '));
  return () => {
    const rest = read();
    if (rest.length > 0) {
      node.setAttribute('aria-describedby', rest.join(' '));
    } else {
      node.removeAttribute('aria-describedby');
    }
  };
};

/**
 * Поведение подсказки — одно на React и Vue: адаптер рисует узлы и зовёт это на
 * время жизни.
 *
 * - Показ — наведение мышью (с паузой) и фокус с клавиатуры (сразу). Касание
 *   подсказки не открывает: на тач её нет.
 * - Скрытие — уход курсора и фокуса, Escape, нажатие куда угодно, Enter и пробел:
 *   действие началось, и панель ему мешает. Скрытая так не возвращается, пока
 *   курсор или фокус не придут заново. Нажатие на саму панель только скрывает её:
 *   карточка под ней не открывается. Нажатие на орган управления до него доходит.
 * - Панель — внутри обёртки, поэтому курсор на ней — всё ещё наведение
 *   (WCAG 1.4.13). В верхний слой её поднимает `popover="manual"`: колонка с
 *   прокруткой не обрезает.
 * - Панель есть в документе и скрытой: `aria-describedby` стоит постоянно, и
 *   описание звучит в момент фокуса, а не после показа.
 */
export const controlTooltip = ({ root, panel, focusTarget }: TooltipControlInput): (() => void) => {
  const doc = root.ownerDocument;
  const view = doc.defaultView ?? window;
  /**
   * Обёрнутый элемент сейчас, а не при запуске: потребитель меняет его на месте
   * (спиннер → значок), и прежний узел дал бы нулевые координаты. Обёрнут голый
   * текст — первый ребёнок уже панель, и якорь — сама обёртка.
   */
  const wrapped = (): Element => {
    const first = root.firstElementChild;
    return first && first !== panel ? first : root;
  };
  /** Чей фокус открывает и кому подсказка — описание. Меняет только `retarget`. */
  let target = focusTarget ?? wrapped();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let hovered = false;
  let focused = false;

  const place = (): void => {
    const anchor = wrapped().getBoundingClientRect();
    const size = panel.getBoundingClientRect();
    const plan = planTooltipPosition({
      anchor: { top: anchor.top, bottom: anchor.bottom, left: anchor.left },
      viewport: { width: view.innerWidth, height: view.innerHeight },
      width: size.width,
      height: size.height,
    });
    panel.style.left = `${plan.left}px`;
    panel.style.top = `${plan.top}px`;
    // Сторона мостика к значку — styles.scss.
    panel.dataset.placement = plan.placement;
  };

  const hide = (): void => {
    clearTimeout(timer);
    if (panel.hidden) {
      return;
    }
    lowerPanel(panel);
    panel.hidden = true;
    doc.documentElement.removeEventListener('keydown', onKeyDown);
    doc.removeEventListener('pointerdown', onPress, true);
    view.removeEventListener('scroll', place, true);
    view.removeEventListener('resize', place);
  };

  const dismiss = (): void => {
    hovered = false;
    focused = false;
    hide();
  };

  /** Панель исчезает под курсором, и без гашения `click` достался бы карточке. */
  const onPress = (event: Event): void => {
    if (event.composedPath().includes(panel)) {
      event.stopPropagation();
      swallowGesture(view);
    }
    dismiss();
  };

  /**
   * На `<html>` в фазе всплытия, как у `Popover`: открытое меню и список берут
   * Escape раньше и помечают его, шторка (слушает документ) — позже и
   * помеченное пропускает.
   *
   * Прячется подсказка всегда, а клавишу забирает, только если её никто не взял и
   * модального диалога нет: `Modal` закрывает `cancel` платформы, который после
   * отмены `keydown` не приходит, — диалогу понадобился бы второй Escape.
   */
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
      if (!event.defaultPrevented && !hasModalDialogOpen()) {
        event.preventDefault();
      }
      dismiss();
    } else if (event.key === 'Enter' || event.key === ' ') {
      dismiss();
    }
  };

  const show = (): void => {
    clearTimeout(timer);
    if (!panel.hidden) {
      return;
    }
    panel.hidden = false;
    raiseSelectDropdown(panel);
    place();
    doc.documentElement.addEventListener('keydown', onKeyDown);
    doc.addEventListener('pointerdown', onPress, true);
    view.addEventListener('scroll', place, true);
    view.addEventListener('resize', place);
  };

  const onEnter = (event: PointerEvent): void => {
    // Зажатая кнопка — тянут карточку, а не читают.
    if (event.pointerType === 'touch' || event.buttons > 0) {
      return;
    }
    hovered = true;
    clearTimeout(timer);
    timer = setTimeout(show, TOOLTIP_OPEN_DELAY);
  };

  const onLeave = (): void => {
    hovered = false;
    clearTimeout(timer);
    if (!focused) {
      timer = setTimeout(hide, TOOLTIP_CLOSE_DELAY);
    }
  };

  // Только сам элемент, а не его потомки: фокус на «…» внутри карточки — уже
  // другой орган управления.
  const onFocusIn = (event: Event): void => {
    if (event.target === target && isKeyboardFocus(target)) {
      focused = true;
      show();
    }
  };

  const onFocusOut = (event: Event): void => {
    if (event.target !== target) {
      return;
    }
    focused = false;
    if (!hovered) {
      hide();
    }
  };

  panel.hidden = true;
  let undescribe = describe(target, panel.id);

  /** Ребёнка сменили: описание и фокус — новому, панель — к нему. Фокус снятого
   * узла ушёл вместе с ним, и `focusout` о нём не придёт. */
  const retarget = (): void => {
    const next = focusTarget ?? wrapped();
    if (next !== target) {
      undescribe();
      target = next;
      undescribe = describe(target, panel.id);
      focused = false;
    }
    if (panel.hidden) {
      return;
    }
    if (hovered || focused) {
      place();
    } else {
      hide();
    }
  };
  const children = new MutationObserver(retarget);
  children.observe(root, { childList: true });

  /**
   * Текст панели сменили, пока она показана: пустая панель меряется 0×0 (стили её
   * прячут), и придя, текст встал бы по тем координатам, а не по своим размерам.
   */
  const content = new MutationObserver(() => {
    if (!panel.hidden) {
      place();
    }
  });
  content.observe(panel, { childList: true, characterData: true, subtree: true });

  // Без `focusTarget` слушает обёртка: события ребёнка всплывают к ней, какой бы
  // он ни был.
  const focusHost = focusTarget ?? root;
  root.addEventListener('pointerenter', onEnter);
  root.addEventListener('pointerleave', onLeave);
  // Нажатие до показа снимает и отложенный показ: началось перетаскивание.
  root.addEventListener('pointerdown', dismiss);
  focusHost.addEventListener('focusin', onFocusIn);
  focusHost.addEventListener('focusout', onFocusOut);

  return () => {
    children.disconnect();
    content.disconnect();
    hide();
    undescribe();
    root.removeEventListener('pointerenter', onEnter);
    root.removeEventListener('pointerleave', onLeave);
    root.removeEventListener('pointerdown', dismiss);
    focusHost.removeEventListener('focusin', onFocusIn);
    focusHost.removeEventListener('focusout', onFocusOut);
  };
};
