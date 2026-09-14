import { cardClassNames } from './classNames';
import type { CardActionsView, CardActionsViewInput, CardView, CardViewInput } from './model/types';

export const resolveCardView = ({
  hasTitle = false,
  hasActions = false,
  hasContent = false,
  interactive = false,
  compact = false,
  actionsOnHover = false,
  actionsActive = false,
  titleAs,
  className,
}: CardViewInput): CardView => ({
  className: [
    cardClassNames.root,
    interactive ? cardClassNames.interactive : null,
    compact ? cardClassNames.compact : null,
    // Занятые действия прятать нечем: модификатор снимается целиком, и у
    // состояния «меню открыто» нет своего правила в стилях. Так же в прототипе:
    // `menuOp: on ? '1' : 'var(--mo,1)'` — пока меню открыто, переменная
    // наведения не читается вовсе (:2520, :2532).
    actionsOnHover && !actionsActive ? cardClassNames.actionsOnHover : null,
    className,
  ]
    .filter(Boolean)
    .join(' '),
  showHeader: hasTitle || hasActions,
  showTitle: hasTitle,
  showActions: hasActions,
  showContent: hasContent,
  titleTag: titleAs ?? 'p',
});

/**
 * Обёртка действий в содержимом носит тот же класс, что слот шапки: ось
 * `actionsOnHover` отвечает за «действия этой карточки», где бы они ни стояли,
 * и второе имя дало бы второй набор правил под одну роль.
 */
export const resolveCardActionsView = ({ className }: CardActionsViewInput): CardActionsView => ({
  className: [cardClassNames.actions, className].filter(Boolean).join(' '),
});
