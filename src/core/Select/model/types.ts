import type { SheetDetent } from '../../Modal/sheet';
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
 *
 * `touch` — `default` с тач-целью 44 на узком экране (<768): селект роли в
 * строке участника вики, WK-28.2 и WK-27.6 («роль — селект 44»; AMBT-117). На
 * 768 и шире — ровно `default`; литерал 44 живёт в ките, а не в продукте
 * (ADR-031), по образцу `Button size="touch"`. Действует у любого варианта
 * отдельного поля; у встроенного списка поля нет, и размер не действует.
 */
export type SelectSize = 'default' | 'compact' | 'touch';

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

/**
 * Облик строк списка. `default` — пункт 1.12: метка ● / ○ справа, пояснение
 * второй строкой в одну строку с многоточием. `picker` — строка пикера K-17
 * (страница 08 проекта Claude Design, ADR-063): точка выбранного слева в общем
 * слоте, иконка 16 (`renderOptionIcon` / слот `#option-icon`), ключ задачи моно
 * перед названием, разделитель перед пунктом, строка состояния под списком.
 * Пояснение — второй строкой с переносом и от 768, и в листе ниже 768 (NF-02.10,
 * правка по проверке 15.11.2026); в листе строки от 44, а невыбираемые пункты не
 * выводятся (решение владельца 06.10, ADR-063 р. 5).
 */
export type SelectOptionStyle = 'default' | 'picker';

/**
 * Краска пояснения в строке пикера: `default` — `--sub`; `warn` — `--warn`,
 * последствие выбора («Эпик DEV-3 будет снят», K-17). У погашенного пункта
 * пояснение всегда `--sub`: это причина, а не предупреждение.
 */
export type SelectOptionHintTone = 'default' | 'warn';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  /** Вторая строка пункта — пояснение под подписью. */
  hint?: string;
  /** Краска пояснения в строке пикера (`optionStyle: 'picker'`). См. `SelectOptionHintTone`. */
  hintTone?: SelectOptionHintTone;
  /**
   * Ключ задачи моноширинным перед названием — строка пикера (`DEV-14`, K-17).
   * В облике `default` не рисуется. Локальный поиск сверяет его вместе с
   * подписью: строку находят и по ключу.
   */
  keyLabel?: string;
  /**
   * Линия перед пунктом — отбивка группы: «Без эпика» от эпиков, «Все» от типов
   * (K-17). Только облик `picker`; в листе строки и так разделены линиями, и
   * отбивки там нет.
   */
  separatorBefore?: boolean;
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
  /**
   * Фотография человека в той же плашке 20 (AMBT-481): без неё или при ошибке
   * загрузки — `initials`, повторного запроса нет. Передавайте вместе с
   * `initials`: без них упавшее фото оставит пустую плашку.
   */
  avatarSrc?: string;
  /** Краска подписи: `default` (по умолчанию), `muted` или `accent`. См. `SelectOptionTone`. */
  tone?: SelectOptionTone;
  /**
   * Моно-гарнитура подписи (`--fm`) — пункт метки (`ff`, прототип :2650). Кегль
   * не меняется: у встроенного списка он 13px, как у всей кнопки (:1151).
   * Инициалы, пояснение и мета остаются своей гарнитурой.
   */
  mono?: boolean;
  /**
   * Бейдж сразу после подписи — Badge neutral кита: метка «Гость» у человека
   * (ADR-093 р. 7, NF-33.4). Текст даёт потребитель из i18n; он входит в имя
   * пункта. Подпись с бейджем — одной строкой, многоточие ест подпись, а не
   * бейдж. В закрытом поле не рисуется. Не путать с `renderOptionBadge`: тот —
   * значок справа, перед метой.
   */
  badge?: string;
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

/**
 * К какому краю поля прижата панель списка. `start` — к левому, панель растёт
 * вправо (как в 1.12). `end` — к правому, панель растёт влево: узкое поле у
 * правого края строки, список шире поля (роль участника вики, WK-28.4: поле 132,
 * список 300 вровень с правым краем селекта; AMBT-147). У края вьюпорта панель
 * прижимается по-прежнему — сдвигом внутрь.
 */
export type SelectDropdownAlign = 'start' | 'end';

/**
 * Ширина панели списка. `field` — с поле (компактное поле растёт до самого
 * широкого пункта). `wide` — не уже `SELECT_DROPDOWN_WIDE_WIDTH` (300) и не уже
 * поля: список с пояснениями второй строкой у узкого поля (WK-28.4), где ширина
 * поля ломала бы пояснение в 3–4 строки. Предел — вьюпорт за вычетом полей.
 */
export type SelectDropdownWidth = 'field' | 'wide';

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
  /**
   * Наименьшая ширина панели (`SELECT_DROPDOWN_WIDE_WIDTH` у `wide`). Как и
   * `contentWidth`, не шире вьюпорта за вычетом полей. `0` — без предела.
   */
  minWidth?: number;
  /** Край поля, к которому прижата панель. По умолчанию `start`. */
  align?: SelectDropdownAlign;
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
  /**
   * Строка поиска у встроенного списка. `false` — короткий список без неё
   * («Тип» задачи, кадр NF-02): фокус и стрелки держит сам список. У
   * отдельного селекта поиск задаёт `variant`, и ось не действует.
   */
  searchable?: boolean;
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
  /** Облик строк. См. `SelectOptionStyle`. */
  optionStyle?: SelectOptionStyle;
  /**
   * Вид поверхности встроенного списка — панель или лист контейнера (поповер
   * сообщает его адаптеру). У отдельного селекта не нужен: вид у него свой
   * (`presentation`).
   */
  container?: SheetResolvedPresentation;
  /**
   * Положение листа (L3-24g): класс поверхности. Держит адаптер, двигает ядро
   * (`controlSheet`). По умолчанию — свёрнут.
   */
  detent?: SheetDetent;
}

/** Пропсы, по которым ядро проверяет, что у списка есть имя и понятный облик. */
export interface SelectPropsCheckInput {
  variant?: SelectVariant;
  size?: SelectSize;
  embedded?: boolean;
  searchable?: boolean;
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
  /**
   * Встроенный список без строки поиска: на открытии активен выбранный пункт,
   * а не первый — стрелки идут от текущего значения (паттерн listbox APG).
   */
  searchable?: boolean;
  /** Активный пункт на прошлом проходе; встроенный режим его бережёт. */
  current?: number;
  /**
   * Значение активного пункта на прошлом проходе. Встроенный режим бережёт
   * пункт по нему, а не по номеру: строки пикера в листе отбрасывают
   * невыбираемые пункты (K-17), и при смене панель / лист у открытого поповера
   * тот же номер указал бы на соседнюю строку — Enter выбрал бы не ту.
   */
  currentValue?: string;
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
  optionBadgeClassName: string;
  /** Строка «подпись + бейдж» (`SelectOption.badge`). */
  optionLineClassName: string;
  /** Слот иконки 16 строки пикера. */
  optionIconClassName: string;
  /** Ключ задачи строки пикера. */
  optionKeyClassName: string;
  /** Пробел нулевой ширины между ключом и названием — для имени пункта. */
  optionKeyGapClassName: string;
  /** Линия перед пунктом строки пикера (`separatorBefore`). */
  optionSeparatorClassName: string;
  /** Строка состояния под списком (`footer`), `role="status"`. */
  footerClassName: string;
  swatchClassName: string;
  /** Слот значка перед подписью выбранного в закрытом поле. */
  valueIconClassName: string;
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
  /**
   * Фокус держит сам список: встроенный без строки поиска. Адаптер даёт ему
   * `tabIndex`, имя, `aria-activedescendant` и клавиатуру строки поиска.
   */
  isListFocusable: boolean;
  /** Список рисуется листом снизу, а не панелью у поля (ADR-058). */
  isSheet: boolean;
  /** Слой листа во весь экран: общий класс слоя и фолбэк `z-index` селекта. */
  sheetLayerClassName: string;
  sheetBackdropClassName: string;
  /** Подписанный выход из своего листа (K-09). У встроенного своего листа нет. */
  sheetExitClassName: string;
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
  /** Строки пикера K-17 (`optionStyle: 'picker'`). */
  isPicker: boolean;
  /**
   * Строки пикера в листе — свой лист у отдельного селекта или лист контейнера
   * у встроенного: невыбираемые пункты не выводятся, пояснение — только
   * описанием пункта.
   */
  isPickerSheet: boolean;
}
