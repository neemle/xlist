declare module 'pdfmake/build/pdfmake' {
  import type { TCreatedPdf, TDocumentDefinitions } from 'pdfmake/interfaces';

  interface PdfMakeStatic {
    vfs: Record<string, string>;
    createPdf(docDefinition: TDocumentDefinitions): TCreatedPdf;
  }

  const pdfMake: PdfMakeStatic;
  export default pdfMake;
}

declare module 'pdfmake/build/vfs_fonts' {
  const vfsFonts: Record<string, string>;

  export default vfsFonts;
}
