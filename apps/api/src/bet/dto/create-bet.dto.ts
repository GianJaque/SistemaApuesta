import { IsNumber, IsString, IsOptional, IsUUID, Min } from 'class-validator';

export class CreateBetDto {
  @IsNumber()
  @Min(0.01)
  amount: number;

  @IsNumber()
  @Min(1.0)
  odds: number;

  @IsUUID()
  category_id: string;

  @IsOptional()
  @IsString()
  description?: string;
}
