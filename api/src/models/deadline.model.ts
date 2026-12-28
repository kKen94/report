/** Something to do by a day. */
export interface Deadline {
  id: number;
  title: string;
  /** The last day to do it, as `YYYY-MM-DD`. */
  day: string;
  note: string | null;
  /** When it was done; `null` while it is to do. */
  doneAt: Date | null;
}

/** A deadline, as the assistant reads it. */
export interface AssistantDeadline extends Pick<Deadline, 'id' | 'title' | 'day'> {
  /** The day of the week, in Italian. */
  weekday: string;
  note?: string;
  done: boolean;
}

/** What a new deadline holds. */
export type NewDeadline = Pick<Deadline, 'title' | 'day' | 'note'>;

/** What to change of a deadline: what is left out stays as it is. */
export type DeadlineChanges = Partial<NewDeadline>;
