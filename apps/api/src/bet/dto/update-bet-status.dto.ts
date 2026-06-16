import { IsIn } from 'class-validator';

export class UpdateBetStatusDto {
  @IsIn(['WON', 'LOST'])
  status!: 'WON' | 'LOST';
}
