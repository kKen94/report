import { IsString, MaxLength } from 'class-validator';

/** The browser that no longer wants the morning notice: `POST /api/notices/stop` takes it. */
export class NoticeAddressDto {
  /** The address it was given for. */
  @IsString()
  @MaxLength(2_000)
  endpoint!: string;
}
