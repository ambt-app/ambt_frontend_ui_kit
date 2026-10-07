import { progressClassNames } from './classNames';
import type {
  ProgressCounts,
  ProgressSegmentKind,
  ProgressSegmentView,
  ProgressView,
  ProgressViewInput,
} from './model/types';

const SEGMENT_ORDER: readonly ProgressSegmentKind[] = ['done', 'inProgress', 'todo'];

const segmentClass: Record<ProgressSegmentKind, string> = {
  done: [progressClassNames.segment, progressClassNames.segmentDone].join(' '),
  inProgress: [progressClassNames.segment, progressClassNames.segmentInProgress].join(' '),
  todo: [progressClassNames.segment, progressClassNames.segmentTodo].join(' '),
};

/**
 * Счёт задач — неотрицательное число. Отрицательное, `NaN` и бесконечность из
 * сломанного ответа сервера дают ноль: иначе `flex-grow` получил бы недопустимое
 * значение, а сумма — отрицательную длину полосы.
 */
const toCount = (value: number): number => (Number.isFinite(value) && value > 0 ? value : 0);

export const resolveProgressView = ({ className, ...counts }: ProgressViewInput): ProgressView => {
  const safe: ProgressCounts = {
    done: toCount(counts.done),
    inProgress: toCount(counts.inProgress),
    todo: toCount(counts.todo),
  };
  const segments: ProgressSegmentView[] = SEGMENT_ORDER.filter((kind) => safe[kind] > 0).map(
    (kind) => ({ kind, className: segmentClass[kind], grow: safe[kind] }),
  );

  return {
    className: [progressClassNames.root, className].filter(Boolean).join(' '),
    role: 'img',
    segments,
    visible: segments.length > 0,
  };
};
