import { Injectable } from '@angular/core';
import type { CanvasElement, Column, Content, ContentColumns, TDocumentDefinitions } from 'pdfmake/interfaces';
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
    const lines: Content[] = items.map((item) => this.buildItemLine(item));

    return {
      pageSize: 'A4',
      pageOrientation: 'portrait',
      content: [
        { text: list.title, fontSize: 18, bold: true, margin: [0, 0, 0, 4] },
        { text: `Date: ${date}`, fontSize: 10, color: '#555555', margin: [0, 0, 0, 12] },
        ...lines,
        { text: '☑☐', opacity: 0, absolutePosition: { x: 0, y: 0 } },
      ],
      defaultStyle: {
        fontSize: 12,
      },
    };
  }

  private buildItemLine(item: ApiListItem): ContentColumns {
    const checkbox: Column = {
      width: 14,
      canvas: this.checkboxCanvas(item.isChecked),
      margin: [0, 2, 0, 0],
    };

    const text: Column = {
      text: item.text,
      margin: [0, 0, 0, 0],
    };

    return {
      columns: [checkbox, text],
      columnGap: 8,
      margin: [0, 2, 0, 2],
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
