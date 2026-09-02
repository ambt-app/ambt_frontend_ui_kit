import { modalClassNames } from './classNames';

/**
 * Поведение листа снизу: два положения, жест «ручки» и выход. Живёт в ядре, а
 * не в адаптерах, — обе обёртки делают ровно это, и числа порогов разъезжаться
 * не должны.
 *
 * Модель листа (ADR-028, решение 4). Свёрнутый лист высок по содержимому, но не
 * выше половины экрана; дальше содержимое прокручивается внутри. Ручка вверх
 * раскрывает лист до потолка — независимо от того, сколько содержимого есть.
 * Ручка вниз из раскрытого возвращает в свёрнутое, из свёрнутого — закрывает,
 * как клик по затемнению. Поэтому крестика у листа нет вовсе: вход и выход у
 * него один орган.
 *
 * Числа: потолок и свёрнутая высота — в стилях, скрипт их читает; пороги — тут.
 */

/** Длительность выезда листа; состояние меняется на 10мс раньше конца. */
export const SHEET_EXIT_MS = 220;

/** Длительность перехода между положениями — и жестом, и нажатием на ручку. */
export const SHEET_DETENT_MS = 300;

const SHEET_EXIT_EASING = 'cubic-bezier(.4,0,.9,.6)';
const SHEET_DETENT_EASING = 'cubic-bezier(.2,.9,.25,1)';

/**
 * Запасная полоса захвата на случай, если ручку не измерить. Обычно её высоту
 * даёт сама ручка: ниже неё идёт прокручиваемая шапка, и отбирать там жест
 * нельзя — заголовок уезжает вместе с содержимым.
 */
const GRAB_ZONE_FALLBACK_PX = 42;

/** Сколько нужно протащить ниже свёрнутого листа, чтобы он закрылся. */
const DISMISS_PX = 96;

/** Сколько нужно протащить, чтобы лист сменил положение, а не вернулся назад. */
const SNAP_PX = 64;

/** Положение листа. Раскрытый занимает потолок, свёрнутый — высоту содержимого. */
export type SheetDetent = 'collapsed' | 'expanded';

/**
 * Отложенный сброс инлайновых стилей — один на панель. Движений у листа
 * несколько (переход между положениями, выход), и таймер предыдущего не должен
 * стирать следы следующего: закрытие через 300мс после смены положения иначе
 * получало бы `transform: ''` посреди выезда, и лист выпрыгивал бы обратно.
 */
const pendingReset = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();

/**
 * Замок прокрутки ставится на время движения, поэтому снимается вместе с ним —
 * и когда движение доиграло, и когда его оборвали. Иначе лист, закрытый посреди
 * перехода, откроется снова непрокручиваемым.
 */
const releaseSheetScroll = (panel: HTMLElement): void => {
  const scroll = panel.querySelector<HTMLElement>(`.${modalClassNames.scroll}`);
  if (scroll) {
    scroll.style.overflowY = '';
  }
};

const cancelPendingReset = (panel: HTMLElement): void => {
  const timer = pendingReset.get(panel);
  if (timer !== undefined) {
    clearTimeout(timer);
    pendingReset.delete(panel);
  }
  releaseSheetScroll(panel);
};

/**
 * Увести лист вниз. Инлайновый переход, а не кадры: жест мог оставить панель
 * на середине пути, и анимация от нуля дала бы скачок.
 */
export const playSheetExit = (panel: HTMLElement | null): void => {
  if (!panel) {
    return;
  }
  cancelPendingReset(panel);
  panel.style.animation = 'none';
  panel.style.transition = `transform ${SHEET_EXIT_MS}ms ${SHEET_EXIT_EASING}`;
  panel.style.transform = 'translateY(110%)';
};

/** Убрать следы выхода и жеста — панель снова принадлежит стилям. */
export const resetSheetTransform = (panel: HTMLElement | null): void => {
  if (!panel) {
    return;
  }
  cancelPendingReset(panel);
  panel.style.animation = '';
  panel.style.transition = '';
  panel.style.transform = '';
  panel.style.height = '';
  panel.style.maxHeight = '';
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

/**
 * Потолок раскрытого листа. Оба слагаемых живут в стилях, скрипт их только
 * читает: видимая высота — это `max-height` диалога, а юбка, на которую лист
 * продолжается за нижний край экрана, — нижний паддинг панели. Движок отдаёт
 * вычисленные значения уже в пикселях, поэтому `92vh` пересчитывать не нужно.
 */
export const readSheetCeiling = (
  dialog: HTMLElement | null,
  panel: HTMLElement | null = null,
): number => {
  if (!dialog) {
    return 0;
  }
  const declared = Number.parseFloat(getComputedStyle(dialog).maxHeight);
  const visible = Number.isFinite(declared) ? declared : dialog.getBoundingClientRect().height;
  const skirt = panel ? Number.parseFloat(getComputedStyle(panel).paddingBottom) : 0;
  return visible + (Number.isFinite(skirt) ? skirt : 0);
};

/**
 * Довести лист до положения переходом. Высота едет в пикселях, а не от `auto`:
 * от него переход не играет вовсе. По окончании инлайновые высота и сдвиг
 * снимаются — дальше листом снова распоряжаются стили, и значения там те же,
 * так что скачка на стыке нет.
 *
 * `animation` при этом остаётся погашенной: снять её значило бы назначить
 * элементу входные кадры заново, и лист въехал бы снизу второй раз. Её вернёт
 * `resetSheetTransform` при следующем открытии.
 *
 * Просит система меньше движения — лист встаёт в новое положение сразу. Сама
 * протяжка при этом не гасится: она не анимация, а прямое движение за пальцем.
 */
export const glideSheetDetent = (
  panel: HTMLElement | null,
  from: number,
  to: number,
  fromShift = 0,
): (() => void) => {
  if (!panel) {
    return () => undefined;
  }
  cancelPendingReset(panel);
  panel.style.animation = 'none';
  panel.style.transition = 'none';
  // Потолок свёрнутого положения снимаем: пока лист едет, его высотой
  // распоряжается скрипт, иначе `max-height` из стилей обрежет переход.
  panel.style.maxHeight = 'none';
  panel.style.height = `${from}px`;
  // Полосу прокрутки на время перехода убираем: высота едет через ту точку, где
  // содержимое начинает помещаться, и полоса мигала бы посреди движения, каждый
  // раз перекладывая текст. В конце она вернётся один раз и по месту.
  const scroll = panel.querySelector<HTMLElement>(`.${modalClassNames.scroll}`);
  if (scroll) {
    scroll.style.overflowY = 'hidden';
  }

  panel.style.transform = `translateY(${fromShift}px)`;
  // Принудительный пересчёт: без него движок склеит обе высоты в один кадр и
  // перехода не будет.
  void panel.offsetHeight;
  const duration = prefersReducedMotion() ? 0 : SHEET_DETENT_MS;
  if (duration > 0) {
    panel.style.transition = `height ${duration}ms ${SHEET_DETENT_EASING}, transform ${duration}ms ${SHEET_DETENT_EASING}`;
  }
  panel.style.height = `${to}px`;
  panel.style.transform = 'translateY(0)';

  const timer = setTimeout(() => {
    pendingReset.delete(panel);
    panel.style.transition = '';
    panel.style.height = '';
    panel.style.maxHeight = '';
    panel.style.transform = '';
    releaseSheetScroll(panel);
  }, duration);
  pendingReset.set(panel, timer);

  // Отмена привязана к своему таймеру: адаптеры зовут прошлую отмену уже после
  // того, как начали новое движение, и не привязанная она убила бы именно его,
  // оставив панель с инлайновой высотой и снятым потолком навсегда.
  return () => {
    if (pendingReset.get(panel) === timer) {
      cancelPendingReset(panel);
    }
  };
};

export interface SheetToggleInput {
  panel: HTMLElement | null;
  dialog: HTMLElement | null;
  /** Текущее положение листа. */
  detent: SheetDetent;
  /** Уже измеренная высота свёрнутого листа; 0 — ещё не измеряли. */
  collapsedHeight: number;
}

export interface SheetToggleResult {
  detent: SheetDetent;
  /** Высоту свёрнутого листа помнит адаптер: раскрытым её уже не измерить. */
  collapsedHeight: number;
  cancel: () => void;
}

/**
 * Переключить положение нажатием на ручку — клавиатурный и скринридерный путь
 * к тому же, что делает жест. Возвращает новое состояние: держит его адаптер,
 * ядро только считает и двигает.
 */
export const toggleSheetDetent = ({
  panel,
  dialog,
  detent,
  collapsedHeight,
}: SheetToggleInput): SheetToggleResult => {
  if (!panel) {
    return { detent, collapsedHeight, cancel: () => undefined };
  }
  const from = panel.getBoundingClientRect().height;

  if (detent === 'expanded') {
    const to = collapsedHeight || from;
    return {
      detent: 'collapsed',
      collapsedHeight,
      cancel: glideSheetDetent(panel, from, to),
    };
  }

  return {
    detent: 'expanded',
    collapsedHeight: from,
    cancel: glideSheetDetent(panel, from, Math.max(readSheetCeiling(dialog, panel), from)),
  };
};

export interface SheetDragOptions {
  /** Жест живёт только там, где панель — лист снизу. */
  isSheet: () => boolean;
  /** Высота ручки: ниже неё начинается прокрутка, а не перетаскивание. */
  grabZone: () => number;
  /** Текущее положение: от него зависит, куда ведёт протяжка вниз. */
  detent: () => SheetDetent;
  /** Потолок раскрытого листа в пикселях. */
  ceiling: () => number;
  /** Высота свёрнутого листа, запомненная адаптером. */
  collapsed: () => number;
  /** Протащили ниже свёрнутого: закрытие остаётся решением потребителя. */
  onDismiss: () => void;
  /**
   * Лист сменил положение. Вторым доводом идёт измеренная высота свёрнутого
   * листа: раскрытым её уже не измерить, а вернуться в неё нужно точно.
   */
  onDetent: (next: SheetDetent, collapsedHeight: number) => void;
}

/**
 * Повесить жест на панель. Возвращает функцию снятия — адаптеры зовут её при
 * размонтировании.
 */
export const createSheetDrag = (
  panel: HTMLElement | null,
  { isSheet, grabZone, detent, ceiling, collapsed, onDismiss, onDetent }: SheetDragOptions,
): (() => void) => {
  if (!panel) {
    return () => undefined;
  }

  let startY: number | null = null;
  let startHeight = 0;
  let collapsedPx = 0;
  let ceilingPx = 0;
  let height = 0;
  let shift = 0;
  let cancelGlide: (() => void) | null = null;

  const onPointerDown = (event: PointerEvent): void => {
    if (!isSheet() || event.button !== 0) {
      return;
    }
    // Только ручка: ниже начинается прокручиваемая часть листа, и жест там
    // означал бы прокрутку, а не перетаскивание.
    if (event.clientY - panel.getBoundingClientRect().top > (grabZone() || GRAB_ZONE_FALLBACK_PX)) {
      return;
    }
    cancelGlide?.();
    cancelGlide = null;
    startY = event.clientY;
    startHeight = panel.getBoundingClientRect().height;
    height = startHeight;
    shift = 0;
    // Свёрнутую высоту меряем ровно тогда, когда лист свёрнут: раскрытым её уже
    // не узнать, а вернуться в неё нужно в тот же пиксель.
    collapsedPx = detent() === 'collapsed' ? startHeight : collapsed() || startHeight;
    ceilingPx = Math.max(ceiling(), startHeight);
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
    // Одна ось на весь жест: верхний край листа идёт за пальцем. Выше свёрнутой
    // высоты лист растёт до потолка, ниже — растёт уже расстояние до низа
    // экрана, то есть лист уезжает целиком.
    const reach = startHeight - delta;
    if (reach >= collapsedPx) {
      height = Math.min(reach, ceilingPx);
      shift = 0;
    } else {
      height = collapsedPx;
      shift = collapsedPx - reach;
    }
    // Потолок снимаем здесь, а не при нажатии, и обязательно в одной строке с
    // высотой: сам по себе он держит свёрнутый лист, и стоит убрать его раньше,
    // как лист распрямляется во всю высоту содержимого — от одного нажатия, без
    // всякого движения.
    panel.style.maxHeight = 'none';
    panel.style.height = `${height}px`;
    panel.style.transform = `translateY(${shift}px)`;
  };

  const onPointerUp = (): void => {
    if (startY === null) {
      return;
    }
    startY = null;

    const expanded = detent() === 'expanded';

    // Протащили ниже порога — просим закрыть, но выход не играем: закрытие
    // остаётся решением потребителя, и он вправе его не принять (спросить о
    // несохранённом). Уехавшая заранее панель в этом случае осталась бы за
    // экраном при открытом диалоге, и добраться до неё было бы нечем. Лист
    // поэтому возвращается на место, а выезд играет путь `open`→false — тот же,
    // которым закрывают затемнение, Esc и крестик. Отказа не будет — возврат
    // никто и не увидит: выход перебьёт его в том же кадре.
    if (shift > DISMISS_PX) {
      cancelGlide = glideSheetDetent(panel, height, expanded ? ceilingPx : collapsedPx, shift);
      onDismiss();
      return;
    }

    if (expanded && height < ceilingPx - SNAP_PX) {
      cancelGlide = glideSheetDetent(panel, height, collapsedPx, shift);
      onDetent('collapsed', collapsedPx);
      return;
    }
    if (!expanded && height > collapsedPx + SNAP_PX) {
      cancelGlide = glideSheetDetent(panel, height, ceilingPx, shift);
      onDetent('expanded', collapsedPx);
      return;
    }
    cancelGlide = glideSheetDetent(panel, height, expanded ? ceilingPx : collapsedPx, shift);
  };

  /**
   * Указателем ручка только тянется. Палец на ней — это начало протяжки, и
   * лист, прыгнувший в потолок от короткого нажатия, читается как сбой; а клик
   * по итогам самой протяжки переключил бы положение второй раз, отменив
   * сделанное жестом.
   *
   * Активация с клавиатуры проходит: у клика от Enter и пробела `detail` равен
   * нулю — счётчика нажатий у неё нет, — тогда как у клика от указателя он
   * всегда положительный. Гасим на перехвате, до того как клик дойдёт до
   * кнопки, и только на самой ручке: кнопки в подвале не наше дело.
   */
  const onClickCapture = (event: MouseEvent): void => {
    if (event.detail === 0) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (!target?.closest(`.${modalClassNames.grabber}`)) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  };

  panel.addEventListener('pointerdown', onPointerDown);
  panel.addEventListener('pointermove', onPointerMove);
  panel.addEventListener('pointerup', onPointerUp);
  panel.addEventListener('pointercancel', onPointerUp);
  panel.addEventListener('click', onClickCapture, true);

  return () => {
    cancelGlide?.();
    panel.removeEventListener('pointerdown', onPointerDown);
    panel.removeEventListener('pointermove', onPointerMove);
    panel.removeEventListener('pointerup', onPointerUp);
    panel.removeEventListener('pointercancel', onPointerUp);
    panel.removeEventListener('click', onClickCapture, true);
  };
};
