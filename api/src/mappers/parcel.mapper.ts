import { ParcelDto, ParcelListDto } from 'dto';
import type { AssistantParcel, Parcel } from '@models';
import { toWeekday } from './day.mapper.ts';

/**
 * @param parcel - a parcel from ParcelService.
 * @returns the dto the client reads: what nobody has said is left out.
 */
export function toParcelDto({ id, title, step, arrivedAt, ...rest }: Parcel): ParcelDto {
  return Object.assign(new ParcelDto(), {
    id,
    title,
    step,
    day: rest.day ?? undefined,
    from: rest.from ?? undefined,
    to: rest.to ?? undefined,
    where: rest.where ?? undefined,
    keptUntil: rest.keptUntil ?? undefined,
    courier: rest.courier ?? undefined,
    code: rest.code ?? undefined,
    note: rest.note ?? undefined,
    arrived: arrivedAt !== null,
  } satisfies ParcelDto);
}

/**
 * @param parcel - a parcel from ParcelService.
 * @returns what the assistant reads of it: that it has arrived is its last step, and the day has its day of the week.
 */
export function toAssistantParcel(parcel: Parcel): AssistantParcel {
  const { arrived, step, day, ...rest } = toParcelDto(parcel);
  return { ...rest, step: arrived ? 'arrived' : step, ...(day !== undefined && { day, weekday: toWeekday(day) }) };
}

/**
 * @param parcels - the parcels.
 * @returns the dto the route that changes one answers with.
 */
export function toParcelListDto(parcels: readonly Parcel[]): ParcelListDto {
  return Object.assign(new ParcelListDto(), { parcels: parcels.map(parcel => toParcelDto(parcel)) });
}
