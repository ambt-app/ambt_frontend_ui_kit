import { checklistProgressClassNames } from './classNames';
import type { ChecklistProgressView, ChecklistProgressViewInput } from './model/types';

/**
 * Прогресс чек-листа описания задачи (K-56; ADR-078, решение 8): только пункты
 * описания (`checklist_done` / `checklist_total`). Без пунктов — ничего; все
 * отмечены — тон «готово»: значок и полоса --ok, число --ink 500, — отличается
 * и цветом, и светлотой. Нецелое и отрицательное приводится к целому в 0…total.
 */
export const resolveChecklistProgressView = ({
  done,
  total,
  variant = 'badge',
  className,
}: ChecklistProgressViewInput): ChecklistProgressView => {
  const all = Number.isFinite(total) ? Math.max(0, Math.floor(total)) : 0;
  const checked = Number.isFinite(done) ? Math.min(all, Math.max(0, Math.floor(done))) : 0;
  const complete = all > 0 && checked === all;
  return {
    visible: all > 0,
    complete,
    done: checked,
    total: all,
    percent: all > 0 ? Math.round((checked / all) * 100) : 0,
    className: [
      checklistProgressClassNames.root,
      variant === 'bar' && checklistProgressClassNames.bar,
      complete && checklistProgressClassNames.complete,
      className,
    ]
      .filter(Boolean)
      .join(' '),
  };
};
