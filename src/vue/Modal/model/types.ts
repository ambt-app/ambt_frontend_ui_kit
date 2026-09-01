import type { ModalSize } from '../../../core/Modal';

export type { ModalSize };

export interface ModalProps {
  /** Намерение потребителя. Состояние платформы синхронизируется с ним в ядре. */
  open: boolean;
  /** Заголовок панели; он же подпись диалога для скринридера. */
  title: string;
  /**
   * `aria-label` крестика. Проп, а не словарь: кит без i18n — так же устроен
   * `closeLabel` у модалки профиля, откуда компонент и переезжает.
   */
  closeLabel: string;
  /** Ширина панели на десктопе; на мобиле лист снизу всегда во всю ширину. */
  size?: ModalSize;
}
