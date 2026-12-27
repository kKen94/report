import { IsString } from 'class-validator';

/** What a browser needs to accept the morning notice. */
export class NoticeKeyDto {
  /** The public half of the api's key, in base64url: only who holds the other half can send to that browser. */
  @IsString()
  publicKey!: string;
}
