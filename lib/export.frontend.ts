import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';

export function gerarPDFNoFrontend(titulo: string, htmlTableElementOuDados: any, competencia: string = '') {
    const doc = new jsPDF('landscape');

    // Título
    doc.setFontSize(18);
    doc.text('MJ CONT', 14, 20);
    doc.setFontSize(12);
    doc.text(`${titulo} ${competencia ? '— Competência ' + competencia : ''}`, 14, 30);

    // Tabela
    if (htmlTableElementOuDados instanceof HTMLElement || htmlTableElementOuDados instanceof Element) {
      (doc as any).autoTable({
        html: htmlTableElementOuDados,
        startY: 40,
        theme: 'grid',
        headStyles: { fillColor: [15, 23, 42], textColor: 255 },
        styles: { fontSize: 9 }
      });
    } else if (Array.isArray(htmlTableElementOuDados) && htmlTableElementOuDados.length > 0) {
      const headers = Object.keys(htmlTableElementOuDados[0]);
      const rows = htmlTableElementOuDados.map(item => Object.values(item));

      (doc as any).autoTable({
        head: [headers],
        body: rows,
        startY: 40,
        theme: 'grid',
        headStyles: { fillColor: [15, 23, 42], textColor: 255 },
        styles: { fontSize: 9 }
      });
    } else {
       doc.text("Exportação de tela sem tabela ainda não suportada.", 14, 45);
    }

    // Rodapé
    doc.setFontSize(8);
    const pageHeight = doc.internal.pageSize.height || doc.internal.pageSize.getHeight();
    doc.text(`Gerado em ${new Date().toLocaleString('pt-BR')}`, 14, pageHeight - 10);

    // Download
    const name = `${titulo.replace(/\s+/g, '_')}${competencia ? '_' + competencia.replace(/\//g, '-') : ''}.pdf`;
    doc.save(name);
}

export function gerarExcelNoFrontend(titulo: string, htmlTableElementOuDados: any, competencia: string = '') {
    let worksheet;

    if (htmlTableElementOuDados instanceof HTMLElement || htmlTableElementOuDados instanceof Element) {
        worksheet = XLSX.utils.table_to_sheet(htmlTableElementOuDados);
    } else if (Array.isArray(htmlTableElementOuDados) && htmlTableElementOuDados.length > 0) {
        worksheet = XLSX.utils.json_to_sheet(htmlTableElementOuDados);
    } else {
        worksheet = XLSX.utils.json_to_sheet([]);
    }

    // Adicionar cabeçalho customizado (is done manually since it might mess with table_to_sheet layout)
    // we just use the raw table layout for excel.

    const workbook = XLSX.utils.book_new();
    const sheetName = titulo.substring(0, 31);
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

    const name = `${titulo.replace(/\s+/g, '_')}${competencia ? '_' + competencia.replace(/\//g, '-') : ''}.xlsx`;
    XLSX.writeFile(workbook, name);
}
