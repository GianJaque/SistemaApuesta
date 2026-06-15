import { IsEnum } from 'class-validator';
import { BetStatus } from '@prisma/client';

export class UpdateBetStatusDto {
  @IsEnum(BetStatus)
  status: BetStatus;
}
