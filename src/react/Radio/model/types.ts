import type { InputHTMLAttributes, ReactNode } from 'react';

export interface RadioProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'type' | 'checked' | 'defaultChecked' | 'onChange' | 'children' | 'className'
  > {
  /** Подпись справа от кольца — чилдрены, как текст у native label. */
  children?: ReactNode;
  /**
   * Только controlled, как у Vue-адаптера: группу с общим `name` собирает
   * родитель. Неконтролируемый вариант поверх React невозможен — браузер
   * снимает соседа без change-события, его локальный стейт застревает в
   * `true`, и React откатывает выбор пользователя, восстанавливая DOM
   * группы по props (`restoreControlledState`).
   *
   * Обязателен: с дефолтом `false` пропуск пропа собирался бы молча — и
   * отдавал вечно мёртвый контрол вместо ошибки компиляции при миграции.
   */
  checked: boolean;
  /** Колбэк при выборе (радио назад не выключается). */
  onCheckedChange?: (checked: boolean) => void;
  /** Класс корневого label; остальные атрибуты уходят на скрытый input. */
  className?: string;
}
