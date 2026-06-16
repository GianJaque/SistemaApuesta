import {
  Controller,
  Get,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ReportService } from './report.service';
import { ExcelExportService } from './services/excel-export.service';
import { PdfExportService } from './services/pdf-export.service';

@Controller('reports')
@UseGuards(JwtAuthGuard)
export class ReportController {
  constructor(
    private readonly reportService: ReportService,
    private readonly excelExportService: ExcelExportService,
    private readonly pdfExportService: PdfExportService,
  ) {}

  @Get()
  async getReport(
    @CurrentUser('userId') userId: string,
    @Query('month') month?: string,
    @Query('category_id') category_id?: string,
    @Query('status') status?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.reportService.findFiltered(userId, {
      month,
      category_id,
      status,
      date_from: from,
      date_to: to,
    });
  }

  @Get('export')
  async exportReport(
    @Res() res: Response,
    @CurrentUser('userId') userId: string,
    @Query('format') format: string,
    @Query('month') month?: string,
    @Query('category_id') category_id?: string,
    @Query('status') status?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const result = await this.reportService.findFiltered(userId, {
      month,
      category_id,
      status,
      date_from: from,
      date_to: to,
    });

    const dateRange = this.buildDateRangeLabel(month, from, to);

    if (format === 'xlsx') {
      const buffer = this.excelExportService.generateExcel(
        result.data,
        result.summary,
      );

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename=bet-report-${Date.now()}.xlsx`,
      );
      res.end(buffer);
    } else if (format === 'pdf') {
      const buffer = await this.pdfExportService.generatePDF(
        result.data,
        result.summary,
        dateRange,
      );

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename=bet-report-${Date.now()}.pdf`,
      );
      res.end(buffer);
    } else {
      res.status(400).json({
        statusCode: 400,
        message: 'Invalid format. Use "xlsx" or "pdf".',
        error: 'Bad Request',
      });
    }
  }

  private buildDateRangeLabel(
    month?: string,
    from?: string,
    to?: string,
  ): string {
    if (month) {
      return `Month: ${month}`;
    }
    if (from || to) {
      return `From: ${from || 'N/A'} To: ${to || 'N/A'}`;
    }
    return 'All Time';
  }
}
