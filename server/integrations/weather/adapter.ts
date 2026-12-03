import type { WeatherClaimCheckResult, WeatherIntelligenceItem } from '../../../shared/types/index.ts';

interface NwsAlertFeature {
  id: string;
  properties?: {
    event?: string;
    headline?: string;
    description?: string;
    areaDesc?: string;
    sent?: string;
    effective?: string;
    expires?: string;
    senderName?: string;
    certainty?: string;
    severity?: string;
    status?: string;
    messageType?: string;
    '@id'?: string;
  };
}

interface NhcStorm {
  id?: string;
  name?: string;
  classification?: string;
  intensity?: string;
  movementDir?: string;
  movementSpeed?: string;
  lastUpdate?: string;
  publicAdvisory?: { url?: string };
}

interface MetNoForecast {
  properties?: {
    meta?: { updated_at?: string };
    timeseries?: Array<{
      time?: string;
      data?: {
        instant?: {
          details?: {
            air_temperature?: number;
            wind_speed?: number;
            relative_humidity?: number;
          };
        };
        next_6_hours?: {
          details?: {
            precipitation_amount?: number;
          };
        };
      };
    }>;
  };
}

const GLOBAL_WATCH_HUBS: Array<{
  id: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  timezone: string;
}> = [
  { id: 'karachi', city: 'Karachi', country: 'Pakistan', lat: 24.8607, lon: 67.0011, timezone: 'Asia/Karachi' },
  { id: 'tokyo', city: 'Tokyo', country: 'Japan', lat: 35.6762, lon: 139.6503, timezone: 'Asia/Tokyo' },
  { id: 'london', city: 'London', country: 'United Kingdom', lat: 51.5072, lon: -0.1276, timezone: 'Europe/London' },
  { id: 'sydney', city: 'Sydney', country: 'Australia', lat: -33.8688, lon: 151.2093, timezone: 'Australia/Sydney' },
];

export async function fetchLiveOfficialWeatherAlerts(limit = 6): Promise<{
  items: WeatherIntelligenceItem[];
  sourceStatus: 'live' | 'unavailable';
  errorMessage?: string;
}> {
  const retrievedTime = new Date().toISOString();
  const items: WeatherIntelligenceItem[] = [];
  const feedErrors: string[] = [];

  // 1. Global Official Meteorological Forecasts (MET Norway / ECMWF Global Grid)
  const metHubs = GLOBAL_WATCH_HUBS.slice(0, Math.min(3, GLOBAL_WATCH_HUBS.length));
  await Promise.all(
    metHubs.map(async (hub) => {
      try {
        const url = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${hub.lat}&lon=${hub.lon}`;
        const res = await fetch(url, {
          headers: {
            'User-Agent': 'WeatherScope24-AICEO/1.0 (newsroom-intelligence@weatherscope24.local)',
            Accept: 'application/json',
          },
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) {
          feedErrors.push(`MET Norway (${hub.city}) HTTP ${res.status}`);
          return;
        }
        const data = (await res.json()) as MetNoForecast;
        const updatedAt = data.properties?.meta?.updated_at || retrievedTime;
        const series = data.properties?.timeseries || [];
        const first = series[0];
        const next6 = series[1];
        const tempC = first?.data?.instant?.details?.air_temperature;
        const windMs = first?.data?.instant?.details?.wind_speed;
        const precipMm = first?.data?.next_6_hours?.details?.precipitation_amount;
        const forecastStart = first?.time || retrievedTime;
        const forecastEnd = next6?.time || forecastStart;

        if (typeof tempC === 'number') {
          items.push({
            id: `metno_${hub.id}`,
            title: `${hub.city}, ${hub.country} Official Model Forecast`,
            publisher: 'MET Norway (Norwegian Meteorological Institute)',
            sourceUrl: url,
            classification: 'official_forecast',
            weatherCategory: 'forecast',
            forecastPeriod: `${forecastStart} to ${forecastEnd}`,
            location: `${hub.city}, ${hub.country}`,
            eventTime: forecastStart,
            publishedTime: updatedAt,
            retrievedTime,
            timezone: hub.timezone,
            confidence: 'high',
            limitations:
              'Official numerical forecast grid point; not an active severe weather warning or casualty report.',
            summary: `Forecast snapshot: ${tempC} C, wind ${typeof windMs === 'number' ? windMs : 'N/A'} m/s, 6h precip ${typeof precipMm === 'number' ? precipMm : 0} mm.`,
          });
        }
      } catch (err) {
        feedErrors.push(`MET Norway (${hub.city}): ${err instanceof Error ? err.message : 'timeout'}`);
      }
    })
  );

  // 2. NOAA National Hurricane Center Active Tropical Cyclones
  try {
    const nhcUrl = 'https://www.nhc.noaa.gov/CurrentStorms.json';
    const nhcRes = await fetch(nhcUrl, {
      headers: {
        'User-Agent': 'WeatherScope24-AICEO/1.0 (newsroom-intelligence@weatherscope24.local)',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(5000),
    });
    if (nhcRes.ok) {
      const nhcJson = (await nhcRes.json()) as { activeStorms?: NhcStorm[] };
      const storms = Array.isArray(nhcJson.activeStorms) ? nhcJson.activeStorms : [];
      for (const storm of storms.slice(0, 2)) {
        items.push({
          id: `nhc_${storm.id || storm.name || 'storm'}`,
          title: `Official Tropical Cyclone Advisory: ${storm.classification || 'System'} ${storm.name || 'Unnamed'}`,
          publisher: 'NOAA National Hurricane Center',
          sourceUrl: storm.publicAdvisory?.url || nhcUrl,
          classification: 'official_forecast',
          weatherCategory: 'warning',
          forecastPeriod: storm.lastUpdate ? `Issued ${storm.lastUpdate}` : 'Active Advisory Window',
          location: 'Atlantic / Eastern & Central Pacific Basin',
          eventTime: storm.lastUpdate || retrievedTime,
          publishedTime: storm.lastUpdate || retrievedTime,
          retrievedTime,
          timezone: 'UTC',
          confidence: 'high',
          limitations: 'Official NHC basin bulletin. Track cones represent forecast uncertainty, not guaranteed landfall.',
          summary: `Intensity: ${storm.intensity || 'Reported in bulletin'} · Movement: ${storm.movementDir || 'N/A'} ${storm.movementSpeed || ''}.`,
        });
      }
    }
  } catch (err) {
    feedErrors.push(`NOAA NHC: ${err instanceof Error ? err.message : 'timeout'}`);
  }

  // 3. NOAA/NWS Official U.S. Observations & Warnings
  try {
    const response = await fetch(
      'https://api.weather.gov/alerts/active?status=actual&message_type=alert',
      {
        headers: {
          'User-Agent': 'WeatherScope24-AICEO/1.0 (newsroom-intelligence@weatherscope24.local)',
          Accept: 'application/geo+json',
        },
        signal: AbortSignal.timeout(6000),
      }
    );

    if (response.ok) {
      const data = (await response.json()) as { features?: NwsAlertFeature[] };
      const features = Array.isArray(data.features) ? data.features : [];
      for (let idx = 0; idx < Math.min(features.length, Math.max(2, limit - items.length)); idx += 1) {
        const f = features[idx];
        const p = f.properties || {};
        const certainty = (p.certainty || '').toLowerCase();
        const isObserved = certainty === 'observed';
        const isWarning = /warning|emergency/i.test(p.event || '');
        const classification: WeatherIntelligenceItem['classification'] = isObserved
          ? 'confirmed_observation'
          : 'official_forecast';
        const weatherCategory: WeatherIntelligenceItem['weatherCategory'] = isObserved
          ? 'observed'
          : isWarning
          ? 'warning'
          : 'forecast';
        const confidence: WeatherIntelligenceItem['confidence'] =
          isObserved || certainty === 'likely' ? 'high' : 'moderate';

        items.push({
          id: f.id || `nws_${idx}`,
          title: p.headline || p.event || 'Official NWS Weather Bulletin',
          publisher: p.senderName || 'NOAA National Weather Service',
          sourceUrl: p['@id'] || 'https://api.weather.gov/alerts/active',
          classification,
          weatherCategory,
          forecastPeriod: p.effective && p.expires ? `${p.effective} to ${p.expires}` : p.effective || 'Active Bulletin Window',
          location: p.areaDesc ? p.areaDesc.slice(0, 110) : 'United States / NWS Coverage Area',
          eventTime: p.effective || p.sent || retrievedTime,
          publishedTime: p.sent || retrievedTime,
          retrievedTime,
          timezone: 'UTC',
          confidence,
          limitations: `Certainty: ${p.certainty || 'Unspecified'} · Severity: ${p.severity || 'Unspecified'}. Covers U.S. jurisdictions; paired with MET Norway for global forecasts.`,
          summary: (p.description || p.headline || 'No detailed description provided by source.').slice(0, 340),
        });
      }
    } else {
      feedErrors.push(`NOAA/NWS HTTP ${response.status}`);
    }
  } catch (err) {
    feedErrors.push(`NOAA/NWS: ${err instanceof Error ? err.message : 'timeout'}`);
  }

  if (items.length === 0) {
    return {
      items: [],
      sourceStatus: 'unavailable',
      errorMessage: feedErrors.join(' | ') || 'Unable to reach official global meteorological feeds.',
    };
  }

  return { items: items.slice(0, Math.max(limit, 6)), sourceStatus: 'live' };
}

/**
 * Deterministic weather editorial & anti-fabrication guard:
 * - Verifies sourceUrl, publishedTime, location, and forecastPeriod provenance
 * - Rejects casualty claims or numerical meteorological figures absent from cited sources
 * - Flags turning uncertain forecasts into confirmed events
 */
export function verifyWeatherClaimIntegrity(input: {
  draftText: string;
  sources: WeatherIntelligenceItem[];
}): WeatherClaimCheckResult {
  const warnings: string[] = [];
  const unverifiedFigures: string[] = [];
  const forecastCertaintyFlags: string[] = [];

  const provenanceComplete =
    input.sources.length > 0 &&
    input.sources.every(
      (s) =>
        Boolean(s.sourceUrl?.startsWith('https://')) &&
        Boolean(s.publishedTime) &&
        Boolean(s.location) &&
        Boolean(s.forecastPeriod || s.eventTime)
    );

  if (!provenanceComplete) {
    warnings.push('Missing required meteorological provenance (HTTPS sourceUrl, publishedTime, location, or forecastPeriod).');
  }

  // Build corpus of verified numeric tokens from official sources
  const verifiedSourceText = input.sources
    .map((s) => `${s.title} ${s.summary} ${s.limitations} ${s.publishedTime} ${s.forecastPeriod || ''}`)
    .join(' ');
  const verifiedNumbers = new Set((verifiedSourceText.match(/-?\d+(?:\.\d+)?/g) || []).map((n) => n.trim()));

  // Check metric/imperial weather measurements and casualty claims in draftText
  const metricMatches =
    input.draftText.match(
      /-?\d+(?:\.\d+)?(?:\s*°\s*[CF]\b|\s+(?:degrees?\s+[CF]|celsius|fahrenheit|mm|cm|inch(?:es)?|mph|km\/h|knots|m\/s|deaths|fatalities|casualties|killed)\b)/gi
    ) || [];
  for (const m of metricMatches) {
    const num = (m.match(/-?\d+(?:\.\d+)?/) || [''])[0];
    if (/deaths|fatalities|casualties|killed/i.test(m) && !verifiedSourceText.toLowerCase().includes(num)) {
      unverifiedFigures.push(`Unverified casualty/fatality figure: "${m.trim()}"`);
    } else if (num && !verifiedNumbers.has(num)) {
      unverifiedFigures.push(`Unverified weather measurement not in cited official feed: "${m.trim()}"`);
    }
  }

  const hasForecastOnly = input.sources.some((s) => s.classification === 'official_forecast');
  if (
    hasForecastOnly &&
    /\b(guaranteed to hit|confirmed landfall|100% certain|definitely will strike)\b/i.test(input.draftText)
  ) {
    forecastCertaintyFlags.push('Draft presents an official forecast as a guaranteed/confirmed event.');
  }

  if (unverifiedFigures.length > 0) {
    warnings.push(...unverifiedFigures);
  }
  if (forecastCertaintyFlags.length > 0) {
    warnings.push(...forecastCertaintyFlags);
  }

  return {
    passed: provenanceComplete && unverifiedFigures.length === 0 && forecastCertaintyFlags.length === 0,
    warnings,
    unverifiedFigures,
    forecastCertaintyFlags,
    provenanceComplete,
  };
}
