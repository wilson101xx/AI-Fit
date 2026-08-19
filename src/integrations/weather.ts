import { heatIndexC } from "../lib/heat";
import type { WeatherConditions, WeatherProvider } from "./types";

export class OpenMeteoProvider implements WeatherProvider {
  id = "open-meteo";

  async getConditions(input: { lat: number; lng: number; startedAt: string }): Promise<WeatherConditions> {
    const started = new Date(input.startedAt);
    const date = started.toISOString().slice(0, 10);
    const url = new URL("https://archive-api.open-meteo.com/v1/archive");
    url.searchParams.set("latitude", String(input.lat));
    url.searchParams.set("longitude", String(input.lng));
    url.searchParams.set("start_date", date);
    url.searchParams.set("end_date", date);
    url.searchParams.set("hourly", "temperature_2m,relative_humidity_2m,wind_speed_10m");
    url.searchParams.set("wind_speed_unit", "kmh");
    url.searchParams.set("timezone", "auto");

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Open-Meteo request failed (${response.status}).`);
    }
    const json = (await response.json()) as {
      hourly?: {
        time: string[];
        temperature_2m: Array<number | null>;
        relative_humidity_2m: Array<number | null>;
        wind_speed_10m: Array<number | null>;
      };
    };
    const hours = json.hourly?.time ?? [];
    const hourStamp = started.toISOString().slice(0, 13);
    let index = hours.findIndex((stamp) => stamp.startsWith(hourStamp));
    if (index < 0) index = Math.min(6, Math.max(0, hours.length - 1));

    const tempC = json.hourly?.temperature_2m[index] ?? null;
    const humidityPct = json.hourly?.relative_humidity_2m[index] ?? null;
    const windKph = json.hourly?.wind_speed_10m[index] ?? null;
    const hi = tempC != null && humidityPct != null ? heatIndexC(tempC, humidityPct) : null;

    return {
      tempC,
      humidityPct,
      windKph,
      heatIndexC: hi,
      summary: hi != null && hi >= 32 ? "Hot / humid at session start" : "Fetched at session start",
      source: "open-meteo",
    };
  }
}

export class UnconfiguredWeatherProvider implements WeatherProvider {
  id = "none";

  async getConditions(): Promise<WeatherConditions> {
    throw new Error("No live weather provider configured. Seeded activities already store conditions.");
  }
}

export function getWeatherProvider(): WeatherProvider {
  const name = process.env.WEATHER_PROVIDER ?? "open-meteo";
  if (name === "off" || name === "none") return new UnconfiguredWeatherProvider();
  return new OpenMeteoProvider();
}
