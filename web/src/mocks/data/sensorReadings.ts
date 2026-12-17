import type {
  ReadingsInterval,
  SensorReadingPoint,
  SensorReadingsResponse,
} from '../../services/types';
import { MOCK_NOW_ISO } from './master';
import { MOCK_SENSORS } from './sensors';

// Membangkitkan deret pembacaan sensor deterministik untuk rentang 24 jam, 7 hari, atau 30 hari
export function buildMockSensorReadings(
  code: string,
  interval: ReadingsInterval,
): SensorReadingsResponse | null {
  const sensor = MOCK_SENSORS.find((item) => item.code === code);
  if (!sensor || !sensor.latest) return null;

  const count = interval === 'raw' ? 24 : interval === '1h' ? 28 : 30;
  const stepMs =
    interval === 'raw' ? 60 * 60 * 1000 : interval === '1h' ? 6 * 60 * 60 * 1000 : 86400000;
  const endMs = Date.parse(MOCK_NOW_ISO);
  const points: SensorReadingPoint[] = [];

  for (let i = count - 1; i >= 0; i -= 1) {
    const t = new Date(endMs - i * stepMs).toISOString();
    // Sensor offline menyisakan celah (null) pada 2 titik terakhir
    if (sensor.is_offline && i < 2) {
      points.push({
        t,
        soil_moisture: null,
        soil_ph: null,
        temperature: null,
        air_humidity: null,
      });
      continue;
    }

    const wave = Math.sin((i / 4) * Math.PI);
    points.push({
      t,
      soil_moisture: Number((sensor.latest.soil_moisture + wave * 1.4).toFixed(2)),
      soil_ph: Number((sensor.latest.soil_ph + wave * 0.06).toFixed(2)),
      temperature: Number((sensor.latest.temperature + wave * 1.8).toFixed(2)),
      air_humidity: Number((sensor.latest.air_humidity - wave * 3.1).toFixed(2)),
    });
  }

  return {
    sensor: { code: sensor.code, label: sensor.label },
    interval,
    points,
  };
}
