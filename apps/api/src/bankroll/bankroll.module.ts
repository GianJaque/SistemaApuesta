import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { BankrollService } from './bankroll.service';
import { BankrollController } from './bankroll.controller';

@Module({
  imports: [PrismaModule],
  controllers: [BankrollController],
  providers: [BankrollService],
  exports: [BankrollService],
})
export class BankrollModule {}
