import { IsBoolean, IsOptional, IsString, IsUrl, Matches, MaxLength } from 'class-validator';

/** Where to send the notices, and which, at least one of the two: `PUT /api/notices` takes it. */
export class NoticeSubscriptionDto {
  /** The address the browser gives, on its maker's server. */
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(2_000)
  endpoint!: string;

  /** The browser's public key, in base64url: the notice is encrypted for it alone. */
  @IsString()
  @Matches(/^[\w-]{80,100}=*$/)
  p256dh!: string;

  /** The secret the browser shares, in base64url. */
  @IsString()
  @Matches(/^[\w-]{16,40}=*$/)
  auth!: string;

  /** The time of day to send the morning one at, there where the person is, `07:30`; not there when it is not wanted. */
  @IsOptional()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  time?: string;

  /** Whether to send one shortly before leaving for an appointment; not there when it is not wanted. */
  @IsOptional()
  @IsBoolean()
  departures?: boolean;
}
