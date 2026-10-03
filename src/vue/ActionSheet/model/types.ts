import type { ActionSheetItemTone } from '../../../core/ActionSheet';

export type { ActionSheetItemTone };

export interface ActionSheetProps {
  /** Ключ и название задачи над пунктами. Слот `#title` перекрывает prop. */
  title?: string;
}

export interface ActionSheetItemProps {
  /**
   * Как у Button: тип нативной кнопки объявлен пропом, иначе статический
   * `type="button"` в шаблоне молча съедал бы переданный через attrs `submit`,
   * а React-адаптер его пропускает — API разъехался бы.
   */
  type?: 'button' | 'submit' | 'reset';
  /** Тон подписи (зеркало оси Tone макета без значения Disabled). По умолчанию `normal`. */
  tone?: ActionSheetItemTone;
  /**
   * В макете «Disabled» — третье значение оси Tone, но выключенность ортогональна
   * тону: красный пункт тоже бывает выключен. Поэтому здесь отдельный булев проп,
   * как в Button, — заодно на `<button>` уезжает нативный `disabled`.
   */
  disabled?: boolean;
  /**
   * Выключенный пункт остаётся в фокусе: `aria-disabled="true"` вместо нативного
   * `disabled`, щелчок и Enter/пробел гасятся — `@click` не зовётся. Как у
   * `PopupItem`; `MenuItem` ставит его сам.
   */
  focusableWhenDisabled?: boolean;
  /**
   * Подсказка второй строкой под подписью — как у `PopupItem`: описание пункта
   * (`aria-describedby`), с переносом; пункт с ней растёт от высоты 56. Слот
   * `#hint` перекрывает проп.
   */
  hint?: string;
}
