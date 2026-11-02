import { personCardClassNames } from './classNames';
import type { PersonCardView, PersonCardViewInput } from './model/types';

/**
 * Карточка человека в шторке хоста (ADR-074, решение 9): аватар, имя,
 * должность, почта, отдел, роль, дата вступления и слоты блоков продуктов
 * («Задачи»). Данные приносит хост (`GET /api/organization/members/{id}/card`);
 * бывший участник и сбой — общий вид состояния шторки, без данных и сырого id.
 */
export const resolvePersonCardView = ({
  status = 'ready',
  facts,
  hasBlocks,
  className,
}: PersonCardViewInput): PersonCardView => {
  const showCard = status === 'ready' || status === 'loading';

  return {
    rootClassName: [personCardClassNames.root, className].filter(Boolean).join(' '),
    showCard,
    loading: status === 'loading',
    stateKind: status === 'former' || status === 'error' ? status : null,
    facts: status === 'ready' ? facts.filter((fact) => Boolean(fact.value?.trim())) : [],
    showBlocks: status === 'ready' && hasBlocks,
  };
};
