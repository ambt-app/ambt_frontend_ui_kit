import type { ActionSheetItemTone } from '../../../core/ActionSheet';

export type { ActionSheetItemTone };

export interface ActionSheetProps {
  /** Ключ и название задачи над пунктами. Слот `#title` перекрывает prop. */
  title?: string;
}

export interface ActionSheetItemProps {
  /** Тон подписи (зеркало Figma Tone без значения Disabled). По умолчанию `normal`. */
  tone?: ActionSheetItemTone;
  /**
   * В Figma «Disabled» — третье значение оси Tone, но выключенность ортогональна
   * тону: красный пункт тоже бывает выключен. Поэтому здесь отдельный булев проп,
   * как в Button, — заодно на `<button>` уезжает нативный `disabled`.
   */
  disabled?: boolean;
}
