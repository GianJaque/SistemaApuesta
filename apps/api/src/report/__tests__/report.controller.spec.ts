import { Test, TestingModule } from '@nestjs/testing';
import { ReportController } from '../report.controller';
import { ReportService } from '../report.service';
import { ExcelExportService } from '../services/excel-export.service';
import { PdfExportService } from '../services/pdf-export.service';
import { Response } from 'express';

describe('ReportController', () => {
  let controller: ReportController;
  let reportService: {
    findFiltered: jest.Mock;
  };
  let excelExportService: {
    generateExcel: jest.Mock;
  };
  let pdfExportService: {
    generatePDF: jest.Mock;
  };

  beforeEach(async () => {
    reportService = {
      findFiltered: jest.fn(),
    };
    excelExportService = {
      generateExcel: jest.fn(),
    };
    pdfExportService = {
      generatePDF: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReportController],
      providers: [
        { provide: ReportService, useValue: reportService },
        { provide: ExcelExportService, useValue: excelExportService },
        { provide: PdfExportService, useValue: pdfExportService },
      ],
    }).compile();

    controller = module.get<ReportController>(ReportController);
  });

  describe('getReport', () => {
    it('should return filtered bets with summary', async () => {
      const userId = 'user-1';
      const expectedResult = {
        data: [
          {
            id: 'bet-1',
            amount: 100,
            odds: 2.0,
            status: 'WON',
            netResult: 100,
            createdAt: new Date(),
            category: { id: 'cat-1', name: 'Fútbol' },
          },
        ],
        summary: {
          total_bets: 1,
          resolved_bets: 1,
          total_profit: 100,
          win_rate: 100,
          average_odds: 2.0,
          average_amount: 100,
          best_bet: { id: 'bet-1', amount: 100, net_result: 100 },
          worst_bet: null,
        },
      };

      reportService.findFiltered.mockResolvedValue(expectedResult);

      const result = await controller.getReport(userId, '2026-01');

      expect(result).toEqual(expectedResult);
      expect(reportService.findFiltered).toHaveBeenCalledWith(userId, {
        month: '2026-01',
        category_id: undefined,
        status: undefined,
        date_from: undefined,
        date_to: undefined,
      });
    });

    it('should pass all filter parameters', async () => {
      const userId = 'user-1';
      reportService.findFiltered.mockResolvedValue({ data: [], summary: {} });

      await controller.getReport(
        userId,
        '2026-01',
        'cat-1',
        'WON',
        '2026-01-01',
        '2026-01-31',
      );

      expect(reportService.findFiltered).toHaveBeenCalledWith(userId, {
        month: '2026-01',
        category_id: 'cat-1',
        status: 'WON',
        date_from: '2026-01-01',
        date_to: '2026-01-31',
      });
    });
  });

  describe('exportReport', () => {
    it('should export to xlsx format', async () => {
      const userId = 'user-1';
      const res = {
        setHeader: jest.fn(),
        end: jest.fn(),
      } as unknown as Response;

      reportService.findFiltered.mockResolvedValue({
        data: [],
        summary: {
          total_bets: 0,
          resolved_bets: 0,
          total_profit: 0,
          win_rate: 0,
          average_odds: 0,
          average_amount: 0,
          best_bet: null,
          worst_bet: null,
        },
      });
      excelExportService.generateExcel.mockReturnValue(Buffer.from('test'));

      await controller.exportReport(res, userId, 'xlsx', '2026-01', undefined, undefined, undefined, undefined);

      expect(excelExportService.generateExcel).toHaveBeenCalled();
      expect(res.setHeader).toHaveBeenCalledWith(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      expect(res.setHeader).toHaveBeenCalledWith(
        'Content-Disposition',
        expect.stringContaining('attachment; filename=bet-report-'),
      );
      expect(res.end).toHaveBeenCalled();
    });

    it('should export to pdf format', async () => {
      const userId = 'user-1';
      const res = {
        setHeader: jest.fn(),
        end: jest.fn(),
      } as unknown as Response;

      reportService.findFiltered.mockResolvedValue({
        data: [],
        summary: {
          total_bets: 0,
          resolved_bets: 0,
          total_profit: 0,
          win_rate: 0,
          average_odds: 0,
          average_amount: 0,
          best_bet: null,
          worst_bet: null,
        },
      });
      pdfExportService.generatePDF.mockResolvedValue(Buffer.from('test'));

      await controller.exportReport(res, userId, 'pdf', '2026-01', undefined, undefined, undefined, undefined);

      expect(pdfExportService.generatePDF).toHaveBeenCalled();
      expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'application/pdf');
      expect(res.end).toHaveBeenCalled();
    });

    it('should return 400 for invalid format', async () => {
      const userId = 'user-1';
      const res = {
        setHeader: jest.fn(),
        end: jest.fn(),
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      } as unknown as Response;

      await controller.exportReport(res, userId, 'csv', undefined, undefined, undefined, undefined, undefined);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        statusCode: 400,
        message: 'Invalid format. Use "xlsx" or "pdf".',
        error: 'Bad Request',
      });
    });
  });
});
