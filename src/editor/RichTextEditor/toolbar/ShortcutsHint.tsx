import { richTextClassNames } from '../../../core/RichText';
import type { RichTextLabels } from '../model/types';

/**
 * Подсказка сокращений под панелью (WK-12, `WikiPage` hasHint): «Быстрее с
 * клавиатуры: # ## ### заголовок · - список · …» и «Скрыть». Показывать ли —
 * решает потребитель (первый вход в правку); «Скрыть» он запоминает насовсем.
 * На 375 подсказки нет.
 */
export const ShortcutsHint = ({
  labels,
  onHide,
}: {
  labels: RichTextLabels;
  onHide?: () => void;
}) => {
  const items: [string, string][] = [
    ['# ## ###', labels.hintHeading],
    ['-', labels.hintList],
    ['1.', labels.hintOrdered],
    ['[]', labels.hintChecklist],
    ['```', labels.hintCode],
    ['>', labels.hintQuote],
  ];
  return (
    <div className={richTextClassNames.hint}>
      <span className={richTextClassNames.hintText}>
        {labels.hintLead}{' '}
        {items.map(([shortcut, name], index) => (
          <span key={shortcut}>
            {index > 0 ? ' · ' : null}
            <span className={richTextClassNames.hintShortcut}>{shortcut}</span> {name}
          </span>
        ))}
      </span>
      {onHide ? (
        <button type="button" className={richTextClassNames.hintHide} onClick={onHide}>
          {labels.hintHide}
        </button>
      ) : null}
    </div>
  );
};
