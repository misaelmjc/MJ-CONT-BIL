export interface SimplesFaixa {
  max: number;
  aliq: number;
  pd: number;
  breakdown: Record<string, number>;
}

export interface SimplesAnexo {
  id: string;
  nome: string;
  faixas: SimplesFaixa[];
}

export const ANEXOS: Record<string, SimplesAnexo> = {
  "I": {
    id: "I",
    nome: "Comércio",
    faixas: [
      { max: 180000, aliq: 0.0400, pd: 0, breakdown: { IRPJ: 5.50, CSLL: 3.50, COFINS: 12.74, PIS: 2.76, CPP: 41.50, ICMS: 34.00, ISS: 0, IPI: 0 } },
      { max: 360000, aliq: 0.0730, pd: 5940, breakdown: { IRPJ: 5.50, CSLL: 3.50, COFINS: 12.74, PIS: 2.76, CPP: 41.50, ICMS: 34.00, ISS: 0, IPI: 0 } },
      { max: 720000, aliq: 0.0950, pd: 13860, breakdown: { IRPJ: 5.50, CSLL: 3.50, COFINS: 12.74, PIS: 2.76, CPP: 41.50, ICMS: 34.00, ISS: 0, IPI: 0 } },
      { max: 1800000, aliq: 0.1070, pd: 22500, breakdown: { IRPJ: 5.50, CSLL: 3.50, COFINS: 12.74, PIS: 2.76, CPP: 41.50, ICMS: 34.00, ISS: 0, IPI: 0 } },
      { max: 3600000, aliq: 0.1430, pd: 87300, breakdown: { IRPJ: 5.50, CSLL: 3.50, COFINS: 12.74, PIS: 2.76, CPP: 41.50, ICMS: 34.00, ISS: 0, IPI: 0 } },
      { max: 4800000, aliq: 0.1900, pd: 378000, breakdown: { IRPJ: 5.50, CSLL: 3.50, COFINS: 12.74, PIS: 2.76, CPP: 41.50, ICMS: 34.00, ISS: 0, IPI: 0 } }
    ]
  },
  "II": {
    id: "II",
    nome: "Indústria",
    faixas: [
      { max: 180000, aliq: 0.0450, pd: 0, breakdown: { IRPJ: 5.50, CSLL: 3.50, COFINS: 11.51, PIS: 2.49, CPP: 37.50, ICMS: 32.00, ISS: 0, IPI: 7.50 } },
      { max: 360000, aliq: 0.0780, pd: 5940, breakdown: { IRPJ: 5.50, CSLL: 3.50, COFINS: 11.51, PIS: 2.49, CPP: 37.50, ICMS: 32.00, ISS: 0, IPI: 7.50 } },
      { max: 720000, aliq: 0.1000, pd: 13860, breakdown: { IRPJ: 5.50, CSLL: 3.50, COFINS: 11.51, PIS: 2.49, CPP: 37.50, ICMS: 32.00, ISS: 0, IPI: 7.50 } },
      { max: 1800000, aliq: 0.1120, pd: 22500, breakdown: { IRPJ: 5.50, CSLL: 3.50, COFINS: 11.51, PIS: 2.49, CPP: 37.50, ICMS: 32.00, ISS: 0, IPI: 7.50 } },
      { max: 3600000, aliq: 0.1470, pd: 85500, breakdown: { IRPJ: 5.50, CSLL: 3.50, COFINS: 11.51, PIS: 2.49, CPP: 37.50, ICMS: 32.00, ISS: 0, IPI: 7.50 } },
      { max: 4800000, aliq: 0.3000, pd: 720000, breakdown: { IRPJ: 5.50, CSLL: 3.50, COFINS: 11.51, PIS: 2.49, CPP: 37.50, ICMS: 32.00, ISS: 0, IPI: 7.50 } } // Simplificação
    ]
  },
  "III": {
    id: "III",
    nome: "Serviços",
    faixas: [
      { max: 180000, aliq: 0.0600, pd: 0, breakdown: { IRPJ: 4.00, CSLL: 3.50, COFINS: 12.82, PIS: 2.78, CPP: 43.40, ICMS: 0, ISS: 33.50, IPI: 0 } },
      { max: 360000, aliq: 0.1120, pd: 9360, breakdown: { IRPJ: 4.00, CSLL: 3.50, COFINS: 12.82, PIS: 2.78, CPP: 43.40, ICMS: 0, ISS: 33.50, IPI: 0 } },
      { max: 720000, aliq: 0.1350, pd: 17640, breakdown: { IRPJ: 4.00, CSLL: 3.50, COFINS: 12.82, PIS: 2.78, CPP: 43.40, ICMS: 0, ISS: 33.50, IPI: 0 } },
      { max: 1800000, aliq: 0.1600, pd: 35640, breakdown: { IRPJ: 4.00, CSLL: 3.50, COFINS: 12.82, PIS: 2.78, CPP: 43.40, ICMS: 0, ISS: 33.50, IPI: 0 } },
      { max: 3600000, aliq: 0.2100, pd: 125640, breakdown: { IRPJ: 4.00, CSLL: 3.50, COFINS: 12.82, PIS: 2.78, CPP: 43.40, ICMS: 0, ISS: 33.50, IPI: 0 } },
      { max: 4800000, aliq: 0.3300, pd: 648000, breakdown: { IRPJ: 4.00, CSLL: 3.50, COFINS: 12.82, PIS: 2.78, CPP: 43.40, ICMS: 0, ISS: 33.50, IPI: 0 } }
    ]
  },
  "IV": {
    id: "IV",
    nome: "Serviços",
    faixas: [
      { max: 180000, aliq: 0.0450, pd: 0, breakdown: { IRPJ: 16.20, CSLL: 15.20, COFINS: 17.67, PIS: 3.83, CPP: 0, ICMS: 0, ISS: 47.10, IPI: 0 } },
      { max: 360000, aliq: 0.0900, pd: 8100, breakdown: { IRPJ: 16.20, CSLL: 15.20, COFINS: 17.67, PIS: 3.83, CPP: 0, ICMS: 0, ISS: 47.10, IPI: 0 } },
      { max: 720000, aliq: 0.1020, pd: 12420, breakdown: { IRPJ: 16.20, CSLL: 15.20, COFINS: 17.67, PIS: 3.83, CPP: 0, ICMS: 0, ISS: 47.10, IPI: 0 } },
      { max: 1800000, aliq: 0.1400, pd: 39780, breakdown: { IRPJ: 16.20, CSLL: 15.20, COFINS: 17.67, PIS: 3.83, CPP: 0, ICMS: 0, ISS: 47.10, IPI: 0 } },
      { max: 3600000, aliq: 0.2200, pd: 183780, breakdown: { IRPJ: 16.20, CSLL: 15.20, COFINS: 17.67, PIS: 3.83, CPP: 0, ICMS: 0, ISS: 47.10, IPI: 0 } },
      { max: 4800000, aliq: 0.3300, pd: 828000, breakdown: { IRPJ: 16.20, CSLL: 15.20, COFINS: 17.67, PIS: 3.83, CPP: 0, ICMS: 0, ISS: 47.10, IPI: 0 } }
    ]
  },
  "V": {
    id: "V",
    nome: "Serviços Intelectuais",
    faixas: [
      { max: 180000, aliq: 0.1550, pd: 0, breakdown: { IRPJ: 25.00, CSLL: 15.00, COFINS: 14.10, PIS: 3.05, CPP: 28.85, ICMS: 0, ISS: 14.00, IPI: 0 } },
      { max: 360000, aliq: 0.1800, pd: 4500, breakdown: { IRPJ: 25.00, CSLL: 15.00, COFINS: 14.10, PIS: 3.05, CPP: 28.85, ICMS: 0, ISS: 14.00, IPI: 0 } },
      { max: 720000, aliq: 0.1950, pd: 9900, breakdown: { IRPJ: 25.00, CSLL: 15.00, COFINS: 14.10, PIS: 3.05, CPP: 28.85, ICMS: 0, ISS: 14.00, IPI: 0 } },
      { max: 1800000, aliq: 0.2050, pd: 17100, breakdown: { IRPJ: 25.00, CSLL: 15.00, COFINS: 14.10, PIS: 3.05, CPP: 28.85, ICMS: 0, ISS: 14.00, IPI: 0 } },
      { max: 3600000, aliq: 0.2300, pd: 62100, breakdown: { IRPJ: 25.00, CSLL: 15.00, COFINS: 14.10, PIS: 3.05, CPP: 28.85, ICMS: 0, ISS: 14.00, IPI: 0 } },
      { max: 4800000, aliq: 0.3050, pd: 540000, breakdown: { IRPJ: 25.00, CSLL: 15.00, COFINS: 14.10, PIS: 3.05, CPP: 28.85, ICMS: 0, ISS: 14.00, IPI: 0 } }
    ]
  }
};

export const LISTA_ATIVIDADES = [
  { id: '1.1.1', grupo: '1.1 Revenda de mercadorias, exceto para o exterior', descricao: 'Sem substituição tributária/monofásica', anexo: 'I' },
  { id: '1.1.2', grupo: '1.1 Revenda de mercadorias, exceto para o exterior', descricao: 'Com substituição tributária/monofásica', anexo: 'I' },
  { id: '2.1.1', grupo: '2.1 Venda de mercadorias industrializadas', descricao: 'Sem substituição tributária/monofásica', anexo: 'II' },
  { id: '2.1.2', grupo: '2.1 Venda de mercadorias industrializadas', descricao: 'Com substituição tributária/monofásica', anexo: 'II' },
  { id: '3.1.1', grupo: '3.1 Prestação de Serviços', descricao: 'ISS devido ao próprio município', anexo: 'III' },
  { id: '3.1.2', grupo: '3.1 Prestação de Serviços', descricao: 'Com retenção de ISS', anexo: 'III' },
  { id: '4.1', grupo: '4.1 Serviços (Construção, Limpeza...)', descricao: 'Prestação de Serviço', anexo: 'IV' },
  { id: '5.1', grupo: '5.1 Serviços Intelectuais', descricao: 'Prestação de Serviço', anexo: 'V' }
];

export const TIPO_EXIGIBILIDADE = [
  'Normal',
  'Exigibilidade Suspensa',
  'Imunidade',
  'Isenção',
  'Isenção/Redução',
  'Lançamento de Ofício',
  'Substituição Tributária',
  'Tributação Monofásica'
];

export function calcularAliquotaEfetiva(rbt12: number, anexoId: string) {
  if (rbt12 === 0) return { aliqEfetiva: 0, faixa: null };
  const anexo = ANEXOS[anexoId];
  if (!anexo) return { aliqEfetiva: 0, faixa: null };

  const faixaSelecionada = anexo.faixas.find(f => rbt12 <= f.max) || anexo.faixas[anexo.faixas.length - 1];
  
  const aliqEfetiva = ((rbt12 * faixaSelecionada.aliq) - faixaSelecionada.pd) / rbt12;
  return { 
    aliqEfetiva: Math.max(0, aliqEfetiva), 
    faixa: faixaSelecionada, 
    numFaixa: anexo.faixas.indexOf(faixaSelecionada) + 1 
  };
}
