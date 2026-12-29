import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  primaryKey,
  snakeCase,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';
import type { ChosenStory, Forecast, Parcel, Place, Stay, Story, StoryChoice } from '@models';

/**
 * The database's tables, written in TypeScript: drizzle-kit generates the SQL migrations from this file
 * (drizzle.config.ts), and the repositories query the tables through it. Each is declared with `snakeCase.table`, so a
 * `timeZone` field is a `time_zone` column.
 *
 * The rules on the values are in the services alone: here a column only says its type and whether it can be empty.
 */

/** The places somebody chose: the last one chosen is where the report is for. */
export const places = snakeCase.table('places', {
  /** Its number in GeoNames; one below zero for the point the person's device is at, while the report is for it. */
  id: integer().primaryKey(),
  name: text().notNull(),
  area: text(),
  latitude: doublePrecision().notNull(),
  longitude: doublePrecision().notNull(),
  timeZone: text().notNull(),
  chosenAt: timestamp({ withTimezone: true }).notNull(),
});

/**
 * The last forecast of each place, as Open-Meteo gave it: it stays when the next one does not come. The place is one that
 * was chosen, or the one of a trip, which is in no table of places: nobody has said they are there.
 */
export const forecasts = snakeCase.table('forecasts', {
  placeId: integer().primaryKey(),
  readAt: timestamp({ withTimezone: true }).notNull(),
  forecast: jsonb().$type<Forecast>().notNull(),
});

/** The calendars, by the key made from their address: the address is never here. */
export const calendars = snakeCase.table('calendars', {
  key: text().primaryKey(),
  name: text(),
  readAt: timestamp({ withTimezone: true }).notNull(),
});

/**
 * The appointments of each calendar, one row for each time they happen, in the days around today. A row has `startAt`
 * and `endAt`, or `firstDay` and `lastDay` when it takes whole days.
 */
export const appointments = snakeCase.table(
  'appointments',
  {
    calendarKey: text()
      .notNull()
      .references(() => calendars.key, { onDelete: 'cascade' }),
    id: text().notNull(),
    title: text().notNull(),
    where: text('location'),
    startAt: timestamp({ withTimezone: true }),
    endAt: timestamp({ withTimezone: true }),
    firstDay: date({ mode: 'string' }),
    lastDay: date({ mode: 'string' }),
  },
  table => [primaryKey({ columns: [table.calendarKey, table.id] })],
);

/** What there is to do by a day. */
export const deadlines = snakeCase.table(
  'deadlines',
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    title: text().notNull(),
    day: date({ mode: 'string' }).notNull(),
    note: text(),
    doneAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  table => [index().on(table.day)],
);

/** The trips, each with the places to sleep: they are written and read together, so they are in its row. */
export const trips = snakeCase.table('trips', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: text().notNull(),
  place: jsonb().$type<Place>().notNull(),
  firstDay: date({ mode: 'string' }).notNull(),
  lastDay: date({ mode: 'string' }).notNull(),
  note: text(),
  stays: jsonb().$type<Stay[]>().notNull(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/** What is on its way to the person, and what arrived in the last two months. */
export const parcels = snakeCase.table('parcels', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  title: text().notNull(),
  step: text().$type<Parcel['step']>().notNull(),
  day: date({ mode: 'string' }),
  /** As `HH:MM`, there where it arrives. */
  from: text('from_hour'),
  to: text('to_hour'),
  where: text('location'),
  keptUntil: date({ mode: 'string' }),
  courier: text(),
  code: text(),
  note: text(),
  arrivedAt: timestamp({ withTimezone: true }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/** The news of each day, for two weeks: what the sites had in the morning, and the few stories to read. */
export const news = snakeCase.table('news', {
  day: date({ mode: 'string' }).primaryKey(),
  gatheredAt: timestamp({ withTimezone: true }).notNull(),
  /** A digest of the file of the sites, as it was read: with another one the day is gathered again. */
  sites: text().notNull(),
  stories: jsonb().$type<Story[]>().notNull(),
  chosen: jsonb().$type<StoryChoice[]>().notNull(),
});

/** The stories the person has saved, each whole: the news of its day are forgotten, and it stays. */
export const savedStories = snakeCase.table('saved_stories', {
  id: text().primaryKey(),
  story: jsonb().$type<ChosenStory>().notNull(),
  savedAt: timestamp({ withTimezone: true }).notNull(),
  /** When the person took it off, until it is forgotten; `null` while it is saved. */
  removedAt: timestamp({ withTimezone: true }),
});

/** The browsers that want the notices. */
export const noticeSubscriptions = snakeCase.table('notice_subscriptions', {
  endpoint: text().primaryKey(),
  p256dh: text().notNull(),
  auth: text().notNull(),
  /** When they want the morning one, there where the person is, as `HH:MM`; `null` when they do not. */
  time: text(),
  sentDay: date({ mode: 'string' }),
  /** Whether they want to be told when to leave for an appointment, and which ones ahead they were told about already. */
  departures: boolean().notNull().default(false),
  told: jsonb().$type<string[]>().notNull().default([]),
});

/** The keys the notices are signed with: one row, made at the first use. New ones would silence every browser. */
export const noticeKeys = snakeCase.table('notice_keys', {
  /** Always true, so there is never a second row. */
  only: boolean().primaryKey().default(true),
  publicKey: text().notNull(),
  privateKey: text().notNull(),
});
