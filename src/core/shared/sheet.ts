import { scheduleFrame } from './frame';

/**
 * Лист снизу — общий вид выпадающих ролей кита на узком экране (ADR-058).
 *
 * Правило одно на все роли, которые раскрывают выбор: `Menu` (ADR-035),
 * `Select` и `Popover`. На широком окне — панель у якоря, уже 768 — лист во
 * всю ширину над затемнением. Здесь живёт то, что у ролей общее: граница,
 * разрешение оси `presentation`, классы слоя, подъём листа над экранной
 * клавиатурой и удержание его высоты.
 */

/**
 * Граница листа снизу: `max-width: 767px` (прототип :1911). Та же запись, что у
 * `layout.scss` и модалки кита, — чтобы роли и каркас переключались на одной
 * ширине, в том числе на дробной при масштабе страницы.
 */
export const SHEET_MEDIA_QUERY = '(max-width: 767px)';

/**
 * Как рисовать выпадающую роль.
 *
 * - `auto` — по ширине окна: панель от 768, лист снизу уже. Переход через
 *   границу открытую роль не закрывает, а меняет её вид;
 * - `panel` / `sheet` — вид задан потребителем: витрина, тест или экран,
 *   который сам решает раскладку (узкая боковая колонка на широком окне,
 *   своя граница мобилы у приложения).
 */
export type SheetPresentation = 'auto' | 'panel' | 'sheet';

/** Вид, в котором роль нарисована сейчас. */
export type SheetResolvedPresentation = 'panel' | 'sheet';

export const resolveSheetPresentation = (
  presentation: SheetPresentation,
  matchesSheetQuery: boolean,
): SheetResolvedPresentation => {
  if (presentation === 'auto') {
    return matchesSheetQuery ? 'sheet' : 'panel';
  }
  return presentation;
};

/**
 * Классы слоя листа: во весь экран, затемнение и поверхность над ним. Литералы,
 * а не импорт CSS-модуля, — по той же причине, что у остальных ролей
 * (`classNames.ts` рядом с ними). Правила — `core/ActionSheet/styles.scss`.
 *
 * Поверхность листа — `ActionSheet`: ручка, заголовок, фон `--sfM`, верхние
 * радиусы. Слой и поверхность у ролей общие, а `z-index`-фолбэк у каждой свой
 * и стоит модификатором роли.
 */
export const sheetClassNames = {
  layer: 'ambt-sheet',
  backdrop: 'ambt-sheet__backdrop',
  surface: 'ambt-sheet__surface',
  /**
   * Поверхность листа выбора (`Select`, поповер): шапка стоит на месте,
   * прокручивается содержимое под ней. У меню прокручивается лист целиком.
   */
  surfacePinned: 'ambt-sheet__surface--pinned',
  /**
   * Содержимое листа под ручкой и заголовком. Колонка, которая отдаёт высоту
   * списку внутри: строка поиска стоит на месте, прокручивается только список.
   */
  content: 'ambt-sheet__content',
  /**
   * Подписанный выход из листа выбора (`Select`, поповер) — кнопка без видимой
   * «Закрыть» (K-09, ADR-061 решение 7): визуально скрыта, как крестик модалки
   * на листе, но в обходе Tab и в дереве доступности; видна на фокусе с
   * клавиатуры.
   */
  exit: 'ambt-sheet__exit',
  /**
   * Ручка листа — кнопка (L3-24g): нажатие переключает положение, протяжка
   * смахивает. Раскладку и полоску даёт `ActionSheet` (`grabber`, `handle`),
   * здесь — сброс кнопки, фокус и отказ от жестов браузера.
   */
  grabber: 'ambt-sheet__grabber',
  /** Свёрнутый лист: по содержимому, не выше половины слоя (`sheetSwipe`). */
  surfaceCollapsed: 'ambt-sheet__surface--collapsed',
  /** Раскрытый лист: во весь потолок, сколько бы содержимого ни было. */
  surfaceExpanded: 'ambt-sheet__surface--expanded',
} as const;

/** Видимый заголовок листа выбора (`Select`, поповер) — `resolveSheetTitle`. */
export interface SheetTitleView {
  /** Текст заголовка; `null` — заголовка в листе нет. */
  text: string | null;
  /**
   * Заголовок совпадает с именем листа и может его подписывать
   * (`aria-labelledby`). Иначе он только для глаз (`aria-hidden`), а имя несёт
   * `aria-label`: скринридер не читает две разные подписи подряд.
   */
  namesSheet: boolean;
}

/**
 * Видимый заголовок листа: свой (`sheetTitle`), без него — имя листа; `false`
 * — без видимого заголовка, имя остаётся у диалога или списка. Пустая строка —
 * как без своего заголовка: убрать заголовок можно только явным `false`.
 *
 * Свой заголовок нужен, когда для глаз и для слуха подписи разные: лист роли
 * участника показывает «Роль · Т. Алиев» капсом, а диктор читает «Роль: Т.
 * Алиев» (WK-28.8). Без заголовка — когда содержимое начинается со своей шапки:
 * лист «Страницы» вики открывается сразу шапкой пространства (WK-03.5).
 */
export const resolveSheetTitle = (
  sheetTitle: string | false | undefined,
  name: string | undefined,
): SheetTitleView => {
  const text = sheetTitle === false ? null : sheetTitle || name || null;
  return { text, namesSheet: text !== null && text === name };
};

/**
 * Знак выхода из листа — тот же «✕», что у крестика модалки по умолчанию.
 * Скринридеру он скрыт: имя кнопке даёт подпись `closeLabel`.
 */
export const SHEET_EXIT_GLYPH = '✕';

/**
 * Сколько пикселей снизу окна закрыто экранной клавиатурой.
 *
 * Слой стоит `position: fixed` и отсчитывается от layout viewport, а не от
 * видимой области. Клавиатура iOS layout viewport не ужимает — она уменьшает
 * только visual viewport, и лист, прижатый к низу слоя, уходит под неё целиком
 * вместе со строкой поиска, в которую человек только что начал набирать.
 * Разница между высотой окна и нижней кромкой visual viewport — ровно
 * перекрытая полоса.
 *
 * Меньше пикселя — шум округления при масштабе, а не клавиатура.
 */
export const resolveSheetKeyboardInset = (
  innerHeight: number,
  viewport: { height: number; offsetTop: number } | null | undefined,
): number => {
  if (!viewport) {
    return 0;
  }
  const covered = innerHeight - (viewport.height + viewport.offsetTop);
  return covered >= 1 ? Math.round(covered) : 0;
};

/**
 * Сколько пикселей сверху окна вне видимой области.
 *
 * Пока клавиатура открыта, iOS панорамирует visual viewport к полю ввода: его
 * верх уходит вниз от верха окна (`offsetTop > 0`), и всё, что слой рисует выше,
 * не видно. Лист с длинным списком растёт до потолка 92% слоя, и без этого поля
 * его заголовок и строка поиска уезжали бы за верхний край экрана. То же при
 * масштабе щипком: видимая область — лишь часть окна.
 *
 * Меньше пикселя — шум округления при масштабе.
 */
export const resolveSheetTopInset = (viewport: { offsetTop: number } | null | undefined): number =>
  viewport && viewport.offsetTop >= 1 ? Math.round(viewport.offsetTop) : 0;

/**
 * Вписывает слой листа в видимую область, пока он открыт. Возвращает отписку.
 *
 * Слушает `visualViewport` (`resize` — клавиатура выехала или уехала, `scroll` —
 * браузер сдвинул видимую область к полю ввода) и отдаёт полям слоя то, что
 * видимой области не принадлежит: снизу — полосу под клавиатурой, сверху —
 * полосу над сдвинутой видимой областью. Содержимое слоя тогда ровно
 * видимая область: лист прижат к её низу, над клавиатурой, а потолок листа (92%)
 * считается от её высоты, а не от высоты окна, и верх листа не уходит за край.
 *
 * Инлайн-стилем, а не CSS-переменной: словарь стилей кита держит только токены
 * осей и переменные каркаса (`scripts/styles-check.mjs`), а значение здесь не
 * токен, а замер. Без `visualViewport` (старые браузеры, jsdom) ничего не
 * делает: там клавиатура, как и раньше, ужимает само окно.
 */
export const trackSheetKeyboardInset = (layer: HTMLElement | null): (() => void) => {
  const view = layer?.ownerDocument.defaultView;
  const viewport = view?.visualViewport;
  if (!layer || !view || !viewport) {
    return () => undefined;
  }
  const sync = (): void => {
    const top = resolveSheetTopInset(viewport);
    const bottom = resolveSheetKeyboardInset(view.innerHeight, viewport);
    layer.style.paddingTop = top > 0 ? `${top}px` : '';
    layer.style.paddingBottom = bottom > 0 ? `${bottom}px` : '';
  };
  sync();
  viewport.addEventListener('resize', sync);
  viewport.addEventListener('scroll', sync);
  return () => {
    viewport.removeEventListener('resize', sync);
    viewport.removeEventListener('scroll', sync);
    layer.style.paddingTop = '';
    layer.style.paddingBottom = '';
  };
};

/**
 * Потолок листа — 92% слоя: то же значение, что `max-height` поверхности
 * (`.ambt-sheet__surface`, core/ActionSheet/styles.scss; ADR-058). Здесь оно
 * нужно удержанию высоты (`resolveSheetMinHeight`); расхождение со стилями
 * ловит их тест.
 */
export const SHEET_CEILING = '92%';

/**
 * Потолок свёрнутого листа — половина слоя: то же, что свёрнутый лист модалки
 * (`50vh`, core/Modal/styles.scss; ADR-028, решение 4). Значение держат стили
 * (`.ambt-sheet__surface--collapsed`), здесь оно нужно удержанию высоты:
 * свёрнутый лист держит достигнутую высоту не выше своего потолка, иначе
 * `min-height` поднял бы его над `max-height`.
 */
export const SHEET_COLLAPSED_CEILING = '50%';

/**
 * Нижняя граница высоты открытого листа: достигнутая высота, но не выше
 * потолка. Пустая строка — удержания нет.
 *
 * Без `min()` нельзя: в CSS `min-height` сильнее `max-height`, и высота, снятая
 * до экранной клавиатуры или до поворота телефона, подняла бы лист выше
 * потолка — его верх с заголовком и строкой поиска ушёл бы за край видимой
 * области, а над листом не осталось бы полосы затемнения, которой его
 * закрывают. Проценты считаются от слоя, как у потолка, поэтому `min()` идёт
 * за видимой областью вместе с ним (`trackSheetKeyboardInset`).
 */
export const resolveSheetMinHeight = (reached: number, ceiling: string = SHEET_CEILING): string =>
  reached > 0 ? `min(${reached}px, ${ceiling})` : '';

/** Поверхность листа — прямой ребёнок слоя рядом с затемнением. */
export const findSheetSurface = (layer: HTMLElement | null): HTMLElement | null =>
  (Array.from(layer?.children ?? []).find((node) =>
    node.classList.contains(sheetClassNames.surface),
  ) as HTMLElement | undefined) ?? null;

/**
 * Высота поверхности из замера наблюдателя — рамочная коробка, а не
 * `contentRect`. У поверхности `box-sizing: border-box`, и `min-height`
 * считается вместе с полями и рамкой. У поповера поверхность — сам лист с полем
 * снизу 14 и рамкой сверху: по `contentRect` удержание недобирало бы их, и лист
 * всё равно проседал бы на полтора десятка пикселей. Без `borderBoxSize` (Safari
 * до 15.4) — `offsetHeight`: та же коробка целым числом. Не
 * `getBoundingClientRect`: лист въезжает анимацией `transform` (у Линзы — с
 * масштабом), и замер в её начале занизил бы высоту.
 */
const readSheetHeight = (entry: ResizeObserverEntry, surface: HTMLElement): number =>
  entry.borderBoxSize?.[0]?.blockSize ?? surface.offsetHeight;

/** Чем удержанию высоты подсказывает лист с двумя положениями (`sheetSwipe`). */
export interface SheetHoldOptions {
  /**
   * Потолок удержания сейчас. У листа с положениями он свой у свёрнутого
   * (`SHEET_COLLAPSED_CEILING`); по умолчанию — общий потолок листа.
   */
  ceiling?: () => string;
  /**
   * Замеры сейчас не в счёт: лист раскрыт, едет переходом или идёт за пальцем.
   * Высота у него тогда не «по содержимому», и храповик, поймав её, не дал бы
   * листу вернуться в свёрнутое положение.
   */
  paused?: () => boolean;
}

/**
 * Держит высоту открытого листа: он растёт вслед за содержимым, но не
 * сжимается. Возвращает отписку — она же снимает удержание.
 *
 * Слой прижимает лист к низу, а высота у листа — по содержимому. Выдача листа
 * выбора сужается с каждым символом в строке поиска, и без удержания верх листа
 * вместе со строкой поиска ехал бы вниз прямо под пальцем (поповер «Доска»:
 * 347 → 179 px; ADR-058, «Риски», п. 2). То же у календаря, когда в следующем
 * месяце на неделю меньше. Поэтому, пока лист открыт, поверхность держит
 * наибольшую высоту, которой достигала, — инлайн `min-height`, не выше потолка
 * (`resolveSheetMinHeight`). Пустая выдача остаётся в листе прежней высоты
 * (решение владельца 07.10). Расти лист по-прежнему может: выдача, стёртая
 * обратно или пришедшая с сервера после загрузки, поднимает удержание.
 *
 * Запись — в следующем кадре, а не в колбэке наблюдателя, как у
 * `observeModalOverflow`: правка размеров наблюдаемого узла внутри колбэка
 * давала бы «ResizeObserver loop completed with undelivered notifications».
 *
 * Инлайн-стилем, а не CSS-переменной, — по той же причине, что подъём над
 * клавиатурой: значение здесь не токен, а замер. Снимать удержание адаптер
 * обязан на закрытии и на смене вида: панель поповера — тот же узел, что его
 * лист, и удержанная высота листа осталась бы на панели. Без `ResizeObserver`
 * (jsdom) ничего не делает: лист ведёт себя по содержимому, как раньше.
 */
export const holdSheetHeight = (
  layer: HTMLElement | null,
  { ceiling = () => SHEET_CEILING, paused = () => false }: SheetHoldOptions = {},
): (() => void) => {
  const surface = findSheetSurface(layer);
  if (!surface || typeof ResizeObserver !== 'function') {
    return () => undefined;
  }

  /** Наибольшая высота из замеров и та, что уже записана. */
  let reached = 0;
  let held = 0;
  // Записанное сверяется и с самим узлом: инлайн-стиль поверхности мог
  // переписать кто-то со стороны (стиль потребителя, снятый целиком). Тогда
  // лист сожмётся, наблюдатель сообщит меньшую высоту — и удержание вернётся в
  // следующем кадре, а не когда выдача перерастёт прежний пик. Значение из узла
  // не сравнивается со строкой `min(...)`: браузер вправе сериализовать её
  // по-своему.
  const hold = (): void => {
    if (paused()) {
      return;
    }
    if (reached > held || (held > 0 && surface.style.minHeight === '')) {
      held = reached;
      surface.style.minHeight = resolveSheetMinHeight(held, ceiling());
    }
  };

  // Признак ожидания отдельно от отмены — как у `observeModalOverflow`: кадр
  // может отработать раньше, чем `scheduleFrame` вернёт свою отмену.
  let pending = false;
  let cancelFrame: (() => void) | null = null;
  const observer = new ResizeObserver((entries) => {
    if (paused()) {
      return;
    }
    for (const entry of entries) {
      reached = Math.max(reached, readSheetHeight(entry, surface));
    }
    if (pending) {
      return;
    }
    pending = true;
    cancelFrame = scheduleFrame(() => {
      pending = false;
      hold();
    });
  });
  observer.observe(surface);

  return () => {
    cancelFrame?.();
    observer.disconnect();
    surface.style.minHeight = '';
  };
};
