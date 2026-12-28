import { CONSTANTS } from '@constants';
import type { Position, PositionProblem } from '@models';

/**
 * Asks a device where it is. The browser asks the person first, unless they have said yes already.
 *
 * @param geolocation - who knows it in the browser.
 * @returns the point, or why there is none. It always comes: an app that a phone had put to sleep may get no answer.
 */
export function positionFrom(geolocation: Geolocation): Promise<Position | PositionProblem> {
  const { ASKED, LIMIT_MS } = CONSTANTS.POSITION;
  return new Promise(resolve => {
    const limit = setTimeout(() => resolve('not-found'), LIMIT_MS);
    geolocation.getCurrentPosition(
      ({ coords: { latitude, longitude } }) => {
        clearTimeout(limit);
        resolve({ latitude, longitude });
      },
      ({ code, PERMISSION_DENIED }) => {
        clearTimeout(limit);
        resolve(code === PERMISSION_DENIED ? 'blocked' : 'not-found');
      },
      ASKED,
    );
  });
}
