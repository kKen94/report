import { z } from 'zod';
import { CONSTANTS } from '@constants';

/**
 * The Zod schemas of the parcels, which their MCP tools share. The descriptions are what the assistant reads; the rules,
 * such as a day that has not gone by, are in the service alone.
 */

/** The id of a parcel. */
const parcelIdSchema = z.int().describe('The id of the parcel, as list_parcels gives it.');

/** How far it is. */
const parcelStepSchema = z
  .enum([...CONSTANTS.PARCELS.STEPS, 'arrived'])
  .describe(
    'How far it is: "ordered", "sent" once the courier has it, "out" on the day they deliver it, "ready" when it waits ' +
      'to be picked up, "arrived" when the person has it.',
  );

/** A parcel, as the assistant writes it. */
export const parcelInputSchema = z
  .object({
    id: parcelIdSchema
      .optional()
      .describe('The id of the one to change, as list_parcels gives it; leave it out for a new one.'),
    title: z
      .string()
      .describe('What is in it, in Italian, short, as the app shows it: "Scarponi da trekking".')
      .meta({ maxLength: CONSTANTS.PARCELS.TITLE_LENGTH }),
    step: parcelStepSchema,
    day: z
      .string()
      .nullable()
      .optional()
      .describe('The day it arrives, as YYYY-MM-DD, today or later; null when nobody knows any more.'),
    from: z
      .string()
      .nullable()
      .optional()
      .describe('The hour it arrives after, as HH:MM. The hours go with their day: tell them again when it changes.'),
    to: z.string().nullable().optional().describe('The hour it arrives before, as HH:MM.'),
    where: z
      .string()
      .nullable()
      .optional()
      .describe('Where it is picked up: the shop or the locker, with its address. Leave it out when it comes home.')
      .meta({ maxLength: CONSTANTS.PARCELS.WHERE_LENGTH }),
    keptUntil: z
      .string()
      .nullable()
      .optional()
      .describe('The last day to pick it up, as YYYY-MM-DD: only of one that is "ready".'),
    courier: z
      .string()
      .nullable()
      .optional()
      .describe('Who brings it.')
      .meta({ maxLength: CONSTANTS.PARCELS.COURIER_LENGTH }),
    code: z
      .string()
      .nullable()
      .optional()
      .describe('The code the courier gives it, to follow it. The same code is the same parcel.')
      .meta({ maxLength: CONSTANTS.PARCELS.CODE_LENGTH }),
    note: z
      .string()
      .nullable()
      .optional()
      .describe('What helps to get it, in Italian: the code that opens the locker, who can take it.')
      .meta({ maxLength: CONSTANTS.PARCELS.NOTE_LENGTH }),
  })
  .strict();

/** A parcel, as the assistant reads it. */
export const parcelSchema = z.object({
  id: parcelIdSchema,
  title: z.string().describe('What is in it.'),
  step: parcelStepSchema,
  day: z.string().optional().describe('The day it arrives, as YYYY-MM-DD.'),
  weekday: z.string().optional().describe('The day of the week it is, in Italian: check it against the mail.'),
  from: z.string().optional().describe('The hour it arrives after, as HH:MM.'),
  to: z.string().optional().describe('The hour it arrives before, as HH:MM.'),
  where: z.string().optional().describe('Where it is picked up.'),
  keptUntil: z.string().optional().describe('The last day to pick it up, as YYYY-MM-DD.'),
  courier: z.string().optional().describe('Who brings it.'),
  code: z.string().optional().describe('The code to follow it with.'),
  note: z.string().optional().describe('What helps to get it.'),
});
