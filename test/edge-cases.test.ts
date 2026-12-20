import { describe, expect, test } from 'vitest';
import {
  getBBoxRingGeohashes,
  getGeohashesBetweenCoordinates,
  getGeohashesBetweenTwoGeohashes,
} from '../src/index.js';
import { cloneArray } from '../src/helpers/clone.js';
import type { BBox } from '../src/helpers/geohash.js';

describe('Precision validation', () => {
  test.each([0, 13, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects invalid precision %s',
    (precision) => {
      expect(() => getGeohashesBetweenCoordinates([-3.7, 40.4], [-3.6, 40.4], precision)).toThrow(
        'Precision should be a number between 1 and 12'
      );
    }
  );

  test.each([1, 12])('accepts boundary precision %s', (precision) => {
    expect(getGeohashesBetweenCoordinates([-3.7, 40.4], [-3.7, 40.4], precision)).toHaveLength(1);
  });
});

describe('cloneArray', () => {
  test.each([{ original: [] }, { original: ['ezep', 'ezex'] }])(
    'creates an independent copy of $original',
    ({ original }) => {
      const cloned = cloneArray(original);

      expect(cloned).toStrictEqual(original);
      expect(cloned).not.toBe(original);
      cloned.push('ezer');
      expect(original).not.toContain('ezer');
    }
  );
});

describe('Geohash pair validation and normalization', () => {
  test('excludes uppercase start and end geohashes when includeStartEnd is false', () => {
    expect(getGeohashesBetweenTwoGeohashes('EZEP', 'EZEX')).toStrictEqual(['ezer']);
  });

  test('rejects empty strings and invalid base32 characters', () => {
    expect(() => getGeohashesBetweenTwoGeohashes('', '')).toThrow(
      'Geohashes must be non-empty valid base32 strings'
    );
    expect(() => getGeohashesBetweenTwoGeohashes('ezaa', 'ezep')).toThrow(
      'Geohashes must be non-empty valid base32 strings'
    );
  });
});

describe('BBox validation', () => {
  test('rejects bboxes that do not have 4 coordinates', () => {
    expect(() => getBBoxRingGeohashes([0, 0, 1] as unknown as BBox, 4)).toThrow(RangeError);
    expect(() => getBBoxRingGeohashes([0, 0, 1, 1, 2] as unknown as BBox, 4)).toThrow(RangeError);
  });

  test('rejects non-finite coordinates', () => {
    expect(() => getBBoxRingGeohashes([Number.NaN, 0, 1, 1], 4)).toThrow();
    expect(() => getBBoxRingGeohashes([0, 0, Number.POSITIVE_INFINITY, 1], 4)).toThrow();
  });

  test('rejects inverted latitude', () => {
    expect(() => getBBoxRingGeohashes([0, 10, 1, 5], 4)).toThrow(
      'BBox minLat must be less than or equal to maxLat'
    );
  });

  test('supports RFC 7946 antimeridian-crossing bboxes with minLon > maxLon', () => {
    const ring = getBBoxRingGeohashes([170, -1, -170, 1], 2);

    expect(ring).toContain('xb');
    expect(ring).toContain('80');
    expect(ring).toContain('2p');
    expect(ring).toContain('rz');
    expect(ring).not.toContain('s0');
    expect(ring).not.toContain('7z');
    expect(new Set(ring).size).toBe(ring.length);
  });
});
