export const LIVE_EVENT = 'ambt:live:v1';

/**
 * Событие «отправь кадр клиента» — ремоут просит хост отправить его по соединению `ambt.live.v1`.
 * Обратное направление к `LIVE_EVENT`: сокетом владеет host, ремоут своего не открывает
 * (ADR-062, решение 10; ADR-099, решение 8).
 */
export const LIVE_SEND_EVENT = 'ambt:live:send:v1';

/**
 * Кадр клиента. Сейчас один вид — «печатает…» (ADR-099, решение 8): `chat.typing` с беседой, в
 * которой человек набирает текст. В треде добавьте `parentChannelId` — gateway проверяет родителя
 * (ADR-102, решение 7). Не чаще раза в 4 секунды на беседу: хост лишнее отбрасывает, а gateway
 * держит предел 30 кадров в минуту вместе с `pong`.
 */
export interface LiveClientTypingFrame {
  type: 'chat.typing';
  channelId: string;
  parentChannelId?: string;
}

export type LiveClientFrame = LiveClientTypingFrame;

/** Пара «доска + задача», которую событие задевает помимо своей задачи (ADR-062, решение 3). */
export interface LiveRelated {
  boardId: string;
  taskId?: string;
}

/**
 * Вид кадра трекера, который шлёт сам хаб, а не svc-tracker: множество досок или ролей
 * соединения изменилось или кадр был выброшен, пока оно перечитывалось, — перечитать всё живое
 * трекера (ADR-091, решение 10). У такого кадра только `type` и `kind`. Значение совпадает с
 * `LIVE_WIKI_ACCESS_CHANGED`, различает их `type`.
 */
export const LIVE_TRACKER_ACCESS_CHANGED = 'access.changed';

/**
 * Сигнал об объекте трекера: ключи конверта `TRACKER_EVENTS`, без названий, текстов и имён
 * (ADR-062, решения 3 и 7). Содержимое потребитель перечитывает HTTP-запросом по `boardId` и
 * `taskId` — права проверяет гейт, а не канал событий.
 */
export interface LiveTrackerEventSignal {
  type: 'tracker';
  /** Идентификатор события (он же `Nats-Msg-Id`): повтор того же события — тот же `id`. */
  id: string;
  /**
   * Вид — токены subject `<сущность>.<действие>`: `task.created`, `task.updated`, `task.moved`,
   * `task.archived`, `task.restored`, `task.purged`, `task.watchers_changed`, `board.updated`,
   * `board.archived`, `board.restored`, `board.purged`; виды иерархии, связей и комментариев
   * добавляют ADR-063 и ADR-064. Незнакомый вид слушатель пропускает — новый вид не ждёт выката
   * потребителя.
   */
  kind: string;
  /**
   * Доска события. Нет у урезанного кадра (ADR-091, решение 10): доска соединению не видна, а
   * задетое видно — через `fromBoardId` или `related`. Нет и у событий уровня пространства
   * (`space.member_role_changed`).
   */
  boardId?: string;
  taskId?: string;
  /** Доска «откуда» у переноса задачи между досками (`task.moved`). */
  fromBoardId?: string;
  /** Пустой список gateway может не прислать вовсе. */
  related?: LiveRelated[];
  /** Автор изменения; нет — система (уборка, каскад). */
  actorUserId?: string;
  /** Время коммита изменения, RFC 3339: svc-tracker ставит всегда, gateway передаёт как есть. */
  occurredAt: string;
  /**
   * `X-Request-Id` мутации — только в кадрах для соединений самого автора: по нему вкладка
   * узнаёт эхо своей правки и не перечитывает её дважды (ADR-062, решение 11).
   */
  requestId?: string;
}

/**
 * Кадр `access.changed` трекера (`LIVE_TRACKER_ACCESS_CHANGED`): только `type` и `kind`. Ключи
 * события объявлены как `undefined`, чтобы `signal.boardId` читался и без сужения; сузить до
 * события — `isLiveTrackerAccessChanged`.
 */
export interface LiveTrackerAccessChangedSignal {
  type: 'tracker';
  kind: typeof LIVE_TRACKER_ACCESS_CHANGED;
  id?: undefined;
  boardId?: undefined;
  taskId?: undefined;
  fromBoardId?: undefined;
  related?: undefined;
  actorUserId?: undefined;
  occurredAt?: undefined;
  requestId?: undefined;
}

/** Кадр `tracker`: событие svc-tracker или `access.changed` от хаба. */
export type LiveTrackerSignal = LiveTrackerEventSignal | LiveTrackerAccessChangedSignal;

/**
 * Кадр трекера от хаба, а не событие. Отсекает и событие с тем же видом, если оно когда-то
 * появится: у кадра хаба нет `id`.
 */
export const isLiveTrackerAccessChanged = (
  signal: LiveSignal,
): signal is LiveTrackerAccessChangedSignal =>
  signal.type === 'tracker' &&
  signal.kind === LIVE_TRACKER_ACCESS_CHANGED &&
  signal.id === undefined;

/**
 * Вид кадра вики, который шлёт сам хаб, а не svc-wiki: множество пространств соединения
 * изменилось или кадр был выброшен, пока оно перечитывалось, — перечитать всё живое вики
 * (ADR-067, решение 13). У такого кадра только `type` и `kind`.
 */
export const LIVE_WIKI_ACCESS_CHANGED = 'access.changed';

/**
 * Сигнал об объекте вики: ключи конверта `WIKI_EVENTS`, без названий, текста, ключей задач и
 * состава участников (ADR-067, решение 13). Хаб раздаёт его только соединениям, которым
 * пространство видно, — фильтр по пространству стоит на шлюзе, а не в браузере. Содержимое
 * потребитель перечитывает HTTP-запросом: права проверяет гейт, а не канал событий.
 *
 * Кадр `access.changed` (`LIVE_WIKI_ACCESS_CHANGED`) несёт только `type` и `kind`; у событий
 * svc-wiki всегда есть `id`, `spaceId` и `occurredAt`.
 */
export interface LiveWikiSignal {
  type: 'wiki';
  /** Идентификатор события (он же `Nats-Msg-Id`): повтор того же события — тот же `id`. */
  id?: string;
  /**
   * Вид — токены subject `<сущность>.<действие>`: `page.created` (и копия, и шаблон),
   * `page.updated`, `page.moved`, `page.trashed`, `page.restored`, `page.purged`,
   * `page.locked`, `page.unlocked`, `page.lock_taken`, `attachment.created`,
   * `attachment.deleted`, `space.created`, `space.updated`, `space.members_changed`,
   * `space.archived`, `space.restored`; от хаба — `access.changed`. Действие над поддеревом —
   * одно событие на корень. Незнакомый вид слушатель пропускает.
   */
  kind: string;
  /** Пространство события; у переноса — пространство назначения. */
  spaceId?: string;
  pageId?: string;
  /** Пространство «откуда» у переноса страницы (`page.moved`). */
  fromSpaceId?: string;
  /** Автор изменения; нет — система (очистка корзины). */
  actorUserId?: string;
  /** Время коммита изменения, RFC 3339. */
  occurredAt?: string;
  /**
   * `X-Request-Id` мутации — только в кадрах для соединений самого автора: эхо своей правки
   * вкладка не перечитывает дважды (ADR-062, решение 11).
   */
  requestId?: string;
}

/**
 * Вид кадра чата, который шлёт сам хаб, а не svc-chat: множество пространств и бесед
 * соединения изменилось (или сменился отдел, и список надо перечитать), — перечитать всё живое
 * чата (ADR-097, решение 10; ADR-111, решение 13). У такого кадра только `type` и `kind`.
 */
export const LIVE_CHAT_ACCESS_CHANGED = 'access.changed';

/**
 * Виды кадров личных и групповых сообщений (ADR-098, решение 11): ЛС или группа появилась у человека
 * (`dm.created`), сменилось имя группы (`dm.updated`), кто-то вышел (`dm.members_changed`), вышел
 * последний и беседы нет (`dm.deleted`). Названий и состава в кадре нет (`channelId` и общие
 * ключи конверта), содержимое перечитывают запросом `/dms`. Хаб шлёт кадр только соединениям, у
 * которых `channelId` уже в множестве; новая беседа доходит через `access.changed` (список `/channels`
 * и список `/dms` перечитывают оба).
 */
export const LIVE_CHAT_DM_CREATED = 'dm.created';
export const LIVE_CHAT_DM_UPDATED = 'dm.updated';
export const LIVE_CHAT_DM_MEMBERS_CHANGED = 'dm.members_changed';
export const LIVE_CHAT_DM_DELETED = 'dm.deleted';

/**
 * Виды кадров сообщений (ADR-099, решение 4): сообщение беседы создано, изменено или удалено.
 * У кадра нет текста — только `messageId` и `version`; ленту доливают запросом `changedSince`.
 */
export const LIVE_CHAT_MESSAGE_CREATED = 'message.created';
export const LIVE_CHAT_MESSAGE_UPDATED = 'message.updated';
export const LIVE_CHAT_MESSAGE_DELETED = 'message.deleted';

/**
 * Вид кадра «печатает…» (ADR-099, решение 8): шлёт gateway по клиентскому `chat.typing` всем
 * соединениям беседы, кроме соединений самого печатающего. Несёт `channelId` и `userId`.
 */
export const LIVE_CHAT_TYPING = 'typing';

/**
 * Сигнал об объекте чата: ключи конверта `CHAT_EVENTS`, без названий, текстов, состава и ролей
 * (ADR-097, решение 10; ADR-111, решение 13). Хаб раздаёт его только соединениям, которым
 * беседа или пространство видны, — фильтр по множеству стоит на шлюзе, а не в браузере:
 * кадр о пространстве `invite` до посторонних не доходит. Содержимое потребитель перечитывает
 * HTTP-запросом: права проверяет гейт, а не канал событий.
 *
 * Кадр `access.changed` (`LIVE_CHAT_ACCESS_CHANGED`) несёт только `type` и `kind`.
 */
export interface LiveChatSignal {
  type: 'chat';
  /**
   * Вид — токены subject `<сущность>.<действие>`: `channel.created`, `channel.members_changed`,
   * `channel.deleted`, `channel.moved`, `space.created`, `space.updated`, `space.members_changed`,
   * `space.archived`, `space.restored`, `space.deleted`; сообщения, треды и ЛС добавляют свои
   * ADR (`message.created`, `thread.created`, `dm.*`, `typing`); от хаба — `access.changed`.
   * Незнакомый вид слушатель пропускает — новый вид не ждёт выката потребителя.
   *
   * Кадр `unread` (`LIVE_CHAT_UNREAD`, ADR-105) сюда не относится: его принимает хост и применяет
   * к карте непрочитанного, ремоуту он идёт картой (`CHAT_UNREAD_EVENT`), а не сигналом.
   */
  kind: string;
  /** Беседа события: канал, ЛС или группа. У событий пространства её нет. */
  channelId?: string;
  /** Пространство события; у переноса канала (`channel.moved`) — пространство назначения. */
  spaceId?: string;
  /**
   * Родительская беседа у кадра треда: тред в множество соединения не входит, кадр уходит, если
   * в множестве родитель (ADR-102, решение 7).
   */
  parentChannelId?: string;
  /** Время коммита изменения, RFC 3339. */
  occurredAt?: string;
  /** Автор изменения; нет — система. */
  actorUserId?: string;
  /**
   * `X-Request-Id` мутации — только в кадрах для соединений самого автора: эхо своей правки
   * вкладка не перечитывает дважды (ADR-062, решение 11).
   */
  requestId?: string;
  /** Сообщение кадра `message.created|updated|deleted` (ADR-099, решение 4); у остальных видов нет. */
  messageId?: string;
  /**
   * `version` сообщения после изменения у кадров `message.*`: клиент открытой беседы зовёт
   * `changedSince`, только если она больше известной ему (ADR-099, решение 4).
   */
  version?: number;
  /** Кто печатает — только у кадра `typing` (`LIVE_CHAT_TYPING`, ADR-099, решение 8). */
  userId?: string;
}

/** Что-то пропущено (переполнение очереди, переподключение) — перечитать всё живое. */
export interface LiveResyncSignal {
  type: 'resync';
}

export type LiveSignal = LiveTrackerSignal | LiveWikiSignal | LiveChatSignal | LiveResyncSignal;

declare global {
  interface WindowEventMap {
    /**
     * Живой сигнал от соединения `ambt.live.v1`, которым владеет host (ADR-062, решение 10).
     *
     * В отличие от `ambt:grants:v1`, в `detail` есть данные — кадр `tracker`, `wiki`, `chat` или `resync`
     * как он пришёл. Но это сигнал, а не снапшот: по нему перечитывают, а не обновляют стор из `detail`
     * (ADR-006, решение 3; ADR-011). Остальные кадры (`hello`, `ping`, `notify`, `degraded`)
     * host обрабатывает сам и наружу не отдаёт.
     */
    'ambt:live:v1': CustomEvent<LiveSignal>;
    /**
     * Просьба ремоута отправить кадр клиента по живому соединению; слушает только host.
     * Нет соединения или оно не открыто — кадр теряется: «печатает…» живёт секунды.
     */
    'ambt:live:send:v1': CustomEvent<LiveClientFrame>;
  }
}
