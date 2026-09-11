import type { ComponentPropsWithRef } from 'react';
import type { InlineEditVariant } from '../../../core';

export type { InlineEditVariant };

/**
 * `ref` — обычный проп React 19: вместе с прочими атрибутами он садится на
 * корневой `div`. `onChange` и `placeholder` у компонента свои, поэтому из
 * атрибутов корня убраны.
 */
export interface InlineEditProps
  extends Omit<
    ComponentPropsWithRef<'div'>,
    'onChange' | 'children' | 'placeholder' | 'defaultValue'
  > {
  /** Черновик. Наружу уходит на каждый ввод (прототип :2680–2681). */
  value: string;
  /** Каждый ввод, откат по Esc к снимку и возврат снимка у `required`. */
  onChange: (value: string) => void;
  /**
   * Режим правки — управляемый. Правило «одно поле за раз» и закрытие поповера
   * держит потребитель (прототип :2678–2679): ему видны все поля карточки.
   */
  editing: boolean;
  /**
   * Вход в правку (щелчок, Enter или Space на кнопке покоя) и выход из неё
   * (фиксация, Esc, уход фокуса).
   */
  onEditingChange: (editing: boolean) => void;
  /** Роль: заголовок или описание. По умолчанию `title`. */
  variant?: InlineEditVariant;
  /** `textarea` вместо `input`: Enter — перенос строки, фиксация — Cmd/Ctrl+Enter. */
  multiline?: boolean;
  /** Подсказка пустого поля в правке. Без `emptyText` она же — заглушка в покое. */
  placeholder?: string;
  /**
   * Доступное имя поля в правке (`aria-label`): «Название задачи». Без него поле
   * называет только `placeholder`, а без того — никто: `editLabel` — указание
   * к кнопке покоя, а не имя поля.
   */
  fieldLabel?: string;
  /** Заглушка в покое для пустого значения, цветом `--sub` (прототип :2612). */
  emptyText?: string;
  /**
   * Строка под полем в правке — «⌘↵ сохранить · Esc отменить» (прототип :1103).
   * Текст задаёт потребитель: глиф ⌘ верен только на macOS.
   */
  hint?: string;
  /** Пустое после trim значение при фиксации откатывается к снимку (прототип :2682). */
  required?: boolean;
  /**
   * Подсказка кнопки покоя: `title` для мыши и описание для скринридера
   * (прототип :1099, :1106). Имя кнопки — видимый текст, а не эта подпись.
   */
  editLabel?: string;
  /** Только чтение (архив): просто текст той же геометрии, без кнопки и правки. */
  readOnly?: boolean;
}
