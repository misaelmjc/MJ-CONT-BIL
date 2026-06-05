import * as pdfjsLib from 'pdfjs-dist';
// @ts-ignore
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

export async function extrairTextoPDF(file: File) {
  const arrayBuffer = await file.arrayBuffer();
  // @ts-ignore
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  let textoCompleto = '';

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items.map((item: any) => item.str).join(' ');
    textoCompleto += pageText + '\n';
  }

  return textoCompleto;
}

export async function parseExtratoPGDAS(texto: string) {
  const dados: any = {};

  // CNPJ Básico
  const cnpjMatch = texto.match(/CNPJ Básico:\s*(\d{2}\.\d{3}\.\d{3})/);
  dados.cnpj = cnpjMatch ? cnpjMatch[1] : null;

  // Nome Empresarial
  const nomeMatch = texto.match(/Nome Empresarial:\s*(.+?)(?=\n|Data de Abertura)/);
  dados.nome = nomeMatch ? nomeMatch[1].trim() : null;

  // Período de Apuração
  const paMatch = texto.match(/Período de Apuração \(PA\):\s*(\d{2}\/\d{4})/);
  dados.periodo = paMatch ? paMatch[1] : null;

  // RPA (Receita Bruta do PA)
  const rpaMatch = texto.match(/Receita Bruta do PA \(RPA\).*?(\d{1,3}(?:\.\d{3})*,\d{2})/);
  dados.rpa = rpaMatch ? parseFloat(rpaMatch[1].replace(/\./g, '').replace(',', '.')) : 0;

  // RBT12
  const rbt12Match = texto.match(/RBT12\).*?(\d{1,3}(?:\.\d{3})*,\d{2})/s);
  dados.rbt12 = rbt12Match ? parseFloat(rbt12Match[1].replace(/\./g, '').replace(',', '.')) : 0;

  // RBA
  const rbaMatch = texto.match(/RBA\).*?(\d{1,3}(?:\.\d{3})*,\d{2})/s);
  dados.rba = rbaMatch ? parseFloat(rbaMatch[1].replace(/\./g, '').replace(',', '.')) : 0;

  // RBAA
  const rbaaMatch = texto.match(/RBAA\).*?(\d{1,3}(?:\.\d{3})*,\d{2})/s);
  dados.rbaa = rbaaMatch ? parseFloat(rbaaMatch[1].replace(/\./g, '').replace(',', '.')) : 0;

  // Receitas mensais
  dados.meses = [];
  const regexMeses = /(0[1-9]|1[0-2])\/(\d{4})\s*([\d\.]+,\d{2})/g;
  let match;
  while ((match = regexMeses.exec(texto)) !== null) {
    dados.meses.push({
      mes_ano: `${match[1]}/${match[2]}`,
      valor: parseFloat(match[3].replace(/\./g, '').replace(',', '.'))
    });
  }

  // Desmembramento
  const irpjMatch = texto.match(/IRPJ\s+([\d\.]+,\d{2})/);
  dados.irpj = irpjMatch ? parseFloat(irpjMatch[1].replace(/\./g, '').replace(',', '.')) : 0;

  const csllMatch = texto.match(/CSLL\s+([\d\.]+,\d{2})/);
  dados.csll = csllMatch ? parseFloat(csllMatch[1].replace(/\./g, '').replace(',', '.')) : 0;

  const cofinsMatch = texto.match(/COFINS\s+([\d\.]+,\d{2})/);
  dados.cofins = cofinsMatch ? parseFloat(cofinsMatch[1].replace(/\./g, '').replace(',', '.')) : 0;

  const pisMatch = texto.match(/PIS\/Pasep\s+([\d\.]+,\d{2})/);
  dados.pis = pisMatch ? parseFloat(pisMatch[1].replace(/\./g, '').replace(',', '.')) : 0;

  const inssMatch = texto.match(/INSS\/CPP\s+([\d\.]+,\d{2})/);
  dados.inss = inssMatch ? parseFloat(inssMatch[1].replace(/\./g, '').replace(',', '.')) : 0;

  const icmsMatch = texto.match(/ICMS\s+([\d\.]+,\d{2})/);
  dados.icms = icmsMatch ? parseFloat(icmsMatch[1].replace(/\./g, '').replace(',', '.')) : 0;

  const ipiMatch = texto.match(/IPI\s+([\d\.]+,\d{2})/);
  dados.ipi = ipiMatch ? parseFloat(ipiMatch[1].replace(/\./g, '').replace(',', '.')) : 0;

  const issMatch = texto.match(/ISS\s+([\d\.]+,\d{2})/);
  dados.iss = issMatch ? parseFloat(issMatch[1].replace(/\./g, '').replace(',', '.')) : 0;

  const totalMatch = texto.match(/Total\s+([\d\.]+,\d{2})/);
  dados.total = totalMatch ? parseFloat(totalMatch[1].replace(/\./g, '').replace(',', '.')) : 0;

  // Número do DAS
  const dasMatch = texto.match(/Número:\s*(\d{16})/);
  dados.das_numero = dasMatch ? dasMatch[1] : null;

  // Vencimento
  const vencMatch = texto.match(/Data de Vencimento:\s*(\d{2}\/\d{2}\/\d{4})/);
  dados.vencimento = vencMatch ? vencMatch[1] : null;

  return dados;
}
