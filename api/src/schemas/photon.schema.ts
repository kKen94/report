import { z } from 'zod';

/** What Photon answers about a point, as far as the api reads it: the things next to it, each with where it is. */
export const namesAnswerSchema = z.object({
  features: z.array(
    z.object({
      properties: z.object({
        name: z.string().optional(),
        // The town, or the city: one that is far from any has none.
        city: z.string().optional(),
        county: z.string().optional(),
        state: z.string().optional(),
      }),
    }),
  ),
});
