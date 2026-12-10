import { describe, expect, it } from 'vitest';
import {
  findNearestZone,
  googleMapsDirectionsUrl,
  haversineMeters,
  NAMED_ZONES,
} from '../utils/geo';

describe('Geospatial Utilities', () => {
  it('computes 0 meters for identical coordinates and realistic campus distances', () => {
    const library = NAMED_ZONES.find((z) => z.zoneName === 'Library')!;
    const canteen = NAMED_ZONES.find((z) => z.zoneName === 'Canteen')!;

    expect(haversineMeters(library, library)).toBe(0);
    const dist = haversineMeters(library, canteen);
    expect(dist).toBeGreaterThan(100);
    expect(dist).toBeLessThan(500);
  });

  it('resolves nearest named campus zone', () => {
    const mainGate = NAMED_ZONES.find((z) => z.zoneName === 'Main Gate')!;
    expect(findNearestZone(mainGate.lat, mainGate.lng)).toBe('Main Gate');
  });

  it('constructs safe https Google Maps directions URLs', () => {
    const url = googleMapsDirectionsUrl(17.4452, 78.3492);
    expect(url.startsWith('https://www.google.com/maps/dir/')).toBe(true);
    expect(url).toContain('17.4452,78.3492');
  });
});
