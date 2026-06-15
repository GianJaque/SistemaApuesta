import { Module } from '@nestjs/common';
import { BankrollService } from './bankroll.service';
import { BankrollController } from './bankroll.controller';
import { BetModule } from '../bet/bet.module';

@Module({
  imports: [BetModule],
  controllers: [BankrollController],
  providers: [BankrollService],
  exports: [BankrollService],
})
export class BankrollModule {}
