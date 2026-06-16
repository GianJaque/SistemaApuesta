import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { CategoryModule } from '../category/category.module';
import { BetService } from './bet.service';
import { BetController } from './bet.controller';

@Module({
  imports: [PrismaModule, CategoryModule],
  controllers: [BetController],
  providers: [BetService],
  exports: [BetService],
})
export class BetModule {}
