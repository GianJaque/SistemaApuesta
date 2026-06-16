import { Injectable } from '@nestjs/common';
import { ReportSummary } from '../report.service';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const PdfPrinter = require('pdfmake');

@Injectable()
export class PdfExportService {
  private printer: any;

  constructor() {
    // pdfmake requires font definitions to create a printer instance.
    // In production, use actual font files (e.g., Roboto).
    // For now, we use an empty buffer fallback — install fonts for real PDF output.
    const fonts = {
      Roboto: {
        normal: Buffer.alloc(0),
        bold: Buffer.alloc(0),
        italics: Buffer.alloc(0),
        bolditalics: Buffer.alloc(0),
      },
    };
    this.printer = new PdfPrinter(fonts);
  }

  generatePDF(
    bets: any[],
    summary: ReportSummary,
    dateRange?: string,
  ): Promise<Buffer> {
    const docDefinition = {
      content: [
        this.buildHeader(dateRange),
        { text: '\n' },
        this.buildBetTable(bets),
        { text: '\n' },
        this.buildSummarySection(summary),
      ],
      defaultStyle: {
        fontSize: 10,
      },
    };

    return new Promise((resolve, reject) => {
      const pdfDoc = this.printer.createPdfKitDocument(docDefinition);
      const chunks: Buffer[] = [];

      pdfDoc.on('data', (chunk: Buffer) => chunks.push(chunk));
      pdfDoc.on('end', () => resolve(Buffer.concat(chunks)));
      pdfDoc.on('error', reject);
      pdfDoc.end();
    });
  }

  private buildHeader(dateRange?: string) {
    return {
      columns: [
        {
          text: 'Bet Report',
          style: 'header',
          width: '*',
        },
        {
          text: dateRange || new Date().toISOString().split('T')[0],
          style: 'dateRange',
          width: 'auto',
          alignment: 'right',
        },
      ],
      margin: [0, 0, 0, 20] as [number, number, number, number],
    };
  }

  private buildBetTable(bets: any[]) {
    const headerRow = [
      { text: 'Date', style: 'tableHeader' },
      { text: 'Category', style: 'tableHeader' },
      { text: 'Amount', style: 'tableHeader' },
      { text: 'Odds', style: 'tableHeader' },
      { text: 'Net Result', style: 'tableHeader' },
      { text: 'Status', style: 'tableHeader' },
    ];

    const bodyRows = bets.map((bet) => [
      new Date(bet.createdAt).toISOString().split('T')[0],
      bet.category?.name || 'Unknown',
      `$${Number(bet.amount).toFixed(2)}`,
      Number(bet.odds).toFixed(2),
      `$${Number(bet.netResult).toFixed(2)}`,
      bet.status,
    ]);

    return {
      table: {
        headerRows: 1,
        widths: ['auto', '*', 'auto', 'auto', 'auto', 'auto'],
        body: [headerRow, ...bodyRows],
      },
      layout: 'lightHorizontalLines',
    };
  }

  private buildSummarySection(summary: ReportSummary) {
    const summaryData = [
      [{ text: 'Metric', style: 'tableHeader' }, { text: 'Value', style: 'tableHeader' }],
      ['Total Bets', summary.total_bets.toString()],
      ['Resolved Bets', summary.resolved_bets.toString()],
      ['Total Profit', `$${summary.total_profit.toFixed(2)}`],
      ['Win Rate', `${summary.win_rate.toFixed(1)}%`],
      ['Average Odds', summary.average_odds.toFixed(2)],
      ['Average Amount', `$${summary.average_amount.toFixed(2)}`],
      [
        'Best Bet',
        summary.best_bet
          ? `ID: ${summary.best_bet.id} | Profit: $${summary.best_bet.net_result.toFixed(2)}`
          : 'N/A',
      ],
      [
        'Worst Bet',
        summary.worst_bet
          ? `ID: ${summary.worst_bet.id} | Profit: $${summary.worst_bet.net_result.toFixed(2)}`
          : 'N/A',
      ],
    ];

    return {
      text: 'Summary',
      style: 'sectionHeader',
      margin: [0, 0, 0, 10] as [number, number, number, number],
      table: {
        widths: ['*', '*'],
        body: summaryData,
      },
      layout: 'lightHorizontalLines',
    };
  }
}
