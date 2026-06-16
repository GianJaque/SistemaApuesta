import { IsNumber, Min } from 'class-validator';

export class BankrollConfigDto {
  @IsNumber()
  @Min(0.01)
  initial_amount!: number;
}
