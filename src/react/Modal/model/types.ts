import type { DialogHTMLAttributes, ReactNode } from 'react';
import type { ModalSize } from '../../../core/Modal';

export type { ModalSize };

export interface ModalProps extends Omit<DialogHTMLAttributes<HTMLDialogElement>, 'onClose'> {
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
  /** Подвал с кнопками. Нет узла — нет и подвала, как у слота `actions` во Vue. */
  actions?: ReactNode;
  /** Глиф крестика; по умолчанию — знак, как в кнопке «Закрыть ✕» шторки. */
  closeIcon?: ReactNode;
  onClose: () => void;
}
