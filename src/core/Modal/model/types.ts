/**
 * Ширина панели на десктопе. Ось из прототипа: `--mdFull` со значением 440 —
 * это `default`; узкий и широкий варианты добавлены под подтверждение и формы
 * с таблицами соответственно.
 */
export type ModalSize = 'narrow' | 'default' | 'wide';

/** Всё, что нужно ядру для расчёта вида модалки, без типов конкретного фреймворка. */
export interface ModalViewInput {
  size?: ModalSize;
  /** Подвал с кнопками необязателен: у подтверждения он есть, у формы просмотра — нет. */
  hasActions?: boolean;
  /**
   * Левая группа подвала — ссылка-действие у левого края («Закрыть без
   * сохранения», прототип :1189). Одна она тоже рисует подвал.
   */
  hasActionsStart?: boolean;
  /** Лист уезжает вниз: пока идёт выход, гаснет и затемнение. */
  closing?: boolean;
  /**
   * Лист раскрыт до потолка. На десктопе признак ни на что не влияет: высоту
   * раскрытого листа задаёт мобильная ветка медиазапроса.
   */
  expanded?: boolean;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface ModalView {
  className: string;
  panelClassName: string;
  grabberClassName: string;
  handleClassName: string;
  scrollClassName: string;
  headerClassName: string;
  titleClassName: string;
  subtitleClassName: string;
  closeClassName: string;
  bodyClassName: string;
  actionsClassName: string;
  actionsStartClassName: string;
  /** Распорка между левой группой и кнопками — пустой `<span style="flex:1">` прототипа. */
  actionsSpacerClassName: string;
  /** Подвал есть: передана хотя бы одна из групп. */
  showActions: boolean;
  /** Левая группа и распорка за ней. Без неё подвал — прежний ряд кнопок справа. */
  showActionsStart: boolean;
}
