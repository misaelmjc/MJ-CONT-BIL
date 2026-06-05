import React, { useState, useRef, useEffect } from 'react';
import { Company } from '../../types';
import { Card } from '../ui/Card';
import { UploadCloud, Search, FileText, Trash2, AlertTriangle, FileCheck2, Hash, Ban, Clock, Download } from 'lucide-react';
import JSZip from 'jszip';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

interface AnaliseSequenciaNFProps {
  company: Company;
}

interface NovaNota {
  numero: number;
  serie: string;
  modelo: string;
  status: string;
  data: string;
  motivo: string;
}

interface GapInfo {
  inicio: number;
  fim: number;
  quantidade: number;
}

function parseXML(xmlText: string): NovaNota {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'text/xml');
  
  const nNF = doc.querySelector('nNF')?.textContent;
  const serie = doc.querySelector('serie')?.textContent;
  const mod = doc.querySelector('mod')?.textContent;
  const cStat = doc.querySelector('cStat')?.textContent || doc.querySelector('retConsSitNFe cStat')?.textContent;
  const dhEmi = doc.querySelector('dhEmi')?.textContent;
  const xMotivo = doc.querySelector('xMotivo')?.textContent || doc.querySelector('retConsSitNFe xMotivo')?.textContent;
  
  return {
    numero: parseInt(nNF || '0') || 0,
    serie: serie || '0',
    modelo: mod || '55',
    status: cStat || '',
    data: dhEmi ? new Date(dhEmi).toLocaleDateString('pt-BR') : '-',
    motivo: xMotivo || ''
  };
}

function encontrarGaps(notas: NovaNota[]): GapInfo[] {
  // Só notas autorizadas (cStat 100 ou 150)
  const autorizadas = notas
    .filter(n => n.status === '100' || n.status === '150')
    .sort((a, b) => a.numero - b.numero);
  
  const gaps: GapInfo[] = [];
  for (let i = 0; i < autorizadas.length - 1; i++) {
    const atual = autorizadas[i].numero;
    const proximo = autorizadas[i + 1].numero;
    if (proximo !== atual + 1) {
      gaps.push({
        inicio: atual + 1,
        fim: proximo - 1,
        quantidade: proximo - atual - 1
      });
    }
  }
  return gaps;
}

function calcularCobertura(autorizadas: number, menor: number, maior: number) {
  if (maior === 0) return "0.00";
  const totalNumeros = maior - menor + 1;
  const cobertura = (autorizadas / totalNumeros) * 100;
  return cobertura.toFixed(2);
}

function calcularPercentualQuebra(faltantes: number, autorizadas: number) {
  if (autorizadas === 0) return "0.00";
  return ((faltantes / autorizadas) * 100).toFixed(2);
}

const VALOR_UPF = 200.00; // R$ 200,00 — Art. 341-C, LC 227/2026
const PRAZO_INUTILIZACAO_HORAS = 168; // 7 dias

function formatarMoeda(valor: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(valor);
}

export const AnaliseSequenciaNF: React.FC<AnaliseSequenciaNFProps> = ({ company }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isAnalizando, setIsAnalizando] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [notasBase, setNotasBase] = useState<NovaNota[]>([]);
  const [resultado, setResultado] = useState<{
    serie: string;
    modelo: string;
    menor: number;
    maior: number;
    gaps: GapInfo[];
    denegadas: NovaNota[];
    totalXMLs: number;
    autorizadas: number;
    canceladas: number;
    faltantes: number;
  } | null>(null);

  const processFiles = async (files: File[]) => {
    setIsAnalizando(true);
    setResultado(null);
    let parsedNotas: NovaNota[] = [];

    try {
      for (const file of files) {
        if (file.name.endsWith('.xml')) {
          const text = await file.text();
          parsedNotas.push(parseXML(text));
        } else if (file.name.endsWith('.zip')) {
          const zip = new JSZip();
          const contents = await zip.loadAsync(file);
          const xmlFiles = Object.entries(contents.files)
            .filter(([filename, f]) => !f.dir && filename.endsWith('.xml'));
          
          for (const [, f] of xmlFiles) {
            const xmlContent = await f.async('string');
            parsedNotas.push(parseXML(xmlContent));
          }
        }
      }

      if (parsedNotas.length === 0) {
        alert("Nenhum arquivo XML válido encontrado.");
        setIsAnalizando(false);
        return;
      }

      setNotasBase(parsedNotas);
      analisarXMLs(parsedNotas);
    } catch (error) {
      console.error(error);
      alert("Ocorreu um erro ao processar os arquivos.");
    } finally {
      setIsAnalizando(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const analisarXMLs = (notas: NovaNota[]) => {
    const notasValidas = notas.filter(n => n.numero > 0);
    const gaps = encontrarGaps(notasValidas);
    const denegadas = notasValidas.filter(n => n.status === '110' || n.status === '302');
    const autorizadas = notasValidas.filter(n => n.status === '100' || n.status === '150').length;
    const canceladas = notasValidas.filter(n => n.status === '101' || n.status === '151').length;
    
    const menor = notasValidas.length > 0 ? Math.min(...notasValidas.map(n => n.numero)) : 0;
    const maior = notasValidas.length > 0 ? Math.max(...notasValidas.map(n => n.numero)) : 0;
    const serie = notasValidas[0]?.serie || '';
    const modelo = notasValidas[0]?.modelo || '';
    
    let totalFaltantes = 0;
    gaps.forEach(g => totalFaltantes += g.quantidade);

    setResultado({ 
      serie, 
      modelo, 
      menor, 
      maior, 
      gaps, 
      denegadas,
      totalXMLs: notasValidas.length,
      autorizadas,
      canceladas,
      faltantes: totalFaltantes
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    processFiles(Array.from(e.target.files));
  };

  const handleClear = () => {
    setResultado(null);
    setNotasBase([]);
  };

  const gerarRelatorioPDF = async () => {
    setIsGeneratingPDF(true);
    try {
      const wrapper = document.getElementById('relatorio-pdf-wrapper');
      const conteudo = document.getElementById('relatorio-pdf-conteudo');
      if (!wrapper || !conteudo || !resultado) return;
      
      wrapper.style.opacity = '0';
      wrapper.style.zIndex = '9999';
      
      await new Promise(r => setTimeout(r, 500)); // Aguarda renderizar
      
      const canvas = await html2canvas(conteudo, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#FFFFFF',
        logging: false,
        width: 794,
        height: 1123,
        windowWidth: 794,
        windowHeight: 1123,
        onclone: (clonedDoc) => {
          const w = clonedDoc.getElementById('relatorio-pdf-wrapper');
          if (w) {
            w.style.opacity = '1';
            w.style.position = 'static';
            w.style.zIndex = 'auto';
            w.style.height = 'auto';
          }
        }
      });
      
      wrapper.style.zIndex = '-9999';
      wrapper.style.opacity = '0';
      
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgData = canvas.toDataURL('image/png');
      
      const imgWidth = 210;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      if (imgHeight > 297) {
        pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, 297);
      } else {
        pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
      }
      
      const dataStr = new Date().toISOString().slice(0, 10);
      pdf.save(`MJ-CONT-Sequencia-NF-${dataStr}.pdf`);
      
    } catch (erro) {
      console.error(erro);
      alert('Erro ao gerar relatório');
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      
      <style>{`
        .dashboard-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
          margin-bottom: 24px;
        }

        .dashboard-card {
          background: rgba(30, 41, 59, 1);
          border: 1px solid rgba(201, 168, 76, 0.3);
          border-radius: 12px;
          padding: 20px;
          text-align: center;
          transition: all 0.2s ease;
        }

        .dashboard-card:hover {
          border-color: rgba(201, 168, 76, 0.6);
          transform: translateY(-2px);
        }

        .dashboard-card .icon {
          color: #C9A84C;
          margin: 0 auto;
          margin-bottom: 8px;
          display: flex;
          justify-content: center;
        }

        .dashboard-card .value {
          font-size: 32px;
          font-weight: 800;
          color: #F8FAFC;
          line-height: 1;
        }

        .dashboard-card .label {
          font-size: 12px;
          color: #94A3B8;
          text-transform: uppercase;
          letter-spacing: 1px;
          margin-top: 6px;
        }

        .dashboard-card.alert {
          border-color: rgba(239, 68, 68, 0.4);
          background: rgba(239, 68, 68, 0.1);
        }

        .dashboard-card.alert .icon {
          color: #EF4444;
        }

        .dashboard-card.alert .value {
          color: #EF4444;
        }
        
        .dashboard-card.multa {
          border-color: rgba(239, 68, 68, 1);
          background: rgba(239, 68, 68, 0.12);
        }
        
        .dashboard-card.multa .icon {
          color: #EF4444;
        }
        
        .dashboard-card.multa .value {
          color: #EF4444;
        }

        .dashboard-card.success {
          border-color: rgba(16, 185, 129, 0.4);
          background: rgba(16, 185, 129, 0.1);
        }

        .dashboard-card.success .value {
          color: #10B981;
        }
        
        .alerta-multa {
          background: linear-gradient(135deg, rgba(239, 68, 68, 0.15), rgba(239, 68, 68, 0.05));
          border: 2px solid #EF4444;
          border-radius: 12px;
          padding: 20px;
          margin-bottom: 24px;
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .alerta-multa .icone {
          font-size: 32px;
        }

        .alerta-multa .conteudo h3 {
          color: #EF4444;
          margin: 0 0 6px;
          font-size: 16px;
          font-weight: bold;
        }

        .alerta-multa .conteudo p {
          color: #F8FAFC;
          margin: 0;
          font-size: 14px;
        }

        .alerta-multa .valor {
          font-size: 24px;
          font-weight: 800;
          color: #EF4444;
          margin-left: auto;
        }

        .gap-lista {
          max-height: 400px;
          overflow-y: auto;
          padding-right: 8px;
        }

        .gap-lista::-webkit-scrollbar {
          width: 6px;
        }

        .gap-lista::-webkit-scrollbar-thumb {
          background: rgba(201, 168, 76, 0.4);
          border-radius: 3px;
        }

        .gap-card {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 12px 16px;
          background: rgba(239, 68, 68, 0.06);
          border: 1px solid rgba(239, 68, 68, 0.25);
          border-radius: 8px;
          margin-bottom: 8px;
          min-height: 48px;
        }

        .gap-numero {
          font-size: 14px;
          font-weight: 700;
          color: #EF4444;
          min-width: 140px;
          flex-shrink: 0;
        }

        .gap-detalhes {
          display: flex;
          flex-direction: column;
          gap: 4px;
          flex: 1;
        }

        .gap-badge {
          display: inline-block;
          padding: 2px 8px;
          background: rgba(239, 68, 68, 0.15);
          color: #EF4444;
          font-size: 11px;
          font-weight: 600;
          border-radius: 4px;
          width: fit-content;
        }

        .gap-intervalo {
          font-size: 12px;
          color: #94A3B8;
        }

        .gap-acoes {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
          font-size: 12px;
          color: #F8FAFC;
        }

        .gap-acoes input[type="checkbox"] {
          width: 16px;
          height: 16px;
          accent-color: #C9A84C;
        }

        .secao-gaps, .secao-denegadas {
          margin-bottom: 24px;
        }

        .secao-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 12px;
        }

        .secao-header h3 {
          font-size: 14px;
          color: #F8FAFC;
          margin: 0;
        }

        .secao-badge {
          padding: 4px 10px;
          background: rgba(239, 68, 68, 0.2);
          color: #EF4444;
          font-size: 12px;
          font-weight: 600;
          border-radius: 6px;
        }

        .secao-resumo {
          background: rgba(15, 23, 42, 0.5);
          padding: 10px 14px;
          border-radius: 6px;
          margin-bottom: 12px;
          font-size: 12px;
          color: #94A3B8;
          line-height: 1.6;
        }

        .secao-resumo strong {
          color: #F8FAFC;
        }

        .denegada-vazio {
          padding: 16px;
          text-align: center;
          color: #64748B;
          font-size: 13px;
          font-style: italic;
        }

        .denegada-card {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 12px 16px;
          background: rgba(245, 158, 11, 0.06);
          border: 1px solid rgba(245, 158, 11, 0.25);
          border-radius: 8px;
          margin-bottom: 8px;
        }

        .denegada-numero {
          font-size: 14px;
          font-weight: 700;
          color: #F59E0B;
          min-width: 120px;
        }

        .denegada-motivo {
          flex: 1;
          font-size: 12px;
          color: #F8FAFC;
        }

        .denegada-data {
          font-size: 11px;
          color: #94A3B8;
          min-width: 80px;
          text-align: right;
        }
      `}</style>
      
      <Card title="📤 UPLOAD">
         <div 
           className="border-2 border-dashed border-gray-400 dark:border-slate-600 bg-slate-50 dark:bg-slate-900/50 rounded-lg p-10 text-center hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
           onClick={() => !isAnalizando && fileInputRef.current?.click()}
         >
            <input 
              type="file" 
              multiple 
              accept=".xml, .zip" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleFileUpload}
            />
            <UploadCloud size={48} className="mx-auto text-gold mb-4" />
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">Arraste XMLs ou ZIP aqui</h3>
            <p className="text-gray-500 mt-1 mb-4">ou clique para selecionar</p>
            
            <div className="inline-block bg-slate-200 dark:bg-slate-800 px-4 py-2 rounded-full text-xs font-bold text-slate-600 dark:text-slate-400">
               .xml individual | .zip múltiplos | Modelos: 55 (NFe) | 65 (NFCe)
            </div>
         </div>

         <div className="mt-6 flex justify-between items-center">
             <button onClick={handleClear} disabled={isAnalizando || notasBase.length === 0} className="bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-300 px-6 py-2 rounded-lg font-bold transition-colors flex items-center gap-2">
                <Trash2 size={18} /> Limpar
             </button>
             <button disabled={isAnalizando || notasBase.length === 0} onClick={() => analisarXMLs(notasBase)} className="bg-gold hover:bg-yellow-500 text-slate-900 px-6 py-2 rounded-lg font-bold shadow-sm flex items-center gap-2 transition-colors disabled:opacity-50">
                <Search size={18} /> {isAnalizando ? 'Analisando...' : 'Analisar Sequência'}
             </button>
         </div>
      </Card>

      {resultado && (
        <div className="space-y-8 animate-slideUp">
           
             <div>
              <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4">📊 MINI DASHBOARDS</h3>
              <div className="dashboard-grid">
                 <div className="dashboard-card">
                    <div className="icon"><FileCheck2 size={28} /></div>
                    <div className="value">{resultado.totalXMLs}</div>
                    <div className="label">XMLs lidos</div>
                 </div>
                 <div className="dashboard-card">
                    <div className="icon"><Hash size={28} /></div>
                    <div className="value">{resultado.menor}</div>
                    <div className="label">Menor NF</div>
                 </div>
                 <div className={`dashboard-card ${resultado.faltantes > 0 ? 'alert' : 'success'}`}>
                    <div className="icon"><AlertTriangle size={28} /></div>
                    <div className="value">{resultado.faltantes}</div>
                    <div className="label">Gaps encontr.</div>
                 </div>
                 <div className="dashboard-card multa">
                    <div className="icon"><span className="text-2xl font-bold">💰</span></div>
                    <div className="value" style={{ fontSize: '24px' }}>{formatarMoeda((resultado.faltantes + resultado.denegadas.length) * VALOR_UPF)}</div>
                    <div className="label">Multa potencial</div>
                 </div>
              </div>
              <div className="dashboard-grid">
                 <div className="dashboard-card">
                    <div className="icon"><Hash size={28} /></div>
                    <div className="value">{resultado.maior}</div>
                    <div className="label">Maior NF</div>
                 </div>
                 <div className={`dashboard-card ${resultado.denegadas.length > 0 ? 'alert' : 'success'}`}>
                    <div className="icon"><Ban size={28} /></div>
                    <div className="value">{resultado.denegadas.length}</div>
                    <div className="label">Denegadas</div>
                 </div>
                 <div className="dashboard-card">
                    <div className="icon"><Clock size={28} /></div>
                    <div className="value">{PRAZO_INUTILIZACAO_HORAS}h</div>
                    <div className="label">Prazo inutil.</div>
                 </div>
              </div>
           </div>

           {resultado.faltantes > 0 && (
               <div className="alerta-multa">
                  <div className="icone">🚨</div>
                  <div className="conteudo">
                     <h3>ALERTA FISCAL</h3>
                     <p>{resultado.faltantes} notas faltantes × 1 UPF ({formatarMoeda(VALOR_UPF)})</p>
                     <p>= {formatarMoeda(resultado.faltantes * VALOR_UPF)} em multa potencial</p>
                     <p className="mt-2 text-xs text-gray-400">Art. 341-G, VIII — LC 227/2026: "Deixar de comunicar a inutilização de número de documento fiscal"<br/>Prazo para regularizar: {PRAZO_INUTILIZACAO_HORAS}h ({PRAZO_INUTILIZACAO_HORAS / 24} dias)</p>
                  </div>
                  <div className="valor">{formatarMoeda(resultado.faltantes * VALOR_UPF)}</div>
               </div>
           )}

           <Card title="🔴 QUEBRAS DE SEQUÊNCIA (GAPS)">
              <div className="secao-resumo">
                 Total de notas faltantes: <strong>{resultado.faltantes}</strong><br/>
                 Percentual de quebra: <strong>{calcularPercentualQuebra(resultado.faltantes, resultado.autorizadas)}%</strong> ({resultado.faltantes} faltantes ÷ {resultado.autorizadas} autorizadas)
              </div>

              {resultado.gaps.length === 0 ? (
                 <p className="text-slate-500 font-medium">Nenhuma quebra identificada.</p>
              ) : (
                 <div className="gap-lista">
                    {resultado.gaps.map((g, idx) => (
                       <div key={idx} className="gap-card">
                          <div className="gap-numero">#{idx+1} — Nota {g.inicio === g.fim ? g.inicio : `${g.inicio} a ${g.fim}`}</div>
                          <div className="gap-detalhes">
                             <span className="gap-badge">{g.quantidade} nota{g.quantidade > 1 ? 's' : ''} faltando</span>
                             <span className="gap-intervalo">Anterior: {g.inicio - 1} ✓ | Próxima: {g.fim + 1} ✓</span>
                          </div>
                          <div className="gap-acoes">
                              <span className="mr-3 text-red-500 font-bold">{formatarMoeda(g.quantidade * VALOR_UPF)}</span>
                              <input type="checkbox" id={`gap-${idx}`} />
                              <label htmlFor={`gap-${idx}`}>Inutilizar</label>
                          </div>
                       </div>
                    ))}
                 </div>
              )}
           </Card>

           <Card title="🗑️ NOTAS DENEGADAS">
              {resultado.denegadas.length === 0 ? (
                 <div className="denegada-vazio">
                    Nenhuma nota denegada.
                 </div>
              ) : (
                 <div className="gap-lista">
                    {resultado.denegadas.map((d, idx) => (
                       <div key={idx} className="denegada-card">
                          <div className="denegada-numero">Nota {d.numero}</div>
                          <div className="denegada-motivo">{d.motivo}</div>
                          <div className="denegada-data">{d.data}</div>
                          <div className="gap-acoes">
                              <input type="checkbox" id={`den-${idx}`} />
                              <label htmlFor={`den-${idx}`}>Inutilizar</label>
                          </div>
                       </div>
                    ))}
                 </div>
              )}
           </Card>

           <Card title="📋 RESUMO TOTALIZADO">
              <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6">
                 <p className="font-bold text-slate-700 dark:text-slate-300 mb-6 border-b border-slate-200 dark:border-slate-700 pb-2">
                    Série: <span className="text-gold mr-4">{resultado.serie || '---'}</span>
                    Modelo: <span className="text-gold">{resultado.modelo || '---'}</span>
                 </p>
                 
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-sm">
                    <div className="space-y-3 font-medium text-slate-600 dark:text-slate-400">
                       <div className="flex justify-between border-b border-slate-200 dark:border-slate-800 pb-1">
                          <span>Notas autorizadas:</span>
                          <strong className="text-slate-900 dark:text-white">{resultado.autorizadas}</strong>
                       </div>
                       <div className="flex justify-between border-b border-slate-200 dark:border-slate-800 pb-1">
                          <span>Notas faltantes:</span>
                          <strong className="text-red-500">{resultado.faltantes} 🔴</strong>
                       </div>
                       <div className="flex justify-between border-b border-slate-200 dark:border-slate-800 pb-1">
                          <span>Notas denegadas:</span>
                          <strong className="text-amber-500">{resultado.denegadas.length}</strong>
                       </div>
                       <div className="flex justify-between border-b border-slate-200 dark:border-slate-800 pb-1">
                          <span>Notas canceladas:</span>
                          <strong className="text-slate-900 dark:text-white">{resultado.canceladas}</strong>
                       </div>
                    </div>
                    
                    <div className="space-y-3 font-medium text-slate-600 dark:text-slate-400">
                       <div className="flex justify-between border-b border-slate-200 dark:border-slate-800 pb-1">
                          <span>Sequência:</span>
                          <strong className="text-slate-900 dark:text-white">{resultado.menor} a {resultado.maior}</strong>
                       </div>
                       <div className="flex justify-between border-b border-slate-200 dark:border-slate-800 pb-1">
                          <span>Total de números:</span>
                          <strong className="text-slate-900 dark:text-white">{resultado.maior > 0 ? (resultado.maior - resultado.menor + 1) : 0}</strong>
                       </div>
                       <div className="flex justify-between border-b border-slate-200 dark:border-slate-800 pb-1">
                          <span>Cobertura:</span>
                          <strong className="text-gold">{calcularCobertura(resultado.autorizadas, resultado.menor, resultado.maior)}%</strong>
                       </div>
                       <div className="text-xs text-slate-500 text-right mt-[-8px]">
                          ({resultado.autorizadas} ÷ {resultado.maior > 0 ? (resultado.maior - resultado.menor + 1) : 0} espaços)
                       </div>
                    </div>
                 </div>

                 <div className="mt-8 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900 rounded-lg p-4">
                    <p className="text-red-800 dark:text-red-400 font-bold mb-1">Multa potencial (LC 227/2026):</p>
                    <p className="text-red-700 dark:text-red-500">{resultado.faltantes + resultado.denegadas.length} notas × 1 UPF = <strong>{resultado.faltantes + resultado.denegadas.length} UPF</strong></p>
                 </div>
              </div>
           </Card>

           <div className="flex gap-4">
               <button onClick={gerarRelatorioPDF} disabled={isGeneratingPDF} className="bg-slate-800 hover:bg-slate-900 text-white dark:bg-white dark:hover:bg-slate-200 dark:text-slate-900 px-8 py-3 rounded-xl font-bold flex items-center gap-2 shadow-sm transition-colors">
                  {isGeneratingPDF ? <span className="animate-pulse">⏳ Gerando...</span> : <><FileText size={20} /> Gerar Relatório PDF</>}
               </button>
               <button className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3 rounded-xl font-bold flex items-center gap-2 shadow-sm transition-colors">
                  <Download size={20} /> Excel
               </button>
           </div>
        </div>
      )}

      {/* 
        ========================================================================
        PDF WRAPPER INVISÍVEL - USADO PELO HTML2CANVAS 
        ======================================================================== 
      */}
      {resultado && (
        <div id="relatorio-pdf-wrapper" style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: -9999, opacity: 0, pointerEvents: 'none' }}>
          <div id="relatorio-pdf-conteudo" style={{ width: '210mm', height: '297mm', background: '#FFFFFF', padding: '12mm', color: '#1E293B', fontFamily: 'system-ui, sans-serif', fontSize: '11px', lineHeight: 1.3, overflow: 'hidden', boxSizing: 'border-box' }}>
            
            {/* HEADER COMPACTO */}
            <div style={{ textAlign: 'center', background: 'linear-gradient(135deg, #1A2F5A, #1E4FAD)', padding: '12px', borderRadius: '8px', marginBottom: '10px' }}>
              <div style={{ fontSize: '18px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '2px' }}>MJ CONT</div>
              <div style={{ fontSize: '9px', color: '#C9A84C', letterSpacing: '2px' }}>ASSESSORIA CONTÁBIL</div>
              <h1 style={{ color: '#FFFFFF', fontSize: '13px', margin: '6px 0 0' }}>RELATÓRIO DE SEQUÊNCIA NF</h1>
            </div>

            {/* DADOS COMPACTOS */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '10px', fontSize: '10px' }}>
              <div style={{ flex: 1, background: '#F8FAFC', padding: '6px 10px', borderRadius: '6px', borderLeft: '3px solid #C9A84C' }}>
                <strong>Empresa:</strong> <span>{company.name}</span>
              </div>
              <div style={{ flex: 1, background: '#F8FAFC', padding: '6px 10px', borderRadius: '6px', borderLeft: '3px solid #C9A84C' }}>
                <strong>Período:</strong> <span>---</span>
              </div>
              <div style={{ flex: 1, background: '#F8FAFC', padding: '6px 10px', borderRadius: '6px', borderLeft: '3px solid #C9A84C' }}>
                <strong>Data:</strong> <span>{new Date().toLocaleString('pt-BR')}</span>
              </div>
            </div>

            {/* DASHBOARD COMPACTO */}
            <div style={{ display: 'flex', gap: '6px', marginBottom: '10px' }}>
              <div style={{ flex: 1, textAlign: 'center', padding: '8px', background: 'rgba(37, 99, 235, 0.08)', border: '1px solid #2563EB', borderRadius: '6px' }}>
                <div style={{ fontSize: '9px', color: '#2563EB', fontWeight: 600 }}>XMLs</div>
                <div style={{ fontSize: '16px', fontWeight: 800 }}>{resultado.totalXMLs}</div>
              </div>
              <div style={{ flex: 1, textAlign: 'center', padding: '8px', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid #10B981', borderRadius: '6px' }}>
                <div style={{ fontSize: '9px', color: '#10B981', fontWeight: 600 }}>Autorizadas</div>
                <div style={{ fontSize: '16px', fontWeight: 800 }}>{resultado.autorizadas}</div>
              </div>
              <div style={{ flex: 1, textAlign: 'center', padding: '8px', background: 'rgba(239, 68, 68, 0.08)', border: '1px solid #EF4444', borderRadius: '6px' }}>
                <div style={{ fontSize: '9px', color: '#EF4444', fontWeight: 600 }}>Faltantes</div>
                <div style={{ fontSize: '16px', fontWeight: 800, color: '#EF4444' }}>{resultado.faltantes}</div>
              </div>
              <div style={{ flex: 1, textAlign: 'center', padding: '8px', background: 'rgba(201, 168, 76, 0.08)', border: '1px solid #C9A84C', borderRadius: '6px' }}>
                <div style={{ fontSize: '9px', color: '#C9A84C', fontWeight: 600 }}>Cobertura</div>
                <div style={{ fontSize: '16px', fontWeight: 800 }}>{calcularCobertura(resultado.autorizadas, resultado.menor, resultado.maior)}%</div>
              </div>
              <div style={{ flex: 1, textAlign: 'center', padding: '8px', background: 'rgba(239, 68, 68, 0.12)', border: '2px solid #EF4444', borderRadius: '6px' }}>
                <div style={{ fontSize: '9px', color: '#EF4444', fontWeight: 600 }}>MULTA</div>
                <div style={{ fontSize: '14px', fontWeight: 800, color: '#EF4444' }}>{formatarMoeda((resultado.faltantes + resultado.denegadas.length) * VALOR_UPF)}</div>
              </div>
            </div>

            {/* ALERTA LEGAL COMPACTO */}
            <div style={{ background: 'rgba(239, 68, 68, 0.06)', border: '1px solid #EF4444', borderRadius: '6px', padding: '8px', marginBottom: '10px' }}>
              <div style={{ fontSize: '10px', color: '#EF4444', fontWeight: 700, marginBottom: '4px' }}>🚨 Art. 341-G, VIII — LC 227/2026 | 1 UPF = {formatarMoeda(VALOR_UPF)} (Art. 341-C)</div>
              <div style={{ fontSize: '10px', color: '#1E293B' }}>
                <strong>Multa potencial:</strong> 
                <span style={{ color: '#EF4444', fontWeight: 700 }}> {resultado.faltantes + resultado.denegadas.length}</span> notas × 1 UPF ({formatarMoeda(VALOR_UPF)}) = 
                <span style={{ color: '#EF4444', fontWeight: 700, fontSize: '14px' }}> {formatarMoeda((resultado.faltantes + resultado.denegadas.length) * VALOR_UPF)}</span>
              </div>
            </div>

            {/* TABELA DE GAPS (compacta) */}
            <h3 style={{ fontSize: '11px', color: '#1A2F5A', borderBottom: '1px solid #C9A84C', paddingBottom: '4px', margin: '0 0 6px' }}>🔴 Notas Faltantes</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9px' }}>
              <thead>
                <tr style={{ background: '#1A2F5A', color: '#FFFFFF' }}>
                  <th style={{ padding: '4px 6px', textAlign: 'left' }}>#</th>
                  <th style={{ padding: '4px 6px', textAlign: 'center' }}>Número</th>
                  <th style={{ padding: '4px 6px', textAlign: 'center' }}>Anterior</th>
                  <th style={{ padding: '4px 6px', textAlign: 'center' }}>Próxima</th>
                  <th style={{ padding: '4px 6px', textAlign: 'center' }}>Status</th>
                  <th style={{ padding: '4px 6px', textAlign: 'right' }}>Multa</th>
                </tr>
              </thead>
              <tbody>
                {resultado.faltantes === 0 ? (
                   <tr><td colSpan={6} style={{ padding: '4px 6px', textAlign: 'center', border: '1px solid #E2E8F0' }}>Nenhuma quebra identificada.</td></tr>
                ) : resultado.faltantes > 15 ? (
                   <tr>
                     <td colSpan={6} style={{ padding: '8px', textAlign: 'center', border: '1px solid #E2E8F0', fontSize: '11px' }}>
                       <strong>{resultado.faltantes} notas faltantes</strong> — Lista completa disponível no sistema.<br/>
                       Verifique o dashboard para detalhes de cada número.
                     </td>
                   </tr>
                ) : (
                   resultado.gaps.flatMap((gap) => {
                     const expandedGaps = [];
                     for (let n = gap.inicio; n <= gap.fim; n++) {
                        expandedGaps.push(n);
                     }
                     return expandedGaps;
                   }).slice(0, 15).map((num, i) => (
                      <tr key={`pdf-gap-${num}`} style={{ borderBottom: '1px solid #E2E8F0' }}>
                        <td style={{ padding: '4px 6px', border: '1px solid #E2E8F0' }}>{i + 1}</td>
                        <td style={{ padding: '4px 6px', textAlign: 'center', border: '1px solid #E2E8F0', fontWeight: 700, color: '#EF4444' }}>{num}</td>
                        <td style={{ padding: '4px 6px', textAlign: 'center', border: '1px solid #E2E8F0' }}>{num - 1}</td>
                        <td style={{ padding: '4px 6px', textAlign: 'center', border: '1px solid #E2E8F0' }}>{num + 1}</td>
                        <td style={{ padding: '4px 6px', textAlign: 'center', border: '1px solid #E2E8F0', color: '#EF4444' }}>NÃO CONSTA</td>
                        <td style={{ padding: '4px 6px', textAlign: 'right', border: '1px solid #E2E8F0' }}>1 UPF ({formatarMoeda(VALOR_UPF)})</td>
                      </tr>
                   ))
                )}
              </tbody>
              <tfoot>
                <tr style={{ background: '#F8FAFC', fontWeight: 700 }}>
                  <td colSpan={5} style={{ padding: '4px 6px', textAlign: 'right', border: '1px solid #E2E8F0' }}>TOTAL FALTANTES:</td>
                  <td style={{ padding: '4px 6px', textAlign: 'right', border: '1px solid #E2E8F0', color: '#EF4444' }}>
                    <span>{resultado.faltantes}</span> UPF = <span>{formatarMoeda(resultado.faltantes * VALOR_UPF)}</span>
                  </td>
                </tr>
              </tfoot>
            </table>

            {/* SE SÓ TIVER 1-2 GAPS, mostrar denegadas também. Se tiver MUITOS, mostrar só resumo */}
            {resultado.denegadas.length > 0 && (
              <div style={{ marginTop: '8px' }}>
                <h3 style={{ fontSize: '11px', color: '#1A2F5A', borderBottom: '1px solid #C9A84C', paddingBottom: '4px', margin: '0 0 6px' }}>🗑️ Notas Denegadas</h3>
                <div style={{ fontSize: '10px' }}>
                  {resultado.denegadas.length > 5 ? (
                    <strong>{resultado.denegadas.length} notas denegadas</strong>
                  ) : (
                    resultado.denegadas.map((d, i) => (
                      <div key={`pdf-den-${i}`}>• {d.numero} — {d.motivo} (1 UPF)</div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* AÇÕES */}
            <div style={{ marginTop: '8px', padding: '6px 10px', background: '#F8FAFC', borderRadius: '6px', borderLeft: '3px solid #C9A84C' }}>
              <div style={{ fontSize: '10px', color: '#1A2F5A', fontWeight: 700 }}>✅ Ações:</div>
              <div style={{ fontSize: '9px', color: '#1E293B' }}>□ Inutilizar na SEFAZ (prazo: {PRAZO_INUTILIZACAO_HORAS}h) □ Cadastrar no sistema</div>
            </div>

            {/* FOOTER */}
            <div style={{ marginTop: '8px', textAlign: 'center', fontSize: '8px', color: '#64748B' }}>
              Documento gerado pelo MJ CONT | Este relatório é um instrumento de apoio à gestão fiscal
            </div>

          </div>
        </div>
      )}
    </div>
  );
};

