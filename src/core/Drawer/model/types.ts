/** Всё, что нужно ядру для расчёта вида шторки, без типов конкретного фреймворка. */
export interface DrawerViewInput {
  /** Панель уезжает вправо: пока идёт выход, гаснет и затемнение. */
  closing?: boolean;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface DrawerView {
  /** Слой с затемнением. */
  className: string;
  panelClassName: string;
  headerClassName: string;
  infoClassName: string;
  titleClassName: string;
  subtitleClassName: string;
  closeClassName: string;
  /** Прокручиваемое содержимое: прокрутка на нём, а не на слое. */
  bodyClassName: string;
}
