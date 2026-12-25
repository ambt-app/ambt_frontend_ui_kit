import type { HTMLAttributes } from 'react';
import type {
  CommentReactionCode,
  CommentReactionSummary,
  CommentReactionsLabels,
  SheetPresentation,
} from '../../../core';

export type { CommentReactionCode, CommentReactionSummary, CommentReactionsLabels };

/**
 * Вид «Добавить реакцию», когда реакций нет (AMBT-700): `bare` — значок без рамки в
 * строке действий комментария (трекер, вики), `button` — квадрат с рамкой, как
 * соседние кнопки действий сообщения чата (CH-6.4.1).
 */
export type CommentReactionsAddAppearance = 'bare' | 'button';

/**
 * Откуда просят имена: `tooltip` — наведение и фокус с клавиатуры на чип (подсказка
 * «кто»: два имени и «и ещё N»), `sheet` — лист снизу на узкой ширине (все имена).
 */
export type CommentReactionPeopleSource = 'tooltip' | 'sheet';

/** Подписи потребителя поверх английских; подписи кодов — по одной. */
export type CommentReactionsLabelsInput = Partial<Omit<CommentReactionsLabels, 'reactions'>> & {
  reactions?: Partial<Record<CommentReactionCode, string>>;
};

/**
 * Атрибуты (`id`, `data-*`, `className`) ложатся на корень: ряд чипов или, когда
 * реакций нет, кнопку «Добавить реакцию». Роль и подпись компонент ставит сам.
 */
export interface CommentReactionsProps
  extends Omit<HTMLAttributes<HTMLElement>, 'role' | 'aria-label' | 'onToggle' | 'children'> {
  /**
   * Сводка реакций комментария в порядке сервера (по времени первой реакции
   * эмодзи). Незнакомый код и число 0 не рисуются.
   */
  reactions: readonly CommentReactionSummary[];
  /**
   * Поставить (`reacted: true`) или снять свою реакцию — щелчок по чипу или по
   * клетке меню. Оптимистичный показ и откат — у потребителя. Нет обработчика —
   * только чтение (задача в архиве, NF-21.14): чипы неактивны (`aria-disabled`),
   * кнопки «Добавить реакцию» нет.
   */
  onToggle?: (code: CommentReactionCode, reacted: boolean) => void;
  /**
   * Имена «кто» по требованию (AMBT-497, ADR-101, решение 6): чат отдаёт в выдаче
   * несколько идентификаторов, а полный список — отдельным запросом. Кит зовёт, когда
   * чипу не хватает имён (`people` короче `min(count, 20)`) и запрос не идёт
   * (`peopleLoading`): при наведении мыши и фокусе с клавиатуры на чип (касание не в
   * счёт) — `source: 'tooltip'`; при открытии листа и пока он открыт, если появился
   * неполный чип или у чипа сменилось число, — `source: 'sheet'`. Подсказке хватает
   * двух имён, листу нужны все: потребитель, у которого первые имена уже есть, на
   * `tooltip` может не грузить. Он ставит `peopleLoading: true`, грузит и кладёт имена
   * в `people` сводки; сам кит ничего не кеширует. Без обработчика поведение прежнее —
   * имена берутся из `people` как есть (трекер).
   */
  onPeopleRequest?: (code: CommentReactionCode, source: CommentReactionPeopleSource) => void;
  /**
   * Лист с «кто» открылся (`true`) или закрылся (`false`): меню на узкой ширине и лист
   * чипа только чтения (`whoOnTap`). Сообщает о любом закрытии — выборе, Escape, нажатии
   * мимо, переходе за 768 (поворот, окно), размонтировании. Потребителю с подгрузкой
   * имён это `open` для запроса и сброса. Без обработчика ничего не меняется (трекер).
   */
  onSheetOpenChange?: (open: boolean) => void;
  /**
   * Только чтение (нет `onToggle`; «Читает», архив беседы — CH-6.6.2): на узкой
   * ширине нажатие на чип открывает лист «кто» без сетки, а чип получает
   * `aria-haspopup="dialog"` вместо `aria-disabled`. Вне листа и без этого флага
   * чипы неактивны, как в архиве задачи трекера (NF-21.14). С `onToggle` флаг не
   * действует: чип ставит или снимает свою реакцию, «кто» — под сеткой меню.
   */
  whoOnTap?: boolean;
  /**
   * Вид кнопки «Добавить реакцию», когда реакций нет (AMBT-700). `bare` — значок без
   * рамки в строке действий комментария. `button` — `Button` кита `secondary`,
   * `small`, только значок, квадрат 28 в линию с кнопками треда и «⋯»; ария та же
   * (подпись, `aria-haspopup="menu"`, `aria-expanded`), меню открывается панелью под
   * кнопкой, на узкой ширине — листом. Когда реакции есть, кнопка в конце ряда
   * чипов одна и та же при любом виде.
   *
   * По умолчанию: `bare`.
   */
  addAppearance?: CommentReactionsAddAppearance;
  /** Подписи: кит без i18n, умолчания английские (ADR-083, решение 9). */
  labels?: CommentReactionsLabelsInput;
  /**
   * Меню — панель у кнопки или лист снизу (ADR-058): `auto` (по умолчанию) — лист
   * уже 768; `panel` / `sheet` — задано потребителем.
   */
  presentation?: SheetPresentation;
}
