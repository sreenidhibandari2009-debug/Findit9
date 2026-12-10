import { GeoPoint } from '../types';

export interface CampusZone extends GeoPoint {
  id: string;
  description: string;
}

// Centered on a cohesive campus / event grounds layout (17.4450, 78.3490)
export const CAMPUS_CENTER: [number, number] = [17.4452, 78.3492];

export const NAMED_ZONES: CampusZone[] = [
  {
    id: 'main-gate',
    zoneName: 'Main Gate',
    lat: 17.4432,
    lng: 78.3474,
    description: 'Primary campus security entrance & shuttle bay',
  },
  {
    id: 'library',
    zoneName: 'Library',
    lat: 17.4458,
    lng: 78.3495,
    description: 'Central Reading Hall & 2nd floor study carrels',
  },
  {
    id: 'canteen',
    zoneName: 'Canteen',
    lat: 17.4446,
    lng: 78.3509,
    description: 'South Food Court & outdoor stone seating',
  },
  {
    id: 'auditorium',
    zoneName: 'Auditorium',
    lat: 17.4469,
    lng: 78.3481,
    description: 'Main Event Hall, lobby & coat check',
  },
  {
    id: 'parking',
    zoneName: 'Parking',
    lat: 17.4429,
    lng: 78.3504,
    description: 'East Visitor & Two-Wheeler Parking Lot',
  },
  {
    id: 'student-union',
    zoneName: 'Student Union',
    lat: 17.4453,
    lng: 78.3486,
    description: 'Glass Atrium & Central Help Desk',
  },
];

export function haversineMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(h))));
}

export function findNearestZone(lat: number, lng: number): string {
  let best = NAMED_ZONES[0].zoneName;
  let bestDist = Infinity;
  for (const z of NAMED_ZONES) {
    const d = haversineMeters({ lat, lng }, z);
    if (d < bestDist) {
      bestDist = d;
      best = z.zoneName;
    }
  }
  return bestDist < 120 ? best : `${best} (~${bestDist} m)`;
}

export function googleMapsDirectionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}
