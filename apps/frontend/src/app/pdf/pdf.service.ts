import { Injectable } from '@angular/core';
import type { CanvasElement, Content, ContentTable, TableCell, TDocumentDefinitions } from 'pdfmake/interfaces';
import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
import type { ApiList, ApiListItem } from '../core/api/api-types';

function safeFileName(input: string): string {
  return input
    .trim()
    .replaceAll(/[\\/:*?"<>|]+/g, '-')
    .replaceAll(/\s+/g, ' ')
    .trim();
}

@Injectable({ providedIn: 'root' })
export class PdfService {
  constructor() {
    pdfMake.vfs = pdfFonts;
  }

  downloadList(list: ApiList, items: ApiListItem[]): void {
    const date = this.dateString(new Date());
    const docDefinition = this.buildDocumentDefinition(list, items, date);
    const filename = this.buildFileName(list.title, date);
    pdfMake.createPdf(docDefinition).download(filename);
  }

  buildFileName(title: string, date: string): string {
    return `${safeFileName(title) || 'xlist'}-${date}.pdf`;
  }

  buildDocumentDefinition(list: ApiList, items: ApiListItem[], date: string): TDocumentDefinitions {
    return {
      pageSize: 'A4',
      pageOrientation: 'portrait',
      content: [
        { text: list.title, fontSize: 18, bold: true, margin: [0, 0, 0, 4] },
        { text: `Date: ${date}`, fontSize: 10, color: '#555555', margin: [0, 0, 0, 12] },
        this.buildItemsTable(items),
      ],
      defaultStyle: {
        fontSize: 12,
      },
    };
  }

  private buildItemsTable(items: ApiListItem[]): ContentTable {
    const headerRow: TableCell[] = [
      { text: '', bold: true },
      { text: 'Item', bold: true },
      { text: 'Count needed', bold: true, alignment: 'right' },
      { text: 'Count done', bold: true, alignment: 'right' },
    ];

    const body: TableCell[][] = [
      headerRow,
      ...items.map((item): TableCell[] => [
        {
          canvas: this.checkboxCanvas(item.isChecked),
          margin: [0, 2, 0, 0],
        },
        { text: item.text },
        { text: String(item.count), alignment: 'right' },
        { text: '' },
      ]),
    ];

    return {
      table: {
        headerRows: 1,
        widths: [14, '*', 80, 80],
        heights: 22,
        body,
      },
    };
  }

  private checkboxCanvas(checked: boolean): CanvasElement[] {
    const size = 10;
    const stroke = '#111111';

    const elements: CanvasElement[] = [
      {
        type: 'rect',
        x: 0,
        y: 0,
        w: size,
        h: size,
        lineWidth: 1,
        lineColor: stroke,
      },
    ];

    if (!checked) {
      return elements;
    }

    elements.push({
      type: 'polyline',
      points: [
        { x: 2, y: 6 },
        { x: 4, y: 8 },
        { x: 8, y: 2 },
      ],
      lineWidth: 1.5,
      lineColor: stroke,
      lineCap: 'round',
      closePath: false,
    });

    return elements;
  }

  private dateString(date: Date): string {
    return date.toISOString().slice(0, 10);
  }
}
