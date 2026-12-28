import { type Mock, vi } from 'vitest';
import { FOUND } from '../mocks/position.mock';

/** The browser's question about where the device is, and who answers it. */
export type AskedPosition = Mock<Geolocation['getCurrentPosition']>;

/**
 * Gives the browser of a spec a way to know where the device is, as one has over a secure connection.
 *
 * @returns what it is asked with. It finds the point of {@link FOUND}, until the spec has it answer something else.
 */
export function enableGeolocation(): AskedPosition {
  const getCurrentPosition: AskedPosition = vi.fn((found: PositionCallback) => {
    found(FOUND as GeolocationPosition);
  });
  Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true });
  Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition }, configurable: true });
  return getCurrentPosition;
}

/** Takes it away again. */
export function disableGeolocation(): void {
  Reflect.deleteProperty(window, 'isSecureContext');
  Reflect.deleteProperty(navigator, 'geolocation');
}

/**
 * Has the device not say where it is.
 *
 * @param asked - what it is asked with.
 * @param code - why: 1 when the person has refused, 2 when it does not know, 3 when it took too long.
 */
export function refusePosition(asked: AskedPosition, code: 1 | 2 | 3): void {
  asked.mockImplementation((_found, refused) => {
    refused?.({ code, message: '', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 });
  });
}
