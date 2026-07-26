/** Unit tests for location mapping and address flattening. */

import { describe, expect, it } from 'vitest';
import { formatAddress, mapActiveLocations, mapLocation } from '../../src/square/mappers/location.mapper';

describe('formatAddress', () => {
  it('formats a complete address', () => {
    expect(
      formatAddress({
        address_line_1: '1455 Market St',
        address_line_2: 'Suite 600',
        locality: 'San Francisco',
        administrative_district_level_1: 'CA',
        postal_code: '94103',
      }),
    ).toBe('1455 Market St Suite 600, San Francisco, CA 94103');
  });

  it('omits missing parts without leaving stray punctuation', () => {
    // Real merchant data is patchy; naive joining produces artefacts like
    // ", , CA" that look broken in the location dropdown.
    expect(formatAddress({ address_line_1: '1455 Market St', postal_code: '94103' })).toBe(
      '1455 Market St, 94103',
    );
  });

  it('handles a city-only address', () => {
    expect(formatAddress({ locality: 'San Francisco' })).toBe('San Francisco');
  });

  it('returns null for an empty address object', () => {
    expect(formatAddress({})).toBeNull();
  });

  it('returns null when the address is absent entirely', () => {
    expect(formatAddress(undefined)).toBeNull();
  });

  it('ignores whitespace-only fields', () => {
    expect(formatAddress({ address_line_1: '   ', locality: 'Austin' })).toBe('Austin');
  });
});

describe('mapLocation', () => {
  it('maps a complete location', () => {
    expect(
      mapLocation({
        id: 'L1',
        name: 'Downtown',
        status: 'ACTIVE',
        timezone: 'America/Los_Angeles',
        address: { locality: 'San Francisco' },
      }),
    ).toEqual({
      id: 'L1',
      name: 'Downtown',
      address: 'San Francisco',
      timezone: 'America/Los_Angeles',
      status: 'ACTIVE',
    });
  });

  it('returns null for a location with no id or no name', () => {
    // Such a record cannot be rendered or selected, so it is dropped rather
    // than shown as a blank dropdown entry.
    expect(mapLocation({ name: 'No id' })).toBeNull();
    expect(mapLocation({ id: 'L1' })).toBeNull();
  });

  it('nulls a blank timezone rather than passing an empty string through', () => {
    expect(mapLocation({ id: 'L1', name: 'X', timezone: '  ' })?.timezone).toBeNull();
  });
});

describe('mapActiveLocations', () => {
  const locations = [
    { id: 'L2', name: 'Uptown', status: 'ACTIVE' },
    { id: 'L1', name: 'Downtown', status: 'ACTIVE' },
    { id: 'L3', name: 'Closed Store', status: 'INACTIVE' },
  ];

  it('returns only active locations', () => {
    expect(mapActiveLocations(locations).map((l) => l.id)).not.toContain('L3');
  });

  it('sorts locations by name for a stable selector order', () => {
    // Square does not guarantee ordering, so without this the dropdown could
    // reshuffle between requests.
    expect(mapActiveLocations(locations).map((l) => l.name)).toEqual(['Downtown', 'Uptown']);
  });

  it('returns an empty array when given nothing', () => {
    expect(mapActiveLocations()).toEqual([]);
    expect(mapActiveLocations([])).toEqual([]);
  });
});
