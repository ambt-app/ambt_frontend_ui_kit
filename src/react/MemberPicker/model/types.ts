import type { HTMLAttributes, LiHTMLAttributes } from 'react';
import type { MemberCandidate, MemberSubjectKind, SheetPresentation } from '../../../core';
import type { SelectOption } from '../../Select';

export type { MemberCandidate, MemberSubjectKind };

/** Роль строки и пикера: «Читает», «Правит», «Управляет» — с пояснением второй строкой. */
export type MemberRoleOption = Pick<SelectOption, 'value' | 'label' | 'hint'>;

/** Подписи пикера. Умолчания кита — английские, свои — из i18n потребителя. */
export interface MemberPickerLabels {
  /** Кнопка открытия: «+ Участник», «+ Добавить». */
  add: string;
  /** Имя поля поиска: «Добавить участника», «Добавить человека или отдел». */
  field: string;
  /** Подсказка пустого поля: «Человек или отдел». */
  placeholder: string;
  /** Имя выдачи: «Найденные люди и отделы». */
  results: string;
  /** Заголовки групп (`grouped`): «Отделы», «Люди». */
  departments: string;
  people: string;
  /** Пометка уже добавленного: «уже в списке». */
  added: string;
  /** «Никого не нашли». */
  empty: string;
  /** «Загрузка…». */
  loading: string;
  /** «Не удалось найти людей и отделы». */
  failed: string;
  /** «Повторить». */
  retry: string;
  /** Имя выбора роли для добавленных: «Роль для добавленных». */
  role: string;
  /** Заголовок листа роли на 375: «Роль для добавленных». */
  roleSheetTitle: string;
}

export interface MemberPickerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'children'> {
  /**
   * Выдача справочника организации по набранному — запрос делает потребитель
   * (`onQueryChange`). Отделы встают первыми; уже добавленные — с `added`
   * (видны, выбрать нельзя), администраторов потребитель не передаёт.
   */
  candidates: readonly MemberCandidate[];
  /** Набранное в поле (без обрезки); закрытие пикера сбрасывает его в `''`. */
  onQueryChange?: (query: string) => void;
  /** Выбран кандидат; `role` — выбранная роль, если пикер с ролью (`roles`). */
  onPick: (candidate: MemberCandidate, role?: string) => void;
  /** Справочник ещё отвечает: «Загрузка…» под строками или вместо них. */
  loading?: boolean;
  /** Справочник не ответил: причина и «Повторить» над тем, что есть. */
  error?: boolean;
  onRetry?: () => void;
  /** Группы «Отделы» и «Люди» (NF-31.3). Без них — одним списком (WK-28.5). */
  grouped?: boolean;
  /**
   * Роли для добавленных (NF-31.3: выбор роли перед добавлением) — выбор справа
   * от поля. Без них выбора нет, роль даёт потребитель (вики — «Читает»).
   */
  roles?: readonly MemberRoleOption[];
  /** Начальная роль для добавленных; по умолчанию — первая из `roles`. */
  defaultRole?: string;
  /** Строка под выдачей: «Новый участник получает роль «Читает»». */
  hint?: string;
  /**
   * Открыт ли пикер: кнопка `labels.add` превращается в поле. Без пропа —
   * сам по кнопке; лист на 375 передаёт `true` — кнопки нет.
   */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Закрываться после выбора. По умолчанию `true` (WK-28.5). */
  closeOnPick?: boolean;
  /** 375: поле и роль 44, строки 52, роль — листом. `auto` — по ширине окна. */
  presentation?: SheetPresentation;
  labels?: Partial<MemberPickerLabels>;
}

/** Подписи строки участника. */
export interface MemberRowLabels {
  /** «Убрать». */
  remove: string;
}

export interface MemberRowProps extends Omit<LiHTMLAttributes<HTMLLIElement>, 'children'> {
  kind: MemberSubjectKind;
  /** «Т. Алиев», «Эксплуатация», «Удалённый отдел», «Бывший участник». */
  name: string;
  /** Вторая строка: почта, «Отдел · 2 чел.», пояснение удалённого отдела. */
  note?: string;
  /** Инициалы плашки человека; нет — по имени. */
  initials?: string;
  /** Фотография человека (AMBT-481); нет или не загрузилась — инициалы. */
  avatarSrc?: string;
  /**
   * Бейдж после имени — Badge neutral кита: метка «Гость» (ADR-093 р. 7,
   * NF-33.4). Текст — из i18n потребителя.
   */
  badge?: string;
  /**
   * Буква бейджа для 375 («Г», ADR-093 р. 12): в листе (`presentation`
   * `sheet` или `auto` на узкой ширине) бейдж сворачивается до значка в углу
   * плашки, полное слово — его имя и подсказка. Без неё бейдж и на 375 словом.
   */
  badgeMark?: string;
  /**
   * Субъекта нет (удалённый отдел, NF-31.2): пунктирная плашка, имя --sub,
   * пояснение переносится, роли нет — только «Убрать».
   */
  gone?: boolean;
  /** Справочник ещё грузится: «Убрать» недоступна — живой грант не выглядит устаревшим. */
  resolving?: boolean;
  /** Текущая роль — `value` из `roles`. (Не `role`: это ARIA-роль `<li>`.) */
  roleValue?: string;
  roles?: readonly MemberRoleOption[];
  onRoleChange?: (role: string) => void;
  /** Имя выбора роли: «Роль: Т. Алиев». */
  roleLabel?: string;
  /** Заголовок листа роли на 375: «Роль · Т. Алиев». */
  roleSheetTitle?: string;
  /** Только чтение (архив): роль словом, без «Убрать». */
  readOnly?: boolean;
  /** «Убрать». Без обработчика — нет. */
  onRemove?: () => void;
  /** «Убрать «Т. Алиев» из пространства». */
  removeLabel?: string;
  presentation?: SheetPresentation;
  labels?: Partial<MemberRowLabels>;
}
