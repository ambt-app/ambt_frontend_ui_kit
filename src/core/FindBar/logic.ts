import { findBarClassNames } from './classNames';
import type { FindBarView, FindBarViewInput, FindKeyAction, FindKeyEvent } from './model/types';

export const resolveFindBarView = ({
  variant = 'page',
  statusTone = 'default',
  className,
}: FindBarViewInput): FindBarView => ({
  rootClassName: [
    findBarClassNames.root,
    variant === 'panel' ? findBarClassNames.panel : null,
    className,
  ]
    .filter(Boolean)
    .join(' '),
  fieldClassName: findBarClassNames.field,
  statusClassName: [
    findBarClassNames.status,
    statusTone === 'error' ? findBarClassNames.statusError : null,
  ]
    .filter(Boolean)
    .join(' '),
  prevClassName: `${findBarClassNames.nav} ${findBarClassNames.prev}`,
  nextClassName: `${findBarClassNames.nav} ${findBarClassNames.next}`,
  advancedClassName: findBarClassNames.advanced,
  closeClassName: findBarClassNames.close,
});

/**
 * Клавиши поля строки быстрого поиска (CH-13): Enter — следующее совпадение, ⇧Enter —
 * предыдущее, Esc — закрыть. Enter во время набора через IME и сочетания с ⌘/Ctrl/Alt — не
 * наши: `null`.
 */
export const resolveFindKey = (event: FindKeyEvent): FindKeyAction | null => {
  if (event.isComposing || event.metaKey || event.ctrlKey || event.altKey) {
    return null;
  }
  if (event.key === 'Enter') {
    return event.shiftKey ? 'prev' : 'next';
  }
  if (event.key === 'Escape') {
    return 'close';
  }
  return null;
};

/**
 * ⌘F и Ctrl+F открывают быстрый поиск вместо поиска браузера. Принимаются оба на любой системе:
 * платформу ядро не определяет. На macOS Ctrl+F в текстовом поле — «курсор вправо» (emacs), так что
 * потребителю, которому это важно, стоит не перехватывать Ctrl+F там, где фокус в поле ввода.
 * Раскладка не важна: сверяется физическая клавиша `KeyF`, а при её отсутствии — буква «f».
 * Чат вешает проверку на `keydown` в пределах своей области (когда фокус в чате), а не на документ.
 */
export const isFindShortcut = (event: FindKeyEvent): boolean => {
  if (event.isComposing || event.altKey || event.shiftKey) {
    return false;
  }
  if (!(event.metaKey || event.ctrlKey)) {
    return false;
  }
  return event.code === 'KeyF' || (event.code === undefined && event.key.toLowerCase() === 'f');
};
