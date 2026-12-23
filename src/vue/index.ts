// Публичный API Vue-входа пакета: `@ambt-app/ui-kit/vue`.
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
  GRANTS_CHANGED_EVENT,
  isAppearancePreference,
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
export type {
  ActionSheetItemProps,
  ActionSheetItemTone,
  ActionSheetProps,
} from './ActionSheet';
export { ActionSheet, ActionSheetItem } from './ActionSheet';
export type { AvatarProps, AvatarSize, AvatarTone } from './Avatar';
export { default as Avatar } from './Avatar';
export type {
  AvatarStackPerson,
  AvatarStackProps,
  AvatarStackRing,
  AvatarStackSize,
} from './AvatarStack';
export { default as AvatarStack } from './AvatarStack';
export type { BadgeProps, BadgeStatus } from './Badge';
export { default as Badge } from './Badge';
export type { BannerProps, BannerTone } from './Banner';
export { default as Banner } from './Banner';
export type {
  ButtonIconPosition,
  ButtonIconSize,
  ButtonProps,
  ButtonSize,
  ButtonTone,
  ButtonVariant,
} from './Button';
export { default as Button } from './Button';
export { default as ButtonGroup } from './ButtonGroup';
export type {
  CalendarMode,
  CalendarProps,
  CalendarRange,
  CalendarRangeEdge,
  CalendarRangeShortcut,
  CalendarShortcut,
  CalendarShortcutTone,
} from './Calendar';
export { default as Calendar } from './Calendar';
export type { CardProps, CardTitleTag } from './Card';
export { CardActions, default as Card } from './Card';
export type { CheckboxProps } from './Checkbox';
export { default as Checkbox } from './Checkbox';
export type { ChipProps } from './Chip';
export { default as Chip } from './Chip';
export type { ClickableCardProps } from './ClickableCard';
export { default as ClickableCard } from './ClickableCard';
export type { CodeBlockProps } from './CodeBlock';
export { default as CodeBlock } from './CodeBlock';
export type { CopyFieldProps } from './CopyField';
export { default as CopyField } from './CopyField';
export type { CountBadgeProps } from './CountBadge';
export { default as CountBadge } from './CountBadge';
export type { DrawerProps } from './Drawer';
export { Drawer } from './Drawer';
export type { FieldButtonHaspopup, FieldButtonProps, FieldButtonTone } from './FieldButton';
export { default as FieldButton } from './FieldButton';
export type { InlineEditProps, InlineEditVariant } from './InlineEdit';
export { default as InlineEdit } from './InlineEdit';
export type { InputProps, InputType, InputVariant } from './Input';
export { default as Input } from './Input';
export type { KeyChipProps, KeyChipSize, KeyChipVariant } from './KeyChip';
export { default as KeyChip } from './KeyChip';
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
export type {
  ModalInitialFocus,
  ModalMetaTone,
  ModalProps,
  ModalSheetActions,
  ModalSize,
} from './Modal';
export { Modal } from './Modal';
export type { PopoverCloseReason, PopoverProps } from './Popover';
export { default as Popover } from './Popover';
export type { PopupItemProps, PopupItemTone } from './Popup';
export { Popup, PopupItem } from './Popup';
export type { PriorityIconProps, PriorityIconSize, PriorityLevel } from './PriorityIcon';
export { default as PriorityIcon } from './PriorityIcon';
export type { RadioProps } from './Radio';
export { default as Radio } from './Radio';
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
export { default as Select } from './Select';
export type { SelectButtonProps, SelectButtonSize } from './SelectButton';
export { default as SelectButton } from './SelectButton';
export { default as Separator } from './Separator';
export type { SkeletonProps, SkeletonShape } from './Skeleton';
export { default as Skeleton } from './Skeleton';
export type { SpinnerProps, SpinnerSize, SpinnerTone } from './Spinner';
export { default as Spinner } from './Spinner';
export type { SwitchProps } from './Switch';
export { default as Switch } from './Switch';
export type {
  TableEmptyProps,
  TableHeadEmits,
  TableHeadProps,
  TableRowProps,
  TableSortDirection,
} from './Table';
export {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from './Table';
export type { TextProps, TextTag, TextVariant } from './Text';
export { default as Text } from './Text';
export type { TextareaProps } from './Textarea';
export { default as Textarea } from './Textarea';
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
export { default as Tooltip } from './Tooltip';
export type { UnreadDividerProps } from './UnreadDivider';
export { default as UnreadDivider } from './UnreadDivider';
