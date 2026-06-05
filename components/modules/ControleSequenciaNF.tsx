import React, { useState, useRef } from 'react';
import { Company } from '../../types';
import { Card } from '../ui/Card';
import { UploadCloud, CheckCircle2, FileText, Info, Loader2, Printer, Search, Trash2, XCircle, AlertTriangle } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { nanoid } from 'nanoid';
import JSZip from 'jszip';

interface ControleSequenciaNFProps {
  company: Company;
}

interface NotaFiscal {
  numero: number;
  serie: string;
  modelo: string;
  dataEmissao: string;
  cStat: string;
  status: string;
  deveInutilizar: boolean;
  naoInutiliza: boolean;
  tipo: 'autorizada' | 'denegada' | 'cancelada' | 'rejeitada' | 'outro';
  xml: string;
}

interface Inutilizacao {
  id: string;
  numeroInicial?: number;
  numeroFinal?: number;
  numero?: number;
  quantidade: number;
  tipo: 'gap' | 'denegada' | 'rejeitada';
  deveInutilizar: boolean;
  statusSefaz?: string;
  data?: string;
  serie?: string;
  motivo?: string;
  cStat?: string;
}

// === PARSER XML ===
function extrairDadosXML(xmlString: string): NotaFiscal {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, "text/xml");
  
  const infNFe = doc.querySelector('infNFe');
  const ide = infNFe?.querySelector('ide');
  
  const nNF = ide?.querySelector('nNF')?.textContent || "0";
  const serie = ide?.querySelector('serie')?.textContent || "0";
  const mod = ide?.querySelector('mod')?.textContent || "55";
  const dhEmi = ide?.querySelector('dhEmi')?.textContent || new Date().toISOString();
  
  const protNFe = doc.querySelector('protNFe');
  const cStat = protNFe?.querySelector('cStat')?.textContent || doc.querySelector('retConsSitNFe cStat')?.textContent || "100"; // fallback for pure XML logic
  const xMotivo = protNFe?.querySelector('xMotivo')?.textContent || doc.querySelector('retConsSitNFe xMotivo')?.textContent || "";
  
  // Classificação para inutilização
  const deveInutilizar = ['110', '302', '205', '204', '539'].includes(cStat);
  const naoInutiliza = ['101', '151', '100', '150'].includes(cStat);
  
  return {
    numero: parseInt(nNF, 10),
    serie: serie,
    modelo: mod,
    dataEmissao: dhEmi,
    cStat: cStat,
    status: xMotivo,
    deveInutilizar,
    naoInutiliza,
    tipo: (cStat === '100' || cStat === '150') ? 'autorizada' :
          (cStat === '110' || cStat === '302') ? 'denegada' :
          (cStat === '101' || cStat === '151') ? 'cancelada' :
          (cStat === '205' || cStat === '204' || cStat === '539') ? 'rejeitada' : 'outro',
    xml: xmlString
  };
}

export const ControleSequenciaNF: React.FC<ControleSequenciaNFProps> = ({ company }) => {
  const [isAnalizando, setIsAnalizando] = useState(false);
  const [selectedInuts, setSelectedInuts] = useState<string[]>([]);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [notas, setNotas] = useState<NotaFiscal[]>([]);
  const [resultado, setResultado] = useState<{
    gaps: Inutilizacao[];
    denegadasRejeitadas: Inutilizacao[];
    canceladas: NotaFiscal[];
    menorNumero: number;
    maiorNumero: number;
    totalAnalisado: number;
    autorizadasCount: number;
    serieExemplo: string;
    modeloExemplo: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const processXMLFiles = async (files: File[]) => {
    setIsAnalizando(true);
    setResultado(null);
    setNotas([]);
    
    let parsedNotas: NotaFiscal[] = [];
    
    try {
      for (const file of files) {
        if (file.name.endsWith('.xml')) {
          const text = await file.text();
          parsedNotas.push(extrairDadosXML(text));
        } else if (file.name.endsWith('.zip')) {
          const zip = new JSZip();
          const contents = await zip.loadAsync(file);
          const xmlP = Object.entries(contents.files)
            .filter(([filename, f]) => !f.dir && filename.endsWith('.xml'))
            .map(async ([, f]) => {
              const xmlContent = await f.async('string');
              return extrairDadosXML(xmlContent);
            });
          const unzippedNotas = await Promise.all(xmlP);
          parsedNotas = [...parsedNotas, ...unzippedNotas];
        }
      }
      
      if (parsedNotas.length === 0) {
        alert("Nenhum XML válido encontrado.");
        setIsAnalizando(false);
        return;
      }

      setNotas(parsedNotas);
      analisarSequencia(parsedNotas);

    } catch (e) {
      console.error(e);
      alert("Erro ao processar arquivos.");
    } finally {
      setIsAnalizando(false);
    }
  };

  const analisarSequencia = (todasNotas: NotaFiscal[]) => {
    // Filtra apenas autorizadas e canceladas (que consumiram sequência)
    const consomeSequencia = todasNotas
      .filter(n => n.tipo === 'autorizada' || n.tipo === 'cancelada')
      .sort((a, b) => a.numero - b.numero);
    
    const gaps: Inutilizacao[] = [];
    
    for (let i = 0; i < consomeSequencia.length - 1; i++) {
      const atual = consomeSequencia[i].numero;
      const proximo = consomeSequencia[i + 1].numero;
      
      if (proximo > atual + 1) {
        gaps.push({
          id: nanoid(),
          numeroInicial: atual + 1,
          numeroFinal: proximo - 1,
          quantidade: (proximo - 1) - (atual + 1) + 1,
          tipo: 'gap',
          deveInutilizar: true,
          statusSefaz: 'NÃO CONSTA XML'
        });
      }
    }
    
    // Adiciona denegadas e rejeitadas como itens de inutilização
    const denegRejNotas = todasNotas.filter(n => n.deveInutilizar);
    const denegadasRejeitadas: Inutilizacao[] = denegRejNotas.map(n => ({
      id: nanoid(),
      numero: n.numero,
      quantidade: 1,
      tipo: n.tipo === 'denegada' ? 'denegada' : 'rejeitada',
      deveInutilizar: true,
      data: n.dataEmissao,
      serie: n.serie,
      motivo: n.status,
      cStat: n.cStat
    }));
    
    const canceladas = todasNotas.filter(n => n.tipo === 'cancelada');
    
    const menorNumero = todasNotas.length > 0 ? Math.min(...todasNotas.map(n => n.numero).filter(n => n > 0)) : 0;
    const maiorNumero = todasNotas.length > 0 ? Math.max(...todasNotas.map(n => n.numero)) : 0;
    
    setResultado({
      gaps,
      denegadasRejeitadas,
      canceladas,
      menorNumero,
      maiorNumero,
      totalAnalisado: todasNotas.length,
      autorizadasCount: todasNotas.filter(n => n.tipo === 'autorizada').length,
      serieExemplo: todasNotas[0]?.serie || '001',
      modeloExemplo: todasNotas[0]?.modelo || '55'
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processXMLFiles(Array.from(e.target.files));
    }
  };

  const handleGeneratePDF = async () => {
    if (!resultado) return;
    setIsGeneratingReport(true);
    try {
      const wrapper = document.getElementById('relatorio-sequencia-wrapper');
      const conteudo = document.getElementById('relatorio-sequencia-conteudo');
      if (!wrapper || !conteudo) return;

      wrapper.style.opacity = '0';
      wrapper.style.zIndex = '9999';

      await new Promise(r => setTimeout(r, 300));
      
      const canvas = await html2canvas(conteudo, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#FFFFFF',
        logging: false,
        width: 794,
        height: conteudo.scrollHeight,
        onclone: (clonedDoc) => {
          const w = clonedDoc.getElementById('relatorio-sequencia-wrapper');
          if (w) {
            w.style.opacity = '1';
            w.style.position = 'static';
            w.style.zIndex = 'auto';
            w.style.pointerEvents = 'auto';
          }
        }
      });
      
      wrapper.style.zIndex = '-9999';
      wrapper.style.opacity = '0';
      
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgData = canvas.toDataURL('image/png');
      
      const imgWidth = 210;
      const pageHeight = 297;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      let heightLeft = imgHeight;
      let position = 0;
      
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
      
      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }
      
      pdf.save(`MJ-CONT-Inutilizacao-${company.name.replace(/\s+/g, '-')}-${new Date().getTime()}.pdf`);
    } catch (e) {
      console.error(e);
      alert('Erro ao gerar relatório PDF.');
    } finally {
      setIsGeneratingReport(false);
    }
  };
  
  const toggleSelection = (id: string) => {
    if (selectedInuts.includes(id)) {
      setSelectedInuts(selectedInuts.filter(i => i !== id));
    } else {
      setSelectedInuts([...selectedInuts, id]);
    }
  };

  const formatDateLabel = () => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toLocaleDateString('pt-BR');
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      
      {/* AREA DE UPLOAD */}
      <Card title="📤 ÁREA DE UPLOAD">
         <div 
           className="border-2 border-dashed border-gold/50 bg-slate-50 dark:bg-slate-900/50 rounded-xl p-10 text-center hover:bg-gold/5 transition-colors cursor-pointer flex flex-col items-center justify-center"
           onClick={() => fileInputRef.current?.click()}
         >
            <input 
              type="file" 
              multiple 
              accept=".xml, .zip" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleFileUpload}
            />
            <UploadCloud size={48} className="text-gold mb-4" />
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">Arraste XMLs ou ZIP aqui</h3>
            <p className="text-sm text-slate-500 mt-2">ou clique para selecionar</p>
            <div className="mt-6 text-xs text-slate-400 bg-slate-200 dark:bg-slate-800 px-4 py-2 rounded-full font-medium">
               Suporta: .xml individual | .zip (múltiplos XMLs) | Modelos: 55 (NFe), 65 (NFCe)
            </div>
         </div>
         {isAnalizando && (
            <div className="mt-4 flex items-center justify-center gap-3 text-gold font-bold bg-gold/10 p-3 rounded-lg">
               <Loader2 size={18} className="animate-spin" /> Processando e analisando arquivos...
            </div>
         )}
         {notas.length > 0 && !isAnalizando && (
           <div className="mt-4 flex gap-3">
             <button onClick={() => { setNotas([]); setResultado(null); }} className="px-4 py-2 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded font-bold text-sm flex items-center gap-2">
               <Trash2 size={16} /> Limpar
             </button>
             <button onClick={() => analisarSequencia(notas)} className="px-4 py-2 bg-gold hover:bg-yellow-500 text-slate-900 rounded font-bold text-sm flex items-center gap-2 shadow-sm">
               <Search size={16} /> Reanalisar
             </button>
           </div>
         )}
      </Card>

      {resultado && (
        <div className="space-y-8 animate-slideUp">
           
           {/* RESUMO */}
           <Card title="📊 RESUMO DA ANÁLISE">
              <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 max-w-sm">
                 <h4 className="font-bold text-slate-800 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700 pb-2 mb-4">Série {resultado.serieExemplo.padStart(3, '0')} | Modelo {resultado.modeloExemplo} ({resultado.modeloExemplo === '55' ? 'NFe' : 'NFCe'})</h4>
                 
                 <div className="space-y-2 text-sm text-slate-600 dark:text-slate-400 mb-6">
                    <p>Menor número: <strong className="text-slate-800 dark:text-slate-200">{resultado.menorNumero}</strong></p>
                    <p>Maior número: <strong className="text-slate-800 dark:text-slate-200">{resultado.maiorNumero}</strong></p>
                    <p>Total XMLs analisados: <strong className="text-slate-800 dark:text-slate-200">{resultado.totalAnalisado}</strong></p>
                 </div>

                 <div className="space-y-3 text-sm">
                    <div className="flex justify-between items-center bg-emerald-50 dark:bg-emerald-900/20 px-3 py-2 rounded text-emerald-800 dark:text-emerald-300">
                       <span>Notas autorizadas:</span>
                       <strong className="text-lg">{resultado.autorizadasCount}</strong>
                    </div>
                    <div className="flex justify-between items-center bg-amber-50 dark:bg-amber-900/20 px-3 py-2 rounded text-amber-800 dark:text-amber-300">
                       <span>Notas denegadas (inutilizar):</span>
                       <strong className="text-lg">{resultado.denegadasRejeitadas.length}</strong>
                    </div>
                    <div className="flex justify-between items-center bg-slate-100 dark:bg-slate-800 px-3 py-2 rounded text-slate-600 dark:text-slate-300">
                       <span>Notas canceladas (NÃO inutilizar):</span>
                       <strong className="text-lg">{resultado.canceladas.length}</strong>
                    </div>
                    <div className="flex justify-between items-center bg-red-50 dark:bg-red-900/20 px-3 py-2 rounded text-red-800 dark:text-red-300">
                       <span>Quebras de sequência:</span>
                       <strong className="text-lg">{resultado.gaps.length}</strong>
                    </div>
                 </div>
              </div>
           </Card>

           {/* GAPS */}
           <Card title="🔴 QUEBRAS DE SEQUÊNCIA — INUTILIZAR" className="border-t-4 border-red-500">
              {resultado.gaps.length === 0 ? (
                 <div className="text-center p-8 bg-emerald-50 dark:bg-emerald-900/10 text-emerald-700 dark:text-emerald-400 rounded-lg font-medium flex items-center justify-center gap-2">
                    <CheckCircle2 /> Nenhuma quebra de sequência identificada.
                 </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {resultado.gaps.map((gap, i) => (
                    <div key={gap.id} className="border border-red-200 dark:border-red-900/30 bg-white dark:bg-slate-800 rounded-lg p-5 shadow-sm">
                       <h4 className="font-bold text-red-600 dark:text-red-400 text-lg mb-4">⚠️ GAP #{i+1}</h4>
                       
                       <div className="space-y-1 text-sm text-slate-700 dark:text-slate-300 mb-4">
                         {gap.quantidade === 1 ? (
                           <p>Número faltando: <strong className="text-xl">{gap.numeroInicial}</strong></p>
                         ) : (
                           <p>Números faltando: <strong className="text-xl">{gap.numeroInicial} a {gap.numeroFinal}</strong></p>
                         )}
                         <p>Quantidade: <strong>{gap.quantidade} nota(s)</strong></p>
                       </div>

                       <div className="bg-slate-50 dark:bg-slate-900 p-3 rounded mb-4 text-xs space-y-1 border border-slate-200 dark:border-slate-700">
                          <p>Status: <span className="font-bold text-red-600">NÃO CONSTA XML</span></p>
                          {gap.numeroInicial && <p>Última autorizada antes: <strong>{gap.numeroInicial - 1}</strong></p>}
                          {gap.numeroFinal && <p>Próxima autorizada depois: <strong>{gap.numeroFinal + 1}</strong></p>}
                       </div>

                       <div className="flex flex-col gap-3">
                         <label className="flex items-center gap-3 cursor-pointer p-2 hover:bg-slate-50 dark:hover:bg-slate-700 rounded transition-colors">
                            <input 
                               type="checkbox" 
                               checked={selectedInuts.includes(gap.id)}
                               onChange={() => toggleSelection(gap.id)}
                               className="w-5 h-5 text-gold rounded border-slate-300 focus:ring-gold"
                            />
                            <span className="text-sm font-bold text-slate-700 dark:text-slate-300">Selecionar para inutilização</span>
                         </label>
                         <button className="w-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 py-2 rounded text-sm font-bold transition-colors">
                           Gerar XML de Inutilização
                         </button>
                       </div>
                    </div>
                  ))}
                </div>
              )}
           </Card>

           {/* DENEGADAS */}
           <Card title="🗑️ NOTAS DENEGADAS E REJEITADAS — INUTILIZAR" className="border-t-4 border-amber-500">
              <p className="text-sm text-slate-500 mb-4">Não foram autorizadas. A numeração deve ser liberada via inutilização.</p>
              {resultado.denegadasRejeitadas.length === 0 ? (
                 <div className="text-center p-8 bg-slate-50 dark:bg-slate-900/50 text-slate-500 rounded-lg font-medium flex items-center justify-center gap-2">
                    <CheckCircle2 /> Nenhuma nota denegada para inutilizar.
                 </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {resultado.denegadasRejeitadas.map((ret, i) => (
                    <div key={ret.id} className="border border-amber-200 dark:border-amber-900/30 bg-white dark:bg-slate-800 rounded-lg p-5 shadow-sm">
                       <h4 className="font-bold text-amber-600 dark:text-amber-400 text-lg mb-2"># {ret.numero} — {ret.tipo.toUpperCase()}</h4>
                       
                       <div className="space-y-1 text-sm text-slate-700 dark:text-slate-300 mb-4">
                         <p>Data: <strong>{ret.data ? new Date(ret.data).toLocaleDateString('pt-BR') : '-'}</strong> | Série: <strong>{ret.serie}</strong></p>
                         <p>Motivo: <strong>{ret.motivo}</strong></p>
                         <p>cStat: <strong>{ret.cStat}</strong></p>
                       </div>
                       
                       <div className="bg-amber-50 dark:bg-amber-900/10 p-3 rounded mb-4 text-xs space-y-1 border border-amber-100 dark:border-amber-800/30">
                          <p className="font-bold text-amber-800 dark:text-amber-300 flex items-center gap-2"><AlertTriangle size={14}/> Prazo para Inutilização</p>
                          <p className="text-amber-700 dark:text-amber-400">168 horas (7 dias) da data de emissão para inutilizar. Data limite estimada: <strong>{formatDateLabel()}</strong></p>
                       </div>

                       <label className="flex items-center gap-3 cursor-pointer p-2 hover:bg-slate-50 dark:hover:bg-slate-700 rounded transition-colors">
                          <input 
                             type="checkbox" 
                             checked={selectedInuts.includes(ret.id)}
                             onChange={() => toggleSelection(ret.id)}
                             className="w-5 h-5 text-gold rounded border-slate-300 focus:ring-gold"
                          />
                          <span className="text-sm font-bold text-slate-700 dark:text-slate-300">Selecionar para inutilização</span>
                       </label>
                    </div>
                  ))}
                </div>
              )}
           </Card>

           {/* CANCELADAS */}
           <Card title="✅ NOTAS CANCELADAS — NÃO INUTILIZA" className="border-t-4 border-slate-400">
              <p className="text-sm text-slate-500 mb-4">Já foram autorizadas e posteriormente canceladas. A numeração foi consumida.</p>
              {resultado.canceladas.length === 0 ? (
                 <div className="text-center p-8 bg-slate-50 dark:bg-slate-900/50 text-slate-500 rounded-lg font-medium flex items-center justify-center gap-2">
                    <CheckCircle2 /> Nenhuma nota cancelada.
                 </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {resultado.canceladas.map((canc, i) => (
                    <div key={i} className="border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-lg p-5 shadow-sm">
                       <h4 className="font-bold text-slate-700 dark:text-slate-300 text-lg mb-2"># {canc.numero} — CANCELADA</h4>
                       
                       <div className="space-y-1 text-sm text-slate-600 dark:text-slate-400 mb-4">
                         <p>Data: <strong>{canc.dataEmissao ? new Date(canc.dataEmissao).toLocaleDateString('pt-BR') : '-'}</strong> | Série: <strong>{canc.serie}</strong></p>
                         <p className="truncate" title={canc.status}>Motivo: {canc.status}</p>
                         <p>cStat: <strong>{canc.cStat}</strong></p>
                       </div>
                       
                       <div className="bg-emerald-50 dark:bg-emerald-900/10 p-3 rounded text-xs space-y-1 border border-emerald-100 dark:border-emerald-800/30 flex gap-2">
                          <Info size={24} className="text-emerald-600 flex-shrink-0" />
                          <p className="text-emerald-800 dark:text-emerald-300">
                            Esta nota já foi autorizada e cancelada. A numeração <strong>NÃO</strong> pode ser reaproveitada nem inutilizada. Mantida apenas para registro.
                          </p>
                       </div>
                    </div>
                  ))}
                </div>
              )}
           </Card>

           <div className="flex gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
             <button onClick={handleGeneratePDF} disabled={isGeneratingReport} className="px-6 py-3 bg-slate-800 hover:bg-slate-900 text-white dark:bg-slate-100 dark:hover:bg-slate-50 dark:text-slate-900 rounded-lg font-bold flex items-center gap-2 shadow-sm transition-colors">
               {isGeneratingReport ? <Loader2 size={18} className="animate-spin" /> : <Printer size={18} />}
               Gerar Relatório de Inutilização
             </button>
             <button className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold flex items-center gap-2 shadow-sm transition-colors">
               <FileText size={18} /> Exportar Lista para Excel
             </button>
           </div>
        </div>
      )}

      {/* RESULTADO OCULTO PDF */}
      {resultado && (
        <div id="relatorio-sequencia-wrapper" style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: -9999, opacity: 0, pointerEvents: 'none', overflow: 'auto' }}>
           <div id="relatorio-sequencia-conteudo" style={{ width: '210mm', minHeight: '297mm', background: '#FFFFFF', padding: '20mm', color: '#1E293B', fontFamily: 'system-ui, sans-serif', boxSizing: 'border-box', margin: '0 auto' }}>
              
              <div style={{ borderBottom: '2px solid #C9A84C', paddingBottom: '15px', marginBottom: '25px', display: 'flex', alignItems: 'center', gap: '15px' }}>
                 <div style={{ flex: 1 }}>
                   <div style={{ fontSize: '24px', fontWeight: 800, color: '#1A2F5A', letterSpacing: '1px' }}>MJ CONT — ASSESSORIA CONTÁBIL</div>
                   <div style={{ fontSize: '18px', fontWeight: 700, color: '#334155', marginTop: '5px' }}>RELATÓRIO DE INUTILIZAÇÃO SUGERIDA</div>
                 </div>
              </div>

              <div style={{ background: '#F8FAFC', padding: '15px', borderRadius: '8px', borderLeft: '4px solid #1A2F5A', marginBottom: '25px', fontSize: '14px' }}>
                 <p style={{ margin: '4px 0' }}><strong>Empresa:</strong> {company.name}</p>
                 <p style={{ margin: '4px 0' }}><strong>Gerado em:</strong> {new Date().toLocaleString('pt-BR')}</p>
              </div>

              <h3 style={{ fontSize: '16px', color: '#1A2F5A', borderBottom: '1px solid #E2E8F0', paddingBottom: '5px', marginBottom: '15px' }}>📋 RESUMO</h3>
              <div style={{ marginBottom: '25px', fontSize: '14px', lineHeight: '1.6' }}>
                 <p>Série {resultado.serieExemplo.padStart(3, '0')} | Modelo {resultado.modeloExemplo} ({resultado.modeloExemplo === '55' ? 'NFe' : 'NFCe'})</p>
                 <p>Total XMLs Analisados: <strong>{resultado.totalAnalisado}</strong></p>
                 <p>Autorizadas: <strong>{resultado.autorizadasCount}</strong></p>
                 <p>Denegadas / Rejeitadas: <strong style={{ color: '#D97706' }}>{resultado.denegadasRejeitadas.length}</strong></p>
                 <p>Canceladas (não inutiliza): <strong style={{ color: '#10B981' }}>{resultado.canceladas.length}</strong></p>
              </div>

              <h3 style={{ fontSize: '16px', color: '#DC2626', borderBottom: '1px solid #E2E8F0', paddingBottom: '5px', marginBottom: '15px' }}>🔴 ITENS PARA INUTILIZAÇÃO</h3>
              <div style={{ marginBottom: '25px', fontSize: '14px', paddingLeft: '10px' }}>
                 <p style={{ fontWeight: 700, marginBottom: '5px' }}>Quebras de sequência:</p>
                 <ul style={{ margin: '0 0 15px 0', paddingLeft: '20px' }}>
                    {resultado.gaps.length === 0 ? <li>Nenhuma quebra identificada.</li> : resultado.gaps.map(g => (
                      <li key={g.id} style={{ marginBottom: '4px' }}>
                        {g.quantidade === 1 ? `Número ${g.numeroInicial}` : `${g.numeroInicial} a ${g.numeroFinal}`} ({g.quantidade} nota(s))
                      </li>
                    ))}
                 </ul>

                 <p style={{ fontWeight: 700, marginBottom: '5px' }}>Notas Denegadas / Rejeitadas:</p>
                 <ul style={{ margin: '0 0 15px 0', paddingLeft: '20px' }}>
                    {resultado.denegadasRejeitadas.length === 0 ? <li>Nenhuma nota denegada.</li> : resultado.denegadasRejeitadas.map(d => (
                      <li key={d.id} style={{ marginBottom: '4px' }}>
                        {d.numero} — {d.tipo.toUpperCase()} em {d.data ? new Date(d.data).toLocaleDateString('pt-BR') : '-'}
                      </li>
                    ))}
                 </ul>
                 <p style={{ fontWeight: 700, marginTop: '10px', fontSize: '16px' }}>
                   Total de inutilizações necessárias: {resultado.gaps.reduce((acc, curr) => acc + curr.quantidade, 0) + resultado.denegadasRejeitadas.length}
                 </p>
              </div>

              <div style={{ background: 'rgba(239,68,68,0.05)', border: '2px solid #FCA5A5', borderRadius: '8px', padding: '15px', marginBottom: '25px' }}>
                 <h4 style={{ color: '#DC2626', margin: '0 0 10px 0', fontSize: '15px' }}>⚠️ BASE LEGAL</h4>
                 <p style={{ fontSize: '13px', margin: '0 0 5px 0' }}><strong>Art. 341-G, VIII da LC 227/2026:</strong></p>
                 <p style={{ fontSize: '13px', fontStyle: 'italic', margin: '0 0 10px 0' }}>"Deixar de comunicar ou comunicar após o prazo a inutilização de número de documento fiscal: 1 UPF por número."</p>
                 
                 <p style={{ fontSize: '13px', margin: '5px 0' }}><strong>Multa potencial:</strong> {resultado.gaps.reduce((acc, curr) => acc + curr.quantidade, 0) + resultado.denegadasRejeitadas.length} notas × 1 UPF</p>
                 <p style={{ fontSize: '13px', margin: '5px 0', color: '#DC2626', fontWeight: 700 }}>Prazo para inutilização: 168h (7 dias)</p>
              </div>

              <h3 style={{ fontSize: '16px', color: '#1A2F5A', borderBottom: '1px solid #E2E8F0', paddingBottom: '5px', marginBottom: '15px' }}>✅ AÇÕES</h3>
              <div style={{ fontSize: '14px', lineHeight: '1.8' }}>
                 {resultado.gaps.map(g => (
                   <div key={`acao-${g.id}`}>☐ Inutilizar {g.quantidade === 1 ? g.numeroInicial : `${g.numeroInicial} a ${g.numeroFinal}`} na SEFAZ</div>
                 ))}
                 {resultado.denegadasRejeitadas.map(d => (
                   <div key={`acao-${d.id}`}>☐ Inutilizar {d.numero} ({d.tipo}) na SEFAZ</div>
                 ))}
                 <div>☐ Cadastrar inutilizações no sistema contábil (Se houver sistema erp terceiro)</div>
              </div>

           </div>
        </div>
      )}
    </div>
  );
};
