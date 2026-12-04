import type { HTMLAttributes, ReactNode } from 'react';
import type { SheetPresentation } from '../../../core';

/** Задача-строка списка: ключ, название, адрес, колонка, пометка «Готово». */
export interface TaskChoiceListItem {
  /** Ключ: «DEV-48». Он же значение выбора. */
  taskKey: string;
  /** Название — подпись кольца, в одну строку с многоточием. */
  title: string;
  /** Адрес задачи: ключ — ссылка на него в новой вкладке (ADR-081, р. 4). */
  href: string;
  /** Имя колонки: «К выполнению». В окне — справа от названия, на листе не рисуется. */
  column?: string;
  /** Задача в колонке категории done — пометка `doneLabel`. */
  done?: boolean;
}

/**
 * Список задач с выбором одной (ADR-081, р. 4 и 6; NF-20). Остальные атрибуты
 * ложатся на корневой `<section>`; его имя — всегда `label`.
 */
export interface TaskChoiceListProps
  extends Omit<
    HTMLAttributes<HTMLElement>,
    'title' | 'onChange' | 'children' | 'aria-labelledby' | 'aria-label'
  > {
  /** Подпись блока: «Похожие задачи». Она же имя секции и группы колец. */
  label: string;
  /** Подсказка рядом с подписью, пока список не пуст: «выберите, чтобы связать новую как дубль». */
  hint?: ReactNode;
  /** Выдача. Рисуются первые 5 (на листе — 3); выбранная за пределом встаёт последней. */
  items: readonly TaskChoiceListItem[];
  /** Ключ выбранной задачи; `null` или пропуск — ничего не выбрано. */
  value?: string | null;
  /**
   * Выбор строки — её ключ; повторное нажатие на выбранную (мышью по кольцу или
   * подписи, Пробелом) снимает выбор — `null`.
   */
  onValueChange?: (taskKey: string | null) => void;
  /** Текст пустой выдачи, блок при ней держит высоту: «Похожих нет». */
  emptyText?: ReactNode;
  /** Пометка задач колонок done: «Готово». */
  doneLabel?: string;
  /** Имя ключа-ссылки: «Открыть DEV-48 в новой вкладке». */
  openLabel?: (taskKey: string) => string;
  /**
   * Вид: `auto` — по ширине окна (лист снизу до 768, как у модалки кита);
   * `panel` / `sheet` — задан потребителем.
   */
  presentation?: SheetPresentation;
}
