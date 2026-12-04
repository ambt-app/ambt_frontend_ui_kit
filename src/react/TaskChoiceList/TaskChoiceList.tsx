import { type FC, useId } from 'react';
import {
  taskChoiceListClassNames as c,
  resolveTaskChoiceListRows,
  resolveTaskChoiceListView,
  resolveTaskChoiceRowView,
} from '../../core';
import { Radio } from '../Radio';
import { useSheetPresentation } from '../shared/useSheetPresentation';
import type { TaskChoiceListProps } from './model/types';

const defaultOpenLabel = (taskKey: string): string => `Open ${taskKey} in a new tab`;

/**
 * Список задач с выбором одной (ADR-081, р. 4 и 6; NF-20): блок «Похожие
 * задачи» окна создания. Логика — в ядре (`core/TaskChoiceList`), здесь — разметка.
 *
 * Строка — кольцо `Radio` кита, ключ-ссылка в новую вкладку (окно с набранным
 * не закрывается), название — подпись кольца, колонка и «Готово». Ссылка стоит
 * вне `<label>`: щелчок по ключу открывает задачу, а не выбирает строку. Имя
 * кольца — ключ, название, колонка и пометка (`aria-labelledby`), без текста
 * ссылки «Открыть…». Повторное нажатие на выбранную строку снимает выбор
 * (`onValueChange(null)`): «Связать как дубль» уходит без отдельной кнопки.
 */
export const TaskChoiceList: FC<TaskChoiceListProps> = ({
  label,
  hint,
  items,
  value = null,
  onValueChange,
  emptyText = 'No similar tasks',
  doneLabel = 'Done',
  openLabel = defaultOpenLabel,
  presentation = 'auto',
  className,
  ...rest
}) => {
  const baseId = useId();
  const resolved = useSheetPresentation(presentation);
  const view = resolveTaskChoiceListView({ presentation: resolved, className });
  const rows = resolveTaskChoiceListRows(items, view.maxRows, value);
  const labelId = `${baseId}-label`;

  return (
    <section {...rest} className={view.className} aria-labelledby={labelId}>
      <div className={c.head}>
        <span id={labelId} className={c.label}>
          {label}
        </span>
        {hint != null ? (
          <span
            className={rows.length > 0 ? c.hint : `${c.hint} ${c.hintHidden}`}
            aria-hidden={rows.length > 0 ? undefined : true}
          >
            {hint}
          </span>
        ) : null}
      </div>
      <div className={c.body}>
        {rows.length === 0 ? (
          // Без role="status": живая область, вставленная сразу с текстом, обычно
          // не озвучивается, а постоянная зачитывала бы каждую новую выдачу.
          <span className={c.empty}>{emptyText}</span>
        ) : (
          <div role="radiogroup" aria-labelledby={labelId} className={c.list}>
            {rows.map((item, index) => {
              const checked = item.taskKey === value;
              const id = `${baseId}-${index}`;
              const showColumn = view.showColumn && Boolean(item.column);
              const nameIds = [
                `${id}-key`,
                `${id}-title`,
                showColumn ? `${id}-column` : null,
                item.done ? `${id}-done` : null,
              ]
                .filter(Boolean)
                .join(' ');

              return (
                <div key={item.taskKey} className={resolveTaskChoiceRowView({ checked }).className}>
                  <Radio
                    id={id}
                    name={`${baseId}-choice`}
                    value={item.taskKey}
                    checked={checked}
                    aria-labelledby={nameIds}
                    onCheckedChange={() => onValueChange?.(item.taskKey)}
                    // Повторное нажатие на выбранное кольцо снимает выбор. Мышью и по
                    // подписи — click (change браузер не шлёт). «Выбрано» берётся из
                    // пропсов: к моменту click браузер уже отметил и только что
                    // выбранное кольцо.
                    onClick={() => {
                      if (checked) {
                        onValueChange?.(null);
                      }
                    }}
                    // Пробел — целиком на keydown: на выбранном радио браузер не шлёт
                    // ни click, ни change, а автоповтор при удержании заново взводит
                    // click на keyup и вернул бы снятый выбор. Поэтому
                    // preventDefault — на каждом keydown Пробела, включая повтор;
                    // значение меняется только на первом: выбранная снимается,
                    // невыбранная выбирается. Стрелки — как у радиогруппы.
                    onKeyDown={(event) => {
                      if (event.key !== ' ') {
                        return;
                      }
                      event.preventDefault();
                      if (!event.repeat) {
                        onValueChange?.(checked ? null : item.taskKey);
                      }
                    }}
                    className={c.radio}
                  />
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={openLabel(item.taskKey)}
                    className={c.key}
                  >
                    <span id={`${id}-key`}>{item.taskKey}</span>
                  </a>
                  <label id={`${id}-title`} htmlFor={id} className={c.title}>
                    {item.title}
                  </label>
                  {view.showColumn ? (
                    <label id={`${id}-column`} htmlFor={id} className={c.column}>
                      {showColumn ? item.column : null}
                    </label>
                  ) : null}
                  {item.done ? (
                    <label id={`${id}-done`} htmlFor={id} className={c.done}>
                      {doneLabel}
                    </label>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
