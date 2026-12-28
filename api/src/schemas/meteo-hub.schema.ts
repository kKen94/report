import { z } from 'zod';

/**
 * What Meteo-Hub answers about the stations of a stretch of map, as far as the api reads it: where each one is, and what
 * it has measured. The temperatures are in kelvins, and the moments of Greenwich, without saying so.
 */
export const stationsAnswerSchema = z.object({
  data: z.array(
    z.object({
      stat: z.object({ lat: z.number(), lon: z.number() }),
      prod: z.array(
        z.object({
          val: z.array(
            z.object({
              val: z.number().nullable(),
              ref: z
                .string()
                .transform(ref => new Date(`${ref}Z`))
                .refine(at => !Number.isNaN(at.getTime()), 'Not a moment'),
            }),
          ),
        }),
      ),
    }),
  ),
});
