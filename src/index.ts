import type { Position } from 'geojson';
import ngeohash from 'ngeohash';
import type { BBox } from './helpers/geohash.js';
import { traverseGeohashes } from './helpers/traversal.js';
import {
  validateBBox,
  validatePosition,
  validatePrecision,
  validateSamePrecisionGeohashes,
} from './helpers/validator.js';

/**
 * Finds the geohashes of a given precision between two coordinates
 *
 * @export
 * @param {Position} pointA Starting coordinate [lon, lat]
 * @param {Position} pointB End coordinate [lon, lat]
 * @param {number} precision Desired geohash precision
 * @return {string[]} The list of geohashes between those coords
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
 * Gets a list of geohashes between a starting and end geohash
 * Both geohashes should be of the same precision
 *
 * @export
 * @param {string} geohashStart The starting geohash
 * @param {string} geohashEnd The ending geohash
 * @param {boolean} [includeStartEnd=false] Whether to include starting and ending geohash in the returned list
 * @return {string[]} The list of geohashes between start and end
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
 * Find the geohashes of a given precision that form a BBox ring
 *
 * @export
 * @param {BBox} bbox The BBox to find the ring geohashes
 * @param {number} precision Precision for the geohashes
 * @returns {string[]} Geohashes list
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
