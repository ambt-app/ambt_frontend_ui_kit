import { entityDrawerStateClassNames } from './classNames';
import type {
  EntityDrawerStateKind,
  EntityDrawerStateView,
  EntityDrawerStateViewInput,
} from './model/types';

const ICONS: Record<EntityDrawerStateKind, EntityDrawerStateView['icon']> = {
  loading: null,
  noAccess: 'lock',
  deleted: 'trash',
  error: 'warning',
  former: 'user',
};

/** Подписи по умолчанию: кит без словаря, продукт передаёт свои. */
export const ENTITY_DRAWER_STATE_TITLES: Readonly<Record<EntityDrawerStateKind, string>> = {
  loading: 'Loading',
  noAccess: 'No access',
  deleted: 'Deleted',
  error: "Couldn't load",
  former: 'Former member',
};

/**
 * Общий вид состояний шторки сущности (ADR-074, решение 3, п. 8): хост рисует
 * его до загрузки содержимого и вместо него, экспозы и карточка человека — для
 * своих состояний. Панель шторки `flush`, поэтому «Закрыть ✕» рисует само
 * состояние.
 */
export const resolveEntityDrawerStateView = ({
  state,
  hasClose,
  hasRetry,
  className,
}: EntityDrawerStateViewInput): EntityDrawerStateView => ({
  rootClassName: [entityDrawerStateClassNames.root, className].filter(Boolean).join(' '),
  topClassName: entityDrawerStateClassNames.top,
  closeClassName: entityDrawerStateClassNames.close,
  bodyClassName: entityDrawerStateClassNames.body,
  iconClassName: entityDrawerStateClassNames.icon,
  titleClassName: entityDrawerStateClassNames.title,
  textClassName: entityDrawerStateClassNames.text,
  actionsClassName: entityDrawerStateClassNames.actions,
  icon: ICONS[state],
  showSpinner: state === 'loading',
  showClose: hasClose,
  showRetry: state === 'error' && hasRetry,
});
