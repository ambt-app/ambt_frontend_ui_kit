import type { DialogHTMLAttributes, ReactNode } from 'react';
import type { ModalSize } from '../../../core/Modal';

export type { ModalSize };

/**
 * Хендлеры уровня диалога компонент держит сам: `onClick` и `onMouseDown` вместе
 * решают, был ли щелчок по затемнению, а `onCancel` переводит Esc в просьбу
 * закрыть. Раскладка `{...rest}` идёт до них, поэтому переданные потребителем
 * одноимённые пропы молча терялись бы — вместо этого их нет в типе вовсе.
 */
export interface ModalProps
  extends Omit<
    DialogHTMLAttributes<HTMLDialogElement>,
    'onClose' | 'onClick' | 'onMouseDown' | 'onCancel'
  > {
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
  /**
   * Подписи ручки листа. У них, в отличие от `closeLabel`, есть умолчания:
   * ручка появилась в ките позже, и требовать её подписи значило бы сломать
   * сборку всем нынешним потребителям на минорной версии. Потребитель со своим
   * словарём подписи перебивает.
   */
  expandLabel?: string;
  collapseLabel?: string;
  /** Подвал с кнопками. Нет узла — нет и подвала, как у слота `actions` во Vue. */
  actions?: ReactNode;
  /** Глиф крестика; по умолчанию — знак, как в кнопке «Закрыть ✕» шторки. */
  closeIcon?: ReactNode;
  onClose: () => void;
}
