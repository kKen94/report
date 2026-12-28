import { z } from 'zod';

/** What TomTom answers about an address, as far as the api reads it: the best first, with how sure it is of each. */
export const addressesAnswerSchema = z.object({
  results: z.array(
    z.object({
      type: z.string(),
      matchConfidence: z.object({ score: z.number() }).optional(),
      position: z.object({ lat: z.number(), lon: z.number() }),
    }),
  ),
});

/** What TomTom answers about a way: when to leave, and how long it takes with the traffic. */
export const routesAnswerSchema = z.object({
  routes: z.tuple([
    z.object({
      summary: z.object({
        travelTimeInSeconds: z.number().nonnegative(),
        departureTime: z.iso.datetime({ offset: true }).transform(text => new Date(text)),
      }),
    }),
  ]),
});
