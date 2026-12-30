import { z } from 'zod';

/** What Open-Meteo answers, as far as the api reads it: an answer of another shape stops in the integration. */

/** A measure: `null` where nobody knows it. */
const measureSchema = z.number().nullable();

/** The weather of a place: the reading of the moment, then the hours and the days, a list for each measure. */
export const forecastAnswerSchema = z.object({
  current: z.object({
    time: z.number(),
    temperature_2m: measureSchema,
    weather_code: measureSchema,
    cloud_cover: measureSchema,
    apparent_temperature: measureSchema,
    relative_humidity_2m: measureSchema,
    wind_speed_10m: measureSchema,
    wind_direction_10m: measureSchema,
  }),
  hourly: z.object({
    time: z.array(z.number()).min(1),
    temperature_2m: z.array(measureSchema),
    weather_code: z.array(measureSchema),
    cloud_cover: z.array(measureSchema),
    precipitation_probability: z.array(measureSchema),
    wind_gusts_10m: z.array(measureSchema),
    apparent_temperature: z.array(measureSchema),
    relative_humidity_2m: z.array(measureSchema),
    wind_speed_10m: z.array(measureSchema),
    wind_direction_10m: z.array(measureSchema),
    precipitation: z.array(measureSchema),
    snowfall: z.array(measureSchema),
    uv_index: z.array(measureSchema),
  }),
  daily: z.object({
    time: z.array(z.number()).min(1),
    temperature_2m_min: z.array(measureSchema),
    temperature_2m_max: z.array(measureSchema),
    sunrise: z.array(measureSchema),
    sunset: z.array(measureSchema),
    daylight_duration: z.array(measureSchema),
  }),
});

/** The temperatures at some points, in the order they were asked for: each with how high the point is. */
export const pointsAnswerSchema = z.array(
  z.object({
    elevation: z.number(),
    hourly: z.object({ time: z.array(z.number()), temperature_2m: z.array(measureSchema) }),
  }),
);

/** The time zone kept at a point. */
export const zoneAnswerSchema = z.object({ timezone: z.string().min(1) });

/** A place, by its number. */
export const placeAnswerSchema = z.object({
  id: z.int(),
  name: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  // What it is, as GeoNames says it: `PPL` and the like for a town, `PCLI` for a country, `ADM1` for a region.
  feature_code: z.string().optional(),
  // A place without a zone, such as an ocean, has no hour to show.
  timezone: z.string().optional(),
  admin1: z.string().optional(),
  admin2: z.string().optional(),
  country: z.string().optional(),
});

/** The places of a name. With nothing to give, it leaves the list out. */
export const placesAnswerSchema = z.object({ results: z.array(placeAnswerSchema).default([]) });
