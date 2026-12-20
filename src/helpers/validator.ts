import type { Position } from 'geojson';
import {
  check,
  finite,
  integer,
  maxValue,
  minValue,
  number,
  parse,
  pipe,
  string,
  tuple,
} from 'valibot';

const precisionMessage = 'Precision should be a number between 1 and 12';
const precisionSchema = pipe(
  number(precisionMessage),
  integer(precisionMessage),
  minValue(1, precisionMessage),
  maxValue(12, precisionMessage),
);
const positionSchema = tuple([
  pipe(number(), finite(), minValue(-180), maxValue(180)),
  pipe(number(), finite(), minValue(-90), maxValue(90)),
]);
const base32Regex = /^[0-9bcdefghjkmnpqrstuvwxyz]+$/i;
const geohashSchema = pipe(
  string(),
  check(
    (value) => base32Regex.test(value),
    'Geohashes must be non-empty valid base32 strings',
  ),
);
const geohashPairSchema = pipe(
  tuple([geohashSchema, geohashSchema]),
  check(
    ([start, end]) => start.length === end.length,
    'Both geohashes should be of the same length',
  ),
);
const bboxSchema = pipe(
  tuple([
    pipe(number(), finite(), minValue(-180), maxValue(180)),
    pipe(number(), finite(), minValue(-90), maxValue(90)),
    pipe(number(), finite(), minValue(-180), maxValue(180)),
    pipe(number(), finite(), minValue(-90), maxValue(90)),
  ]),
  check(
    ([, minLat, , maxLat]) => minLat <= maxLat,
    'BBox minLat must be less than or equal to maxLat',
  ),
  check(
    ([minLon, , maxLon]) => minLon <= maxLon,
    'BBox minLon must be less than or equal to maxLon (antimeridian-crossing bboxes are not supported)',
  ),
);

/**
 * @param precision - Integer geohash precision from 1 to 12.
 * @throws {ValiError} If precision is outside the supported range or not an integer.
 */
export function validatePrecision(precision: number): void {
  parse(precisionSchema, precision);
}

/**
 * @param point - Coordinate with longitude and latitude, optionally altitude.
 * @throws {ValiError} If longitude or latitude is missing, non-finite or out of range.
 */
export function validatePosition(point: Position): void {
  parse(positionSchema, point);
}

/**
 * @param geohashA - Starting geohash.
 * @param geohashB - Ending geohash, which must have the same length.
 * @throws {ValiError} If the inputs are not valid non-empty base32 geohashes of matching length.
 */
export function validateSamePrecisionGeohashes(
  geohashA: string,
  geohashB: string,
): void {
  parse(geohashPairSchema, [geohashA, geohashB]);
}

/**
 * @param bbox - Bounding box as [minLon, minLat, maxLon, maxLat].
 * @throws {ValiError} If bbox does not contain 4 finite in-range coordinates, minLat > maxLat, or minLon > maxLon.
 */
export function validateBBox(bbox: number[]): void {
  if (!Array.isArray(bbox) || bbox.length !== 4) {
    throw new RangeError(
      'BBox must be an array of 4 numbers: [minLon, minLat, maxLon, maxLat]',
    );
  }
  parse(bboxSchema, bbox);
}
