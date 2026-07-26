import type { Location } from '@perdiem/shared';
import type { SquareAddress, SquareLocation } from '../interfaces/square.interfaces';

/**
 * Flattens Square's nested address into one display line, dropping blanks so
 * patchy real-world data doesn't produce artefacts like ", , CA".
 */
export function formatAddress(address: SquareAddress | undefined): string | null {
  if (!address) return null;

  const street = [address.address_line_1, address.address_line_2, address.address_line_3]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join(' ');

  // "CA 94103" reads as one unit, so join state and postcode with a space.
  const region = [address.administrative_district_level_1, address.postal_code]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join(' ');

  const line = [street, address.locality?.trim(), region]
    .filter((part): part is string => Boolean(part))
    .join(', ');

  return line || null;
}

/** Maps one Square location to our wire type, or `null` if unusable. */
export function mapLocation(location: SquareLocation): Location | null {
  if (!location.id || !location.name) return null;

  return {
    id: location.id,
    name: location.name,
    address: formatAddress(location.address),
    timezone: location.timezone?.trim() || null,
    status: location.status === 'ACTIVE' ? 'ACTIVE' : 'INACTIVE',
  };
}

/** Active locations only, sorted by name so ordering is stable across requests. */
export function mapActiveLocations(locations: SquareLocation[] = []): Location[] {
  return locations
    .filter((location) => location.status === 'ACTIVE')
    .map(mapLocation)
    .filter((location): location is Location => location !== null)
    .sort((a, b) => a.name.localeCompare(b.name));
}
