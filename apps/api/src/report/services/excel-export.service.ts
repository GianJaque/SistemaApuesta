import { Injectable } from '@nestjs/common';
import * as XLSX from 'xlsx';
import { ReportSummary } from '../report.service';

export interface ExcelBetRow {
  Date: string;
  Category: string;
  Amount: number;
  Odds: number;
  'Net Result': number;
  Status: string;
  Description: string;
}

@Injectable()
export class ExcelExportService {
  generateExcel(
    bets: any[],
    summary: ReportSummary,
  ): Buffer {
    const workbook = XLSX.utils.book_new();

    // Bets sheet
    const betsData: ExcelBetRow[] = bets.map((bet) => ({
      Date: new Date(bet.createdAt).toISOString().split('T')[0],
      Category: bet.category?.name || 'Unknown',
      Amount: Number(bet.amount),
      Odds: Number(bet.odds),
      'Net Result': Number(bet.netResult),
      Status: bet.status,
      Description: bet.description || '',
    }));

    const betsSheet = XLSX.utils.json_to_sheet(betsData);

    // Set column widths for better readability
    betsSheet['!cols'] = [
      { wch: 12 }, // Date
      { wch: 15 }, // Category
      { wch: 10 }, // Amount
      { wch: 8 },  // Odds
      { wch: 12 }, // Net Result
      { wch: 10 }, // Status
      { wch: 30 }, // Description
    ];

    XLSX.utils.book_append_sheet(workbook, betsSheet, 'Bets');

    // Summary sheet
    const summaryData = [
      ['Metric', 'Value'],
      ['Total Bets', summary.total_bets],
      ['Resolved Bets', summary.resolved_bets],
      ['Total Profit', summary.total_profit],
      ['Win Rate (%)', summary.win_rate],
      ['Average Odds', summary.average_odds],
      ['Average Amount', summary.average_amount],
      [
        'Best Bet',
        summary.best_bet
          ? `ID: ${summary.best_bet.id} | Profit: ${summary.best_bet.net_result}`
          : 'N/A',
      ],
      [
        'Worst Bet',
        summary.worst_bet
          ? `ID: ${summary.worst_bet.id} | Profit: ${summary.worst_bet.net_result}`
          : 'N/A',
      ],
    ];

    const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
    summarySheet['!cols'] = [{ wch: 18 }, { wch: 40 }];

    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');

    // Generate buffer
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    return Buffer.from(buffer);
  }
}
