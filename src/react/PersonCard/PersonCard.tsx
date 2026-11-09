import {
  TypeBugIcon,
  TypeEpicIcon,
  TypeStoryIcon,
  TypeSubtaskIcon,
  TypeTaskIcon,
} from '@ambt-app/icons/react';
import { type FC, useId } from 'react';
import {
  personCardClassNames as cls,
  hasContent,
  resolvePersonCardView,
  type TaskChipType,
} from '../../core';
import { Avatar } from '../Avatar';
import { EntityDrawerState } from '../EntityDrawerState';
import type {
  PersonCardMoreProps,
  PersonCardProps,
  PersonCardSectionProps,
  PersonCardTaskProps,
} from './model/types';

const TYPE_ICONS: Record<TaskChipType, typeof TypeTaskIcon> = {
  epic: TypeEpicIcon,
  story: TypeStoryIcon,
  task: TypeTaskIcon,
  bug: TypeBugIcon,
  subtask: TypeSubtaskIcon,
};

/** Цвет иконки типа — как у K-18 и чипа задачи. */
const TYPE_CLASS: Partial<Record<TaskChipType, string>> = {
  story: cls.rowTypeStory,
  bug: cls.rowTypeBug,
  epic: cls.rowTypeEpic,
};

/**
 * Карточка человека в шторке хоста (K-40, NF-16; EntityDrawer `kind="person"`).
 * Ставится в `Drawer flush width="narrow"`; на ≤ 767 шторка — экран целиком.
 * Логика — в ядре (`core/PersonCard`).
 *
 * Корень — `article` с именем по заголовку. Загрузка, «Нет доступа» и сбой —
 * общий вид состояния шторки (`EntityDrawerState`); бывший участник —
 * заглушка 76 и подпись, без данных и сырого id.
 */
export const PersonCard: FC<PersonCardProps> = ({
  status = 'ready',
  name,
  initials,
  avatarSrc,
  position,
  email,
  memberRole,
  department,
  joined,
  emailLabel = 'Email',
  roleLabel = 'Role',
  departmentLabel = 'Department',
  joinedLabel = 'Member since',
  formerLabel = 'Former member',
  onClose,
  closeLabel = 'Close',
  onRetry,
  retryLabel,
  stateTitle,
  stateDescription,
  loadingLabel = 'Loading',
  className,
  children,
  ...rest
}) => {
  const nameId = useId();
  const view = resolvePersonCardView({
    status,
    facts: [
      { key: 'email', value: email },
      { key: 'role', value: memberRole },
      { key: 'department', value: department },
      { key: 'joined', value: joined },
    ],
    hasBlocks: hasContent(children),
    className,
  });

  if (!view.showCard) {
    return (
      // Атрибуты потребителя (`id`, `ref`, `data-*`) — и на корне состояния:
      // иначе они пропадали бы ровно при смене состояния.
      <EntityDrawerState
        {...rest}
        state={view.stateKind ?? 'error'}
        shape="person"
        title={view.stateKind === 'loading' ? loadingLabel : stateTitle}
        description={stateDescription}
        onClose={onClose}
        closeLabel={closeLabel}
        onRetry={onRetry}
        retryLabel={retryLabel}
        className={className}
      />
    );
  }

  const labels = {
    email: emailLabel,
    role: roleLabel,
    department: departmentLabel,
    joined: joinedLabel,
  };

  return (
    <article {...rest} className={view.rootClassName} aria-labelledby={nameId}>
      <div className={cls.head}>
        <div className={cls.identity}>
          <Avatar
            size={76}
            tone={view.former ? 'former' : 'primary'}
            src={view.former ? undefined : avatarSrc}
            aria-hidden="true"
          >
            {view.former ? null : initials}
          </Avatar>
          <div className={cls.names}>
            <h2 id={nameId} className={cls.name}>
              {view.former ? formerLabel : name}
            </h2>
            {!view.former && position ? <p className={cls.position}>{position}</p> : null}
          </div>
        </div>
        {onClose ? (
          <button type="button" className={cls.close} onClick={onClose}>
            {closeLabel} <span aria-hidden="true">✕</span>
          </button>
        ) : null}
      </div>
      {view.facts.length > 0 || view.showBlocks ? (
        <div className={cls.body}>
          {view.facts.length > 0 ? (
            <dl className={cls.facts}>
              {view.facts.map((fact) => (
                <div key={fact.key} className={cls.fact}>
                  <dt className={cls.factLabel}>{labels[fact.key]}</dt>
                  <dd className={cls.factValue}>
                    {fact.key === 'email' ? (
                      <a className={cls.email} href={`mailto:${fact.value}`}>
                        {fact.value}
                      </a>
                    ) : (
                      fact.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
          {view.showBlocks ? children : null}
        </div>
      ) : null}
    </article>
  );
};

/** Блок продукта в карточке человека: подпись, строки, «пусто» (NF-16.1…16.4). */
export const PersonCardSection: FC<PersonCardSectionProps> = ({
  title,
  emptyText,
  loading = false,
  className,
  children,
  ...rest
}) => {
  const titleId = useId();
  const empty = !hasContent(children);

  return (
    <section
      {...rest}
      className={[cls.section, className].filter(Boolean).join(' ')}
      aria-labelledby={titleId}
      aria-busy={loading || undefined}
    >
      <h3 id={titleId} className={cls.sectionTitle}>
        {title}
      </h3>
      {loading ? (
        <div className={cls.sectionSkeleton} aria-hidden="true">
          <span className={cls.sectionBar} />
          <span className={cls.sectionBar} />
          <span className={cls.sectionBar} />
        </div>
      ) : empty && emptyText ? (
        <p className={cls.sectionEmpty}>{emptyText}</p>
      ) : (
        children
      )}
    </section>
  );
};

/**
 * Строка задачи блока «Задачи»: ссылка с именем «ключ · название · статус»;
 * обычный клик перехватывает потребитель (`openEntityDrawer`).
 */
export const PersonCardTask: FC<PersonCardTaskProps> = ({
  href,
  taskKey,
  title,
  type,
  status,
  statusTone = 'todo',
  archived = false,
  dense = false,
  className,
  ...rest
}) => {
  const TypeIcon = type ? TYPE_ICONS[type] : null;
  const dotClass = [
    cls.rowDot,
    statusTone === 'progress' && cls.rowDotProgress,
    statusTone === 'done' && cls.rowDotDone,
  ]
    .filter(Boolean)
    .join(' ');
  const body = (
    <>
      <span
        className={[cls.rowType, type && !archived && TYPE_CLASS[type]].filter(Boolean).join(' ')}
        aria-hidden="true"
      >
        {TypeIcon ? <TypeIcon width={14} height={14} /> : null}
      </span>
      <span className={cls.rowKey}>{taskKey}</span>
      <span className={cls.rowTitle}>{title}</span>
      {status ? (
        <span className={cls.rowStatus}>
          {archived ? null : <span className={dotClass} aria-hidden="true" />}
          {status}
        </span>
      ) : (
        <span />
      )}
    </>
  );
  const rowClass = [cls.row, archived && cls.rowArchived, dense && cls.rowDense, className]
    .filter(Boolean)
    .join(' ');
  if (!href) {
    return (
      <div {...rest} className={rowClass}>
        {body}
      </div>
    );
  }
  return (
    <a
      {...rest}
      href={href}
      className={rowClass}
      aria-label={[taskKey, title, status].filter(Boolean).join(' · ')}
    >
      {body}
    </a>
  );
};

/** «Ещё N в трекере» — строка-ссылка в конце блока (NF-16.3). */
export const PersonCardMore: FC<PersonCardMoreProps> = ({ href, className, children, ...rest }) => {
  const moreClass = [cls.more, className].filter(Boolean).join(' ');
  return href ? (
    <a {...rest} href={href} className={moreClass}>
      {children}
    </a>
  ) : (
    <span {...rest} className={moreClass}>
      {children}
    </span>
  );
};
