
import React, { useState, useEffect } from 'react';
import { Card } from '../ui/Card';
import { UserRole, FiscalTransaction, Company, ProductSKU, CostCenter, DRELineItem, MonitoramentoFiscalRecord } from '../../types';
import { MOCK_SKUS, MOCK_COST_CENTERS, MOCK_FIXED_COSTS } from '../../constants';
import { 
  DollarSign, TrendingUp, TrendingDown, Wallet, FileText, FileSpreadsheet, 
  Filter, Printer, PenLine, PieChart as PieIcon, Layers, ArrowDown, ArrowUp, 
  Target, ChevronDown, Activity, AlertCircle, ShoppingCart, X, CheckCircle2, Download, Save 
} from 'lucide-react';
import { Input } from '../ui/Input';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';
import { nanoid } from 'nanoid';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

interface FinancialModuleProps {
  userRole?: UserRole;
  company?: Company;
}

export const FinancialModule: React.FC<FinancialModuleProps> = ({ userRole = UserRole.USER, company }) => {
  const isAdmin = userRole === UserRole.ADMIN;
  const [activePillar, setActivePillar] = useState<'VISAO_GERAL' | 'DRE_GERENCIAL' | 'ANALISE_SKU' | 'CUSTOS' | 'MONITORAMENTO_FISCAL'>('VISAO_GERAL');
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  useEffect(() => {
    const handleNav = (e: any) => setActivePillar(e.detail);
    window.addEventListener('NAVIGATE_FINANCIAL', handleNav);
    return () => window.removeEventListener('NAVIGATE_FINANCIAL', handleNav);
  }, []);


  // Data States
  const [skus, setSkus] = useState<ProductSKU[]>(MOCK_SKUS.filter(s => company ? s.companyId === company.id : true));
  const [costCenters, setCostCenters] = useState<CostCenter[]>(MOCK_COST_CENTERS);
  const [fixedCosts, setFixedCosts] = useState(MOCK_FIXED_COSTS);

  // Filters
  const [filterDate, setFilterDate] = useState(new Date().toISOString().split('T')[0]);

  // Monitoramento Fiscal State
  const [monitoramentoData, setMonitoramentoData] = useState<MonitoramentoFiscalRecord[]>([
    {
      id: nanoid(),
      empresa_id: company?.id || 'emp-demo',
      competencia: '05/2026',
      valor_emissao_nf: 45000,
      valor_recebimentos: 52000,
      diferenca: 7000,
      percentual: 86.5,
      status: 'RISCO',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: nanoid(),
      empresa_id: company?.id || 'emp-demo',
      competencia: '04/2026',
      valor_emissao_nf: 55000,
      valor_recebimentos: 50000,
      diferenca: -5000,
      percentual: 110,
      status: 'REGULAR',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: nanoid(),
      empresa_id: company?.id || 'emp-demo',
      competencia: '03/2026',
      valor_emissao_nf: 40000,
      valor_recebimentos: 55000,
      diferenca: 15000,
      percentual: 72.7,
      status: 'RISCO',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: nanoid(),
      empresa_id: company?.id || 'emp-demo',
      competencia: '02/2026',
      valor_emissao_nf: 45000,
      valor_recebimentos: 45000,
      diferenca: 0,
      percentual: 100,
      status: 'REGULAR',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: nanoid(),
      empresa_id: company?.id || 'emp-demo',
      competencia: '01/2026',
      valor_emissao_nf: 50000,
      valor_recebimentos: 48000,
      diferenca: -2000,
      percentual: 104.1,
      status: 'REGULAR',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
  ]);
  const [selectedCompetencia, setSelectedCompetencia] = useState('05/2026');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({ valor_emissao_nf: 0, valor_recebimentos: 0 });
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  // --- CALCULATIONS ---

  const calculateDRE = (): DRELineItem[] => {
    // 1. Gross Revenue (from SKUs sales)
    const grossRevenue = skus.reduce((acc, sku) => acc + (sku.salePrice * sku.salesVolume), 0);
    
    // 2. Taxes (Direct)
    const taxes = skus.reduce((acc, sku) => acc + ((sku.salePrice * sku.salesVolume) * (sku.taxRate / 100)), 0);
    
    // 3. Net Revenue
    const netRevenue = grossRevenue - taxes;
    
    // 4. Variable Costs (CMV/CPV)
    const variableCosts = skus.reduce((acc, sku) => acc + (sku.costPrice * sku.salesVolume), 0);
    
    // 5. Contribution Margin
    const contributionMargin = netRevenue - variableCosts;
    
    // 6. Fixed Costs (Mocked Total)
    const fixedExpenses = fixedCosts; // Salaries, Rent, etc.
    
    // 7. EBITDA
    const ebitda = contributionMargin - fixedExpenses;
    
    // 8. Financial/Provisions (Mocked)
    const financialExpenses = ebitda > 0 ? ebitda * 0.05 : 0; // 5% Interest
    const profitTaxes = ebitda > 0 ? ebitda * 0.15 : 0; // IRPJ/CSLL approx
    
    // 9. Net Income
    const netIncome = ebitda - financialExpenses - profitTaxes;

    return [
        { label: '(=) Receita Bruta Total', value: grossRevenue, type: 'REVENUE', level: 0 },
        { label: '(-) Impostos e Deduções', value: taxes, type: 'DEDUCTION', level: 1 },
        { label: '(=) Receita Líquida', value: netRevenue, type: 'RESULT', level: 0 },
        { label: '(-) Custos Variáveis (CMV/CPV)', value: variableCosts, type: 'VARIABLE_COST', level: 1 },
        { label: '(=) Margem de Contribuição', value: contributionMargin, type: 'MARGIN', level: 0 },
        { label: '(-) Despesas Fixas Operacionais', value: fixedExpenses, type: 'FIXED_COST', level: 1 },
        { label: '(=) EBITDA (Lajida)', value: ebitda, type: 'RESULT', level: 0, isTotal: true },
        { label: '(-) Resultado Financeiro', value: financialExpenses, type: 'FIXED_COST', level: 1 },
        { label: '(-) IRPJ / CSLL (Sobre Lucro)', value: profitTaxes, type: 'TAX_PROFIT', level: 1 },
        { label: '(=) Lucro Líquido do Exercício', value: netIncome, type: 'RESULT', level: 0, isTotal: true },
    ];
  };

  const calculateBreakEven = () => {
      const grossRevenue = skus.reduce((acc, sku) => acc + (sku.salePrice * sku.salesVolume), 0);
      const variableCosts = skus.reduce((acc, sku) => acc + (sku.costPrice * sku.salesVolume) + ((sku.salePrice * sku.salesVolume) * (sku.taxRate / 100)), 0); // Cost + Tax
      
      const margin = grossRevenue - variableCosts;
      const marginPercent = grossRevenue > 0 ? margin / grossRevenue : 0;
      
      // Break Even Point (Revenue needed to cover fixed costs)
      const breakEvenRevenue = marginPercent > 0 ? fixedCosts / marginPercent : 0;
      
      return { breakEvenRevenue, marginPercent, currentRevenue: grossRevenue };
  };

  const NavDropdown = ({ label, id, icon, onClick }: any) => (
    <button 
        onClick={() => { setActivePillar(id); if(onClick) onClick(); }}
        className={`flex items-center gap-2 px-4 py-3 text-sm font-bold transition-colors ${activePillar === id ? 'text-gold bg-slate-900 border-b-2 border-gold' : 'text-gray-600 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
    >
        {icon} {label}
    </button>
  );

  const formatCurrency = (val: number) => val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const formatPercent = (val: number) => `${val.toFixed(2)}%`;

  // --- RENDERERS ---

  const handleDownloadExcel = () => {
    import('../../lib/export.frontend').then(({ gerarExcelNoFrontend }) => {
      try {
        const table = document.querySelector('.animate-fadeIn table');
        gerarExcelNoFrontend('DRE_Gerencial', table, '');
      } catch (err) {
        console.error('Export Error:', err);
      }
    });
  };

  const renderDRE = () => {
      const dreData = calculateDRE();
      
      return (
          <div className="space-y-6 animate-fadeIn">
              <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
                      <Layers className="text-gold" /> DRE Gerencial (Fluxo de Rentabilidade)
                  </h3>
                  <div className="flex gap-2">
                      <button onClick={() => window.print()} className="bg-slate-100 dark:bg-slate-700 p-2 rounded hover:bg-slate-200 dark:hover:bg-slate-600"><Printer size={18}/></button>
                      <button onClick={handleDownloadExcel} className="bg-green-600 text-white px-4 py-2 rounded text-sm font-bold hover:bg-green-700 flex items-center gap-2"><FileSpreadsheet size={18}/> Exportar Excel</button>
                  </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-lg shadow-lg border border-gray-200 dark:border-slate-700 overflow-hidden">
                  <table className="w-full text-sm">
                      <thead className="bg-slate-50 dark:bg-slate-800 text-gray-500 uppercase text-xs font-bold border-b border-gray-200 dark:border-slate-700">
                          <tr>
                              <th className="px-6 py-4 text-left">Descrição da Conta</th>
                              <th className="px-6 py-4 text-right">Valor (R$)</th>
                              <th className="px-6 py-4 text-right">Análise Vertical (%)</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                          {dreData.map((item, index) => {
                              const grossRev = dreData[0].value;
                              const verticalAnalysis = grossRev > 0 ? (item.value / grossRev) * 100 : 0;
                              
                              let rowStyle = "";
                              let textStyle = "text-gray-700 dark:text-gray-300";
                              
                              if (item.type === 'RESULT' || item.type === 'MARGIN' || item.type === 'REVENUE') {
                                  rowStyle = "bg-slate-50/50 dark:bg-slate-800/30 font-bold";
                                  textStyle = "text-slate-900 dark:text-white";
                              }
                              
                              if (item.isTotal) {
                                  rowStyle = "bg-slate-100 dark:bg-slate-800 border-t-2 border-slate-300 dark:border-slate-600 font-bold text-lg";
                                  textStyle = item.value >= 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400";
                              }

                              return (
                                  <tr key={index} className={`${rowStyle} hover:bg-blue-50 dark:hover:bg-slate-800/80 transition-colors`}>
                                      <td className={`px-6 py-3 ${textStyle}`} style={{ paddingLeft: `${(item.level * 20) + 24}px` }}>
                                          {item.label}
                                      </td>
                                      <td className={`px-6 py-3 text-right font-mono ${item.type === 'DEDUCTION' || item.type.includes('COST') ? 'text-red-500' : ''} ${textStyle}`}>
                                          {item.type === 'DEDUCTION' || item.type.includes('COST') ? `(${formatCurrency(item.value)})` : formatCurrency(item.value)}
                                      </td>
                                      <td className="px-6 py-3 text-right text-gray-500 font-mono text-xs">
                                          {verticalAnalysis.toFixed(1)}%
                                      </td>
                                  </tr>
                              );
                          })}
                      </tbody>
                  </table>
              </div>
          </div>
      );
  };

  const renderSKUAnalysis = () => {
      return (
          <div className="space-y-6 animate-fadeIn">
              <div className="bg-blue-50 dark:bg-blue-900/10 p-4 rounded-lg border border-blue-200 dark:border-blue-800 mb-6">
                  <h4 className="font-bold text-blue-800 dark:text-blue-300 flex items-center gap-2"><Target size={18}/> Análise de Margem Unitária</h4>
                  <p className="text-sm text-blue-600 dark:text-blue-400 mt-1">
                      Identifique produtos que dão prejuízo ou que sustentam a operação.
                      <br/>
                      <span className="text-xs font-bold text-red-500">● Margem Negativa</span> | 
                      <span className="text-xs font-bold text-orange-500 ml-2">● Margem Baixa (&lt;20%)</span> | 
                      <span className="text-xs font-bold text-blue-500 ml-2">● Margem Alta (&gt;40%)</span>
                  </p>
              </div>

              <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-slate-700">
                  <table className="w-full text-sm text-left">
                      <thead className="bg-gray-100 dark:bg-slate-900 text-gray-600 dark:text-gray-400 font-bold uppercase">
                          <tr>
                              <th className="px-4 py-3">SKU / Produto</th>
                              <th className="px-4 py-3 text-right">Preço Venda</th>
                              <th className="px-4 py-3 text-right">Custo (CMV)</th>
                              <th className="px-4 py-3 text-right">Impostos (%)</th>
                              <th className="px-4 py-3 text-right">Margem Unit. (R$)</th>
                              <th className="px-4 py-3 text-center">Margem %</th>
                              <th className="px-4 py-3 text-right">Volume</th>
                              <th className="px-4 py-3 text-right">Contr. Total</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                          {skus.map(sku => {
                              const taxes = sku.salePrice * (sku.taxRate / 100);
                              const marginUnit = sku.salePrice - sku.costPrice - taxes;
                              const marginPercent = (marginUnit / sku.salePrice) * 100;
                              const totalContribution = marginUnit * sku.salesVolume;

                              let marginColor = "bg-green-100 text-green-800";
                              if (marginPercent < 0) marginColor = "bg-red-100 text-red-800";
                              else if (marginPercent < 20) marginColor = "bg-orange-100 text-orange-800";
                              else if (marginPercent > 40) marginColor = "bg-blue-100 text-blue-800";

                              return (
                                  <tr key={sku.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 bg-white dark:bg-slate-800">
                                      <td className="px-4 py-3">
                                          <div className="font-bold text-slate-800 dark:text-white">{sku.name}</div>
                                          <div className="text-xs text-gray-500 font-mono">{sku.code}</div>
                                      </td>
                                      <td className="px-4 py-3 text-right">{formatCurrency(sku.salePrice)}</td>
                                      <td className="px-4 py-3 text-right text-red-500">-{formatCurrency(sku.costPrice)}</td>
                                      <td className="px-4 py-3 text-right text-gray-500">-{formatPercent(sku.taxRate)}</td>
                                      <td className="px-4 py-3 text-right font-bold">{formatCurrency(marginUnit)}</td>
                                      <td className="px-4 py-3 text-center">
                                          <span className={`px-2 py-1 rounded text-xs font-bold ${marginColor}`}>
                                              {formatPercent(marginPercent)}
                                          </span>
                                      </td>
                                      <td className="px-4 py-3 text-right">{sku.salesVolume}</td>
                                      <td className="px-4 py-3 text-right font-bold text-slate-800 dark:text-white">{formatCurrency(totalContribution)}</td>
                                  </tr>
                              );
                          })}
                      </tbody>
                  </table>
              </div>
          </div>
      );
  };

  const renderCustosOperacao = () => {
      const { breakEvenRevenue, marginPercent, currentRevenue } = calculateBreakEven();
      const progress = (currentRevenue / breakEvenRevenue) * 100;

      return (
          <div className="space-y-6 animate-fadeIn">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Break Even Card */}
                  <Card title="Ponto de Equilíbrio Dinâmico">
                      <div className="flex flex-col h-full justify-between">
                          <div className="mb-4">
                              <p className="text-sm text-gray-500 dark:text-gray-400">Meta mínima de faturamento para cobrir custos fixos e variáveis.</p>
                              <div className="mt-4 flex items-baseline gap-2">
                                  <span className="text-4xl font-bold text-slate-800 dark:text-white">{formatCurrency(breakEvenRevenue)}</span>
                                  <span className="text-sm text-gray-500">/ mês</span>
                              </div>
                              <p className="text-xs text-gray-400 mt-1">Considerando Despesas Fixas de {formatCurrency(fixedCosts)} e Margem Média de {formatPercent(marginPercent * 100)}</p>
                          </div>
                          <div>
                              <div className="flex justify-between text-sm mb-1 font-bold">
                                  <span className={currentRevenue >= breakEvenRevenue ? 'text-green-600' : 'text-orange-600'}>
                                      {currentRevenue >= breakEvenRevenue ? 'Lucro Operacional' : 'Abaixo do Ponto de Equilíbrio'}
                                  </span>
                                  <span>{progress.toFixed(1)}% Atingido</span>
                              </div>
                              <div className="w-full bg-gray-200 rounded-full h-4 dark:bg-slate-700 overflow-hidden">
                                  <div 
                                    className={`h-4 rounded-full transition-all duration-1000 ${currentRevenue >= breakEvenRevenue ? 'bg-green-500' : 'bg-orange-500'}`} 
                                    style={{ width: `${Math.min(progress, 100)}%` }}
                                  ></div>
                              </div>
                              <div className="mt-2 text-right text-xs text-gray-500">
                                  Faturamento Atual: {formatCurrency(currentRevenue)}
                              </div>
                          </div>
                      </div>
                  </Card>

                  {/* Cost Centers */}
                  <Card title="Despesas por Centro de Custo">
                      <div className="space-y-4">
                          {costCenters.map(cc => {
                              const percent = (cc.actual / cc.budget) * 100;
                              return (
                                  <div key={cc.id} className="border-b border-gray-100 dark:border-slate-800 pb-2 last:border-0">
                                      <div className="flex justify-between mb-1">
                                          <span className="font-bold text-sm text-gray-700 dark:text-gray-300">{cc.name}</span>
                                          <span className={`text-xs font-bold ${percent > 100 ? 'text-red-500' : 'text-green-500'}`}>
                                              {percent.toFixed(1)}% do Orçado
                                          </span>
                                      </div>
                                      <div className="flex justify-between text-xs text-gray-500 mb-1">
                                          <span>Realizado: {formatCurrency(cc.actual)}</span>
                                          <span>Orçado: {formatCurrency(cc.budget)}</span>
                                      </div>
                                      <div className="w-full bg-gray-100 rounded-full h-2 dark:bg-slate-800">
                                          <div 
                                            className={`h-2 rounded-full ${percent > 100 ? 'bg-red-500' : 'bg-blue-500'}`} 
                                            style={{ width: `${Math.min(percent, 100)}%` }}
                                          ></div>
                                      </div>
                                  </div>
                              )
                          })}
                      </div>
                  </Card>
              </div>
          </div>
      );
  };

  const renderVisaoGeral = () => {
      // Existing Overview logic simplified for brevity but kept functional
      const dreData = calculateDRE();
      const netResult = dreData.find(d => d.label.includes('Lucro Líquido'))?.value || 0;
      
      return (
          <div className="space-y-6 animate-fadeIn">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700">
                      <h4 className="text-gray-500 text-xs font-bold uppercase tracking-wider">Faturamento Bruto</h4>
                      <p className="text-2xl font-bold text-slate-800 dark:text-white mt-1">{formatCurrency(dreData[0].value)}</p>
                  </div>
                  <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700">
                      <h4 className="text-gray-500 text-xs font-bold uppercase tracking-wider">EBITDA</h4>
                      <p className="text-2xl font-bold text-blue-600 mt-1">{formatCurrency(dreData.find(d => d.label.includes('EBITDA'))?.value || 0)}</p>
                  </div>
                  <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700">
                      <h4 className="text-gray-500 text-xs font-bold uppercase tracking-wider">Lucro Líquido</h4>
                      <p className={`text-2xl font-bold mt-1 ${netResult >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(netResult)}</p>
                  </div>
                  <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700">
                      <h4 className="text-gray-500 text-xs font-bold uppercase tracking-wider">Margem Líquida</h4>
                      <p className="text-2xl font-bold text-orange-600 mt-1">{((netResult / dreData[0].value) * 100).toFixed(2)}%</p>
                  </div>
              </div>
              <Card title="Gráfico de Resultados Financeiros">
                  <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={[
                              { name: 'Receita', val: dreData[0].value },
                              { name: 'Custos Var.', val: dreData[3].value },
                              { name: 'Desp. Fixas', val: dreData[5].value },
                              { name: 'EBITDA', val: dreData[6].value },
                              { name: 'Lucro Líq.', val: netResult }
                          ]}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} />
                              <XAxis dataKey="name" />
                              <YAxis />
                              <Tooltip cursor={{fill: 'transparent'}} formatter={(value: number) => formatCurrency(value)} contentStyle={{ backgroundColor: '#1e293b', border: 'none', color: '#fff', borderRadius: '8px' }} />
                              <Bar dataKey="val" fill="#c5a059" radius={[4, 4, 0, 0]} barSize={50}>
                                {
                                  [0,1,2,3,4].map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={index === 4 ? (netResult >= 0 ? '#10b981' : '#ef4444') : '#c5a059'} />
                                  ))
                                }
                              </Bar>
                          </BarChart>
                      </ResponsiveContainer>
                  </div>
              </Card>
          </div>
      );
  };

  const renderMonitoramentoFiscal = () => {
      const selectedData = monitoramentoData.find(d => d.competencia === selectedCompetencia) || {
          id: '', empresa_id: company?.id || '', competencia: selectedCompetencia,
          valor_emissao_nf: 0, valor_recebimentos: 0, diferenca: 0, percentual: 0, status: 'REGULAR',
          created_at: new Date().toISOString(), updated_at: new Date().toISOString()
      };

      const handleSaveValores = () => {
          const nf = parseFloat(editForm.valor_emissao_nf.toString()) || 0;
          const rec = parseFloat(editForm.valor_recebimentos.toString()) || 0;
          const dif = nf - rec;
          const perc = rec > 0 ? (nf / rec) * 100 : 0;
          
          let status: 'REGULAR' | 'ATENCAO' | 'RISCO' = 'REGULAR';
          if (dif < 0) status = 'RISCO';

          const existingIndex = monitoramentoData.findIndex(d => d.competencia === selectedCompetencia);
          if (existingIndex >= 0) {
              const newData = [...monitoramentoData];
              newData[existingIndex] = { ...newData[existingIndex], valor_emissao_nf: nf, valor_recebimentos: rec, diferenca: dif, percentual: perc, status, updated_at: new Date().toISOString() };
              setMonitoramentoData(newData);
          } else {
              setMonitoramentoData([...monitoramentoData, {
                  id: nanoid(), empresa_id: company?.id || '', competencia: selectedCompetencia,
                  valor_emissao_nf: nf, valor_recebimentos: rec, diferenca: dif, percentual: perc, status,
                  created_at: new Date().toISOString(), updated_at: new Date().toISOString()
              }]);
          }
          setIsEditModalOpen(false);
      };

      const handleGerarRelatorio = async () => {
          setIsGeneratingReport(true);
          try {
              // 1. Preencher dados reais
              const empresaNome = company?.name || 'Empresa';
              const competencia = selectedCompetencia;
              const emissaoVal = selectedData.valor_emissao_nf;
              const recebimentosVal = selectedData.valor_recebimentos;
              const diferencaVal = emissaoVal - recebimentosVal;
              const percentualVal = recebimentosVal > 0 ? (emissaoVal / recebimentosVal) * 100 : 0;

              let statusPDF = 'regular';
              let tituloAlerta = '✅ SITUAÇÃO REGULAR';
              let corAlerta = '#10B981';
              let corFundoAlerta = 'rgba(16, 185, 129, 0.08)';
              let corBordaAlerta = '#10B981';
              let mensagemAlerta = `Emissão superior ao recebimento em ${formatCurrency(diferencaVal)}.`;
              let recomendacaoAlerta = `Não há risco de malha fiscal. Emitir R$ 0,00 em notas fiscais adicionais.`;
              let corRecomendacao = '#10B981';
              let acaoSugerida = `☐ Nenhuma ação necessária — a emissão já cobre os recebimentos.`;

              if (diferencaVal < 0) {
                  const valorFaltante = Math.abs(diferencaVal);
                  statusPDF = 'risco';
                  tituloAlerta = '🔴 RISCO DE MALHA FISCAL';
                  corAlerta = '#EF4444';
                  corFundoAlerta = 'rgba(239, 68, 68, 0.08)';
                  corBordaAlerta = '#EF4444';
                  mensagemAlerta = `A emissão de NF é inferior aos recebimentos. Diferença: ${formatCurrency(valorFaltante)}.`;
                  recomendacaoAlerta = `Emita ${formatCurrency(valorFaltante)} em notas fiscais para regularizar.`;
                  corRecomendacao = '#EF4444';
                  acaoSugerida = `☐ Emitir notas fiscais no valor de ${formatCurrency(valorFaltante)}`;
              }

              const pdfEmpresa = document.getElementById('pdf-empresa');
              if (pdfEmpresa) pdfEmpresa.textContent = empresaNome;
              const pdfCompetencia = document.getElementById('pdf-competencia');
              if (pdfCompetencia) pdfCompetencia.textContent = competencia;
              const pdfEmissao = document.getElementById('pdf-emissao');
              if (pdfEmissao) pdfEmissao.textContent = formatCurrency(emissaoVal);
              const pdfReceb = document.getElementById('pdf-recebimentos');
              if (pdfReceb) pdfReceb.textContent = formatCurrency(recebimentosVal);
              const pdfDif = document.getElementById('pdf-diferenca');
              if (pdfDif) pdfDif.textContent = formatCurrency(Math.abs(diferencaVal));
              const pdfPerc = document.getElementById('pdf-percentual');
              if (pdfPerc) pdfPerc.textContent = `${percentualVal.toFixed(1)}%`;

              const pdfAlertaBox = document.getElementById('pdf-alerta-box');
              if (pdfAlertaBox) {
                  pdfAlertaBox.style.background = corFundoAlerta;
                  pdfAlertaBox.style.border = `2px solid ${corBordaAlerta}`;
              }
              const pdfAlertaTitulo = document.getElementById('pdf-alerta-titulo');
              if (pdfAlertaTitulo) {
                  pdfAlertaTitulo.textContent = tituloAlerta;
                  pdfAlertaTitulo.style.color = corAlerta;
              }
              const pdfAlertaMsg = document.getElementById('pdf-alerta-mensagem');
              if (pdfAlertaMsg) {
                  pdfAlertaMsg.textContent = mensagemAlerta;
              }
              const pdfAlertaRec = document.getElementById('pdf-alerta-recomendacao');
              if (pdfAlertaRec) {
                  pdfAlertaRec.textContent = recomendacaoAlerta;
                  pdfAlertaRec.style.color = corRecomendacao;
              }
              const pdfAcaoSug = document.getElementById('pdf-acao-sugerida');
              if (pdfAcaoSug) {
                  pdfAcaoSug.innerHTML = acaoSugerida;
              }

              const tbody = document.getElementById('pdf-historico-body');
              if (tbody) {
                  tbody.innerHTML = '';
                  graphData.forEach(item => {
                      const rowDif = item.Emissão - item.Recebimentos;
                      const rowStatusNum = item.Recebimentos > 0 ? (item.Emissão / item.Recebimentos)*100 : (item.Emissão > 0 ? 100 : 0);
                      const statusTxt = rowStatusNum < 80 ? '🔴 RISCO' : rowStatusNum < 100 ? '🟡 ATENÇÃO' : '✅ REGULAR';
                      
                      const tr = document.createElement('tr');
                      tr.innerHTML = `
                        <td style="padding:3px 6px;border:1px solid #E2E8F0;">${item.name}</td>
                        <td style="padding:3px 6px;text-align:right;border:1px solid #E2E8F0;">${formatCurrency(item.Emissão)}</td>
                        <td style="padding:3px 6px;text-align:right;border:1px solid #E2E8F0;">${formatCurrency(item.Recebimentos)}</td>
                        <td style="padding:3px 6px;text-align:right;border:1px solid #E2E8F0;">${formatCurrency(rowDif)}</td>
                        <td style="padding:3px 6px;text-align:center;border:1px solid #E2E8F0;font-weight:bold;">${statusTxt}</td>
                      `;
                      tbody.appendChild(tr);
                  });
              }
              
              const wrapper = document.getElementById('relatorio-pdf-wrapper');
              const conteudo = document.getElementById('relatorio-pdf-conteudo');
              if (!wrapper || !conteudo) return;
              
              // Tornar visível para renderização (mas invisível ao usuário)
              wrapper.style.opacity = '0';
              wrapper.style.zIndex = '9999';
              
              // Aguardar renderização do DOM
              await new Promise(r => setTimeout(r, 300));
              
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
                  }
                }
              });
              
              // Esconde de novo
              wrapper.style.zIndex = '-9999';
              wrapper.style.opacity = '0';
              
              const pdf = new jsPDF({
                orientation: 'p',
                unit: 'mm',
                format: 'a4',
                putOnlyUsedFonts: true,
                floatPrecision: 16
              });
              
              const imgData = canvas.toDataURL('image/png');
              
              // Adiciona imagem comprimida para caber em 297mm
              pdf.addImage(imgData, 'PNG', 0, 0, 210, 297);
              
              const comp = competencia.replace('/', '-');
              const emp = empresaNome.replace(/\s+/g, '-');
              pdf.save(`MJ-CONT-Relatorio-Fiscal-${emp}-${comp}.pdf`);
              
              alert('✅ Relatório gerado com sucesso!');
          } catch (e) {
              console.error(e);
              alert('❌ Erro ao gerar relatório.');
          } finally {
              setIsGeneratingReport(false);
          }
      };

      // Grafico dados
      const graphData = [...monitoramentoData].sort((a,b) => {
          const [mA, yA] = a.competencia.split('/');
          const [mB, yB] = b.competencia.split('/');
          return new Date(parseInt(yA), parseInt(mA)-1).getTime() - new Date(parseInt(yB), parseInt(mB)-1).getTime();
      }).slice(-6).map(d => ({
          name: d.competencia,
          Emissão: d.valor_emissao_nf,
          Recebimentos: d.valor_recebimentos
      }));

      return (
          <div className="space-y-6 animate-fadeIn">
              <div className="flex justify-between items-center bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700">
                  <h3 className="font-bold flex items-center gap-2 text-slate-800 dark:text-white"><Target className="text-gold" /> Resumo do Período</h3>
                  <div className="flex items-center gap-2 text-sm">
                      <span className="font-bold text-gray-500">Competência:</span>
                      <select 
                          className="border border-gray-300 dark:border-slate-600 rounded bg-gray-50 dark:bg-slate-900 px-3 py-1 font-bold text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-gold"
                          value={selectedCompetencia}
                          onChange={(e) => setSelectedCompetencia(e.target.value)}
                      >
                          <option value="06/2026">06/2026</option>
                          <option value="05/2026">05/2026</option>
                          <option value="04/2026">04/2026</option>
                          <option value="03/2026">03/2026</option>
                          <option value="02/2026">02/2026</option>
                          <option value="01/2026">01/2026</option>
                      </select>
                  </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* NF Emitted */}
                  <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700 flex flex-col justify-between">
                      <div>
                         <h4 className="flex items-center gap-2 font-bold text-gray-700 dark:text-gray-300 mb-2"><FileText size={18} className="text-blue-500" /> EMISSÃO NF</h4>
                         <p className="text-3xl font-bold text-slate-900 dark:text-white">{formatCurrency(selectedData.valor_emissao_nf)}</p>
                      </div>
                      <button onClick={() => { setEditForm({valor_emissao_nf: selectedData.valor_emissao_nf, valor_recebimentos: selectedData.valor_recebimentos}); setIsEditModalOpen(true); }} className="mt-4 px-3 py-1.5 rounded-md border text-sm text-gray-700 dark:text-gray-300 font-bold hover:bg-gray-50 dark:hover:bg-slate-700 self-start transition-colors">Editar Valores</button>
                  </div>
                  {/* Receipts */}
                  <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700 flex flex-col justify-between">
                      <div>
                         <h4 className="flex items-center gap-2 font-bold text-gray-700 dark:text-gray-300 mb-2"><Wallet size={18} className="text-green-500" /> RECEBIMENTOS</h4>
                         <p className="text-3xl font-bold text-slate-900 dark:text-white">{formatCurrency(selectedData.valor_recebimentos)}</p>
                      </div>
                      <button onClick={() => { setEditForm({valor_emissao_nf: selectedData.valor_emissao_nf, valor_recebimentos: selectedData.valor_recebimentos}); setIsEditModalOpen(true); }} className="mt-4 px-3 py-1.5 rounded-md border text-sm text-gray-700 dark:text-gray-300 font-bold hover:bg-gray-50 dark:hover:bg-slate-700 self-start transition-colors">Editar Valores</button>
                  </div>
              </div>

              {/* Status Alert */}
              <div className={`p-6 rounded-lg shadow-sm border transition-colors flex flex-col md:flex-row items-center justify-between gap-4 ${
                  selectedData.status === 'REGULAR' ? 'bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800' :
                  'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800'
              }`}>
                  <div>
                      <h4 className={`text-lg font-bold flex items-center gap-2 ${
                          selectedData.status === 'REGULAR' ? 'text-emerald-700 dark:text-emerald-400' :
                          'text-red-700 dark:text-red-400'
                      }`}>
                          {selectedData.status === 'REGULAR' ? <CheckCircle2 size={24} /> : <AlertCircle size={24} className="animate-pulse" />}
                          {selectedData.status === 'REGULAR' ? 'SITUAÇÃO REGULAR' : '🔴 RISCO DE MALHA FISCAL'}
                      </h4>
                      <div className="mt-2 space-y-1">
                          <p className={`text-sm ${selectedData.status === 'REGULAR' ? 'text-emerald-800 dark:text-emerald-300' : 'text-red-800 dark:text-red-300'}`}>
                             {selectedData.status === 'REGULAR' 
                                 ? `Emissão superior ao recebimento em ${formatCurrency(selectedData.diferenca)}. Não há risco de malha fiscal.`
                                 : `A emissão de NF é inferior aos recebimentos. Diferença: ${formatCurrency(Math.abs(selectedData.diferenca))}.`
                             }
                          </p>
                          <div className={`mt-3 inline-block font-bold text-sm bg-white dark:bg-slate-900 px-4 py-2 rounded-md ${
                              selectedData.status === 'REGULAR' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                          }`}>
                              {selectedData.status === 'REGULAR'
                                  ? 'Recomendação: Emitir R$ 0,00 em notas fiscais'
                                  : `Recomendação: Emita ${formatCurrency(Math.abs(selectedData.diferenca))} em notas fiscais para regularizar.`
                              }
                          </div>
                      </div>
                  </div>
                  <button onClick={handleGerarRelatorio} disabled={isGeneratingReport} className={`shrink-0 px-6 py-3 rounded-lg font-bold flex items-center gap-2 transition-all shadow-sm ${
                      selectedData.status === 'REGULAR' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' :
                      'bg-red-600 hover:bg-red-700 text-white'
                  }`}>
                      <FileText size={18} /> {isGeneratingReport ? 'Gerando...' : 'Gerar Relatório Completo'}
                  </button>
              </div>

              {/* Chart */}
              <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700">
                  <h4 className="font-bold text-gray-700 dark:text-gray-300 mb-4 whitespace-nowrap">Histórico (Últimos meses)</h4>
                  <div className="w-full" style={{ height: '400px', minHeight: '400px' }}>
                      <ResponsiveContainer width="100%" height={400} minHeight={400}>
                          <BarChart data={graphData}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} />
                              <XAxis dataKey="name" />
                              <YAxis />
                              <Tooltip cursor={{fill: 'transparent'}} formatter={(value: number) => formatCurrency(value)} contentStyle={{ backgroundColor: '#1e293b', border: 'none', color: '#fff', borderRadius: '8px' }} />
                              <Legend />
                              <Bar dataKey="Emissão" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                              <Bar dataKey="Recebimentos" fill="#10b981" radius={[4, 4, 0, 0]} />
                          </BarChart>
                      </ResponsiveContainer>
                  </div>
              </div>

              {/* Modals/Dialogs */}
              {isEditModalOpen && (
                  <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-slideUp">
                           <div className="bg-slate-50 dark:bg-slate-900 p-4 border-b border-gray-200 dark:border-slate-700 flex justify-between items-center">
                               <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">Monitoramento Fiscal — {selectedCompetencia}</h3>
                               <button onClick={() => setIsEditModalOpen(false)} className="text-gray-500 hover:text-gray-800 dark:hover:text-white transition-colors"><X size={20}/></button>
                           </div>
                           <div className="p-6 space-y-4">
                               <div className="space-y-1">
                                   <label className="text-sm font-bold text-gray-700 dark:text-gray-300 flex items-center gap-2"><FileText size={16} className="text-blue-500"/> Valor Total em Emissão de Notas Fiscais *</label>
                                   <div className="relative">
                                       <span className="absolute left-3 top-2.5 text-gray-500 font-bold">R$</span>
                                       <input type="number" step="0.01" className="w-full border border-gray-300 dark:border-slate-600 rounded bg-white dark:bg-slate-900 px-3 pl-10 py-2.5 font-bold focus:ring-2 focus:ring-gold focus:outline-none" value={editForm.valor_emissao_nf} onChange={e => setEditForm({...editForm, valor_emissao_nf: parseFloat(e.target.value) || 0})} />
                                   </div>
                                   <p className="text-xs text-gray-500">Soma de todas as NF-e emitidas no mês</p>
                               </div>
                               <div className="space-y-1 mt-6">
                                   <label className="text-sm font-bold text-gray-700 dark:text-gray-300 flex items-center gap-2"><Wallet size={16} className="text-green-500"/> Valor Total de Recebimentos (PIX, Cartões) *</label>
                                   <div className="relative">
                                       <span className="absolute left-3 top-2.5 text-gray-500 font-bold">R$</span>
                                       <input type="number" step="0.01" className="w-full border border-gray-300 dark:border-slate-600 rounded bg-white dark:bg-slate-900 px-3 pl-10 py-2.5 font-bold focus:ring-2 focus:ring-gold focus:outline-none" value={editForm.valor_recebimentos} onChange={e => setEditForm({...editForm, valor_recebimentos: parseFloat(e.target.value) || 0})} />
                                   </div>
                                   <p className="text-xs text-gray-500">Soma de PIX + Cartões (não inclui transferências diretas)</p>
                               </div>
                               <div className="bg-blue-50 dark:bg-blue-900/10 p-3 rounded mt-4 border border-blue-100 dark:border-blue-900/30 flex gap-2 w-full items-start">
                                   <AlertCircle size={16} className="text-blue-600 flex-shrink-0 mt-0.5" />
                                   <p className="text-xs text-blue-800 dark:text-blue-300"><strong className="block mb-1">Regra: Emissão NF ≥ Recebimentos</strong> para evitar inconsistências e malha fiscal.</p>
                               </div>
                           </div>
                           <div className="p-4 bg-gray-50 dark:bg-slate-900/50 border-t border-gray-200 dark:border-slate-700 flex justify-end gap-3">
                               <button onClick={() => setIsEditModalOpen(false)} className="px-4 py-2 text-sm font-bold text-gray-600 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-slate-700 rounded transition-colors">Cancelar</button>
                               <button onClick={handleSaveValores} className="px-4 py-2 text-sm font-bold bg-gold hover:bg-yellow-500 text-slate-900 rounded transition-colors shadow-sm flex items-center gap-2"><Save size={16} /> Salvar Valores</button>
                           </div>
                      </div>
                  </div>
              )}

              {/* Relatório Oculto para PDF */}
              <div id="relatorio-pdf-wrapper" style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: -9999, opacity: 0, pointerEvents: 'none' }}>
                <div id="relatorio-pdf-conteudo" style={{ width: '210mm', height: '297mm', background: '#FFFFFF', padding: '10mm', color: '#1E293B', fontFamily: 'system-ui, sans-serif', fontSize: '10px', lineHeight: 1.3, boxSizing: 'border-box', overflow: 'hidden' }}>
                  
                  {/* HEADER (compacto) */}
                  <div style={{ textAlign: 'center', background: 'linear-gradient(135deg, #1A2F5A, #1E4FAD)', padding: '10px', borderRadius: '6px', marginBottom: '8px' }}>
                    <div style={{ fontSize: '20px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '2px' }}>MJ CONT</div>
                    <div style={{ fontSize: '8px', color: '#C9A84C', letterSpacing: '2px' }}>ASSESSORIA CONTÁBIL</div>
                    <div style={{ fontSize: '11px', color: '#FFFFFF', marginTop: '4px' }}>Monitoramento de Emissão vs. Recebimento</div>
                  </div>

                  {/* DADOS (linha única) */}
                  <div style={{ display: 'flex', gap: '6px', marginBottom: '8px', fontSize: '9px' }}>
                    <div style={{ flex: 1, background: '#F8FAFC', padding: '4px 8px', borderRadius: '4px', borderLeft: '2px solid #C9A84C' }}>
                      <strong>Empresa:</strong> <span id="pdf-empresa">---</span>
                    </div>
                    <div style={{ flex: 1, background: '#F8FAFC', padding: '4px 8px', borderRadius: '4px', borderLeft: '2px solid #C9A84C' }}>
                      <strong>Período:</strong> <span id="pdf-competencia">---</span>
                    </div>
                    <div style={{ flex: 1, background: '#F8FAFC', padding: '4px 8px', borderRadius: '4px', borderLeft: '2px solid #C9A84C' }}>
                      <strong>Responsável:</strong> <span id="pdf-responsavel">{isAdmin ? 'Administrador' : 'Usuário Fiscal'}</span>
                    </div>
                  </div>

                  {/* CARDS (compactos, lado a lado) */}
                  <div style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}>
                    <div style={{ flex: 1, textAlign: 'center', padding: '8px', background: 'rgba(37,99,235,0.08)', border: '1px solid #2563EB', borderRadius: '6px' }}>
                      <div style={{ fontSize: '8px', color: '#2563EB', fontWeight: 600 }}>EMISSÃO NF</div>
                      <div id="pdf-emissao" style={{ fontSize: '16px', fontWeight: 800 }}>R$ 0,00</div>
                    </div>
                    <div style={{ flex: 1, textAlign: 'center', padding: '8px', background: 'rgba(16,185,129,0.08)', border: '1px solid #10B981', borderRadius: '6px' }}>
                      <div style={{ fontSize: '8px', color: '#10B981', fontWeight: 600 }}>RECEBIMENTOS</div>
                      <div id="pdf-recebimentos" style={{ fontSize: '16px', fontWeight: 800 }}>R$ 0,00</div>
                    </div>
                    <div style={{ flex: 1, textAlign: 'center', padding: '8px', background: 'rgba(239,68,68,0.08)', border: '1px solid #EF4444', borderRadius: '6px' }}>
                      <div style={{ fontSize: '8px', color: '#EF4444', fontWeight: 600 }}>DIFERENÇA</div>
                      <div id="pdf-diferenca" style={{ fontSize: '16px', fontWeight: 800, color: '#EF4444' }}>R$ 0,00</div>
                    </div>
                    <div style={{ flex: 1, textAlign: 'center', padding: '8px', background: 'rgba(201,168,76,0.08)', border: '1px solid #C9A84C', borderRadius: '6px' }}>
                      <div style={{ fontSize: '8px', color: '#C9A84C', fontWeight: 600 }}>PERCENTUAL</div>
                      <div id="pdf-percentual" style={{ fontSize: '16px', fontWeight: 800 }}>0%</div>
                    </div>
                  </div>

                  {/* ALERTA (compacto) */}
                  <div id="pdf-alerta-box" style={{ padding: '12px', borderRadius: '8px', marginBottom: '10px', textAlign: 'center' }}>
                    <div id="pdf-alerta-titulo" style={{ fontSize: '14px', fontWeight: 700, marginBottom: '6px' }}></div>
                    <div id="pdf-alerta-mensagem" style={{ fontSize: '11px', color: '#1E293B', marginBottom: '6px' }}></div>
                    <div id="pdf-alerta-recomendacao" style={{ fontSize: '12px', fontWeight: 600, padding: '8px', background: '#FFFFFF', borderRadius: '6px' }}></div>
                  </div>

                  {/* HISTÓRICO (tabela compacta) */}
                  <div style={{ marginBottom: '8px' }}>
                    <div style={{ fontSize: '10px', color: '#1A2F5A', fontWeight: 700, borderBottom: '1px solid #C9A84C', paddingBottom: '2px', marginBottom: '4px' }}>📈 Histórico dos Últimos Meses</div>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '8px' }}>
                      <thead>
                        <tr style={{ background: '#1A2F5A', color: '#FFFFFF' }}>
                          <th style={{ padding: '3px 6px', textAlign: 'left' }}>Comp.</th>
                          <th style={{ padding: '3px 6px', textAlign: 'right' }}>Emissão</th>
                          <th style={{ padding: '3px 6px', textAlign: 'right' }}>Receb.</th>
                          <th style={{ padding: '3px 6px', textAlign: 'right' }}>Dif.</th>
                          <th style={{ padding: '3px 6px', textAlign: 'center' }}>Status</th>
                        </tr>
                      </thead>
                      <tbody id="pdf-historico-body"></tbody>
                    </table>
                  </div>

                  {/* AÇÕES (lista horizontal para economizar espaço) */}
                  <div style={{ marginBottom: '8px' }}>
                    <div style={{ fontSize: '10px', color: '#1A2F5A', fontWeight: 700, borderBottom: '1px solid #C9A84C', paddingBottom: '2px', marginBottom: '4px' }}>📋 Ações Sugeridas</div>
                    <div id="pdf-acao-sugerida" style={{ fontSize: '9px', color: '#1E293B', lineHeight: 1.8 }}>
                      ☐ Emitir notas fiscais no valor de <strong id="pdf-acao-valor">R$ 0,00</strong><br/>
                      ☐ Verificar recebimentos não faturados<br/>
                      ☐ Revisar cadastro de clientes e CNPJs<br/>
                      ☐ Agendar acompanhamento mensal
                    </div>
                  </div>

                  {/* FOOTER */}
                  <div style={{ textAlign: 'center', fontSize: '7px', color: '#64748B', paddingTop: '6px', borderTop: '1px solid #E2E8F0' }}>
                    Documento gerado pelo MJ CONT | Instrumento de apoio à gestão fiscal
                  </div>
                </div>
              </div>
          </div>
      );
  };

  return (
    <div className="flex flex-col h-full relative">
       {/* Top Navigation Bar */}
       <div className="bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 px-4 flex items-center gap-2 mb-6 rounded-lg shadow-sm overflow-x-auto">
           <NavDropdown id="VISAO_GERAL" label="Dashboards" icon={<Activity size={16} />} />
           <NavDropdown id="MONITORAMENTO_FISCAL" label="Monitoramento Fiscal" icon={<AlertCircle size={16} />} />
           <NavDropdown id="DRE_GERENCIAL" label="DRE Gerencial" icon={<Layers size={16} />} />
           <NavDropdown id="ANALISE_SKU" label="Rentabilidade SKU" icon={<Target size={16} />} />
           <NavDropdown id="CUSTOS" label="Custos da Operação" icon={<Wallet size={16} />} />
       </div>

       {/* Content Area */}
       <div className="flex-1">
           {activePillar === 'VISAO_GERAL' && renderVisaoGeral()}
           {activePillar === 'MONITORAMENTO_FISCAL' && renderMonitoramentoFiscal()}
           {activePillar === 'DRE_GERENCIAL' && renderDRE()}
           {activePillar === 'ANALISE_SKU' && renderSKUAnalysis()}
           {activePillar === 'CUSTOS' && renderCustosOperacao()}
       </div>
    </div>
  );
};

