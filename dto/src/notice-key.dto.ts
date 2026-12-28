import { IsBoolean, IsString } from 'class-validator';

/** What a browser needs to know before it asks for the notices. */
export class NoticeKeyDto {
  /** The public half of the api's key, in base64url: only who holds the other half can send to that browser. */
  @IsString()
  publicKey!: string;

  /** Whether the api knows when to leave for the appointments, so it can say it in a notice. */
  @IsBoolean()
  departures!: boolean;
}
