import type { HTMLAttributes } from 'react';
import type {
  SelectOption,
  SelectOptionTone,
  SelectSize,
  SelectVariant,
  SheetPresentation,
} from '../../../core';

export type { SelectOption, SelectOptionTone, SelectSize, SelectVariant, SheetPresentation };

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
}

/** Обычное поле: подпись, поле и панель порталом. */
interface SelectFieldProps {
  embedded?: false;
  size?: Exclude<SelectSize, 'compact'>;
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
}

/**
 * Встроенный список: только строка поиска и listbox на месте — без подписи,
 * поля, портала и расчёта позиции. Кладётся внутрь поповера, который и даёт
 * поверхность, и закрывает (щелчок мимо, прокрутка, Esc на документе —
 * своих слушателей документа у встроенного списка нет).
 *
 * Всегда открыт: `open` / `defaultOpen` не действуют, закрытие только
 * сообщается — `onOpenChange(false)` после выбора в одиночном списке и по Esc
 * в строке поиска. Работает как поиск (`default` → `search`, `multi` →
 * `multi-search`); строка поиска получает фокус при монтировании. Enter
 * выбирает активный пункт — первый доступный, пока стрелки его не сдвинули.
 *
 * Имя обязательно: `aria-label` или `label` (подпись не рисуется, а ложится
 * в имя строки поиска).
 */
type SelectEmbeddedProps = { embedded: true; size?: Exclude<SelectSize, 'compact'> } & (
  | { 'aria-label': string }
  | { label: string }
);

export type SelectProps = SelectBaseProps &
  (SelectFieldProps | SelectCompactProps | SelectEmbeddedProps);
