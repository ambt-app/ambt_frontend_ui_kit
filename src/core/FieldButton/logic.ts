import { fieldButtonClassNames } from './classNames';
import type { FieldButtonTone, FieldButtonView, FieldButtonViewInput } from './model/types';

const toneClass: Record<FieldButtonTone, string> = {
  normal: fieldButtonClassNames.normal,
  muted: fieldButtonClassNames.muted,
  danger: fieldButtonClassNames.danger,
  warning: fieldButtonClassNames.warning,
};

export const resolveFieldButtonView = ({
  tone = 'normal',
  mono = false,
  expanded = false,
  haspopup = 'dialog',
  readOnly = false,
  className,
}: FieldButtonViewInput): FieldButtonView => {
  // Статичная плашка ничего не раскрывает: `expanded` для неё не имеет смысла,
  // и обводка `--accT` на ней читалась бы как открытый поповер, которого нет.
  const isExpanded = !readOnly && expanded;

  return {
    className: [
      fieldButtonClassNames.root,
      toneClass[tone],
      mono ? fieldButtonClassNames.mono : '',
      isExpanded ? fieldButtonClassNames.expanded : '',
      readOnly ? fieldButtonClassNames.readOnly : '',
      className,
    ]
      .filter(Boolean)
      .join(' '),
    labelClassName: fieldButtonClassNames.label,
    rowClassName: fieldButtonClassNames.row,
    valueClassName: fieldButtonClassNames.value,
    caretClassName: fieldButtonClassNames.caret,
    isButton: !readOnly,
    showCaret: !readOnly,
    ariaExpanded: readOnly ? undefined : isExpanded,
    ariaHaspopup: readOnly ? undefined : haspopup,
  };
};
