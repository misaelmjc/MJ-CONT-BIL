import React, { useState, useEffect } from 'react';
import { Company, TaxRegime } from '../../types';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { SIMPLES_DATA } from '../../constants';
import { TrendingUp, ArrowRight, AlertCircle, CheckCircle2, FileText, FileSpreadsheet } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface TaxPlanningModuleProps {
  company: Company;
}

export const TaxPlanningModule: React.FC<TaxPlanningModuleProps> = ({ company }) => {
  // Inputs for Simulation
  const [faturamento12m, setFaturamento12m] = useState(company.rbt12 || 180000);
  const [faturamentoMensal, setFaturamentoMensal] = useState(15000);
  const [folhaMensal, setFolhaMensal] = useState(4000);
  const [atividade, setAtividade] = useState<'COMERCIO' | 'SERVICO'>('SERVICO');
  const [simplesResult, setSimplesResult] = useState({ total: 0, aliquotaEfetiva: 0, cppIncluso: true });
  const [presumidoResult, setPresumidoResult] = useState({ total: 0, federal: 0, icmsIss: 0, cpp: 0, aliquotaEfetiva: 0 });

  useEffect(() => {
    // 1. Calculate Simples Nacional
    let table = SIMPLES_DATA.ANEXO_III; 
    if (atividade === 'COMERCIO') table = SIMPLES_DATA.ANEXO_I;
    const bracket = table.find(b => faturamento12m <= b.limit) || table[table.length - 1];
    const aliquotaNominal = bracket.rate;
    const deducao = bracket.deduction;
    const aliquotaEfetiva = ((faturamento12m * aliquotaNominal) - deducao) / faturamento12m;
    const valorSimples = faturamentoMensal * aliquotaEfetiva;
    setSimplesResult({ total: valorSimples, aliquotaEfetiva: aliquotaEfetiva * 100, cppIncluso: atividade !== 'SERVICO' });
    // 2. Calculate Lucro Presumido
    const rateFederal = atividade === 'COMERCIO' ? 0.0593 : 0.1133;
    const valorFederal = faturamentoMensal * rateFederal;
    const rateLocal = atividade === 'COMERCIO' ? 0.04 : 0.05; 
    const valorLocal = faturamentoMensal * rateLocal;
    const valorCPP = folhaMensal * 0.22; 
    const totalPresumido = valorFederal + valorLocal + valorCPP;
    setPresumidoResult({ total: totalPresumido, federal: valorFederal, icmsIss: valorLocal, cpp: valorCPP, aliquotaEfetiva: (totalPresumido / faturamentoMensal) * 100 });
  }, [faturamento12m, faturamentoMensal, folhaMensal, atividade]);

  const currentRegime = company.regime;
  const recommendedRegime = simplesResult.total < presumidoResult.total ? TaxRegime.SIMPLES : TaxRegime.LUCRO_PRESUMIDO;
  const savings = Math.abs(simplesResult.total - presumidoResult.total);
  const chartData = [ { name: 'Simples Nacional', imposto: simplesResult.total, label: `R$ ${simplesResult.total.toFixed(2)}` }, { name: 'Lucro Presumido', imposto: presumidoResult.total, label: `R$ ${presumidoResult.total.toFixed(2)}` } ];

  const handleDownload = (format: 'PDF' | 'EXCEL') => {
    import('../../lib/export.frontend').then(({ gerarPDFNoFrontend, gerarExcelNoFrontend }) => {
      try {
        const table = document.querySelector('.animate-fadeIn table');
        if (format === 'PDF') {
          gerarPDFNoFrontend('Planejamento_Tributario', table, '');
        } else {
          gerarExcelNoFrontend('Planejamento_Tributario', table, '');
        }
      } catch (err) {
        console.error('Export Error:', err);
      }
    });
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="bg-slate-900 p-6 rounded-lg text-white shadow-xl flex flex-col md:flex-row justify-between items-center">
         <div> <h2 className="text-2xl font-serif font-bold flex items-center gap-2"> <TrendingUp className="text-gold" /> Planejamento Tributário Inteligente </h2> <p className="text-gray-400 text-sm mt-1">Comparativo de Carga Tributária Total (Impostos + Encargos s/ Folha)</p> </div>
         <div className="mt-4 md:mt-0 text-right"> <span className="block text-xs uppercase tracking-widest text-gold">Regime Atual</span> <span className="text-xl font-bold">{currentRegime.replace('_', ' ')}</span> </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
         {/* Inputs */}
         <div className="lg:col-span-1 space-y-6">
            <Card title="Parâmetros da Simulação">
               <div className="space-y-4"> <div className="flex flex-col gap-1"> <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Atividade Predominante</label> <div className="flex bg-gray-100 dark:bg-slate-900 rounded p-1"> <button onClick={() => setAtividade('SERVICO')} className={`flex-1 py-1 text-sm rounded transition-colors font-bold ${atividade === 'SERVICO' ? 'bg-white shadow text-slate-900' : 'text-gray-500'}`} > Serviços </button> <button onClick={() => setAtividade('COMERCIO')} className={`flex-1 py-1 text-sm rounded transition-colors font-bold ${atividade === 'COMERCIO' ? 'bg-white shadow text-slate-900' : 'text-gray-500'}`} > Comércio </button> </div> </div> <Input label="Faturamento Médio Mensal (R$)" type="number" value={faturamentoMensal} onChange={e => setFaturamentoMensal(parseFloat(e.target.value))} /> <Input label="Faturamento Acumulado 12 Meses (R$)" type="number" value={faturamento12m} onChange={e => setFaturamento12m(parseFloat(e.target.value))} /> <Input label="Folha de Pagamento Mensal (R$)" type="number" value={folhaMensal} onChange={e => setFolhaMensal(parseFloat(e.target.value))} /> </div>
            </Card>
            <div className={`p-6 rounded-lg border-l-4 shadow-md ${recommendedRegime === currentRegime ? 'bg-green-50 border-green-500 text-green-800' : 'bg-red-50 border-red-500 text-red-800'}`}> <h4 className="font-bold flex items-center gap-2 mb-2"> {recommendedRegime === currentRegime ? <CheckCircle2 /> : <AlertCircle />} Veredito da Análise </h4> <p className="text-sm leading-relaxed"> {recommendedRegime === currentRegime ? `O regime atual (${currentRegime}) é a melhor opção para o seu perfil.` : `Atenção: Mudar para ${recommendedRegime} geraria uma economia estimada de:`} </p> {recommendedRegime !== currentRegime && ( <p className="text-2xl font-bold mt-2">R$ {savings.toLocaleString('pt-BR', {minimumFractionDigits: 2})}/mês</p> )} </div>
         </div>

         {/* Charts & Comparison */}
         <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               {/* Simples Card */}
               <div className={`p-6 rounded-lg border-2 ${recommendedRegime === TaxRegime.SIMPLES ? 'border-green-500 bg-green-50 dark:bg-green-900/10' : 'border-gray-200 bg-white dark:bg-slate-800'}`}> <h3 className="text-lg font-bold text-slate-700 dark:text-gray-200 mb-4">Simples Nacional</h3> <div className="space-y-2 text-sm"> <div className="flex justify-between"> <span>DAS (Imposto Único):</span> <span className="font-bold">{simplesResult.total.toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'})}</span> </div> <div className="flex justify-between text-gray-500"> <span>Alíquota Efetiva:</span> <span>{simplesResult.aliquotaEfetiva.toFixed(2)}%</span> </div> <div className="pt-4 border-t border-gray-300 mt-2 flex justify-between text-lg font-bold"> <span>Custo Total:</span> <span>{simplesResult.total.toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'})}</span> </div> </div> </div>
               {/* Presumido Card */}
               <div className={`p-6 rounded-lg border-2 ${recommendedRegime === TaxRegime.LUCRO_PRESUMIDO ? 'border-green-500 bg-green-50 dark:bg-green-900/10' : 'border-gray-200 bg-white dark:bg-slate-800'}`}> <h3 className="text-lg font-bold text-slate-700 dark:text-gray-200 mb-4">Lucro Presumido</h3> <div className="space-y-2 text-sm"> <div className="flex justify-between"> <span>Impostos Federais:</span> <span>{presumidoResult.federal.toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'})}</span> </div> <div className="flex justify-between"> <span>ICMS/ISS:</span> <span>{presumidoResult.icmsIss.toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'})}</span> </div> <div className="flex justify-between text-red-600 font-bold"> <span>CPP (Patronal 20% + RAT):</span> <span>{presumidoResult.cpp.toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'})}</span> </div> <div className="pt-4 border-t border-gray-300 mt-2 flex justify-between text-lg font-bold"> <span>Custo Total:</span> <span>{presumidoResult.total.toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'})}</span> </div> </div> </div>
            </div>

            <Card 
                title="Comparativo Visual de Carga Tributária"
                action={
                    <div className="flex gap-2">
                      <button onClick={() => handleDownload('PDF')} className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded" title="Baixar PDF"><FileText size={18} /></button>
                      <button onClick={() => handleDownload('EXCEL')} className="p-1.5 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded" title="Baixar CSV"><FileSpreadsheet size={18} /></button>
                    </div>
                }
            >
               <div className="h-64 w-full"> <ResponsiveContainer width="100%" height="100%"> <BarChart data={chartData} layout="horizontal" margin={{ top: 20, right: 30, left: 20, bottom: 5 }}> <CartesianGrid strokeDasharray="3 3" vertical={false} /> <XAxis dataKey="name" /> <YAxis /> <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', color: '#fff', borderRadius: '8px' }} cursor={{fill: 'transparent'}} /> <Bar dataKey="imposto" fill="#c5a059" barSize={60} radius={[4, 4, 0, 0]} name="Custo Mensal (R$)" /> </BarChart> </ResponsiveContainer> </div>
            </Card>
         </div>
      </div>
    </div>
  );
};