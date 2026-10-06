export const LIVE_EVENT = 'ambt:live:v1';

/** Пара «доска + задача», которую событие задевает помимо своей задачи (ADR-062, решение 3). */
export interface LiveRelated {
  boardId: string;
  taskId?: string;
}

/**
 * Сигнал об объекте трекера: ключи конверта `TRACKER_EVENTS`, без названий, текстов и имён
 * (ADR-062, решения 3 и 7). Содержимое потребитель перечитывает HTTP-запросом по `boardId` и
 * `taskId` — права проверяет гейт, а не канал событий.
 */
export interface LiveTrackerSignal {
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
  boardId: string;
  taskId?: string;
  /** Доска «откуда» у переноса задачи между досками (`task.moved`). */
  fromBoardId?: string;
  /** Пустой список gateway может не прислать вовсе. */
  related?: LiveRelated[];
  /** Автор изменения; нет — система (уборка, каскад). */
  actorUserId?: string;
  /** Время коммита изменения, RFC 3339. */
  occurredAt: string;
  /**
   * `X-Request-Id` мутации — только в кадрах для соединений самого автора: по нему вкладка
   * узнаёт эхо своей правки и не перечитывает её дважды (ADR-062, решение 11).
   */
  requestId?: string;
}

/** Что-то пропущено (переполнение очереди, переподключение) — перечитать всё живое. */
export interface LiveResyncSignal {
  type: 'resync';
}

export type LiveSignal = LiveTrackerSignal | LiveResyncSignal;

declare global {
  interface WindowEventMap {
    /**
     * Живой сигнал от соединения `ambt.live.v1`, которым владеет host (ADR-062, решение 10).
     *
     * В отличие от `ambt:grants:v1`, в `detail` есть данные — кадр `tracker` или `resync` как он
     * пришёл. Но это сигнал, а не снапшот: по нему перечитывают, а не обновляют стор из `detail`
     * (ADR-006, решение 3; ADR-011). Остальные кадры (`hello`, `ping`, `notify`, `degraded`)
     * host обрабатывает сам и наружу не отдаёт.
     */
    'ambt:live:v1': CustomEvent<LiveSignal>;
  }
}
