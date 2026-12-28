import { z } from 'zod';
import { CONSTANTS } from '@constants';

/**
 * The Zod schemas of the deadlines, which their MCP tools share. The descriptions are what the assistant reads; the
 * rules, such as a day that has not gone by, are in the service alone.
 */

/** The id of a deadline. */
export const deadlineIdSchema = z.int().describe('The id of the deadline, as list_deadlines gives it.');

/** What a deadline is about, as the assistant writes it. */
export const deadlineTitleSchema = z
  .string()
  .describe('What to do, in Italian, short, as the app shows it: "Pagare il bollo dell’auto".')
  .meta({ maxLength: CONSTANTS.DEADLINES.TITLE_LENGTH });

/** The last day to do it. */
export const deadlineDaySchema = z.string().describe('The last day to do it, as YYYY-MM-DD, today or later.');

/** What helps to do it. */
export const deadlineNoteSchema = z
  .string()
  .describe('What helps to do it, in Italian: an amount, a place, what to bring.')
  .meta({ maxLength: CONSTANTS.DEADLINES.NOTE_LENGTH });

/** A deadline, as the assistant reads it. */
export const deadlineSchema = z.object({
  id: deadlineIdSchema,
  title: z.string().describe('What to do.'),
  day: z.string().describe('The last day to do it, as YYYY-MM-DD.'),
  weekday: z.string().describe('The day of the week it is, in Italian: check it against what the person said.'),
  note: z.string().optional().describe('What helps to do it.'),
  done: z.boolean().describe('Whether it is done.'),
});
