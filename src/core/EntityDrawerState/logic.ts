import { entityDrawerStateClassNames } from './classNames';
import type {
  EntityDrawerStateKind,
  EntityDrawerStateView,
  EntityDrawerStateViewInput,
} from './model/types';

const ICONS: Record<EntityDrawerStateKind, EntityDrawerStateView['icon']> = {
  loading: null,
  noAccess: 'lock',
  deleted: 'deleted',
  trashed: 'trash',
  error: null,
  empty: null,
};

/** Заголовки по умолчанию: кит без словаря, продукт передаёт свои. */
export const ENTITY_DRAWER_STATE_TITLES: Readonly<Record<EntityDrawerStateKind, string>> = {
  loading: 'Loading',
  noAccess: 'No access',
  deleted: 'Deleted',
  trashed: 'In trash',
  error: "Couldn't load",
  empty: 'Empty',
};

/**
 * Общий вид состояний шторки сущности (K-43): одна панель в теле шторки для
 * всех сущностей — иконка 24, заголовок 14/600, строка 13 --sub без кода
 * ответа, одно действие. Шапка — только «Закрыть ✕»: панель шторки `flush`.
 * Загрузка — скелет шапки и трёх строк.
 */
export const resolveEntityDrawerStateView = ({
  state,
  hasRetry,
  framed = true,
  className,
}: EntityDrawerStateViewInput): EntityDrawerStateView => {
  const showRetry = state === 'error' && hasRetry;

  return {
    rootClassName: [
      entityDrawerStateClassNames.root,
      framed ? null : entityDrawerStateClassNames.inline,
      className,
    ]
      .filter(Boolean)
      .join(' '),
    icon: ICONS[state],
    showSkeleton: state === 'loading',
    showRetry,
    role: showRetry ? 'alert' : 'status',
  };
};
