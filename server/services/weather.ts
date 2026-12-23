/** External API: the Open-Meteo forecast (https://open-meteo.com), used to advise on terrace seating. */
import { TIMEZONE } from '../../src/lib/config';
import type { Forecast } from '../../src/lib/types';
import { config } from '../config/env';

type Daily = { time: string[]; weather_code: number[]; temperature_2m_max: number[]; temperature_2m_min: number[]; precipitation_probability_max: (number | null)[] };
const cache = new Map<string, { at: number; days: Daily }>();

async function daily(lat: number, lon: number): Promise<Daily> {
  const key = `${lat},${lon}`, hit = cache.get(key);
  if (hit && Date.now() - hit.at < 30 * 60_000) return hit.days;
  const url = new URL(config.weatherUrl);
  url.search = new URLSearchParams({ latitude: String(lat), longitude: String(lon), timezone: TIMEZONE, forecast_days: '16', daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' }).toString();
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`Weather service answered ${res.status}`);
  const days = ((await res.json()) as { daily: Daily }).daily;
  cache.set(key, { at: Date.now(), days });
  return days;
}

/** A forecast is a nicety: any failure simply reports it as unavailable. */
export async function forecast(date: string, lat: number, lon: number): Promise<Forecast> {
  try {
    const d = await daily(lat, lon), i = d.time.indexOf(date);
    if (i < 0) return { available: false };
    const max = Math.round(d.temperature_2m_max[i]), min = Math.round(d.temperature_2m_min[i]), rain = d.precipitation_probability_max[i] ?? 0;
    return { available: true, max, min, rain, terrace: rain < 30 && max >= 18 && max <= 36 && min >= 10 };
  } catch (e) {
    console.warn(`Forecast unavailable: ${(e as Error).message}`);
    return { available: false };
  }
}
