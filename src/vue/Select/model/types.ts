import type {
  SelectOption,
  SelectOptionHintTone,
  SelectOptionStyle,
  SelectOptionTone,
  SelectSize,
  SelectVariant,
  SheetPresentation,
} from '../../../core';

export type {
  SelectOption,
  SelectOptionHintTone,
  SelectOptionStyle,
  SelectOptionTone,
  SelectSize,
  SelectVariant,
  SheetPresentation,
};

export interface SelectProps {
  /** Вариант: обычный, multi с чипами, search-combobox, multi-search (чипы ↔ search). */
  variant?: SelectVariant;
  /** Список опций. */
  options: SelectOption[];
  /** Controlled value (`string` или `string[]` для multi). Без пропа — uncontrolled через v-model. */
  modelValue?: string | string[];
  /** Uncontrolled начальное значение (как `defaultValue` в React). */
  defaultValue?: string | string[];
  /** Подпись над полем. */
  label?: string;
  /**
   * Видимый заголовок листа (узкий экран, ADR-058). По умолчанию — `label`,
   * без него — `aria-label`. Свой заголовок — когда для глаз и для слуха
   * подписи разные: лист роли показывает «Роль · Т. Алиев», а диктор читает
   * имя списка «Роль: Т. Алиев» (WK-28.8). Тогда заголовок скрыт от
   * скринридера, а список подписан `aria-label` (иначе `label`). `false` —
   * лист без видимого заголовка. В панели не рисуется.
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
  /**
   * Controlled строка поиска (search / multi-search).
   * Без пропа — uncontrolled; обновления через `update:searchValue`.
   */
  searchValue?: string;
  /** Uncontrolled начальная строка поиска. */
  defaultSearchValue?: string;
  /**
   * Локально фильтровать `options` по query.
   * По умолчанию: `true` в uncontrolled-поиске; `false`, если передан
   * `searchValue` (controlled) и/или слушатель `update:searchValue` —
   * async / server-side. Явное значение всегда побеждает.
   * Пока идёт загрузка, передайте пустой `options` — покажется `emptyText`.
   */
  filterOptions?: boolean;
  /** `id` триггера / search input. */
  id?: string;
  /**
   * Встроенный список: только строка поиска и listbox на месте — без подписи,
   * поля, телепорта и расчёта позиции. Кладётся внутрь поповера, который и даёт
   * поверхность, и закрывает (щелчок мимо, прокрутка, Esc на документе —
   * своих слушателей документа у встроенного списка нет).
   *
   * Всегда открыт: `open` / `defaultOpen` не действуют, закрытие только
   * сообщается — `update:open(false)` после выбора в одиночном списке и по Esc
   * в строке поиска. Работает как поиск (`default` → `search`, `multi` →
   * `multi-search`); строка поиска получает фокус при монтировании. Enter
   * выбирает активный пункт — первый доступный, пока стрелки его не сдвинули.
   */
  embedded?: boolean;
  /**
   * Строка поиска у встроенного списка. По умолчанию `true`. `false` — короткий
   * список без неё («Тип» задачи, кадр NF-02): фокус при монтировании получает
   * сам список (`tabindex`, `aria-activedescendant`), стрелки, Enter, пробел и
   * Esc — те же; активен на открытии выбранный пункт, иначе первый доступный.
   * Имя списка — атрибут `aria-label` или `label`. В `Popover` фокус после
   * замера уводит панель — как и со строкой поиска, наводку даёт `initialFocus`
   * контейнера (узел `[role="listbox"]`). У отдельного селекта поиск задаёт
   * `variant`, и ось не действует.
   */
  searchable?: boolean;
  /**
   * Размер поля. У компактного подписи нет — задайте атрибут `aria-label`,
   * он ложится на combobox (поле или строку поиска), а не на корень.
   */
  size?: SelectSize;
  /**
   * Как раскрывать список (ADR-058): `auto` — панель у поля от 768 и лист снизу
   * уже, `panel` / `sheet` — вид задан потребителем (своя граница мобилы у
   * приложения, витрина, тест). Смена ширины при открытом списке его не
   * закрывает, а меняет вид. В листе заголовок — подпись поля (`label`, иначе
   * атрибут `aria-label`), строка поиска поисковых вариантов — первой строкой
   * листа. Открытый лист не сжимается: держит достигнутую высоту (не выше
   * потолка 92%), и строка поиска не едет вниз, пока сужается выдача.
   * Встроенному виду не нужен: лист ему даёт контейнер. Имя и значения как в
   * React-адаптере.
   *
   * По умолчанию: `auto`.
   */
  presentation?: SheetPresentation;
  /**
   * Подпись выхода из своего листа (K-09, ADR-061 решение 7). Видимой «Закрыть»
   * у листа нет, но скрытая кнопка с этой подписью стоит после заголовка: в
   * дереве доступности и видна на фокусе с клавиатуры. Нужна скринридеру на
   * таче — затемнение ему недоступно, а поле под листом выходом не служит. В
   * панели кнопки нет; встроенный список выход берёт у поповера
   * (`Popover` `close-label`). Умолчание кита английское — передавайте подпись
   * из своего i18n. Имя как в React-адаптере.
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
   * иконка 16 (слот `#option-icon` с `{ option }`), ключ задачи
   * (`option.keyLabel`), отбивка группы (`option.separatorBefore`), строка
   * состояния (`footer`). От 768 пояснение — второй строкой с переносом,
   * погашенный пункт — на месте с причиной. В листе (свой лист или лист поповера
   * у встроенного) строки 44 в одну строку, пояснение — `aria-description`
   * пункта, невыбираемых пунктов нет. Имя и значения как в React-адаптере.
   *
   * По умолчанию: `default` — пункт как в 1.12.
   */
  optionStyle?: SelectOptionStyle;
  /**
   * Строка состояния под списком (`role="status"`): «Показаны первые 20 —
   * уточните запрос». Вне прокрутки списка. Только `optionStyle: 'picker'`.
   */
  footer?: string;
}
