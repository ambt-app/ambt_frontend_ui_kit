import type { HTMLAttributes, InputHTMLAttributes, ReactNode, Ref } from 'react';
import type { FindBarStatusTone, FindBarVariant } from '../../../core/FindBar';

export type { FindBarStatusTone, FindBarVariant };

export interface FindBarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role'> {
  /** Текст запроса (управляемое поле). */
  value: string;
  onValueChange: (value: string) => void;
  /** Узел `<input>` — чтобы сфокусировать поле по ⌘F и лупе. */
  inputRef?: Ref<HTMLInputElement>;
  /** Остальные атрибуты поля (`autoFocus`, `maxLength`…). Имя и значение задают пропы выше. */
  inputProps?: Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'value' | 'onChange' | 'aria-label' | 'placeholder'
  >;
  /** Имя поля и строки для скринридера: «Поиск в беседе». */
  label: string;
  placeholder?: string;
  /**
   * Состояние поиска как есть: «1 из 7», «1 из 1000+», «Нет совпадений», «Ищем…». Компонент
   * ничего не форматирует и не считает — строку собирает потребитель.
   */
  status?: ReactNode;
  /** `error` — «Нет совпадений» цветом `--err`. */
  statusTone?: FindBarStatusTone;
  /** Погасить ↑ ↓: совпадений нет, запрос короче двух знаков или идёт загрузка. */
  navDisabled?: boolean;
  /** К предыдущему совпадению: ↑ и ⇧Enter в поле. */
  onPrev?: () => void;
  /** К следующему совпадению: ↓ и Enter в поле. */
  onNext?: () => void;
  /** Закрыть: ✕ и Esc в поле. */
  onClose?: () => void;
  prevLabel?: string;
  nextLabel?: string;
  closeLabel?: string;
  /**
   * «Расширенный поиск»: подпись ссылки справа от стрелок. Без неё ссылки нет (в панели треда её
   * нет). С `advancedHref` рисуется `<a>`, иначе кнопка `onAdvanced`.
   */
  advancedLabel?: ReactNode;
  advancedHref?: string;
  onAdvanced?: () => void;
  /** `page` — под шапкой канала и ЛС, `panel` — в панели треда. По умолчанию `page`. */
  variant?: FindBarVariant;
}
