import { personCardClassNames } from './classNames';
import type { PersonCardView, PersonCardViewInput } from './model/types';

/**
 * Карточка человека в шторке хоста (K-40, NF-16; EntityDrawer `kind="person"`):
 * аватар 76, имя, должность, сведения плашкой (почта, роль, отдел, дата
 * вступления) и блоки продуктов — слоты трекера и вики. Данные приносит хост
 * (`GET /api/organization/members/{id}/card`); загрузка, «Нет доступа» и сбой
 * — общий вид состояния шторки (K-43).
 */
export const resolvePersonCardView = ({
  status = 'ready',
  facts,
  hasBlocks,
  className,
}: PersonCardViewInput): PersonCardView => {
  const former = status === 'former';
  const stateKind =
    status === 'loading' || status === 'noAccess' || status === 'error' ? status : null;

  return {
    rootClassName: [personCardClassNames.root, className].filter(Boolean).join(' '),
    showCard: stateKind === null,
    stateKind,
    former,
    facts: status === 'ready' ? facts.filter((fact) => Boolean(fact.value?.trim())) : [],
    showBlocks: status === 'ready' && hasBlocks,
  };
};
