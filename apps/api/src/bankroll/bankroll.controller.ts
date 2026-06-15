import { Controller } from '@nestjs/common';
import { BankrollService } from './bankroll.service';

@Controller('bankroll')
export class BankrollController {
  constructor(private readonly bankrollService: BankrollService) {}
}
