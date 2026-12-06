import type { HTMLAttributes, ReactNode } from 'react';
import type {
  SelectDropdownAlign,
  SelectDropdownWidth,
  SelectOption,
  SelectOptionHintTone,
  SelectOptionStyle,
  SelectOptionTone,
  SelectSize,
  SelectVariant,
  SheetPresentation,
} from '../../../core';

export type {
  SelectDropdownAlign,
  SelectDropdownWidth,
  SelectOption,
  SelectOptionHintTone,
  SelectOptionStyle,
  SelectOptionTone,
  SelectSize,
  SelectVariant,
  SheetPresentation,
};

/**
 * `aria-label` ложится на combobox (поле или строку поиска), а не на корень:
 * имя нужно тому элементу, который получает фокус.
 */
interface SelectBaseProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  /** Вариант: обычный, multi с чипами, search-combobox, multi-search (чипы ↔ search). */
  variant?: SelectVariant;
  /** Список опций. */
  options: SelectOption[];
  /** Controlled value (`string` или `string[]` для multi). */
  value?: string | string[];
  /** Uncontrolled начальное значение. */
  defaultValue?: string | string[];
  /** Колбэк при изменении выбора. */
  onChange?: (value: string | string[]) => void;
  /** Подпись над полем. У встроенного списка не рисуется — становится именем строки поиска. */
  label?: string;
  /**
   * Видимый заголовок листа (узкий экран, ADR-058). По умолчанию — `label`,
   * без него — `aria-label`. Свой заголовок — когда для глаз и для слуха
   * подписи разные: лист роли показывает «Роль · Т. Алиев», а диктор читает
   * имя списка «Роль: Т. Алиев» (WK-28.8). Тогда заголовок скрыт от
   * скринридера, а список подписан `aria-label` (иначе `label`). `false` —
   * лист без видимого заголовка, пустая строка — как без пропа. В панели не
   * рисуется.
   *
   * По умолчанию: `label ?? aria-label`.
   */
  sheetTitle?: string | false;
  /** Текст ошибки; непустая строка включает error-состояние. */
  error?: string;
  /** Placeholder пустого поля / search. */
  placeholder?: string;
  /**
   * Текст пустого listbox (локальный фильтр / пустой `options` от родителя).
   * По умолчанию: `No options`.
   */
  emptyText?: string;
  /** Disabled. */
  disabled?: boolean;
  /** Controlled open. */
  open?: boolean;
  /** Uncontrolled начальный open. */
  defaultOpen?: boolean;
  /** Колбэк при открытии/закрытии. */
  onOpenChange?: (open: boolean) => void;
  /**
   * Controlled строка поиска (search / multi-search).
   * Вместе с `onSearchChange` — паттерн как у `value` / `onChange`.
   */
  searchValue?: string;
  /** Uncontrolled начальная строка поиска. */
  defaultSearchValue?: string;
  /**
   * Колбэк при изменении строки поиска (ввод и сброс при закрытии → `''`).
   * Debounce — на стороне потребителя.
   */
  onSearchChange?: (query: string) => void;
  /**
   * Локально фильтровать `options` по query.
   * По умолчанию: `true` в uncontrolled-поиске; `false`, если передан
   * `searchValue` и/или `onSearchChange` (async / server-side фильтрация).
   * Явное значение всегда побеждает.
   * Пока идёт загрузка, передайте пустой `options` — покажется `emptyText`.
   */
  filterOptions?: boolean;
  /**
   * Как раскрывать список (ADR-058): `auto` — панель у поля от 768 и лист снизу
   * уже, `panel` / `sheet` — вид задан потребителем (своя граница мобилы у
   * приложения, витрина, тест). Смена ширины при открытом списке его не
   * закрывает, а меняет вид. В листе заголовок — подпись поля (`label`, иначе
   * `aria-label`), строка поиска поисковых вариантов — первой строкой листа.
   * Открытый лист не сжимается: держит достигнутую высоту (не выше потолка 92%),
   * и строка поиска не едет вниз, пока сужается выдача. Встроенному виду не
   * нужен: лист ему даёт контейнер.
   *
   * По умолчанию: `auto`.
   */
  presentation?: SheetPresentation;
  /**
   * К какому краю поля прижата панель списка: `start` — к левому, `end` — к
   * правому, и панель шире поля растёт влево (список роли у правого края строки
   * участника вики, WK-28.4). У края вьюпорта панель сдвигается внутрь, как
   * обычно. Только панель отдельного селекта: у листа и встроенного списка не
   * действует.
   *
   * По умолчанию: `start`.
   */
  dropdownAlign?: SelectDropdownAlign;
  /**
   * Ширина панели: `field` — с поле (компактное растёт до самого широкого
   * пункта), `wide` — не уже 300 (`SELECT_DROPDOWN_WIDE_WIDTH`) и не уже поля, не
   * шире вьюпорта: список с пояснениями второй строкой у узкого поля (WK-28.4).
   * Только панель отдельного селекта.
   *
   * По умолчанию: `field`.
   */
  dropdownWidth?: SelectDropdownWidth;
  /**
   * Подпись выхода из своего листа (K-09, ADR-061 решение 7). Видимой «Закрыть»
   * у листа нет, но скрытая кнопка с этой подписью стоит после заголовка: в
   * дереве доступности и видна на фокусе с клавиатуры. Нужна скринридеру на
   * таче — затемнение ему недоступно, а поле под листом выходом не служит. В
   * панели кнопки нет; встроенный список выход берёт у поповера (`Popover
   * closeLabel`). Умолчание кита английское — передавайте подпись из своего i18n.
   *
   * По умолчанию: `Close`.
   */
  closeLabel?: string;
  /**
   * Подписи ручки листа (L3-24g). Ручка — кнопка: нажатие раскрывает свёрнутый
   * лист до потолка и сворачивает раскрытый, `aria-expanded` говорит, в каком он
   * положении. Подпись — то, что сделает нажатие: `expandLabel` у свёрнутого,
   * `collapseLabel` у раскрытого. В панели ручки нет. Умолчания кита английские —
   * передавайте подписи из своего i18n.
   *
   * По умолчанию: `Expand` и `Collapse`.
   */
  expandLabel?: string;
  /** Подпись ручки раскрытого листа — см. `expandLabel`. По умолчанию: `Collapse`. */
  collapseLabel?: string;
  /**
   * Облик строк. `picker` — строка пикера K-17 (ADR-063): точка выбранного слева,
   * иконка 16 (`renderOptionIcon`), ключ задачи (`option.keyLabel`), отбивка
   * группы (`option.separatorBefore`), строка состояния (`footer`). От 768
   * пояснение — второй строкой с переносом, погашенный пункт — на месте с
   * причиной. В листе (свой лист или лист поповера у встроенного) строки от 44,
   * пояснение — тоже второй строкой (NF-02.10), невыбираемых пунктов нет.
   * Работает и у отдельного, и у встроенного списка.
   *
   * По умолчанию: `default` — пункт как в 1.12.
   */
  optionStyle?: SelectOptionStyle;
  /**
   * Иконка 16 перед подписью строки пикера — тип задачи и т. п. Кит глифов не
   * зашивает. Погашенному пункту слот ставит `--sub`: иконка на `currentColor`
   * гаснет вместе с подписью, свою краску потребитель гасит сам
   * (`option.disabled`). Доступное имя иконке даёт потребитель, если тип не
   * сказан подписью. Только `optionStyle: 'picker'`.
   */
  renderOptionIcon?: (option: SelectOption) => ReactNode;
  /**
   * Значок 16 перед подписью выбранного в закрытом поле — уровень приоритета в
   * «Новой задаче» (`<PriorityIcon level=… decorative />`, TW-13.36…13.38). Зовётся
   * с выбранной опцией; `null` / `false` — без значка. Зазор 8 — поля. Значок —
   * рисунок (`aria-hidden`): имя полю даёт подпись, поэтому смысл значка должен
   * быть сказан ею. Краску значок несёт сам, глиф на `currentColor` берёт цвет
   * значения. Только одиночный выбор без поиска (`variant: 'default'`, и
   * компактное поле): в строке поиска и в чипах места под него нет. В списке —
   * `renderOptionIcon`.
   */
  renderValueIcon?: (option: SelectOption) => ReactNode;
  /**
   * Значок после подписи пункта, перед метой — замок закрытой доски в выборе
   * доски (NF-31.5: замок 13 --sub справа от названия, перед ключом). Зовётся с
   * каждой опцией; `null` / `false` — без значка. Значок должен нести своё
   * доступное имя (`role="img"` + `aria-label` «Закрытая доска»): оно входит в
   * имя пункта. Во всех обликах списка и в листе; в закрытом поле не рисуется.
   */
  renderOptionBadge?: (option: SelectOption) => ReactNode;
  /**
   * Строка состояния под списком (`role="status"`): «Показаны первые 20 —
   * уточните запрос». Вне прокрутки списка. Только `optionStyle: 'picker'`.
   */
  footer?: string;
}

/** Обычное поле: подпись, поле и панель порталом. */
interface SelectFieldProps {
  embedded?: false;
  /**
   * Размер поля. `touch` — обычное поле с тач-целью 44 ниже 768 (селект роли
   * участника вики, WK-28.2); на 768 и шире — ровно `default`.
   *
   * По умолчанию: `default`.
   */
  size?: Exclude<SelectSize, 'compact'>;
  /** Ось встроенного списка: у поля поиск задаёт `variant`. */
  searchable?: never;
}

/**
 * Компактное поле — селект статуса в шапке шторки. Подписи у него нет, поэтому
 * `aria-label` обязателен. Только одиночный выбор без поиска: строки поиска и
 * чипов в этом наборе у прототипа нет.
 */
interface SelectCompactProps {
  embedded?: false;
  size: 'compact';
  'aria-label': string;
  variant?: 'default';
  searchable?: never;
}

/**
 * Встроенный список: только строка поиска и listbox на месте — без подписи,
 * поля, портала и расчёта позиции. Кладётся внутрь поповера, который и даёт
 * поверхность, и закрывает (щелчок мимо, прокрутка, Esc на документе —
 * своих слушателей документа у встроенного списка нет).
 *
 * Всегда открыт: `open` / `defaultOpen` не действуют, закрытие только
 * сообщается — `onOpenChange(false)` после выбора в одиночном списке и по Esc.
 * Работает как поиск (`default` → `search`, `multi` → `multi-search`); строка
 * поиска получает фокус при монтировании. Enter выбирает активный пункт —
 * первый доступный, пока стрелки его не сдвинули.
 *
 * `searchable: false` — короткий список без строки поиска («Тип» задачи, кадр
 * NF-02): фокус при монтировании получает сам список (`tabIndex`,
 * `aria-activedescendant`), стрелки, Enter, пробел и Esc — те же. Активен на
 * открытии выбранный пункт, иначе первый доступный. В `Popover` фокус после
 * замера уводит панель — как и со строкой поиска, наводку даёт `initialFocus`
 * контейнера (узел `[role="listbox"]`).
 *
 * Имя обязательно: `aria-label` или `label` (подпись не рисуется, а ложится
 * в имя строки поиска или списка).
 */
type SelectEmbeddedProps = {
  embedded: true;
  /** Размер — свойство поля, а у встроенного списка поля нет. */
  size?: Exclude<SelectSize, 'compact' | 'touch'>;
  /** Строка поиска. По умолчанию `true`; `false` — фокус держит сам список. */
  searchable?: boolean;
} & ({ 'aria-label': string } | { label: string });

export type SelectProps = SelectBaseProps &
  (SelectFieldProps | SelectCompactProps | SelectEmbeddedProps);
