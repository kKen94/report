import { z } from 'zod';
import { CONSTANTS } from '@constants';

/**
 * The Zod schemas of the trips, which their MCP tools share. The descriptions are what the assistant reads; the rules,
 * such as a stay inside the days of its trip, are in the service alone.
 */

/** The name to look for a place by. */
export const placeNameSchema = z
  .string()
  .trim()
  .min(2)
  .max(CONSTANTS.PLACES.NAME_LENGTH)
  .describe(
    'The name of the town they arrive at, or how it begins, in Italian: "Lisbona". A country is not found, and a large ' +
      'island is a point in its middle, often a mountain: when the person has said no more, ask them which town.',
  );

/** The number of a place. */
export const placeIdSchema = z
  .int()
  .describe('The id of the place they arrive at, as find_places gives it: the hour and the light are the ones there.');

/** A place, as the assistant reads it. */
export const assistantPlaceSchema = z.object({
  id: z.int().describe('The id add_trip and change_trip take.'),
  name: z.string().describe('Its name.'),
  area: z.string().optional().describe('Where it is, to tell it from others of the same name.'),
  timeZone: z.string().describe('Its time zone.'),
});

/** The id of a trip. */
export const tripIdSchema = z.int().describe('The id of the trip, as list_trips gives it.');

/** What a trip is called. */
export const tripNameSchema = z
  .string()
  .describe('What the person calls the trip, as the app shows it: "Lisbona", "Cammino di Santiago".')
  .meta({ maxLength: CONSTANTS.TRIPS.NAME_LENGTH });

/** The days of a trip. */
export const tripFirstDaySchema = z.string().describe('The day they leave, as YYYY-MM-DD.');
export const tripLastDaySchema = z.string().describe('The day they come back, as YYYY-MM-DD, today or later.');

/** What helps on a trip. */
export const tripNoteSchema = z
  .string()
  .describe('What helps to have at hand on the trip, in Italian: a booking code, a number to call, what to bring.')
  .meta({ maxLength: CONSTANTS.TRIPS.NOTE_LENGTH });

/** A place to sleep, as the assistant writes it. */
export const stayInputSchema = z
  .object({
    name: z
      .string()
      .describe('The hotel or the house, as the booking calls it.')
      .meta({ maxLength: CONSTANTS.TRIPS.STAYS.NAME_LENGTH }),
    where: z
      .string()
      .optional()
      .describe('Its address, or what helps to find it.')
      .meta({ maxLength: CONSTANTS.TRIPS.STAYS.WHERE_LENGTH }),
    from: z.string().describe('The day they arrive, as YYYY-MM-DD, in the days of the trip.'),
    to: z.string().describe('The day they leave it, as YYYY-MM-DD: the last night is the one before.'),
    cancelBy: z
      .string()
      .optional()
      .describe(
        'The last day to cancel it without paying, as YYYY-MM-DD, there; the app reminds the person two days before. ' +
          'Leave it out when the booking cannot be cancelled, or nobody has said.',
      ),
    note: z
      .string()
      .optional()
      .describe('What helps to have at hand there, in Italian: how to get in, a booking code, breakfast.')
      .meta({ maxLength: CONSTANTS.TRIPS.STAYS.NOTE_LENGTH }),
  })
  .strict();

/** A trip, as the assistant reads it. */
export const tripSchema = z.object({
  id: tripIdSchema,
  name: z.string().describe('What the person calls it.'),
  place: z.string().describe('The place they arrive at, with where it is: check it is the one the person means.'),
  firstDay: z.string().describe('The day they leave, as YYYY-MM-DD.'),
  firstWeekday: z.string().describe('The day of the week it is, in Italian: check it against what the person said.'),
  lastDay: z.string().describe('The day they come back, as YYYY-MM-DD.'),
  lastWeekday: z.string().describe('The day of the week it is, in Italian.'),
  note: z.string().optional().describe('What helps to have at hand.'),
  stays: z
    .array(
      z.object({
        name: z.string().describe('The hotel or the house.'),
        where: z.string().optional().describe('Its address, or what helps to find it.'),
        from: z.string().describe('The day they arrive, as YYYY-MM-DD.'),
        to: z.string().describe('The day they leave it, as YYYY-MM-DD.'),
        nights: z.int().describe('How many nights it is: check it against the booking.'),
        cancelBy: z.string().optional().describe('The last day to cancel it without paying, as YYYY-MM-DD.'),
        note: z.string().optional().describe('What helps to have at hand there.'),
      }),
    )
    .describe('Where they sleep, in the order of the days.'),
});
