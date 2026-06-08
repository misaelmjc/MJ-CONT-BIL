import React, { useState, useEffect } from 'react';
import { Card } from '../ui/Card';
import { Company, JournalEntry, ParsedNFe } from '../../types';
import { ANEXOS, LISTA_ATIVIDADES, TIPO_EXIGIBILIDADE, calcularAliquotaEfetiva } from '../../lib/simplesNacional';
import { CheckCircle2, AlertTriangle, Calculator, FileText, UploadCloud, Plus, Trash2, Save, BookPlus } from 'lucide-react';

import { extrairTextoPDF, parseExtratoPGDAS } from '../../lib/pgdasParser';
import { Mail } from 'lucide-react';

interface RecipeLine {
  id: string;
  atividadeId: string;
  valor: number;
  exigibilidades: Record<string, string>;
}

interface DasCalculatorProps {
  company: Company;
  competencia: string;
  importedData: { parsedNotes?: ParsedNFe[] } | null;
  onRegisterEntry?: (entry: Omit<JournalEntry, 'id'>) => void;
}

const formatCurrency = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const parseDate = (comp: string) => { const [m, y] = comp.split('/'); return new Date(parseInt(y), parseInt(m)-1); };

export const DasCalculator: React.FC<DasCalculatorProps> = ({ company, competencia, importedData, onRegisterEntry }) => {
  const [tab, setTab] = useState<'RECEITAS' | 'RESUMO' | 'HISTORICO'>('RECEITAS');
  
  const [receitas, setReceitas] = useState<RecipeLine[]>([]);
  
  // Historical data for RBT12
  const [historico, setHistorico] = useState<{comp: string, receita: number}[]>([]);
  
  const [processando, setProcessando] = useState(false);

  useEffect(() => {
    // Generate basic history layout based on competencia
    const h = [];
    const baseDate = parseDate(competencia);
    for (let i = 1; i <= 12; i++) {
        const d = new Date(baseDate.getFullYear(), baseDate.getMonth() - i);
        const k = `${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;
        const stored = localStorage.getItem(`hist_${company.id}_${k}`);
        h.push({ comp: k, receita: stored ? parseFloat(stored) : 0 });
    }
    setHistorico(h);
  }, [competencia, company.id]);
  
  // Auto-fill from imported classification (from previous step `classificacao_sn_competencia`)
  useEffect(() => {
     if (importedData?.parsedNotes && importedData.parsedNotes.length > 0) {
         let revendaSt = 0;
         let revendaNorm = 0;
         let producao = 0;
         let servico = 0;
         
         let monofasicoPisCofins = 0;
         let stIcms = 0;
         
         importedData.parsedNotes.forEach(n => {
             if (n.incluirBaseDAS === false) return;
             
             let val = n.vNF; // Base value
             
             if (n.tipoOperacao === 'st_monofasico') {
                 revendaSt += val;
                 stIcms += (n.deducaoST || 0);
                 monofasicoPisCofins += (n.deducaoMono || 0);
             } else if (n.tipoOperacao === 'producao_propria') {
                 producao += val;
             } else if (n.tipoOperacao === 'servico') {
                 servico += val;
             } else {
                 revendaNorm += val;
             }
         });
         
         const newReceitas: RecipeLine[] = [];
         
         const baseExig = { IRPJ: 'Normal', CSLL: 'Normal', COFINS: 'Normal', PIS: 'Normal', CPP: 'Normal', ICMS: 'Normal', ISS: 'Normal', IPI: 'Normal' };
         
         if (revendaNorm > 0) {
             newReceitas.push({ id: Math.random().toString(), atividadeId: '1.1.1', valor: revendaNorm, exigibilidades: {...baseExig} });
         }
         
         if (revendaSt > 0) {
             const ex = {...baseExig};
             if (stIcms > 0) ex.ICMS = 'Substituição Tributária';
             if (monofasicoPisCofins > 0) {
                 ex.PIS = 'Tributação Monofásica';
                 ex.COFINS = 'Tributação Monofásica';
             }
             newReceitas.push({ id: Math.random().toString(), atividadeId: '1.1.2', valor: revendaSt, exigibilidades: ex });
         }
         
         if (producao > 0) {
             newReceitas.push({ id: Math.random().toString(), atividadeId: '2.1.1', valor: producao, exigibilidades: {...baseExig} });
         }

         if (servico > 0) {
             newReceitas.push({ id: Math.random().toString(), atividadeId: '3.1.1', valor: servico, exigibilidades: {...baseExig} });
         }
         
         setReceitas(newReceitas);
     } else {
         if(receitas.length === 0){
             setReceitas([{ id: Math.random().toString(), atividadeId: '1.1.1', valor: 0, exigibilidades: { IRPJ: 'Normal', CSLL: 'Normal', COFINS: 'Normal', PIS: 'Normal', CPP: 'Normal', ICMS: 'Normal', ISS: 'Normal', IPI: 'Normal' } }]);
         }
     }
  }, [importedData]);

  const addReceita = () => {
      setReceitas([...receitas, { id: Math.random().toString(), atividadeId: '1.1.1', valor: 0, exigibilidades: { IRPJ: 'Normal', CSLL: 'Normal', COFINS: 'Normal', PIS: 'Normal', CPP: 'Normal', ICMS: 'Normal', ISS: 'Normal', IPI: 'Normal' } }]);
  };
  
  const updateReceita = (id: string, field: string, value: any) => {
      setReceitas(receitas.map(r => r.id === id ? { ...r, [field]: value } : r));
  };
  
  const updateExigibilidade = (id: string, tax: string, value: string) => {
       setReceitas(receitas.map(r => r.id === id ? { ...r, exigibilidades: { ...r.exigibilidades, [tax]: value } } : r));
  };

  const calcularResumo = () => {
      const receitaMensal = receitas.reduce((s, r) => s + r.valor, 0);
      const historicoRBT12 = historico.reduce((s, h) => s + (h.receita || 0), 0);
      const rbt12 = historicoRBT12 + receitaMensal; 
      // Receita Federal RBT12 doesn't always include current month to fetch the rate, it uses the 12 PRIOR months to determine the effective rate, and applied to current month. We will use the 12 prior months for the rate!
      const prior12Rbt = historicoRBT12; 

      let totalDas = 0;
      let desmembramentos: Record<string, { aliqProp: number, valor: number, exig: string }> = {};

      const lines = receitas.map(r => {
          const atv = LISTA_ATIVIDADES.find(a => a.id === r.atividadeId)!;
          const { aliqEfetiva, faixa, numFaixa } = calcularAliquotaEfetiva(prior12Rbt || 1, atv.anexo); 
          // Se empresa nova prior12 = 0, uses annualized current revenue, simplifying here to 1.
          
          let dasDaLinha = 0;
          let bd = r.valor;
          let aliqLinha = aliqEfetiva;
          let breakdownList = [] as any[];

          if (faixa) {
              const bdTaxas = (aliqEfetiva * 100);
              Object.keys(faixa.breakdown).forEach(tax => {
                  const percDaTaxaDecimal = faixa.breakdown[tax] / 100;
                  const aliqDesmembrada = aliqEfetiva * percDaTaxaDecimal;
                  const exig = r.exigibilidades[tax] || 'Normal';
                  
                  let valorTaxa = bd * aliqDesmembrada;
                  
                  if (exig !== 'Normal') {
                      valorTaxa = 0; // Exemption, ST, Monofásico etc cuts this specific tax out from DAS.
                  }
                  
                  dasDaLinha += valorTaxa;
                  
                  if(!desmembramentos[tax]) desmembramentos[tax] = { aliqProp: 0, valor: 0, exig: 'Normal' };
                  desmembramentos[tax].valor += valorTaxa;
                  
                  breakdownList.push({ tax, valor: valorTaxa, exig });
              });
          }
          
          totalDas += dasDaLinha;
          
          return { ...r, atv, dasDaLinha, aliqEfetiva, prior12Rbt, faixa, numFaixa, breakdownList };
      });
      
      return { receitaMensal, prior12Rbt, totalDas, lines, desmembramentos };
  };

  const res = calcularResumo();

  const handleImportarExtrato = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      alert('Por favor, selecione um arquivo PDF do extrato PGDAS.');
      return;
    }

    setProcessando(true);

    try {
      const texto = await extrairTextoPDF(file);
      const dados = await parseExtratoPGDAS(texto);

      const cnpjEmpresa = (company.cnpj || '').replace(/\D/g, '').substring(0, 8);
      const cnpjExtrato = dados.cnpj ? dados.cnpj.replace(/\D/g, '') : '';

      if (cnpjExtrato && cnpjEmpresa !== cnpjExtrato) {
        if (!window.confirm(`Atenção: O extrato pertence ao CNPJ base ${dados.cnpj}, mas a empresa selecionada é ${company.cnpj}. Deseja continuar mesmo assim?`)) {
            setProcessando(false);
            if (event.target) event.target.value = '';
            return;
        }
      }

      const novoHistorico = [...historico];
      
      dados.meses.forEach((m: any) => {
         const index = novoHistorico.findIndex(h => h.comp === m.mes_ano);
         if (index >= 0) {
             novoHistorico[index].receita = m.valor;
         }
      });
      
      setHistorico(novoHistorico);
      
      // Auto-save the extracted history locally
      novoHistorico.forEach(h => localStorage.setItem(`hist_${company.id}_${h.comp}`, h.receita.toString()));
      
      alert(`Extrato importado com sucesso!\nRBT12 LIDO: R$ ${(dados.rbt12||0).toLocaleString('pt-BR', {minimumFractionDigits: 2})}\nRPA LIDO: R$ ${(dados.rpa||0).toLocaleString('pt-BR', {minimumFractionDigits: 2})}`);

    } catch (error) {
      console.error('Erro ao importar extrato:', error);
      alert('Erro ao processar o extrato. Verifique se o arquivo é um extrato PGDAS válido e tente novamente.');
    } finally {
      setProcessando(false);
      if (event.target) {
        event.target.value = '';
      }
    }
  };

  return (
      <div className="space-y-6">
          <div className="flex bg-slate-100 dark:bg-slate-900 rounded p-1">
              <button onClick={() => setTab('RECEITAS')} className={`flex-1 py-2 text-sm font-bold rounded ${tab === 'RECEITAS' ? 'bg-white dark:bg-slate-800 text-gold shadow' : 'text-gray-500'}`}>1. Receitas</button>
              <button onClick={() => setTab('RESUMO')} className={`flex-1 py-2 text-sm font-bold rounded ${tab === 'RESUMO' ? 'bg-white dark:bg-slate-800 text-gold shadow' : 'text-gray-500'}`}>2. Resumo da Apuração</button>
              <button onClick={() => setTab('HISTORICO')} className={`flex-1 py-2 text-sm font-bold rounded ${tab === 'HISTORICO' ? 'bg-white dark:bg-slate-800 text-gold shadow' : 'text-gray-500'}`}>Histórico (RBT12)</button>
          </div>

          {tab === 'RECEITAS' && (
              <div className="space-y-4 animate-fadeIn">
                  <div className="flex justify-between items-center bg-blue-50 dark:bg-blue-900/10 p-4 rounded text-blue-800 dark:text-blue-300">
                      <div className="flex items-center gap-2"><CheckCircle2 size={18} /> <span className="text-sm font-bold">Classifique as Receitas por Atividade e Exigibilidade</span></div>
                      <span className="font-mono font-bold">Total Mês: {formatCurrency(res.receitaMensal)}</span>
                  </div>
                  
                  {receitas.map((r, i) => (
                      <div key={r.id} className="border border-gray-200 dark:border-slate-700 rounded-lg overflow-hidden bg-white dark:bg-slate-900">
                          <div className="bg-slate-50 dark:bg-slate-800 p-3 flex justify-between items-center border-b border-gray-200 dark:border-slate-700">
                              <select 
                                  value={r.atividadeId} 
                                  onChange={e => updateReceita(r.id, 'atividadeId', e.target.value)}
                                  className="bg-transparent font-bold text-sm text-slate-800 dark:text-gray-200 outline-none w-full max-w-lg"
                              >
                                  {LISTA_ATIVIDADES.map(a => <option key={a.id} value={a.id}>{a.grupo} - {a.descricao} (Anexo {a.anexo})</option>)}
                              </select>
                              <div className="flex gap-2">
                                  <input type="number" value={r.valor || ''} onChange={e => updateReceita(r.id, 'valor', parseFloat(e.target.value) || 0)} className="w-32 px-2 py-1 border rounded font-mono text-right dark:bg-slate-700 dark:border-slate-600" placeholder="0,00" />
                                  <button onClick={() => setReceitas(receitas.filter(x => x.id !== r.id))} className="text-red-500 hover:bg-red-50 p-1 py-1 rounded"><Trash2 size={18}/></button>
                              </div>
                          </div>
                          <div className="p-4 overflow-x-auto">
                              <table className="w-full text-xs text-left">
                                  <thead>
                                      <tr className="text-gray-500 uppercase">
                                          <th className="font-bold py-2">IRPJ</th>
                                          <th className="font-bold py-2">CSLL</th>
                                          <th className="font-bold py-2">COFINS</th>
                                          <th className="font-bold py-2">PIS</th>
                                          <th className="font-bold py-2">CPP</th>
                                          <th className="font-bold py-2">ICMS</th>
                                          <th className="font-bold py-2">ISS</th>
                                          <th className="font-bold py-2">IPI</th>
                                      </tr>
                                  </thead>
                                  <tbody>
                                      <tr>
                                          {['IRPJ', 'CSLL', 'COFINS', 'PIS', 'CPP', 'ICMS', 'ISS', 'IPI'].map(tax => (
                                              <td key={tax} className="pr-2">
                                                  <select 
                                                    value={r.exigibilidades[tax] || 'Normal'} 
                                                    onChange={e => updateExigibilidade(r.id, tax, e.target.value)}
                                                    className={`w-[110px] text-[10px] p-1 rounded border ${r.exigibilidades[tax] !== 'Normal' ? 'border-orange-500 bg-orange-50 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300' : 'border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800'}`}
                                                  >
                                                      {TIPO_EXIGIBILIDADE.map(t => <option key={t} value={t}>{t}</option>)}
                                                  </select>
                                              </td>
                                          ))}
                                      </tr>
                                  </tbody>
                              </table>
                          </div>
                      </div>
                  ))}
                  
                  <button onClick={addReceita} className="w-full py-3 border-2 border-dashed border-gray-300 dark:border-slate-700 rounded text-gray-500 font-bold hover:border-gold hover:text-gold transition-colors flex justify-center items-center gap-2"><Plus size={18} /> Adicionar Nova Linha de Receita</button>
              </div>
          )}

          {tab === 'RESUMO' && (
              <div className="space-y-6 animate-fadeIn">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 p-6 rounded-lg text-sm text-gray-600 dark:text-gray-400 space-y-3">
                          <h4 className="font-bold text-gray-800 dark:text-gray-200 mb-4 uppercase tracking-wider">Bases da Apuração</h4>
                          <div className="flex justify-between"><span>Receita Bruta Total Mês:</span><span className="font-mono text-gray-900 dark:text-gray-100">{formatCurrency(res.receitaMensal)}</span></div>
                          <div className="flex justify-between"><span>RBT12 (Últimos 12 Meses):</span><span className="font-mono text-gray-900 dark:text-gray-100">{formatCurrency(res.prior12Rbt)}</span></div>
                          
                          <div className="pt-4 mt-2 border-t border-gray-200 dark:border-slate-700 space-y-2">
                             {res.lines.map((l, idx) => (
                                 <div key={idx} className="bg-slate-50 dark:bg-slate-800 p-2 rounded">
                                     <div className="flex justify-between items-center mb-1"><span className="font-bold text-[11px] text-gold truncate mr-2">{l.atv.grupo}</span><span className="font-mono font-bold text-slate-800 dark:text-gray-200">{formatCurrency(l.valor)}</span></div>
                                     <div className="flex justify-between text-[10px]"><span>Anexo {l.atv.anexo} - Faixa {l.numFaixa || 1}</span><span>Alíq: {(l.aliqEfetiva * 100).toFixed(2)}%</span></div>
                                 </div>
                             ))}
                          </div>
                      </div>

                      <div className="bg-slate-900 p-6 rounded-lg shadow-lg flex flex-col justify-between">
                          <div>
                              <h4 className="text-gold font-bold text-xs uppercase mb-2">Valor do DAS a Pagar</h4>
                              <p className="text-4xl font-serif font-bold text-white mb-2">{formatCurrency(res.totalDas)}</p>
                              {res.receitaMensal > 0 && <p className="text-xs text-gray-400">Total DAS representa {((res.totalDas / res.receitaMensal) * 100).toFixed(2)}% de carga sobre o faturamento original.</p>}
                          </div>
                          
                          <div className="flex justify-end gap-2 mt-4">
                              {onRegisterEntry && (
                                  <button onClick={() => {
                                       onRegisterEntry({
                                         date: new Date().toISOString(),
                                         competencia: competencia,
                                         description: `Apuração do Simples Nacional — Competência ${competencia}`,
                                         value: res.totalDas,
                                         type: 'D',
                                         accountCode: '3.1.01.01',
                                         contaCredito: '2.1.03.01',
                                         moduleInfo: 'FISCAL'
                                       });
                                  }} className="bg-slate-800 hover:bg-slate-700 text-white px-3 py-2 rounded flex items-center gap-2 font-bold text-xs transition-colors"><BookPlus size={16} /> Lançar L.D.</button>
                              )}
                              <button className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded flex items-center gap-2 font-bold text-sm transition-colors shadow"
                                      onClick={() => {
                                         if (window.dispatchEvent) {
                                            window.dispatchEvent(new CustomEvent('NAVIGATE_COMMUNICATION', { detail: 'ENVIAR_EMAIL' }));
                                         }
                                      }}>
                                  <Mail size={16} /> Enviar por Email
                              </button>
                              <button className="bg-gold hover:bg-yellow-500 text-slate-900 px-4 py-2 rounded flex items-center gap-2 font-bold text-sm transition-colors shadow"><FileText size={16} /> Gerar Guia DAS</button>
                          </div>
                      </div>
                  </div>
                  
                  <h4 className="font-bold text-sm text-gray-600 dark:text-gray-400 border-b border-gray-200 dark:border-slate-700 pb-2">Desmembramento do Lançamento do DAS por Tributo</h4>
                  <table className="w-full text-xs text-left border border-gray-200 dark:border-slate-700 rounded-lg overflow-hidden">
                      <thead className="bg-slate-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300">
                          <tr><th className="px-3 py-2">Tributo</th><th className="px-3 py-2 text-right">Valor Integrado (R$)</th></tr>
                      </thead>
                      <tbody>
                          {['IRPJ', 'CSLL', 'COFINS', 'PIS', 'CPP', 'ICMS', 'ISS', 'IPI'].map((tax) => {
                              const d = res.desmembramentos[tax];
                              if (!d || d.valor === 0) return null;
                              return (
                                  <tr key={tax} className="border-b border-gray-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-900">
                                      <td className="px-3 py-2 font-bold">{tax}</td>
                                      <td className="px-3 py-2 text-right font-mono text-sm">{formatCurrency(d.valor)}</td>
                                  </tr>
                              );
                          })}
                      </tbody>
                  </table>
              </div>
          )}

          {tab === 'HISTORICO' && (
              <div className="space-y-6 animate-fadeIn">
                  <div className="p-4 bg-orange-50 dark:bg-orange-900/10 border-l-4 border-orange-500 text-orange-800 dark:text-orange-300 text-sm">
                      <div className="flex items-center gap-2 font-bold mb-1"><AlertTriangle size={16} /> Importante: RBT12</div>
                      <p>O <strong>RBT12</strong> considera as receitas dos 12 meses <strong>ANTERIORES</strong> ao período de apuração para definir a alíquota de cálculo. Preencha o histórico para cálculos consistentes.</p>
                  </div>
                  
                  <div className="flex justify-end gap-2">
                       <input
                          type="file"
                          id="input-extrato-pgdas"
                          accept=".pdf"
                          style={{ display: 'none' }}
                          onChange={handleImportarExtrato}
                       />
                       <button onClick={() => document.getElementById('input-extrato-pgdas')?.click()} disabled={processando} className="text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 font-bold px-3 py-1.5 rounded flex items-center gap-1 transition">
                             <UploadCloud size={14}/> {processando ? 'Processando...' : 'Importar Extrato PGDAS'}
                       </button>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {historico.map((h, i) => (
                          <div key={h.comp} className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 p-3 rounded shadow-sm flex flex-col">
                              <span className="text-[10px] font-bold text-gray-400 mb-1">Mês {i+1} — {h.comp}</span>
                              <input 
                                 type="number" 
                                 value={h.receita || ''} 
                                 onChange={e => {
                                     const v = parseFloat(e.target.value) || 0;
                                     const newH = [...historico];
                                     newH[i].receita = v;
                                     setHistorico(newH);
                                 }}
                                 className="w-full text-right font-mono font-bold bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-gold"
                              />
                          </div>
                      ))}
                  </div>

                  <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-900 p-4 rounded border border-gray-200 dark:border-slate-700">
                       <span className="font-bold text-gray-600 dark:text-gray-400">Total RBT12 Atualizado:</span>
                       <span className="text-2xl font-bold font-mono text-gold">{formatCurrency(historico.reduce((s, h) => s + (h.receita || 0), 0))}</span>
                  </div>

                  <div className="flex justify-end">
                       <button onClick={() => {
                           historico.forEach(h => localStorage.setItem(`hist_${company.id}_${h.comp}`, h.receita.toString()));
                       }} className="bg-gold hover:bg-yellow-500 text-slate-900 px-4 py-2 rounded font-bold flex items-center gap-2"><Save size={16} /> Salvar Histórico</button>
                  </div>
              </div>
          )}
      </div>
  );
};
