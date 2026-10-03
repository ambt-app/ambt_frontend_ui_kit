import type { SheetResolvedPresentation } from '../../shared/sheet';

export type SelectVariant = 'default' | 'multi' | 'search' | 'multi-search';

/**
 * Размер поля. `compact` — селект статуса в шапке шторки задачи (прототип
 * :1087–1092): моно-капс 11px без подписи, поэтому имя списку даёт только
 * `aria-label`. На листе состояний D3 (:1751, кадры DEV-31 и BRD-10847) тот же
 * селект нарисован мельче (10.5px, 4px 8px), но это span-макет, а не селект:
 * берётся живая шторка — роль, а не частота (ADR-032, решения 2–3).
 *
 * Компактным бывает только одиночный выбор без поиска (`variant: 'default'`):
 * строки поиска и чипов в этом наборе у прототипа нет. С другим вариантом
 * размер не действует — поле остаётся обычным.
 */
export type SelectSize = 'default' | 'compact';

/**
 * Краска подписи пункта. Прототип красит всю кнопку пункта (`color:{{ o.fg }}`,
 * :1151), но плашка инициалов (:1152) и мета (:1154) держат свои краски, так
 * что на деле меняется только подпись — у кита её одну и красит тон:
 *
 * - `default` — `--ink`, как у любого пункта (`fg` по умолчанию, :2639);
 * - `muted` — `--sub`: пункт «ничего» — «Не назначен» (:2646), «Без метки» (:2652);
 * - `accent` — `--accT`: пункт-действие «Создать метку «…»» (:2651).
 *
 * Подложка текущего, наведения и рамка клавиатуры от тона не зависят.
 */
export type SelectOptionTone = 'default' | 'muted' | 'accent';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  /** Вторая строка пункта — пояснение под подписью. */
  hint?: string;
  /** Цветовой образец слева: любое валидное значение `background`. */
  swatch?: string;
  /**
   * Короткая мета справа в строке пункта: «текущий», ключ доски, «новая»
   * (прототип :1154). Не путать с `hint` — тот стоит второй строкой под подписью.
   */
  meta?: string;
  /**
   * Инициалы слева — пункт исполнителя (прототип :1152). Рисуются `Avatar` кита
   * стороной 20 — та же плашка, что на карточке канбана (:492), с тем же кеглем 9.
   */
  initials?: string;
  /** Краска подписи: `default` (по умолчанию), `muted` или `accent`. См. `SelectOptionTone`. */
  tone?: SelectOptionTone;
  /**
   * Моно-гарнитура подписи (`--fm`) — пункт метки (`ff`, прототип :2650). Кегль
   * не меняется: у встроенного списка он 13px, как у всей кнопки (:1151).
   * Инициалы, пояснение и мета остаются своей гарнитурой.
   */
  mono?: boolean;
}

/** Прямоугольник поля-якоря в координатах вьюпорта (`getBoundingClientRect`). */
export interface SelectDropdownAnchor {
  top: number;
  bottom: number;
  left: number;
  width: number;
}

export interface SelectDropdownViewport {
  width: number;
  height: number;
}

export interface SelectDropdownPlanInput {
  anchor: SelectDropdownAnchor;
  viewport: SelectDropdownViewport;
  /** Высота панели по границе рамки, если её ничем не ограничивать. */
  contentHeight: number;
  /**
   * Высота панели на `SELECT_DROPDOWN_VISIBLE_OPTIONS` пунктов.
   * `0` (или меньше) — ограничения по числу пунктов нет.
   */
  visibleHeight?: number;
  /**
   * Естественная ширина панели — по самому широкому пункту. Больше поля — панель
   * растёт до неё, но не шире вьюпорта за вычетом полей. `0` (по умолчанию) —
   * панель шириной с поле.
   */
  contentWidth?: number;
}

/** Готовые координаты панели: адаптеру остаётся положить их в инлайн-стиль. */
export interface SelectDropdownPlan {
  left: number;
  top: number;
  width: number;
  maxHeight: number;
  /** Куда раскрылась панель: вниз от поля или вверх над ним. */
  placement: 'bottom' | 'top';
}

/** Всё, что нужно ядру для расчёта вида Select, без типов конкретного фреймворка. */
export interface SelectViewInput {
  variant?: SelectVariant;
  disabled?: boolean;
  hasError?: boolean;
  open?: boolean;
  className?: string;
  /** Встроенный режим: только строка поиска и список, без поля и портала. */
  embedded?: boolean;
  size?: SelectSize;
  /**
   * Вид списка сейчас — уже разрешённый адаптером по оси `presentation`
   * (`resolveSheetPresentation`): панель у поля или лист снизу (ADR-058).
   * У встроенного списка вида нет: поверхность ему даёт контейнер.
   */
  presentation?: SheetResolvedPresentation;
  /**
   * Список ведут с клавиатуры (стрелки) с открытия. Лист на тач-устройстве
   * показывает рамку активного пункта только тогда (`listClassName`).
   */
  keyboardNavigation?: boolean;
}

/** Пропсы, по которым ядро проверяет, что у списка есть имя и понятный облик. */
export interface SelectPropsCheckInput {
  variant?: SelectVariant;
  size?: SelectSize;
  embedded?: boolean;
  label?: string;
  ariaLabel?: string;
}

/** Всё, что нужно ядру, чтобы решить, какой пункт списка активен. */
export interface SelectActiveIndexInput {
  /** Пункты в том виде, в каком их показывает список (после фильтра). */
  options: SelectOption[];
  variant?: SelectVariant;
  value: string | string[] | undefined;
  embedded?: boolean;
  /** Активный пункт на прошлом проходе; встроенный режим его бережёт. */
  current?: number;
  /** Список только что открылся или сменилась строка поиска. */
  restart?: boolean;
}

/** Геометрия для подсчёта прокрутки списка к активному пункту. */
export interface SelectOptionScrollInput {
  /** Текущая прокрутка списка. */
  scrollTop: number;
  /** Высота видимой зоны списка. */
  clientHeight: number;
  /** Отступы списка: под ними пункт заезжает под скругление панели. */
  paddingTop: number;
  paddingBottom: number;
  /** Верх пункта в координатах контента, то есть от начала прокрутки. */
  optionTop: number;
  optionHeight: number;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface SelectView {
  rootClassName: string;
  labelClassName: string;
  fieldClassName: string;
  valueClassName: string;
  placeholderClassName: string;
  chipsClassName: string;
  chipsMeasureClassName: string;
  chipsOverflowClassName: string;
  iconClassName: string;
  dropdownClassName: string;
  listClassName: string;
  optionClassName: string;
  optionActiveClassName: string;
  optionSelectedClassName: string;
  optionDisabledClassName: string;
  optionTextClassName: string;
  optionLabelClassName: string;
  optionHintClassName: string;
  optionMarkClassName: string;
  optionMetaClassName: string;
  swatchClassName: string;
  emptyClassName: string;
  searchClassName: string;
  errorClassName: string;
  isDisabled: boolean;
  isOpen: boolean;
  isMulti: boolean;
  isSearch: boolean;
  /** Чипы в поле: у любого множественного варианта, открыт он или закрыт. */
  showChips: boolean;
  /**
   * Search-input в поле: search всегда; multi-search — когда открыт, рядом с
   * чипами. В листе строки в поле нет: поле под затемнением, и набор в нём не
   * видно, — строка уезжает в лист (`showSheetSearch`).
   */
  showSearchInput: boolean;
  /** Строка поиска первой строкой листа — у поисковых вариантов в листе. */
  showSheetSearch: boolean;
  /** Список рисуется листом снизу, а не панелью у поля (ADR-058). */
  isSheet: boolean;
  /** Слой листа во весь экран: общий класс слоя и фолбэк `z-index` селекта. */
  sheetLayerClassName: string;
  sheetBackdropClassName: string;
  /** Поверхность листа: шапка на месте, прокручивается список. */
  sheetSurfaceClassName: string;
  /** Колонка под заголовком: строка поиска и список. */
  sheetContentClassName: string;
  /** Каретка справа: есть у всех вариантов с полем, лупы в этом языке нет. */
  showChevron: boolean;
  /**
   * Глиф каретки вместо иконки. Есть только у компактного размера: там каретка —
   * текстовый ▾ 9px (прототип :1091), а не иконка поля.
   */
  chevronGlyph: string | null;
  isEmbedded: boolean;
  isCompact: boolean;
}
