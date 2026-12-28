/** What Open-Meteo answers with for two hours and a day, as it does with `timeformat=unixtime`. */
export const FORECAST_ANSWER = {
  latitude: 43.8,
  current: { time: 1_799_053_200, interval: 900, temperature_2m: 4.6, weather_code: 3, cloud_cover: 100 },
  hourly: {
    time: [1_799_017_200, 1_799_020_800],
    temperature_2m: [3.1, null],
    weather_code: [3, 61],
    cloud_cover: [100, 95],
    precipitation_probability: [0, 55],
    wind_gusts_10m: [31.7, null],
  },
  daily: {
    time: [1_799_017_200],
    temperature_2m_min: [1.2],
    temperature_2m_max: [7.9],
    sunrise: [1_799_045_220],
    sunset: [1_799_077_800],
    daylight_duration: [32_580.5],
  },
};
