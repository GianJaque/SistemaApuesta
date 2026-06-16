import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { BankrollService } from './bankroll.service';
import { BankrollConfigDto } from './dto/bankroll-config.dto';

@Controller('bankroll')
@UseGuards(JwtAuthGuard)
export class BankrollController {
  constructor(private readonly bankrollService: BankrollService) {}

  @Post('config')
  @HttpCode(HttpStatus.OK)
  async upsertConfig(
    @CurrentUser('userId') userId: string,
    @Body() dto: BankrollConfigDto,
  ) {
    return this.bankrollService.upsertConfig(userId, dto);
  }

  @Get('dashboard')
  async getDashboard(@CurrentUser('userId') userId: string) {
    return this.bankrollService.computeDashboard(userId);
  }
}