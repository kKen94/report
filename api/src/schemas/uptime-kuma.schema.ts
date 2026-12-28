import { z } from 'zod';

/** What Uptime Kuma answers about a status page, as far as the api reads it. */

/** The page: its groups, in order, with what each watches. */
export const statusPageAnswerSchema = z.object({
  publicGroupList: z.array(
    z.object({ name: z.string(), monitorList: z.array(z.object({ id: z.int(), name: z.string() })) }),
  ),
});

/**
 * The last beats of everything it watches, by its number, from the oldest. Their hours are written as a database does,
 * `2027-01-04 08:15:00.123`, and are of Greenwich.
 */
export const beatsAnswerSchema = z.object({
  heartbeatList: z.record(
    z.string(),
    z.array(
      z.object({
        status: z.int(),
        time: z
          .string()
          .transform(time => new Date(`${time.replace(' ', 'T').replace(/Z$/, '')}Z`))
          .refine(at => !Number.isNaN(at.getTime()), 'Not a moment'),
      }),
    ),
  ),
});
