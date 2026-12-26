// Публичный API React-входа пакета: `@ambt-app/ui-kit/react`.
// Стили сюда не импортируются — их подключает потребитель одним
// `import '@ambt-app/ui-kit/styles.css'` (см. src/styles/index.ts).

export type {
  AppearanceColors,
  AppearanceForm,
  AppearanceMode,
  AppearanceModePreference,
  AppearancePreference,
  AppearanceScheme,
  AppearanceShadowSet,
  AppearanceShadows,
  AppearanceStyle,
  AppearanceStyleDefinition,
  ChatUnreadApply,
  ChatUnreadConversation,
  ChatUnreadKind,
  ChatUnreadSnapshot,
  CopyResult,
  EntityDrawerContentProps,
  EntityDrawerEventDetail,
  EntityDrawerKind,
  EntityDrawerLocation,
  EntityDrawerTarget,
  EntityLinkTarget,
  LiveChatSignal,
  LiveChatUnreadChange,
  LiveChatUnreadSignal,
  LiveClientFrame,
  LiveClientTypingFrame,
  LiveRelated,
  LiveResyncSignal,
  LiveSignal,
  LiveTrackerAccessChangedSignal,
  LiveTrackerEventSignal,
  LiveTrackerSignal,
  LiveWikiSignal,
  MessageLinkTarget,
  TopbarCrumb,
  TopbarCrumbsOptions,
  TopbarEventDetail,
} from '../core';
export {
  APPEARANCE_CHANGED_EVENT,
  APPEARANCE_SCHEME_COUNT,
  APPEARANCE_STORAGE_KEY,
  APPEARANCE_STYLE_ORDER,
  APPEARANCE_STYLES,
  // Потребитель собирает быстрые кнопки календаря («Завтра», «Через неделю»)
  // от своего «сегодня»; сдвиг без часового пояса — тот же, что считает сетку.
  addCalendarDays,
  applyAppearance,
  CHAT_UNREAD_APPLY_EVENT,
  CHAT_UNREAD_EVENT,
  CHAT_UNREAD_REQUEST_EVENT,
  // Реакции на комментарий (ADR-083): набор кодов и «есть ли ряд» — куда
  // ставить слот у `Comment` (`reactionsInActions`).
  COMMENT_REACTION_CODES,
  // Крошки топбара от ремоута (ADR-070): хвост пути после крошки раздела.
  clearTopbarCrumbs,
  // Шторка сущности поверх раздела (ADR-074): продукт просит, хост открывает.
  closeEntityDrawer,
  DEFAULT_APPEARANCE,
  ENTITY_DRAWER_COMPANION_PARAMS,
  ENTITY_DRAWER_EVENT,
  ENTITY_DRAWER_KINDS,
  ENTITY_DRAWER_PARAMS,
  ENTITY_DRAWER_REF_PATTERNS,
  entityDrawerHref,
  // Хозяину `reveal` нужен класс `revealHost`: строку потребитель не держит у себя.
  favoriteToggleClassNames,
  GRANTS_CHANGED_EVENT,
  hasCommentReactionChips,
  isAppearancePreference,
  isCommentReactionCode,
  isEntityDrawerTarget,
  isLiveTrackerAccessChanged,
  isPriorityLevel,
  LICENSE_EVENT,
  LIVE_CHAT_ACCESS_CHANGED,
  LIVE_CHAT_DM_CREATED,
  LIVE_CHAT_DM_DELETED,
  LIVE_CHAT_DM_MEMBERS_CHANGED,
  LIVE_CHAT_DM_UPDATED,
  LIVE_CHAT_MESSAGE_CREATED,
  LIVE_CHAT_MESSAGE_DELETED,
  LIVE_CHAT_MESSAGE_UPDATED,
  LIVE_CHAT_TYPING,
  LIVE_CHAT_UNREAD,
  LIVE_EVENT,
  LIVE_SEND_EVENT,
  LIVE_TRACKER_ACCESS_CHANGED,
  LIVE_WIKI_ACCESS_CHANGED,
  notifyAppearanceChanged,
  notifyChatUnread,
  notifyGrantsChanged,
  notifyLicense,
  notifyLive,
  notifyUnauthorized,
  openEntityDrawer,
  PREFERS_DARK_QUERY,
  PRIORITY_LEVELS,
  readAppearance,
  readEntityDrawerTarget,
  readEntityLinkTarget,
  readMessageLinkTarget,
  reportChatUnread,
  requestChatUnread,
  resolveAppearanceMode,
  resolveSchemeColors,
  sendLive,
  setTopbarCrumbs,
  syncAppearance,
  TOPBAR_EVENT,
  toast,
  UNAUTHORIZED_EVENT,
  withEntityDrawerParam,
  writeAppearance,
} from '../core';
// Клавиши строки быстрого поиска (⌘F / Ctrl+F, Enter, ⇧Enter, Esc): ремоут чата
// перехватывает ⌘F и листает совпадения сам, пакет отдаёт наружу только `./react`.
export type { FindKeyAction, FindKeyEvent } from '../core/FindBar';
export { isFindShortcut, resolveFindKey } from '../core/FindBar';
// Документ и простой текст трекера (ADR-078, решения 1 и 3): без TipTap —
// проекция, длина и старый текст нужны и показу, и полю правки.
// Адрес внешней ссылки задачи (ADR-080, решение 6) — правило сервера `ValidExternalHref`.
export type {
  ExternalHrefError,
  RichTextJSON,
  RichTextProfile,
  RichTextTaskItem,
} from '../core/RichText';
export {
  countRichTextChecklist,
  EXTERNAL_HREF_MAX,
  findRichTextTaskKeys,
  isExternalHref,
  MAX_MESSAGE_REFS_PER_TEXT,
  MESSAGE_ID_PATTERN,
  RICH_TEXT_TRACKER_MAX_LENGTH,
  resolveExternalHrefError,
  richTextFromPlainText,
  richTextLength,
  richTextProjection,
  richTextTaskItems,
  trimExternalHref,
} from '../core/RichText';
export type {
  ActionSheetItemProps,
  ActionSheetItemTone,
  ActionSheetProps,
} from './ActionSheet';
export { ActionSheet, ActionSheetItem } from './ActionSheet';
export type {
  AttachmentAction,
  AttachmentKind,
  AttachmentNameAction,
  AttachmentOrigin,
  AttachmentRowDensity,
  AttachmentRowProps,
  AttachmentStatus,
} from './AttachmentRow';
export { AttachmentRow } from './AttachmentRow';
export type { AvatarProps, AvatarSize, AvatarTone } from './Avatar';
export { Avatar } from './Avatar';
export type {
  AvatarStackPerson,
  AvatarStackProps,
  AvatarStackRing,
  AvatarStackSize,
} from './AvatarStack';
export { AvatarStack } from './AvatarStack';
export type { BadgeProps, BadgeStatus } from './Badge';
export { Badge } from './Badge';
export type { BannerProps, BannerTone } from './Banner';
export { Banner } from './Banner';
export type { BreadcrumbItem, BreadcrumbsCollapse, BreadcrumbsProps } from './Breadcrumbs';
export { Breadcrumbs } from './Breadcrumbs';
export type {
  ButtonIconPosition,
  ButtonIconSize,
  ButtonProps,
  ButtonSize,
  ButtonTone,
  ButtonVariant,
} from './Button';
export { Button } from './Button';
export type { ButtonGroupProps } from './ButtonGroup';
export { ButtonGroup } from './ButtonGroup';
export type {
  CalendarMode,
  CalendarProps,
  CalendarRange,
  CalendarRangeEdge,
  CalendarRangeProps,
  CalendarRangeShortcut,
  CalendarShortcut,
  CalendarShortcutTone,
} from './Calendar';
export { Calendar } from './Calendar';
export type { CardActionsProps, CardProps, CardTitleTag } from './Card';
export { Card, CardActions } from './Card';
export type { CellButtonProps } from './CellButton';
export { CellButton } from './CellButton';
export type { CheckboxProps } from './Checkbox';
export { Checkbox } from './Checkbox';
export type { ChecklistProgressProps, ChecklistProgressVariant } from './ChecklistProgress';
export { ChecklistProgress } from './ChecklistProgress';
export type { ChipProps } from './Chip';
export { Chip } from './Chip';
export type { ClickableCardProps } from './ClickableCard';
export { ClickableCard } from './ClickableCard';
export type { CodeBlockProps } from './CodeBlock';
export { CodeBlock } from './CodeBlock';
export type {
  CommentLayout,
  CommentLinkProps,
  CommentMentionProps,
  CommentProps,
} from './Comment';
export { Comment, CommentLink, CommentMention } from './Comment';
export type {
  CommentReactionCode,
  CommentReactionPeopleSource,
  CommentReactionSummary,
  CommentReactionsAddAppearance,
  CommentReactionsLabels,
  CommentReactionsLabelsInput,
  CommentReactionsProps,
} from './CommentReactions';
export { CommentReactions } from './CommentReactions';
export type { CopyFieldProps } from './CopyField';
export { CopyField } from './CopyField';
export type { CountBadgeProps } from './CountBadge';
export { CountBadge } from './CountBadge';
export type { DrawerContentProps, DrawerProps, DrawerSide, DrawerWidth } from './Drawer';
export { Drawer, DrawerContent } from './Drawer';
export type { EntityDrawerFrameProps, EntityDrawerHeadingProps } from './EntityDrawerFrame';
export { EntityDrawerFrame, EntityDrawerHeading } from './EntityDrawerFrame';
export type {
  EntityDrawerStateKind,
  EntityDrawerStateProps,
  EntityDrawerStateShape,
} from './EntityDrawerState';
export { EntityDrawerState } from './EntityDrawerState';
export type { FavoriteToggleProps, FavoriteToggleVariant } from './FavoriteToggle';
export { FavoriteToggle } from './FavoriteToggle';
export type { FieldButtonHaspopup, FieldButtonProps, FieldButtonTone } from './FieldButton';
export { FieldButton } from './FieldButton';
export type { FilterChipPopup, FilterChipProps } from './FilterChip';
export { FilterChip } from './FilterChip';
export type { FindBarProps, FindBarStatusTone, FindBarVariant } from './FindBar';
export { FindBar } from './FindBar';
export type {
  GroupMoreButtonProps,
  GroupToggleDot,
  GroupToggleProps,
  GroupToggleVariant,
} from './GroupToggle';
export { GroupMoreButton, GroupToggle } from './GroupToggle';
export type {
  ImageViewerGalleryProps,
  ImageViewerItem,
  ImageViewerProps,
  ImageViewerSingleProps,
} from './ImageViewer';
export { ImageViewer } from './ImageViewer';
export type { InlineEditProps, InlineEditVariant } from './InlineEdit';
export { InlineEdit } from './InlineEdit';
export type { InputProps, InputType, InputVariant } from './Input';
export { Input } from './Input';
export type { KeyChipProps, KeyChipSize, KeyChipVariant } from './KeyChip';
export { KeyChip } from './KeyChip';
export type {
  MemberCandidate,
  MemberPickerLabels,
  MemberPickerProps,
  MemberRoleOption,
  MemberRowLabels,
  MemberRowProps,
  MemberSubjectKind,
} from './MemberPicker';
export { MemberBadge, MemberPicker, MemberRow } from './MemberPicker';
export type {
  MentionAnchorMode,
  MentionFieldRect,
  MentionGroupLabels,
  MentionOption,
  MentionOptionKind,
  MentionSuggestCloseReason,
  MentionSuggestHandle,
  MentionSuggestKind,
  MentionSuggestProps,
  MentionSuggestStatus,
  MentionVirtualAnchor,
} from './MentionSuggest';
export { MentionSuggest } from './MentionSuggest';
export type {
  MenuAlign,
  MenuAnchor,
  MenuCloseReason,
  MenuGroupProps,
  MenuItemCheckRole,
  MenuItemProps,
  MenuItemTone,
  MenuPoint,
  MenuPresentation,
  MenuProps,
  MenuVariant,
} from './Menu';
export { Menu, MenuGroup, MenuItem, useContextMenuPoint } from './Menu';
export type { MessageChipProps, MessageChipUnavailable } from './MessageChip';
export { MessageChip } from './MessageChip';
export type {
  ModalInitialFocus,
  ModalMetaTone,
  ModalProps,
  ModalSheetActions,
  ModalSize,
} from './Modal';
export { Modal } from './Modal';
export type {
  NotificationRowAvatar,
  NotificationRowProduct,
  NotificationRowProps,
  NotificationRowTask,
  NotificationRowTaskType,
} from './NotificationRow';
export { NotificationRow } from './NotificationRow';
export type {
  PersonCardMoreProps,
  PersonCardProps,
  PersonCardSectionProps,
  PersonCardStatus,
  PersonCardTaskProps,
} from './PersonCard';
export { PersonCard, PersonCardMore, PersonCardSection, PersonCardTask } from './PersonCard';
export type { PopoverCloseReason, PopoverProps } from './Popover';
export { Popover } from './Popover';
export type { PopupItemProps, PopupItemTone, PopupProps } from './Popup';
export { Popup, PopupItem } from './Popup';
export type { PriorityIconProps, PriorityIconSize, PriorityLevel } from './PriorityIcon';
export { PriorityIcon } from './PriorityIcon';
export type { ProgressProps } from './Progress';
export { Progress } from './Progress';
export type { ProgressBarProps, ProgressBarSize, ProgressBarTone } from './ProgressBar';
export { ProgressBar } from './ProgressBar';
export type { RadioProps } from './Radio';
export { Radio } from './Radio';
export type {
  RichTextViewDepartment,
  RichTextViewImage,
  RichTextViewLabels,
  RichTextViewMessage,
  RichTextViewPage,
  RichTextViewPerson,
  RichTextViewProps,
  RichTextViewTask,
  RichTextViewTaskItems,
} from './RichTextView';
export { RichTextView } from './RichTextView';
export type { SearchFieldProps, SearchFieldSize } from './SearchField';
export { SearchField } from './SearchField';
export type {
  SearchSnippetNodeSegment,
  SearchSnippetProps,
  SearchSnippetSegment,
  SearchSnippetSize,
  SearchSnippetTextSegment,
} from './SearchSnippet';
export { SearchSnippet } from './SearchSnippet';
export type {
  SelectDropdownAlign,
  SelectDropdownWidth,
  SelectOption,
  SelectOptionTone,
  SelectProps,
  SelectSize,
  SelectVariant,
  SheetPresentation,
} from './Select';
export { Select } from './Select';
export type { SelectButtonProps, SelectButtonSize } from './SelectButton';
export { SelectButton } from './SelectButton';
export type { SeparatorProps } from './Separator';
export { Separator } from './Separator';
export type { SkeletonProps, SkeletonShape } from './Skeleton';
export { Skeleton } from './Skeleton';
export type { SpinnerProps, SpinnerSize, SpinnerTone } from './Spinner';
export { Spinner } from './Spinner';
export type { SwitchProps } from './Switch';
export { Switch } from './Switch';
export type {
  TableBodyProps,
  TableCellProps,
  TableEmptyProps,
  TableGroupMoreRowProps,
  TableGroupRowProps,
  TableHeaderProps,
  TableHeadProps,
  TableProps,
  TableRowProps,
  TableSortDirection,
} from './Table';
export {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableGroupMoreRow,
  TableGroupRow,
  TableHead,
  TableHeader,
  TableRow,
} from './Table';
export type { TabsDot, TabsItem, TabsProps, TabsVariant } from './Tabs';
export { Tabs } from './Tabs';
export type {
  TaskChipProps,
  TaskChipSize,
  TaskChipStatusTone,
  TaskChipType,
  TaskChipUnavailable,
} from './TaskChip';
export { TaskChip } from './TaskChip';
export type { TaskChoiceListItem, TaskChoiceListProps } from './TaskChoiceList';
export { TaskChoiceList } from './TaskChoiceList';
export type { TextProps, TextTag, TextVariant } from './Text';
export { Text } from './Text';
export type { TextareaProps } from './Textarea';
export { Textarea } from './Textarea';
export type {
  ToastAction,
  ToastItem,
  ToastLabels,
  ToastPosition,
  ToastProps,
  ToastProviderProps,
  ToastType,
  ToastViewportProps,
} from './Toast';
export { Toast, ToastProvider, ToastViewport } from './Toast';
export type { TooltipProps } from './Tooltip';
export { Tooltip } from './Tooltip';
export type {
  TreeAddRoot,
  TreeAddVisibility,
  TreeItem,
  TreeLabels,
  TreeProps,
  TreeSize,
  TreeStatus,
} from './Tree';
export { Tree } from './Tree';
export type { UnreadDividerProps } from './UnreadDivider';
export { UnreadDivider } from './UnreadDivider';
export type { UploadDropAreaProps, UploadZoneProps } from './UploadZone';
export { UploadDropArea, UploadZone } from './UploadZone';
export type { VersionListItem, VersionListProps, VersionListStatus } from './VersionList';
export { VersionList } from './VersionList';
export type {
  WikiPageChipProps,
  WikiPageChipSize,
  WikiPageChipUnavailable,
} from './WikiPageChip';
export { WikiPageChip } from './WikiPageChip';
