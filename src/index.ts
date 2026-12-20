import type { Position } from 'geojson';
import ngeohash from 'ngeohash';
import type { BBox } from './helpers/geohash';
import { traverseGeohashes } from './helpers/traversal';
import {
  validateBBox,
  validatePosition,
  validatePrecision,
  validateSamePrecisionGeohashes,
} from './helpers/validator';

export type { BBox };

/**
 * Finds the geohashes of a given precision along the straight segment between two coordinates.
 *
 * @param pointA - Starting coordinate as `[lon, lat]`.
 * @param pointB - Ending coordinate as `[lon, lat]`.
 * @param precision - Integer geohash precision from `1` to `12`.
 * @returns Deduplicated geohashes in first-contact order, including boundary contacts.
 * @throws {ValiError} If `precision`, `pointA`, or `pointB` is invalid.
 */
export function getGeohashesBetweenCoordinates(
  pointA: Position,
  pointB: Position,
  precision: number
): string[] {
  validatePrecision(precision);

  validatePosition(pointA);

  validatePosition(pointB);

  return traverseGeohashes(pointA, pointB, precision);
}

/**
 * Finds the geohashes between a starting and an ending geohash of the same precision.
 *
 * @param geohashStart - Starting geohash (case-insensitive base32).
 * @param geohashEnd - Ending geohash of the same length (case-insensitive base32).
 * @param includeStartEnd - Whether to include `geohashStart` and `geohashEnd` in the result. Defaults to `false`.
 * @returns List of lowercase geohashes between start and end.
 * @throws {ValiError} If either geohash is invalid or their lengths differ.
 */
export function getGeohashesBetweenTwoGeohashes(
  geohashStart: string,
  geohashEnd: string,
  includeStartEnd = false
): string[] {
  validateSamePrecisionGeohashes(geohashStart, geohashEnd);

  const normalizedStart = geohashStart.toLowerCase();
  const normalizedEnd = geohashEnd.toLowerCase();

  const pointA = ngeohash.decode(normalizedStart);
  const pointB = ngeohash.decode(normalizedEnd);

  const geohashesBetween = getGeohashesBetweenCoordinates(
    [pointA.longitude, pointA.latitude],
    [pointB.longitude, pointB.latitude],
    normalizedStart.length
  );

  return includeStartEnd === true
    ? geohashesBetween
    : geohashesBetween.filter((geohash) => ![normalizedStart, normalizedEnd].includes(geohash));
}

/**
 * Finds the geohashes of a given precision that form the perimeter ring of a bounding box.
 * Supports RFC 7946 antimeridian-crossing bounding boxes where `minLon > maxLon`.
 *
 * @param bbox - Bounding box as `[minLon, minLat, maxLon, maxLat]`.
 * @param precision - Integer geohash precision from `1` to `12`.
 * @returns Deduplicated list of geohashes along the bounding-box perimeter.
 * @throws {RangeError | ValiError} If `bbox` or `precision` is invalid.
 */
export function getBBoxRingGeohashes(bbox: BBox, precision: number): string[] {
  validateBBox(bbox);
  const [minLon, minLat, maxLon, maxLat] = bbox;
  const sw: Position = [minLon, minLat];
  const se: Position = [maxLon, minLat];
  const nw: Position = [minLon, maxLat];
  const ne: Position = [maxLon, maxLat];

  const edges: [Position, Position][] =
    minLon <= maxLon
      ? [
          [nw, ne],
          [ne, se],
          [se, sw],
          [sw, nw],
        ]
      : [
          [nw, [180, maxLat]],
          [[-180, maxLat], ne],
          [ne, se],
          [se, [-180, minLat]],
          [[180, minLat], sw],
          [sw, nw],
        ];

  const uniqueGeohashes = edges.reduce((acc, [start, end]) => {
    const geohashesBetween = getGeohashesBetweenCoordinates(start, end, precision);

    geohashesBetween.forEach((geohash) => {
      acc.add(geohash);
    });

    return acc;
  }, new Set<string>());

  return Array.from(uniqueGeohashes);
}
