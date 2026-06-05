
import React, { useState, useEffect } from 'react';
import { Company, UserRole, TaxRegime, JournalEntry, FiscalTransaction, CfopEntry, ParsedNFe } from '../../types';
import JSZip from 'jszip';
import { DEFAULT_CFOPS, REVENUE_CODES } from '../../constants';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { 
  Calculator, 
  Percent, 
  Truck, 
  Package, 
  ArrowRightLeft, 
  Landmark, 
  Coins, 
  FileText,
  MapPin,
  AlertTriangle,
  Save,
  CheckCircle2,
  TrendingUp,
  Calendar,
  Layers,
  X,
  Scale,
  Menu,
  ChevronDown,
  ChevronUp,
  BookPlus,
  FileSpreadsheet,
  Printer,
  TableProperties,
  ShoppingCart,
  ShoppingBag,
  Plus,
  UploadCloud,
  FileArchive,
  Zap,
  RefreshCw,
  Building2,
  CalendarClock,
  Mail,
  ListOrdered
} from 'lucide-react';
import { DasCalculator } from './DasCalculator';
import { ControleSequenciaNF } from './ControleSequenciaNF';
import { AnaliseSequenciaNF } from './AnaliseSequenciaNF';

interface FiscalModuleProps {
  company: Company;
  companies?: Company[];
  userRole: UserRole;
  onRegisterEntry?: (entry: Omit<JournalEntry, 'id'>) => void;
}

type SubModuleType = 'FATOR_R' | 'DIFAL' | 'TVI' | 'ICMS_AP' | 'DAS' | 'IRPJ' | 'PIS_COFINS' | 'ICMS_NORMAL' | 'DEMONSTRATIVOS' | 'COMPRAS' | 'SAIDAS' | 'ICMS_ST' | 'LUCRO_REAL' | 'IMPORTACAO_XML' | 'CONSOLIDACAO' | 'EXTRATO' | 'CLASSIFICACAO' | 'CONTROLE_SEQUENCIA' | 'ANALISE_SEQUENCIA_NF';

export const FiscalModule: React.FC<FiscalModuleProps> = ({ company, companies = [], userRole, onRegisterEntry }) => {
  // Determine default tab based on regime
  const defaultTab = company.regime === TaxRegime.SIMPLES ? 'DAS' : 'ICMS_NORMAL';
  const [activeTab, setActiveTab] = useState<SubModuleType | null>(null);

  const [competencia, setCompetencia] = useState<string>(() => {
      const saved = localStorage.getItem(`COMPETENCIA_ATIVA`);
      if (saved) return saved;
      const d = new Date();
      return `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  });
  
  useEffect(() => {
     localStorage.setItem(`COMPETENCIA_ATIVA`, competencia);
  }, [competencia]);
  const [notification, setNotification] = useState<{title: string, msg: string} | null>(null);
  // Mobile Nav State
  const [isMobileSubMenuOpen, setIsMobileSubMenuOpen] = useState(false);

  useEffect(() => {
    const handleNav = (e: any) => setActiveTab(e.detail as SubModuleType);
    window.addEventListener('NAVIGATE_FISCAL', handleNav);
    return () => window.removeEventListener('NAVIGATE_FISCAL', handleNav);
  }, []);

  // Demonstrativos Filter State
  const [demoStartDate, setDemoStartDate] = useState(new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0]);
  const [demoEndDate, setDemoEndDate] = useState(new Date().toISOString().split('T')[0]);

  // Shared Reference Data State
  const [cfopList, setCfopList] = useState<CfopEntry[]>(DEFAULT_CFOPS);
  const [transactions, setTransactions] = useState<FiscalTransaction[]>(() => {
    const saved = localStorage.getItem('FISCAL_TRANSACTIONS');
    return saved ? JSON.parse(saved) : [];
  });

  // State for specific forms
  const [newTransaction, setNewTransaction] = useState<Partial<FiscalTransaction>>({
    date: new Date().toISOString().split('T')[0],
    cfop: '',
    value: 0,
    cClassTrib: '',
    ibsEstimate: 0,
    cbsEstimate: 0
  });
  const [isAddingCfop, setIsAddingCfop] = useState(false);
  const [newCfop, setNewCfop] = useState({ code: '', desc: '' });

  // ICMS ST State
  const [stCalc, setStCalc] = useState({
    valorProduto: 1000,
    ipi: 0,
    frete: 50,
    mva: 40, // 40%
    aliqInterna: 20.5,
    aliqInterestadual: 12, // Used to estimate own ICMS
    icmsProprioManual: 0,
    useManualOwnIcms: false,
    baseSt: 0,
    valorSt: 0
  });

  // Lucro Real State
  const [lucroReal, setLucroReal] = useState({
      receitaBruta: 500000,
      despesasDedutiveis: 350000,
      adicoes: 0,
      exclusoes: 0,
      comprasCreditoPisCofins: 200000, // Compras elegíveis a crédito
      aliqPis: 1.65,
      aliqCofins: 7.60,
      retencaoIr: 0,
      retencaoCsll: 0
  });

  // Reset tab when company changes
  useEffect(() => {
    setActiveTab(company.regime === TaxRegime.SIMPLES ? 'DAS' : 'ICMS_NORMAL');
    setIsMobileSubMenuOpen(false);
  }, [company.id, company.regime]);

  // Persist Transactions
  useEffect(() => {
    localStorage.setItem('FISCAL_TRANSACTIONS', JSON.stringify(transactions));
  }, [transactions]);

  // --- STATE MANAGEMENT (Existing) ---
  // 1. FATOR R
  const [fatorR, setFatorR] = useState({ folha12: 50000, rbt12: 180000, ratio: 27.77 });
  // 2. DIFAL
  const [difal, setDifal] = useState({ nfNumero: '', ufOrigem: 'SP', valorMercadoria: 1000, freteFob: 0, seguro: 0, ipi: 0, aliqOrigem: 12, aliqDestino: 22.5, icmsOrigemValor: 120, baseCalculoDestino: 1135.48, valorDifal: 135.48 });
  // 3. TVI
  const [tvi, setTvi] = useState({ nfNumero: '', ufOrigem: 'SP', valorMercadoria: 2000, frete: 0, aliqInterna: 22.5, icmsOrigem: 240, isDifal: false, valorTvi: 0 });
  // 4. AP
  const [ap, setAp] = useState({ nfNumero: '', ufOrigem: 'SP', valorMercadoria: 1000, frete: 0, aliqOrigem: 12, aliqInterna: 22.5, isCestaBasica: false, valorAp: 105 });
  // 5. DAS
  const [das, setDas] = useState({ rbt12: company.rbt12, revMensal: 100000, aliqEfetiva: 4.5, valorGuia: 4500 });
  // 6. IRPJ
  const [irpj, setIrpj] = useState({ trimestre: '1', recComercio: 200000, recServicos: 50000, recOutras: 10000, retencaoIr: 0, retencaoCsll: 0, baseIr: 0, baseCsll: 0, irAdicional: 0, valorIrTotal: 0, valorCsllTotal: 0 });
  // 7. PIS/COFINS
  const [piscofins, setPisCofins] = useState({ receitaBruta: 150000, receitaMonofasica: 25000, receitaAliqZero: 5000, aliqPis: 0.65, aliqCofins: 3.00, baseCalculo: 0, valorPis: 0, valorCofins: 0 });
  // 8. ICMS NORMAL
  const [icmsNormal, setIcmsNormal] = useState({ saldoAnterior: 1200.50, debitoSaidas: 45000.00, creditoEntradas: 32000.00 });

  // --- HANDLERS ---
  useEffect(() => { handleTviChange('recalc', '0'); handleApChange('recalc', '0'); handleIrpjChange('recalc', '0'); handlePisCofinsChange('recalc', '0'); calculateSt(); }, []);
  
  // Calculate ST whenever inputs change
  useEffect(() => {
    calculateSt();
  }, [stCalc.valorProduto, stCalc.ipi, stCalc.frete, stCalc.mva, stCalc.aliqInterna, stCalc.aliqInterestadual, stCalc.icmsProprioManual, stCalc.useManualOwnIcms]);

  const calculateSt = () => {
    const { valorProduto, ipi, frete, mva, aliqInterna, aliqInterestadual, useManualOwnIcms, icmsProprioManual } = stCalc;
    const baseSt = (valorProduto + ipi + frete) * (1 + (mva / 100));
    
    let icmsProprio = 0;
    if (useManualOwnIcms) {
        icmsProprio = icmsProprioManual;
    } else {
        // Estimate own ICMS based on interstate rate (standard operation)
        icmsProprio = (valorProduto + frete) * (aliqInterestadual / 100);
    }

    const stBruto = baseSt * (aliqInterna / 100);
    const stLiquido = Math.max(0, stBruto - icmsProprio);

    setStCalc(prev => ({
        ...prev,
        baseSt,
        valorSt: stLiquido
    }));
  };

  const persistAllData = () => { const allData = { fatorR, difal, tvi, ap, das, irpj, piscofins, icmsNormal }; localStorage.setItem('FISCAL_DATA', JSON.stringify(allData)); };
  
  const handleSave = (module: string, data: any) => { persistAllData(); setNotification({ title: 'Dados Salvos & Guia Gerada!', msg: `O cálculo de ${module} foi salvo no sistema e processado para o financeiro.` }); setTimeout(() => { setNotification(null); }, 5000); };
  const handleRegisterEntry = (description: string, value: number, type: 'D' | 'C', accountCode: string) => { persistAllData(); if (onRegisterEntry) { onRegisterEntry({ date: new Date().toISOString(), description, value, type, accountCode }); setNotification({ title: 'Lançamento Contábil Realizado!', msg: `O valor de R$ ${value.toFixed(2)} foi registrado no Livro Diário com sucesso.` }); setTimeout(() => setNotification(null), 4000); } };

  // Existing change handlers...
  const handleFatorRChange = (field: string, val: string) => { const v = parseFloat(val) || 0; const newState = { ...fatorR, [field]: v }; if (field !== 'ratio') { newState.ratio = newState.rbt12 > 0 ? (newState.folha12 / newState.rbt12) * 100 : 0; } setFatorR(newState); };
  const handleDifalChange = (field: string, val: string) => { const newValue = field === 'nfNumero' || field === 'ufOrigem' ? val : (parseFloat(val) || 0); const newState = { ...difal, [field]: newValue }; if (field !== 'valorDifal' && field !== 'baseCalculoDestino' && field !== 'icmsOrigemValor' && field !== 'nfNumero' && field !== 'ufOrigem') { const { valorMercadoria, freteFob, seguro, ipi, aliqOrigem, aliqDestino } = newState; const baseOrigem = valorMercadoria + freteFob + seguro; const icmsOrigemCalculado = baseOrigem * (aliqOrigem / 100); const totalNota = valorMercadoria + freteFob + seguro + ipi; const valorLiquido = totalNota - icmsOrigemCalculado; const divisor = 1 - (aliqDestino / 100); const novaBaseDestino = divisor > 0 ? valorLiquido / divisor : 0; const debitoDestino = novaBaseDestino * (aliqDestino / 100); const resultadoDifal = debitoDestino - icmsOrigemCalculado; newState.icmsOrigemValor = icmsOrigemCalculado; newState.baseCalculoDestino = novaBaseDestino; newState.valorDifal = resultadoDifal; } setDifal(newState); };
  const handleTviChange = (field: string, val: string | boolean) => { const newState = { ...tvi }; if (field !== 'recalc') { if (typeof val === 'boolean') { /* @ts-ignore */ newState[field] = val; } else { if (field === 'nfNumero' || field === 'ufOrigem') { /* @ts-ignore */ newState[field] = val; } else { /* @ts-ignore */ newState[field] = parseFloat(val) || 0; } } } const base = newState.valorMercadoria + newState.frete; const debitoBasico = base * (newState.aliqInterna / 100); const adicional = newState.isDifal ? 0 : debitoBasico * 0.30; newState.valorTvi = (debitoBasico + adicional) - newState.icmsOrigem; setTvi(newState); };
  const handleApChange = (field: string, val: string | boolean) => { const newState = { ...ap }; if (field !== 'recalc') { if (typeof val === 'boolean') { /* @ts-ignore */ newState[field] = val; } else { if (field === 'nfNumero' || field === 'ufOrigem') { /* @ts-ignore */ newState[field] = val; } else { /* @ts-ignore */ newState[field] = parseFloat(val) || 0; } } } const baseCalculo = newState.valorMercadoria + newState.frete; const cargaDestino = newState.isCestaBasica ? 7.0 : newState.aliqInterna; const debitoDestino = baseCalculo * (cargaDestino / 100); const creditoOrigem = baseCalculo * (newState.aliqOrigem / 100); const resultado = debitoDestino - creditoOrigem; newState.valorAp = resultado > 0 ? resultado : 0; setAp(newState); };
  const handleIrpjChange = (field: string, val: string) => { const newState = { ...irpj }; if (field !== 'recalc') { if (field === 'trimestre') { /* @ts-ignore */ newState[field] = val; } else { /* @ts-ignore */ newState[field] = parseFloat(val) || 0; } } const baseIr = (newState.recComercio * 0.08) + (newState.recServicos * 0.32) + newState.recOutras; let irTotal = baseIr * 0.15; let adicional = 0; if (baseIr > 60000) { adicional = (baseIr - 60000) * 0.10; } irTotal += adicional; const irFinal = Math.max(0, irTotal - newState.retencaoIr); const baseCsll = (newState.recComercio * 0.12) + (newState.recServicos * 0.32) + newState.recOutras; const csllTotal = baseCsll * 0.09; const csllFinal = Math.max(0, csllTotal - newState.retencaoCsll); newState.baseIr = baseIr; newState.baseCsll = baseCsll; newState.irAdicional = adicional; newState.valorIrTotal = irFinal; newState.valorCsllTotal = csllFinal; setIrpj(newState); };
  const handlePisCofinsChange = (field: string, val: string) => { const newState = { ...piscofins }; if (field !== 'recalc') { /* @ts-ignore */ newState[field] = parseFloat(val) || 0; } const baseCalculo = Math.max(0, newState.receitaBruta - newState.receitaMonofasica - newState.receitaAliqZero); const valorPis = baseCalculo * (newState.aliqPis / 100); const valorCofins = baseCalculo * (newState.aliqCofins / 100); newState.baseCalculo = baseCalculo; newState.valorPis = valorPis; newState.valorCofins = valorCofins; setPisCofins(newState); };
  const formatCurrency = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  // --- CFOP Handlers ---
  const handleAddCfop = () => {
    if(newCfop.code && newCfop.desc) {
      setCfopList([...cfopList, { ...newCfop, isCustom: true }]);
      setNewCfop({ code: '', desc: '' });
      setIsAddingCfop(false);
    }
  };

  const handleSaveTransaction = (type: 'COMPRA' | 'VENDA') => {
    if(newTransaction.cfop && newTransaction.value) {
      const entry: FiscalTransaction = {
        id: Math.random().toString(36).substr(2, 9),
        date: newTransaction.date || new Date().toISOString(),
        type,
        cfop: newTransaction.cfop,
        cfopDesc: cfopList.find(c => c.code === newTransaction.cfop)?.desc,
        value: Number(newTransaction.value),
        cClassTrib: newTransaction.cClassTrib,
        ibsEstimate: Number(newTransaction.ibsEstimate),
        cbsEstimate: Number(newTransaction.cbsEstimate)
      };
      setTransactions([entry, ...transactions]);
      setNewTransaction({ ...newTransaction, value: 0, ibsEstimate: 0, cbsEstimate: 0, cClassTrib: '' });
      setNotification({ title: 'Movimento Salvo', msg: `${type} registrada com sucesso.` });
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleExport = (reportName: string, type: 'PDF' | 'EXCEL') => {
    import('../../lib/export.frontend').then(({ gerarPDFNoFrontend, gerarExcelNoFrontend }) => {
      const msg = type === 'PDF' 
        ? `Gerando PDF Timbrado: ${reportName}...` 
        : `Exportando planilha CSV: ${reportName}...`;
      
      setNotification({
        title: 'Download Iniciado',
        msg: msg
      });
      
      try {
        const table = document.querySelector('.animate-fadeIn table');
        if (type === 'PDF') {
          gerarPDFNoFrontend(reportName, table, competencia);
        } else {
          gerarExcelNoFrontend(reportName, table, competencia);
        }
      } catch (err) {
        console.error('Export Error:', err);
      }

      setTimeout(() => setNotification(null), 3000);
    });
  };

  const ExportActions = ({ title }: { title: string }) => (
    <div className="flex gap-2 ml-4">
      <button 
        onClick={() => {
           if (window.dispatchEvent) {
              window.dispatchEvent(new CustomEvent('NAVIGATE_COMMUNICATION', { detail: 'ENVIAR_EMAIL' }));
           }
        }}
        className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
        title="Enviar por Email"
      >
        <Mail size={18} />
      </button>
      <button 
        onClick={() => handleExport(title, 'PDF')}
        className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
        title="Baixar Relatório PDF Timbrado"
      >
        <FileText size={18} />
      </button>
      <button 
        onClick={() => handleExport(title, 'EXCEL')}
        className="p-1.5 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded transition-colors"
        title="Baixar Dados em Excel/CSV"
      >
        <FileSpreadsheet size={18} />
      </button>
    </div>
  );

  // --- RENDERERS ---

  const renderCfopSelect = () => (
    <div className="flex flex-col gap-1 w-full">
      <label className="text-sm font-medium text-gray-700 dark:text-gray-300 flex justify-between">
        CFOP Operação
        <button onClick={() => setIsAddingCfop(!isAddingCfop)} className="text-xs text-gold hover:underline flex items-center gap-1"><Plus size={12}/> Novo Código</button>
      </label>
      
      {isAddingCfop && (
        <div className="p-2 bg-slate-100 dark:bg-slate-900 rounded border border-gold mb-2 animate-fadeIn">
           <div className="flex gap-2 mb-2">
             <input placeholder="Código (ex: 5999)" value={newCfop.code} onChange={e => setNewCfop({...newCfop, code: e.target.value})} className="w-1/3 px-2 py-1 text-xs rounded border border-gray-300 text-black"/>
             <input placeholder="Descrição Legal" value={newCfop.desc} onChange={e => setNewCfop({...newCfop, desc: e.target.value})} className="w-2/3 px-2 py-1 text-xs rounded border border-gray-300 text-black"/>
           </div>
           <button onClick={handleAddCfop} className="w-full bg-gold text-slate-900 text-xs font-bold py-1 rounded">Adicionar à Lista</button>
        </div>
      )}

      <select 
        value={newTransaction.cfop} 
        onChange={e => setNewTransaction({...newTransaction, cfop: e.target.value})}
        className="px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600 focus:ring-2 focus:ring-gold"
      >
        <option value="">Selecione...</option>
        {cfopList.map(c => (
          <option key={c.code} value={c.code}>{c.code} - {c.desc}</option>
        ))}
      </select>
    </div>
  );

  const renderTransactionsTable = (type: 'COMPRA' | 'VENDA') => {
    const list = transactions.filter(t => t.type === type).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return (
      <div className="mt-6 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-100 dark:bg-slate-900 text-gray-600 dark:text-gray-400 font-bold uppercase">
            <tr>
              <th className="px-4 py-2">Data</th>
              <th className="px-4 py-2">CFOP</th>
              <th className="px-4 py-2">Valor</th>
              {type === 'COMPRA' && <th className="px-4 py-2">Créd. IBS/CBS (Est.)</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
            {list.map(t => (
              <tr key={t.id}>
                <td className="px-4 py-2">{new Date(t.date).toLocaleDateString()}</td>
                <td className="px-4 py-2 text-xs">
                  <span className="font-bold">{t.cfop}</span> - {t.cfopDesc}
                </td>
                <td className="px-4 py-2 font-mono">{formatCurrency(t.value)}</td>
                {type === 'COMPRA' && (
                  <td className="px-4 py-2 text-xs text-green-600">
                    {formatCurrency((t.ibsEstimate || 0) + (t.cbsEstimate || 0))}
                  </td>
                )}
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={4} className="text-center py-4 text-gray-500">Nenhum registro.</td></tr>}
          </tbody>
        </table>
      </div>
    );
  };

  // --- SUBMODULE RENDERERS ---

  const renderCompras = () => (
    <div className="space-y-6 animate-fadeIn">
      <Card title="Entradas e Compras (Preparo Reforma Tributária)" action={<ExportActions title="Livro_Entradas" />}>
        <div className="bg-blue-50 dark:bg-blue-900/10 p-4 rounded-lg border border-blue-100 dark:border-blue-800 mb-6 text-sm text-blue-800 dark:text-blue-300">
           <p className="font-bold mb-1">Foco no Crédito Pleno (IBS/CBS):</p>
           <p>Registre suas aquisições classificando corretamente o CFOP e a Classificação Tributária para garantir o aproveitamento futuro dos créditos na não-cumulatividade plena.</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end mb-6">
           <Input label="Data Entrada" type="date" value={newTransaction.date} onChange={e => setNewTransaction({...newTransaction, date: e.target.value})} />
           <div className="md:col-span-2">
             {renderCfopSelect()}
           </div>
           <Input label="Valor Total (R$)" type="number" value={newTransaction.value} onChange={e => setNewTransaction({...newTransaction, value: parseFloat(e.target.value)})} />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 pt-4 border-t border-gray-100 dark:border-slate-700">
           <div className="md:col-span-1">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Classificação Tributária</label>
              <input placeholder="Cclasstrib (Opcional)" value={newTransaction.cClassTrib} onChange={e => setNewTransaction({...newTransaction, cClassTrib: e.target.value})} className="w-full px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600" />
           </div>
           <Input label="Estimativa Crédito IBS (R$)" type="number" value={newTransaction.ibsEstimate} onChange={e => setNewTransaction({...newTransaction, ibsEstimate: parseFloat(e.target.value)})} />
           <Input label="Estimativa Crédito CBS (R$)" type="number" value={newTransaction.cbsEstimate} onChange={e => setNewTransaction({...newTransaction, cbsEstimate: parseFloat(e.target.value)})} />
        </div>

        <button onClick={() => handleSaveTransaction('COMPRA')} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded flex items-center justify-center gap-2">
           <ShoppingCart size={18} /> Registrar Compra
        </button>

        {renderTransactionsTable('COMPRA')}
      </Card>
    </div>
  );

  const renderSaidas = () => (
    <div className="space-y-6 animate-fadeIn">
      <Card title="Saídas e Faturamento por CFOP" action={<ExportActions title="Livro_Saidas" />}>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end mb-6">
           <Input label="Data Saída" type="date" value={newTransaction.date} onChange={e => setNewTransaction({...newTransaction, date: e.target.value})} />
           <div className="md:col-span-2">
             {renderCfopSelect()}
           </div>
           <Input label="Valor Contábil (R$)" type="number" value={newTransaction.value} onChange={e => setNewTransaction({...newTransaction, value: parseFloat(e.target.value)})} />
        </div>

        <button onClick={() => handleSaveTransaction('VENDA')} className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2 rounded flex items-center justify-center gap-2">
           <ShoppingBag size={18} /> Registrar Saída
        </button>

        {renderTransactionsTable('VENDA')}
      </Card>
    </div>
  );

  const renderIcmsSt = () => (
    <div className="space-y-6 animate-fadeIn">
      <Card title="Cálculo ICMS Substituição Tributária (ST)" action={<div className="flex items-center"><Calculator className="text-gold"/><ExportActions title="Memoria_ST" /></div>}>
         <div className="p-3 mb-6 bg-slate-100 dark:bg-slate-800 rounded text-sm text-gray-600 dark:text-gray-300 border-l-4 border-gold">
            <span className="font-mono text-xs">Fórmula: (Base ST * Alíquota Interna) - ICMS Próprio</span>
            <br/>
            <span className="font-mono text-xs">Base ST = (Valor + IPI + Frete) * (1 + MVA%)</span>
         </div>

         <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <Input label="Valor dos Produtos (R$)" type="number" value={stCalc.valorProduto} onChange={e => setStCalc({...stCalc, valorProduto: parseFloat(e.target.value)})} />
            <Input label="Valor IPI (R$)" type="number" value={stCalc.ipi} onChange={e => setStCalc({...stCalc, ipi: parseFloat(e.target.value)})} />
            <Input label="Frete/Seguro/Outras (R$)" type="number" value={stCalc.frete} onChange={e => setStCalc({...stCalc, frete: parseFloat(e.target.value)})} />
         </div>

         <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
            <Input label="MVA Ajustada (%)" type="number" value={stCalc.mva} onChange={e => setStCalc({...stCalc, mva: parseFloat(e.target.value)})} />
            <Input label="Alíquota Interna Destino (%)" type="number" value={stCalc.aliqInterna} onChange={e => setStCalc({...stCalc, aliqInterna: parseFloat(e.target.value)})} />
            <div className="md:col-span-2 bg-slate-50 dark:bg-slate-900 p-2 rounded border border-gray-200 dark:border-slate-700">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">ICMS Próprio (Crédito)</label>
                <div className="flex items-center gap-2">
                    <input 
                        type="checkbox" 
                        checked={stCalc.useManualOwnIcms} 
                        onChange={e => setStCalc({...stCalc, useManualOwnIcms: e.target.checked})} 
                    />
                    <span className="text-xs text-gray-500">Manual?</span>
                    {stCalc.useManualOwnIcms ? (
                        <input type="number" className="w-full border rounded px-2 py-1 text-sm" value={stCalc.icmsProprioManual} onChange={e => setStCalc({...stCalc, icmsProprioManual: parseFloat(e.target.value)})} />
                    ) : (
                        <div className="flex items-center gap-2 w-full">
                            <span className="text-xs text-gray-400">Aliq. Interestadual:</span>
                            <input type="number" className="w-16 border rounded px-1 py-1 text-sm" value={stCalc.aliqInterestadual} onChange={e => setStCalc({...stCalc, aliqInterestadual: parseFloat(e.target.value)})} />
                            <span className="text-xs">%</span>
                        </div>
                    )}
                </div>
            </div>
         </div>

         <div className="mt-8 bg-slate-900 text-white p-6 rounded-lg shadow-xl flex justify-between items-center">
             <div>
                 <p className="text-gray-400 text-xs uppercase tracking-widest font-bold">Base de Cálculo ST</p>
                 <p className="text-xl font-mono">{formatCurrency(stCalc.baseSt)}</p>
             </div>
             <div className="text-right">
                 <p className="text-gold text-sm uppercase tracking-widest font-bold">Valor ICMS ST a Recolher</p>
                 <div className="flex items-center gap-2 justify-end">
                    <span className="bg-slate-700 text-xs px-2 py-1 rounded">GNRE / DAE</span>
                    <p className="text-4xl font-serif font-bold">{formatCurrency(stCalc.valorSt)}</p>
                 </div>
             </div>
         </div>
      </Card>
    </div>
  );

  const renderLucroReal = () => {
      // Calculation Logic
      const debitoPis = lucroReal.receitaBruta * (lucroReal.aliqPis / 100);
      const creditoPis = lucroReal.comprasCreditoPisCofins * (lucroReal.aliqPis / 100);
      const pisPagar = Math.max(0, debitoPis - creditoPis);

      const debitoCofins = lucroReal.receitaBruta * (lucroReal.aliqCofins / 100);
      const creditoCofins = lucroReal.comprasCreditoPisCofins * (lucroReal.aliqCofins / 100);
      const cofinsPagar = Math.max(0, debitoCofins - creditoCofins);

      // IRPJ/CSLL (Trimestral/Anual logic simplified for view)
      const lucroContabil = lucroReal.receitaBruta - lucroReal.despesasDedutiveis;
      const lucroRealBase = lucroContabil + lucroReal.adicoes - lucroReal.exclusoes;
      const basePositiva = Math.max(0, lucroRealBase);

      const irpjBasico = basePositiva * 0.15;
      const adicionalIr = basePositiva > 20000 ? (basePositiva - 20000) * 0.10 : 0; // Simplified monthly threshold for demo
      const irpjDevido = irpjBasico + adicionalIr - lucroReal.retencaoIr;

      const csllDevida = (basePositiva * 0.09) - lucroReal.retencaoCsll;

      return (
          <div className="space-y-6 animate-fadeIn">
              <Card title="Apuração Lucro Real (Regime Não-Cumulativo)" action={<ExportActions title="Apuracao_Lucro_Real" />}>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                      {/* PIS/COFINS Section */}
                      <div className="space-y-4">
                          <h4 className="font-bold text-gray-700 dark:text-gray-200 border-b pb-2 flex items-center gap-2">
                              <Layers size={18} className="text-gold"/> PIS/COFINS (Não-Cumulativo)
                          </h4>
                          <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded border border-gray-200 dark:border-slate-700 space-y-3">
                              <Input label="Receita Bruta (Faturamento)" type="number" value={lucroReal.receitaBruta} onChange={e => setLucroReal({...lucroReal, receitaBruta: parseFloat(e.target.value)})} />
                              <Input label="Compras c/ Direito a Crédito" type="number" value={lucroReal.comprasCreditoPisCofins} onChange={e => setLucroReal({...lucroReal, comprasCreditoPisCofins: parseFloat(e.target.value)})} />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                              <div className="p-3 bg-red-50 dark:bg-red-900/10 rounded text-sm">
                                  <span className="block font-bold text-red-700">Débito (Saídas)</span>
                                  <div className="flex justify-between"><span>PIS:</span> <span>{formatCurrency(debitoPis)}</span></div>
                                  <div className="flex justify-between"><span>COFINS:</span> <span>{formatCurrency(debitoCofins)}</span></div>
                              </div>
                              <div className="p-3 bg-green-50 dark:bg-green-900/10 rounded text-sm">
                                  <span className="block font-bold text-green-700">Crédito (Entradas)</span>
                                  <div className="flex justify-between"><span>PIS:</span> <span>{formatCurrency(creditoPis)}</span></div>
                                  <div className="flex justify-between"><span>COFINS:</span> <span>{formatCurrency(creditoCofins)}</span></div>
                              </div>
                          </div>
                          <div className="bg-slate-900 text-white p-4 rounded-lg flex justify-between items-center">
                              <div>
                                  <p className="text-xs text-gray-400">PIS a Recolher (6912)</p>
                                  <p className="font-bold text-lg">{formatCurrency(pisPagar)}</p>
                              </div>
                              <div className="text-right">
                                  <p className="text-xs text-gray-400">COFINS a Recolher (5856)</p>
                                  <p className="font-bold text-lg">{formatCurrency(cofinsPagar)}</p>
                              </div>
                          </div>
                      </div>

                      {/* IRPJ/CSLL Section */}
                      <div className="space-y-4">
                          <h4 className="font-bold text-gray-700 dark:text-gray-200 border-b pb-2 flex items-center gap-2">
                              <Landmark size={18} className="text-gold"/> IRPJ/CSLL (Lalur/Lacs)
                          </h4>
                          <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded border border-gray-200 dark:border-slate-700 space-y-3">
                              <div className="flex justify-between text-sm">
                                  <span>Receitas Totais</span>
                                  <span className="font-mono">{formatCurrency(lucroReal.receitaBruta)}</span>
                              </div>
                              <Input label="(-) Despesas Dedutíveis" type="number" value={lucroReal.despesasDedutiveis} onChange={e => setLucroReal({...lucroReal, despesasDedutiveis: parseFloat(e.target.value)})} />
                              <div className="grid grid-cols-2 gap-2">
                                  <Input label="(+) Adições" type="number" value={lucroReal.adicoes} onChange={e => setLucroReal({...lucroReal, adicoes: parseFloat(e.target.value)})} />
                                  <Input label="(-) Exclusões" type="number" value={lucroReal.exclusoes} onChange={e => setLucroReal({...lucroReal, exclusoes: parseFloat(e.target.value)})} />
                              </div>
                          </div>
                          <div className="flex justify-between items-center p-2 bg-gray-100 dark:bg-slate-800 rounded">
                              <span className="font-bold text-sm">Lucro Real (Base)</span>
                              <span className={`font-mono font-bold ${lucroRealBase >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
                                  {formatCurrency(lucroRealBase)}
                              </span>
                          </div>
                          <div className="space-y-2">
                              <div className="flex justify-between items-center p-3 border border-red-200 bg-red-50 dark:bg-red-900/10 rounded">
                                  <div>
                                      <span className="block text-xs font-bold text-red-700 uppercase">IRPJ a Pagar</span>
                                      <span className="text-xs text-gray-500">(15% + 10% Adicional)</span>
                                  </div>
                                  <span className="font-bold text-red-800">{formatCurrency(Math.max(0, irpjDevido))}</span>
                              </div>
                              <div className="flex justify-between items-center p-3 border border-red-200 bg-red-50 dark:bg-red-900/10 rounded">
                                  <div>
                                      <span className="block text-xs font-bold text-red-700 uppercase">CSLL a Pagar</span>
                                      <span className="text-xs text-gray-500">(9% sobre Lucro)</span>
                                  </div>
                                  <span className="font-bold text-red-800">{formatCurrency(Math.max(0, csllDevida))}</span>
                              </div>
                          </div>
                      </div>
                  </div>
              </Card>
          </div>
      );
  };

  const renderExtrato = () => {
      const notes = importedData?.parsedNotes || [];
      if (notes.length === 0) {
          return (
              <div className="p-8 text-center text-gray-500">
                   <AlertTriangle size={48} className="mx-auto text-orange-500 mb-4 opacity-50" />
                   <h3 className="text-xl font-bold text-gray-700 dark:text-gray-300 mb-2">Nenhuma nota importada para esta competência.</h3>
                   <p>Importe XMLs na aba "Importação XML".</p>
               </div>
          );
      }
      
      const totalNF = notes.reduce((sum, n) => sum + n.vNF, 0);
      const totalProd = notes.reduce((sum, n) => sum + n.vProd, 0);
      const totalICMS = notes.reduce((sum, n) => sum + n.vICMS, 0);
      const totalST = notes.reduce((sum, n) => sum + n.vST, 0);
      const totalPIS = notes.reduce((sum, n) => sum + n.vPIS, 0);
      const totalCOFINS = notes.reduce((sum, n) => sum + n.vCOFINS, 0);

      return (
          <div className="space-y-6 animate-fadeIn">
              <Card title={`Extrato Detalhado de Notas Fiscais — ${competencia}`} action={<ExportActions title={`Extrato_Notas_${competencia.replace('/', '_')}`} />}>
                 <div className="overflow-x-auto rounded border border-gray-200 dark:border-slate-700">
                     <table className="w-full text-xs text-left whitespace-nowrap">
                         <thead className="bg-slate-100 dark:bg-slate-900 text-gray-700 dark:text-gray-300 sticky top-0 border-b border-gray-300 dark:border-slate-600">
                             <tr>
                                 <th className="px-2 py-2">Nº</th>
                                 <th className="px-2 py-2">Chave de Acesso</th>
                                 <th className="px-2 py-2">Emissão</th>
                                 <th className="px-2 py-2">Mod</th>
                                 <th className="px-2 py-2">CFOP</th>
                                 <th className="px-2 py-2 text-right">vNF</th>
                                 <th className="px-2 py-2 text-right">vProd</th>
                                 <th className="px-2 py-2 text-right">vFrete</th>
                                 <th className="px-2 py-2 text-right">vDesc</th>
                                 <th className="px-2 py-2 text-right">vOutro</th>
                                 <th className="px-2 py-2 text-right">vICMS</th>
                                 <th className="px-2 py-2 text-right">vST</th>
                                 <th className="px-2 py-2 text-right">vPIS</th>
                                 <th className="px-2 py-2 text-right">vCOFINS</th>
                                 <th className="px-2 py-2">CSOSN</th>
                                 <th className="px-2 py-2">Status</th>
                             </tr>
                         </thead>
                         <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                             {notes.map((n, idx) => (
                                 <tr key={n.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                     <td className="px-2 py-1.5">{idx + 1}</td>
                                     <td className="px-2 py-1.5 font-mono text-[10px] text-blue-600 dark:text-blue-400">{n.chave}</td>
                                     <td className="px-2 py-1.5">{n.dataEmissao}</td>
                                     <td className="px-2 py-1.5">{n.mod}</td>
                                     <td className="px-2 py-1.5 font-bold">{n.cfop}</td>
                                     <td className="px-2 py-1.5 text-right font-mono font-bold text-gray-900 dark:text-white">{formatCurrency(n.vNF)}</td>
                                     <td className="px-2 py-1.5 text-right font-mono">{formatCurrency(n.vProd)}</td>
                                     <td className="px-2 py-1.5 text-right font-mono">{formatCurrency(n.vFrete)}</td>
                                     <td className="px-2 py-1.5 text-right font-mono">{formatCurrency(n.vDesc)}</td>
                                     <td className="px-2 py-1.5 text-right font-mono">{formatCurrency(n.vOutro)}</td>
                                     <td className="px-2 py-1.5 text-right font-mono text-blue-500">{formatCurrency(n.vICMS)}</td>
                                     <td className="px-2 py-1.5 text-right font-mono text-red-500">{formatCurrency(n.vST)}</td>
                                     <td className="px-2 py-1.5 text-right font-mono text-orange-500">{formatCurrency(n.vPIS)}</td>
                                     <td className="px-2 py-1.5 text-right font-mono text-orange-500">{formatCurrency(n.vCOFINS)}</td>
                                     <td className="px-2 py-1.5 text-center">{n.csosn}</td>
                                     <td className="px-2 py-1.5 text-[10px] uppercase text-gray-500">{n.status}</td>
                                 </tr>
                             ))}
                         </tbody>
                         <tfoot className="bg-slate-200 dark:bg-slate-900/80 font-bold border-t-2 border-slate-400 dark:border-slate-600 sticky bottom-0">
                             <tr>
                                 <td colSpan={5} className="px-2 py-2 text-right uppercase text-[10px]">Total Exibido:</td>
                                 <td className="px-2 py-2 text-right">{formatCurrency(totalNF)}</td>
                                 <td className="px-2 py-2 text-right">{formatCurrency(totalProd)}</td>
                                 <td colSpan={3}></td>
                                 <td className="px-2 py-2 text-right text-blue-500">{formatCurrency(totalICMS)}</td>
                                 <td className="px-2 py-2 text-right text-red-500">{formatCurrency(totalST)}</td>
                                 <td className="px-2 py-2 text-right text-orange-500">{formatCurrency(totalPIS)}</td>
                                 <td className="px-2 py-2 text-right text-orange-500">{formatCurrency(totalCOFINS)}</td>
                                 <td colSpan={2}></td>
                             </tr>
                         </tfoot>
                     </table>
                 </div>
              </Card>
          </div>
      );
  };

  const renderConsolidacao = () => {
    const filiais = companies?.filter(c => c.matrizId === company.id) || [];
    const grupo = [company, ...filiais];
    
    const consolidatedData = grupo.map(c => {
        const localData = localStorage.getItem(`FISCAL_TOTALS_${c.id}`);
        let parsed = { receitaTotal: 0, cfopTotals: {} as Record<string, any> };
        if (localData) {
            try { parsed = JSON.parse(localData); } catch (e) {}
        }
        
        let st = 0;
        let mono = 0;
        
        if (parsed.cfopTotals) {
             Object.values(parsed.cfopTotals).forEach(val => {
                 st += (val.vST || 0);
                 mono += (val.vMonofasico || 0);
             });
        }
        
        return {
            id: c.id,
            name: c.fantasyName || c.name,
            cnae: c.cnae,
            isMatriz: c.id === company.id,
            receitaBruta: parsed.receitaTotal || 0,
            icmsST: st,
            monofasico: mono,
            baseDAS: Math.max(0, (parsed.receitaTotal || 0) - st - mono)
        };
    });

    const totalRBT12 = grupo.reduce((sum, c) => sum + (c.rbt12 || 0), 0);
    const totalReceitaGrupo = consolidatedData.reduce((sum, d) => sum + d.receitaBruta, 0);
    const totalSTGrupo = consolidatedData.reduce((sum, d) => sum + d.icmsST, 0);
    const totalMonoGrupo = consolidatedData.reduce((sum, d) => sum + d.monofasico, 0);
    const totalBaseDASGrupo = consolidatedData.reduce((sum, d) => sum + d.baseDAS, 0);
    
    // Simulate Aliq Efetiva based on RBT12 (Simplification)
    let aliqEfetivaSugerida = 4.0;
    let faixa = '1ª faixa — Anexo I';
    if (totalRBT12 > 1800000) { aliqEfetivaSugerida = 10.70; faixa = '5ª faixa'; }
    else if (totalRBT12 > 720000) { aliqEfetivaSugerida = 9.50; faixa = '4ª faixa'; }
    else if (totalRBT12 > 360000) { aliqEfetivaSugerida = 7.30; faixa = '3ª faixa'; }
    else if (totalRBT12 > 180000) { aliqEfetivaSugerida = 5.47; faixa = '2ª faixa'; }

    const valorDasSugerido = totalBaseDASGrupo * (aliqEfetivaSugerida / 100);

    return (
        <div className="space-y-6 animate-fadeIn">
            <Card title="Consolidação do Grupo — Simples Nacional" action={<ExportActions title="Consolidacao_Grupo_SN" />}>
                {company.tipoVinculo === 'matriz' ? (
                   <>
                       <div className="mb-4 bg-slate-100 dark:bg-slate-800 p-4 rounded-lg flex flex-col md:flex-row md:items-center justify-between border-l-4 border-gold">
                           <div>
                               <h3 className="font-bold text-lg text-slate-800 dark:text-gray-100">Matriz: {company.name} ({company.cnpj})</h3>
                               <p className="text-sm text-gray-500">Recolhimento configurado: <span className="font-bold capitalize">{company.recolhimentoDas}</span></p>
                           </div>
                           <div className="mt-2 md:mt-0">
                               <select className="px-3 py-1.5 rounded-md border text-sm bg-white dark:bg-slate-900 border-gray-300 dark:border-slate-700">
                                   <option>Mês Atual (Automático)</option>
                               </select>
                           </div>
                       </div>
                       
                       <div className="overflow-x-auto rounded border border-gray-200 dark:border-slate-700 mb-6">
                           <table className="w-full text-sm text-left">
                               <thead className="bg-slate-100 dark:bg-slate-900 text-gray-700 dark:text-gray-300">
                                   <tr>
                                       <th className="px-3 py-2">Empresa</th>
                                       <th className="px-3 py-2 text-right">Receita Bruta</th>
                                       <th className="px-3 py-2 text-right">ICMS ST</th>
                                       <th className="px-3 py-2 text-right">Monofásico</th>
                                       <th className="px-3 py-2 text-right text-gold">Base DAS</th>
                                   </tr>
                               </thead>
                               <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                                   {consolidatedData.map(d => (
                                       <tr key={d.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                           <td className="px-3 py-2 font-bold">{d.isMatriz ? 'Matriz (Própria)' : `Filial: ${d.name}`}</td>
                                           <td className="px-3 py-2 text-right font-mono">{formatCurrency(d.receitaBruta)}</td>
                                           <td className="px-3 py-2 text-right font-mono text-red-500">{formatCurrency(d.icmsST)}</td>
                                           <td className="px-3 py-2 text-right font-mono text-orange-500">{formatCurrency(d.monofasico)}</td>
                                           <td className="px-3 py-2 text-right font-mono text-gold font-bold">{formatCurrency(d.baseDAS)}</td>
                                       </tr>
                                   ))}
                               </tbody>
                               <tfoot className="bg-slate-50 dark:bg-slate-900/80 font-bold border-t-2 border-slate-300 dark:border-slate-700">
                                   <tr>
                                       <td className="px-3 py-2 text-right uppercase text-xs">TOTAL CONSOLIDADO:</td>
                                       <td className="px-3 py-2 text-right">{formatCurrency(totalReceitaGrupo)}</td>
                                       <td className="px-3 py-2 text-right text-red-500">{formatCurrency(totalSTGrupo)}</td>
                                       <td className="px-3 py-2 text-right text-orange-500">{formatCurrency(totalMonoGrupo)}</td>
                                       <td className="px-3 py-2 text-right text-gold text-lg">{formatCurrency(totalBaseDASGrupo)}</td>
                                   </tr>
                               </tfoot>
                           </table>
                       </div>

                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                           <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded border border-gray-200 dark:border-slate-700">
                               <p className="text-xs text-gray-500 font-bold uppercase mb-1">RBT12 Consolidado Grupo</p>
                               <p className="text-xl font-bold font-mono text-slate-800 dark:text-gray-100">{formatCurrency(totalRBT12)}</p>
                               <span className="text-xs mt-1 block bg-slate-200 dark:bg-slate-800 px-2 py-0.5 rounded w-max">{faixa}</span>
                           </div>
                           <div className="bg-slate-900 p-4 rounded shadow-lg text-white flex flex-col justify-between">
                               <div>
                                   <p className="text-xs text-gray-400 font-bold uppercase mb-1 flex justify-between items-center">
                                       <span>Valor DAS Sugerido (Grupo)</span>
                                       <span className="bg-gold text-slate-900 px-1 py-0.5 rounded text-[10px]">Alíq {aliqEfetivaSugerida}%</span>
                                   </p>
                                   <p className="text-3xl font-bold font-serif text-gold">{formatCurrency(valorDasSugerido)}</p>
                               </div>
                           </div>
                       </div>
                       
                       <button onClick={() => {
                            setDas(prev => ({...prev, rbt12: totalRBT12, aliqEfetiva: aliqEfetivaSugerida, revMensal: totalBaseDASGrupo, valorGuia: valorDasSugerido}));
                            setActiveTab('DAS');
                       }} className="w-full bg-gold hover:bg-yellow-500 text-slate-900 font-bold py-3 rounded flex justify-center items-center gap-2 transition-colors">
                           <Calculator size={20} /> Lançar Base Consolidada na Guia DAS
                       </button>
                   </>
                ) : (
                   <div className="p-8 text-center text-gray-500">
                       <AlertTriangle size={48} className="mx-auto text-orange-500 mb-4 opacity-50" />
                       <h3 className="text-xl font-bold text-gray-700 dark:text-gray-300 mb-2">Acesso Restrito</h3>
                       <p>Esta empresa é uma <strong>Filial</strong> vinculada. A consolidação geral e geração da Guia DAS unificada devem ser realizadas acessando o painel da <strong>Matriz</strong>.</p>
                   </div>
                )}
            </Card>
        </div>
    );
  };

  const renderClassificacao = () => {
      const notes = importedData?.parsedNotes || [];
      if (notes.length === 0) {
          return (
              <div className="p-8 text-center text-gray-500">
                   <AlertTriangle size={48} className="mx-auto text-orange-500 mb-4 opacity-50" />
                   <h3 className="text-xl font-bold text-gray-700 dark:text-gray-300 mb-2">Nenhuma nota importada para esta competência.</h3>
               </div>
          );
      }
      
      const totalBase = notes.reduce((sum, n) => sum + ((n.incluirBaseDAS !== false) ? n.vNF - (n.deducaoST || 0) - (n.deducaoMono || 0) : 0), 0);
      
      const setClassification = (id: string, field: keyof ParsedNFe, value: any) => {
          if (!importedData) return;
          const updated = [...importedData.parsedNotes!];
          const idx = updated.findIndex(n => n.id === id);
          if(idx !== -1){
              updated[idx] = { ...updated[idx], [field]: value };
              setImportedData({...importedData, parsedNotes: updated});
          }
      };

      return (
          <div className="space-y-6 animate-fadeIn">
              <Card title={`Classificação Simples Nacional — ${competencia}`} action={<ExportActions title={`Classificacao_SN_${competencia.replace('/', '_')}`} />}>
                 <div className="mb-4 flex gap-4 p-4 bg-slate-50 dark:bg-slate-900 rounded border border-gray-200 dark:border-slate-700">
                     <div className="flex-1">
                         <h4 className="text-sm font-bold text-gray-600 dark:text-gray-400">Total Receita Importada</h4>
                         <p className="text-xl font-bold font-mono">{formatCurrency(notes.reduce((sum, n) => sum + n.vNF, 0))}</p>
                     </div>
                     <div className="flex-1">
                         <h4 className="text-sm font-bold text-red-500">(-) Deduções (ST / Monofásico)</h4>
                         <p className="text-xl font-bold font-mono">{formatCurrency(notes.reduce((sum, n) => sum + ((n.deducaoST || 0) + (n.deducaoMono || 0)), 0))}</p>
                     </div>
                     <div className="flex-1">
                         <h4 className="text-sm font-bold text-gold">Base de Cálculo DAS Mês</h4>
                         <p className="text-2xl font-bold font-mono text-gold">{formatCurrency(totalBase)}</p>
                     </div>
                 </div>

                 <div className="overflow-x-auto rounded border border-gray-200 dark:border-slate-700">
                     <table className="w-full text-xs text-left whitespace-nowrap">
                         <thead className="bg-slate-100 dark:bg-slate-900 text-gray-700 dark:text-gray-300 sticky top-0 border-b border-gray-300 dark:border-slate-600">
                             <tr>
                                 <th className="px-2 py-2">Incluir</th>
                                 <th className="px-2 py-2">CFOP</th>
                                 <th className="px-2 py-2 text-right">vNF</th>
                                 <th className="px-2 py-2">Tipo de Operação</th>
                                 <th className="px-2 py-2">Anexo</th>
                                 <th className="px-2 py-2 text-right">Ded. ST</th>
                                 <th className="px-2 py-2 text-right">Ded. Mono</th>
                                 <th className="px-2 py-2 text-right text-gold">Base DAS</th>
                             </tr>
                         </thead>
                         <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                             {notes.map((n) => {
                                 let b = n.vNF - (n.deducaoST || 0) - (n.deducaoMono || 0);
                                 if (n.incluirBaseDAS === false) b = 0;
                                 return (
                                 <tr key={n.id} className={`hover:bg-slate-50 dark:hover:bg-slate-800/50 ${n.incluirBaseDAS === false ? 'opacity-50' : ''}`}>
                                     <td className="px-2 py-1.5"><input type="checkbox" checked={n.incluirBaseDAS !== false} onChange={e => setClassification(n.id, 'incluirBaseDAS', e.target.checked)} /></td>
                                     <td className="px-2 py-1.5 font-bold">{n.cfop}</td>
                                     <td className="px-2 py-1.5 text-right font-mono">{formatCurrency(n.vNF)}</td>
                                     <td className="px-2 py-1.5">
                                         <select className="border rounded px-1 py-0.5 bg-white dark:bg-slate-900" value={n.tipoOperacao || 'revenda'} onChange={e => setClassification(n.id, 'tipoOperacao', e.target.value)}>
                                             <option value="revenda">Revenda (Anexo I)</option>
                                             <option value="producao_propria">Produção (Anexo II)</option>
                                             <option value="servico">Serviço (Anexo III/IV/V)</option>
                                             <option value="st_monofasico">ST / Monofásico</option>
                                             <option value="exportacao">Exportação</option>
                                             <option value="outros">Outros</option>
                                         </select>
                                     </td>
                                     <td className="px-2 py-1.5">
                                        <select className="border rounded px-1 py-0.5 bg-white dark:bg-slate-900" value={n.anexoSugerido || ''} onChange={e => setClassification(n.id, 'anexoSugerido', e.target.value)}>
                                            <option value="I">Anexo I</option>
                                            <option value="II">Anexo II</option>
                                            <option value="III">Anexo III</option>
                                            <option value="IV">Anexo IV</option>
                                            <option value="V">Anexo V</option>
                                        </select>
                                     </td>
                                     <td className="px-2 py-1.5 text-right"><input type="number" className="w-20 border rounded px-1 py-0.5 bg-white dark:bg-slate-900 text-right" value={n.deducaoST || 0} onChange={e => setClassification(n.id, 'deducaoST', parseFloat(e.target.value)||0)} /></td>
                                     <td className="px-2 py-1.5 text-right"><input type="number" className="w-20 border rounded px-1 py-0.5 bg-white dark:bg-slate-900 text-right" value={n.deducaoMono || 0} onChange={e => setClassification(n.id, 'deducaoMono', parseFloat(e.target.value)||0)} /></td>
                                     <td className="px-2 py-1.5 text-right font-mono font-bold text-gold">{formatCurrency(b)}</td>
                                 </tr>
                             )})}
                         </tbody>
                     </table>
                 </div>
              </Card>
          </div>
      );
  };
  
  const renderDemonstrativos = () => {
    // Mock Aggregated Data (In real app, query backend)
    const mockTaxes = [
        { code: '001', name: 'ICMS Normal', value: icmsNormal.debitoSaidas * 0.18, dueDate: '20/Current' },
        { code: '115', name: 'ICMS DIFAL', value: difal.valorDifal, dueDate: '15/Current' },
        { code: '013', name: 'ICMS Antecipação', value: ap.valorAp, dueDate: '15/Current' },
        { code: '0608', name: 'PIS Cumulativo', value: piscofins.valorPis, dueDate: '25/Current' },
        { code: '2172', name: 'COFINS Cumulativo', value: piscofins.valorCofins, dueDate: '25/Current' },
        { code: REVENUE_CODES.FEDERAL.find(c => c.code === '2089')?.code || '2089', name: 'IRPJ Trimestral', value: irpj.valorIrTotal, dueDate: '30/Quarter' },
        { code: REVENUE_CODES.FEDERAL.find(c => c.code === '2372')?.code || '2372', name: 'CSLL Trimestral', value: irpj.valorCsllTotal, dueDate: '30/Quarter' },
    ].filter(t => t.value > 0);

    const totalTaxes = mockTaxes.reduce((acc, curr) => acc + curr.value, 0);

    return (
        <div className="space-y-6 animate-fadeIn">
            <Card title="Demonstrativos Fiscais Consolidados">
                {/* ... existing filters ... */}
                <div className="flex flex-wrap items-end gap-4 mb-6 border-b border-gray-200 dark:border-slate-700 pb-6">
                    <div className="flex-1 min-w-[200px]">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Período Inicial</label>
                        <input type="date" value={demoStartDate} onChange={e => setDemoStartDate(e.target.value)} className="w-full px-3 py-2 rounded-md border bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600" />
                    </div>
                    <div className="flex-1 min-w-[200px]">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Período Final</label>
                        <input type="date" value={demoEndDate} onChange={e => setDemoEndDate(e.target.value)} className="w-full px-3 py-2 rounded-md border bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600" />
                    </div>
                    <div className="flex gap-2">
                        <button onClick={() => handleExport('DEMONSTRATIVO_CONSOLIDADO', 'PDF')} className="bg-slate-900 text-gold px-4 py-2 rounded font-bold flex items-center gap-2"><FileText size={18} /> PDF</button>
                        <button onClick={() => handleExport('DEMONSTRATIVO_CONSOLIDADO', 'EXCEL')} className="bg-green-700 text-white px-4 py-2 rounded font-bold flex items-center gap-2"><FileSpreadsheet size={18} /> Excel</button>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-100 dark:bg-slate-900 text-gray-700 dark:text-gray-300 uppercase font-bold">
                            <tr>
                                <th className="px-4 py-3">Código Receita</th>
                                <th className="px-4 py-3">Imposto / Contribuição</th>
                                <th className="px-4 py-3">Vencimento</th>
                                <th className="px-4 py-3 text-right">Valor Principal</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                            {mockTaxes.map((tax, idx) => (
                                <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                                    <td className="px-4 py-3 font-mono">{tax.code}</td>
                                    <td className="px-4 py-3">{tax.name}</td>
                                    <td className="px-4 py-3 text-gray-500">{tax.dueDate}</td>
                                    <td className="px-4 py-3 text-right font-bold">{formatCurrency(tax.value)}</td>
                                </tr>
                            ))}
                            <tr className="bg-slate-50 dark:bg-slate-900 font-bold border-t-2 border-gray-300 dark:border-slate-600">
                                <td colSpan={3} className="px-4 py-3 text-right uppercase">Total de Tributos no Período</td>
                                <td className="px-4 py-3 text-right text-lg text-red-600 dark:text-red-400">{formatCurrency(totalTaxes)}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </Card>
        </div>
    );
  };

  const [isDragging, setIsDragging] = useState(false);
  const [importStatus, setImportStatus] = useState<'IDLE' | 'UPLOADING' | 'PROCESSING' | 'SUCCESS'>('IDLE');
  const [importProgress, setImportProgress] = useState(0);
  const [importedData, setImportedData] = useState<{ totalXmls: number, duplicates: number, errors: number, errorDetails?: Record<string, number>, receitaTotal: number, competencia?: string, cfopTotals?: Record<string, { descricao: string, qtd: number, vTotal: number, vST: number, vMonofasico: number, anexo: string }>, parsedNotes?: ParsedNFe[] } | null>(null);
  const [isIgnoreCancelledChecked, setIsIgnoreCancelledChecked] = useState(true);
  const [isUpdateDuplicatesChecked, setIsUpdateDuplicatesChecked] = useState(false);

  const cleanCNPJ = (cnpj?: string) => (cnpj || '').replace(/\D/g, '');

  const parseXmlString = (xmlText: string, companyCnpjClean: string) => {
      try {
          const parser = new DOMParser();
          const xmlDoc = parser.parseFromString(xmlText, "text/xml");
          
          if (xmlDoc.getElementsByTagName("parsererror").length > 0) return { error: 'XML mal formado / não é NF-e ou NFC-e', isSaida: false };

          const nfeNode = xmlDoc.getElementsByTagName("NFe")[0] || xmlDoc.documentElement;
          if (!nfeNode || (nfeNode.nodeName !== 'NFe' && nfeNode.nodeName !== 'nfeProc')) return { error: 'XML mal formado / não é NF-e ou NFC-e', isSaida: false };

          const infNFe = xmlDoc.getElementsByTagName("infNFe")[0];
          if (!infNFe) return { error: 'XML mal formado / não é NF-e ou NFC-e', isSaida: false };

          const ide = infNFe.getElementsByTagName("ide")[0];
          if (!ide) return { error: 'XML mal formado / não é NF-e ou NFC-e', isSaida: false };

          const mod = ide.getElementsByTagName("mod")[0]?.textContent || '';
          if (mod !== '55' && mod !== '65') {
              return { error: `Modelo não suportado (esperado: 55 ou 65, encontrado: ${mod})`, isSaida: false };
          }

          const emitCnpj = infNFe.getElementsByTagName("emit")[0]?.getElementsByTagName("CNPJ")[0]?.textContent || '';
          const tpNF = ide.getElementsByTagName("tpNF")[0]?.textContent || '';

          const cfops = Array.from(infNFe.getElementsByTagName("CFOP")).map(el => el.textContent || '');
          const isDevolucaoValida = cfops.some(c => c.startsWith('12') || c.startsWith('22') || c.startsWith('32'));

          if (tpNF === '0' && !isDevolucaoValida) {
              return { error: 'Nota de entrada (tpNF=0) — não entra na apuração de saídas', isSaida: false };
          }

          let isSaida = false;
          if (emitCnpj === companyCnpjClean || (tpNF === '0' && isDevolucaoValida)) {
              isSaida = true; // Treating valid devolution as "saida" logic for processing
          } else {
               return { error: 'Emitente não corresponde à empresa selecionada', isSaida: false };
          }

          let cStat = xmlDoc.getElementsByTagName("cStat")[0]?.textContent || '';
          const infProt = xmlDoc.getElementsByTagName("infProt")[0];
          
          if (infProt) {
              const protStat = infProt.getElementsByTagName("cStat")[0]?.textContent;
              if (protStat) cStat = protStat;
          }

          if (!infProt && !cStat) {
              return { error: 'Sem protocolo de autorização', isSaida, isCancelled: false };
          }

          const isCancelledStatus = ['101', '151', '135'].includes(cStat);
          
          let isCancelledByEvent = false;
          const procEventos = xmlDoc.getElementsByTagName("procEventoNFe");
          for (let i = 0; i < procEventos.length; i++) {
              const tpEvento = procEventos[i].getElementsByTagName("tpEvento")[0]?.textContent;
              if (tpEvento === '110111') {
                  isCancelledByEvent = true;
                  break;
              }
          }
          
          const isCancelled = isCancelledStatus || isCancelledByEvent;
          
          if (cStat !== '100' && !isCancelled) {
              if (['110', '302'].includes(cStat)) {
                  // Denegada
                  return { error: 'Nota denegada', isSaida, isCancelled: true };
              }
              if (!infProt) return { error: 'Sem protocolo de autorização', isSaida, isCancelled: false };
          }

          let chave = infProt?.getElementsByTagName("chNFe")[0]?.textContent;
          if (!chave) {
              const idAttr = infNFe.getAttribute("Id");
              if (idAttr && idAttr.startsWith("NFe")) chave = idAttr.substring(3);
          }
          if (!chave) return { error: 'Sem chNFe', isSaida, isCancelled };
          
          let vNF = 0;
          const icmsTot = infNFe.getElementsByTagName("total")[0]?.getElementsByTagName("ICMSTot")[0];
          if (icmsTot) {
              const vNFNode = icmsTot.getElementsByTagName("vNF")[0];
              if (vNFNode?.textContent) vNF = parseFloat(vNFNode.textContent.trim());
          }
          
          let vBC = 0, vICMS = 0, vBCST = 0, vFCP = 0, vFCPST = 0, vProdTot = 0, vFrete = 0;
          let vSeg = 0, vDesc = 0, vII = 0, vIPI = 0, vIPIDev = 0, vPIS = 0, vCOFINS = 0;
          let vOutro = 0, vTotTrib = 0;
          
          if (icmsTot) {
              const safeParse = (tag: string) => parseFloat(icmsTot.getElementsByTagName(tag)[0]?.textContent || '0');
              vBC = safeParse("vBC");
              vICMS = safeParse("vICMS");
              vBCST = safeParse("vBCST");
              vFCP = safeParse("vFCP") || safeParse("vFCPUFDest"); // approximate
              vFCPST = safeParse("vFCPST");
              vProdTot = safeParse("vProd");
              vFrete = safeParse("vFrete");
              vSeg = safeParse("vSeg");
              vDesc = safeParse("vDesc");
              vII = safeParse("vII");
              vIPI = safeParse("vIPI");
              vIPIDev = safeParse("vIPIDevol");
              vPIS = safeParse("vPIS");
              vCOFINS = safeParse("vCOFINS");
              vOutro = safeParse("vOutro");
              vTotTrib = safeParse("vTotTrib");
          }

          let dataEmissao = '';
          const dhEmi = infNFe.getElementsByTagName("dhEmi")[0]?.textContent;
          const dEmi = infNFe.getElementsByTagName("dEmi")[0]?.textContent;
          if (dhEmi) {
              const date = new Date(dhEmi);
              dataEmissao = `${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
          } else if (dEmi) {
              const date = new Date(dEmi);
              dataEmissao = `${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
          }
          
          const detNodes = infNFe.getElementsByTagName("det");
          let totalVProd = 0;
          const items: { cfop: string, vProd: number, vST: number, vMonofasico: number }[] = [];
          
          for (let i = 0; i < detNodes.length; i++) {
              const det = detNodes[i];
              const prod = det.getElementsByTagName("prod")[0];
              if (prod) {
                  const cfop = prod.getElementsByTagName("CFOP")[0]?.textContent || '';
                  const vProdStr = prod.getElementsByTagName("vProd")[0]?.textContent || '0';
                  const vProd = parseFloat(vProdStr);
                  
                  let vST = 0;
                  const vSTNode = det.getElementsByTagName("vST")[0] || det.getElementsByTagName("vICMSST")[0];
                  if (vSTNode) {
                      vST = parseFloat(vSTNode.textContent || '0');
                  }
                  
                  let vMonofasico = 0;
                  const pisCstNode = det.getElementsByTagName("PIS")[0]?.getElementsByTagName("CST")[0];
                  const cofinsCstNode = det.getElementsByTagName("COFINS")[0]?.getElementsByTagName("CST")[0];
                  const pisCst = pisCstNode?.textContent;
                  const cofinsCst = cofinsCstNode?.textContent;
                  
                  // CST 04 is "Operação Tributável Monofásica"
                  if (pisCst === '04' || cofinsCst === '04') {
                     // Assume we sum vProd as monofásico basis if it's monofásico. Or at least part of vNF.
                     vMonofasico = vProd; 
                  }
                  
                  items.push({ cfop, vProd, vST, vMonofasico });
                  totalVProd += vProd;
              }
          }

          let cfopBreakdown: Record<string, { vNF: number, vST: number, vMonofasico: number }> = {};
          
          if (items.length > 0) {
              const uniqueCfops = new Set(items.map(i => i.cfop));
              if (uniqueCfops.size === 1) {
                  const cfop = items[0].cfop;
                  let vST = 0;
                  if (icmsTot) {
                      const vSTTotNode = icmsTot.getElementsByTagName("vST")[0];
                      if (vSTTotNode && vSTTotNode.textContent) vST = parseFloat(vSTTotNode.textContent);
                  }
                  if (vST === 0) vST = items.reduce((sum, item) => sum + item.vST, 0);
                  
                  let vMonofasico = items.reduce((sum, item) => sum + item.vMonofasico, 0);
                  if (vMonofasico > 0) {
                      // Pro-rate to vNF
                      vMonofasico = (vMonofasico / totalVProd) * vNF;
                  }
                  
                  cfopBreakdown[cfop] = { vNF, vST, vMonofasico };
              } else {
                  items.forEach(item => {
                      if (!cfopBreakdown[item.cfop]) {
                          cfopBreakdown[item.cfop] = { vNF: 0, vST: 0, vMonofasico: 0 };
                      }
                      const fraction = totalVProd > 0 ? (item.vProd / totalVProd) : (1 / items.length);
                      cfopBreakdown[item.cfop].vNF += fraction * vNF;
                      cfopBreakdown[item.cfop].vST += item.vST; 
                      if (item.vMonofasico > 0) {
                          cfopBreakdown[item.cfop].vMonofasico += fraction * vNF;
                      }
                  });
              }
          }
          
          let predominantCSOSN = '';
          if (items.length > 0) {
              const csosnsItems = detNodes[0]?.getElementsByTagName("CSOSN");
              const cstItems = detNodes[0]?.getElementsByTagName("CST");
              if (csosnsItems && csosnsItems.length > 0) predominantCSOSN = csosnsItems[0].textContent || '';
              else if (cstItems && cstItems.length > 0) predominantCSOSN = cstItems[0].textContent || '';
          }
          
          let emitNome = infNFe.getElementsByTagName("emit")[0]?.getElementsByTagName("xNome")[0]?.textContent || '';
          let destCnpj = infNFe.getElementsByTagName("dest")[0]?.getElementsByTagName("CNPJ")[0]?.textContent || infNFe.getElementsByTagName("dest")[0]?.getElementsByTagName("CPF")[0]?.textContent || '';
          let destNome = infNFe.getElementsByTagName("dest")[0]?.getElementsByTagName("xNome")[0]?.textContent || '';
          
          const fullNote: ParsedNFe = {
              id: Math.random().toString(36).substr(2, 9),
              chave, dataEmissao, mod,
              cfop: items[0]?.cfop || '',
              emitente: emitNome,
              destinatario: `${destCnpj} - ${destNome}`,
              vNF, vProd: vProdTot, vFrete, vSeg, vDesc, vOutro, vII, vIPI, vIPIDev, vPIS, vCOFINS, vICMS, vBC, vBCST,
              vST: Object.values(cfopBreakdown).reduce((sum, v) => sum + v.vST, 0), vFCP, vFCPST, vTotTrib,
              csosn: predominantCSOSN, cStat, status: (isCancelled ? 'Cancelada' : (cStat === '100' ? 'Autorizada' : 'Denegada/Outro')),
              isSaida, isDevolucao: isDevolucaoValida, isCancelled, xmlText
          };

          return { chave, vNF, isSaida, isCancelled, cStat, xmlText, dataEmissao, isDevolucao: isDevolucaoValida, cfopBreakdown, fullNote };

      } catch (err: any) {
          return { error: 'XML mal formado / não é NF-e ou NFC-e', isSaida: false };
      }
  };

  const processXmlFiles = async (files: FileList | File[]) => {
      setImportStatus('PROCESSING');
      setImportProgress(10);
      setImportedData(null); // Clear previous! Crucial for the bug fix
      
      const companyCnpjClean = cleanCNPJ(company.cnpj);
      let xmlStrings: string[] = [];
      
      const fileArray = Array.from(files);
      
      for (let i = 0; i < fileArray.length; i++) {
         const file = fileArray[i];
         if (file.name.toLowerCase().endsWith('.xml')) {
            const text = await file.text();
            xmlStrings.push(text);
         } else if (file.name.toLowerCase().endsWith('.zip')) {
            try {
               const zip = await JSZip.loadAsync(file);
               const entries = Object.keys(zip.files).filter(name => name.toLowerCase().endsWith('.xml'));
               for (const name of entries) {
                  const text = await zip.files[name].async("string");
                  xmlStrings.push(text);
               }
            } catch (err) {
               console.error("ZIP Error", err);
            }
         }
         setImportProgress(10 + Math.floor((i / fileArray.length) * 40));
      }
      
      setImportProgress(50);
      
      let totalXmls = 0;
      let duplicates = 0;
      let errors = 0;
      let errorDetails: Record<string, number> = {};
      let receitaTotal = 0;
      let loteCompetencia = 'N/A';
      
      let cfopTotals: Record<string, { descricao: string, qtd: number, vTotal: number, vST: number, vMonofasico: number, anexo: string }> = {};
      let parsedNotes: ParsedNFe[] = [];
      
      const processedKeysStr = localStorage.getItem(`xml_imported_keys_${company.id}`) || '[]';
      let processedKeys: string[] = [];
      try { processedKeys = JSON.parse(processedKeysStr); } catch(e) {}
      
      const newKeys: string[] = [];

      for (let i = 0; i < xmlStrings.length; i++) {
          const result = parseXmlString(xmlStrings[i], companyCnpjClean);
          
          if (result.error) {
             errors++;
             errorDetails[result.error] = (errorDetails[result.error] || 0) + 1;
          } else {
             const key = result.chave!;
             const isDuplicate = processedKeys.includes(key);
             
             if (isDuplicate && !isUpdateDuplicatesChecked) {
                 duplicates++;
             } else {
                 totalXmls++;
                 if (!isDuplicate && !newKeys.includes(key)) {
                    newKeys.push(key);
                 }
                 
                 if (result.fullNote) {
                     parsedNotes.push(result.fullNote);
                 }
                 
                 if (result.isSaida) {
                     if (!(result.isCancelled && isIgnoreCancelledChecked)) {
                         let multiplier = result.isDevolucao ? -1 : 1;
                         receitaTotal += (result.vNF || 0) * multiplier;
                         
                         if (loteCompetencia === 'N/A' && result.dataEmissao) {
                             loteCompetencia = result.dataEmissao;
                         }
                         
                         if (result.cfopBreakdown) {
                             for (const [cfop, vals] of Object.entries(result.cfopBreakdown)) {
                                 const c = result.isDevolucao && !cfop.startsWith('12') && !cfop.startsWith('22') && !cfop.startsWith('32') && !cfop.startsWith('52') && !cfop.startsWith('62') && !cfop.startsWith('72') ? `DEV-${cfop}` : cfop; // Or handle actual devoluções returning right CFOPs (62xx, etc.)
                                 if (!cfopTotals[c]) {
                                     let desc = 'Operação geral';
                                     let anexo = '';
                                     if (c.startsWith('5101') || c.startsWith('6101')) desc = 'Venda de produção própria';
                                     else if (c.startsWith('5102') || c.startsWith('6102')) desc = 'Venda de merc. adquirida (Revenda)';
                                     else if (c.startsWith('5405') || c.startsWith('6404')) desc = 'Venda ST / Monofásico';
                                     else if (c.startsWith('62') || c.startsWith('12') || c.startsWith('22')) desc = 'Devolução / Retorno';
                                     
                                     if (c.startsWith('5102') || c.startsWith('6102')) anexo = 'Anexo I';
                                     else if (c.startsWith('5101') || c.startsWith('6101')) anexo = 'Anexo II';
                                     else if (c.startsWith('5405')) anexo = 'Anexo I (c/ dedução)';
                                     
                                     cfopTotals[c] = { descricao: desc, qtd: 0, vTotal: 0, vST: 0, vMonofasico: 0, anexo };
                                 }
                                 
                                 cfopTotals[c].qtd += 1;
                                 cfopTotals[c].vTotal += vals.vNF * multiplier;
                                 cfopTotals[c].vST += vals.vST * multiplier;
                                 cfopTotals[c].vMonofasico += vals.vMonofasico * multiplier;
                             }
                         }
                     }
                 }
             }
          }
          
          if (i % 50 === 0) {
              setImportProgress(50 + Math.floor((i / xmlStrings.length) * 50));
              await new Promise(r => setTimeout(r, 0));
          }
      }
      
      if (newKeys.length > 0) {
          localStorage.setItem(`xml_imported_keys_${company.id}`, JSON.stringify([...processedKeys, ...newKeys]));
      }

      setImportProgress(100);
      setImportStatus('SUCCESS');
      
      const payload = {
          totalXmls,
          duplicates,
          errors,
          errorDetails,
          receitaTotal,
          competencia: loteCompetencia,
          cfopTotals,
          parsedNotes
      };
      
      setImportedData(payload);
      
      const { parsedNotes: _, ...storagePayload } = payload;
      localStorage.setItem(`FISCAL_TOTALS_${company.id}`, JSON.stringify(storagePayload));
      
      if (receitaTotal > 0 || totalXmls > 0) {
          setDas(prevDas => ({
             ...prevDas, 
             revMensal: receitaTotal, 
             valorGuia: receitaTotal * (prevDas.aliqEfetiva / 100),
          }));
      }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement> | React.DragEvent) => {
    if ('preventDefault' in e) e.preventDefault();
    setIsDragging(false);
    
    let files: FileList | File[] = [];
    if ('dataTransfer' in e && (e as React.DragEvent).dataTransfer?.files) {
        files = (e as React.DragEvent).dataTransfer.files;
    } else if ('target' in e && (e.target as HTMLInputElement).files) {
        files = (e.target as HTMLInputElement).files!;
    }
    
    if (files.length > 0) {
        processXmlFiles(files);
    }
  };

  const renderImportacaoXML = () => {
    return (
      <div className="space-y-6 animate-fadeIn">
         <div className="bg-slate-900 p-6 rounded-lg text-white shadow-xl relative overflow-hidden group">
            <div className="absolute right-0 top-0 opacity-10 transform translate-x-1/4 -translate-y-1/4 group-hover:rotate-12 transition-transform duration-700">
               <FileArchive size={200} />
            </div>
            <div className="relative z-10">
               <h3 className="text-xl font-bold flex items-center gap-2"><UploadCloud className="text-gold" /> Importação de XML (NF-e)</h3>
               <p className="text-gray-400 text-sm max-w-2xl mt-1">Carregue arquivos XML avulsos ou compactados (ZIP) de notas fiscais de saída. O sistema extrairá a receita bruta total para alimentar automaticamente a apuração do Simples Nacional.</p>
            </div>
         </div>

         <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
                <Card title="Upload de Arquivos" action={<span className="text-xs text-gray-400">Limite: 100MB</span>}>
                    <div 
                        className={`mt-4 border-2 border-dashed rounded-lg p-12 flex flex-col items-center justify-center transition-colors cursor-pointer ${isDragging ? 'border-gold bg-gold/5' : 'border-gray-300 dark:border-slate-700 hover:border-gold/50 hover:bg-slate-50 dark:hover:bg-slate-900/50'}`}
                        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={handleFileUpload}
                        onClick={() => document.getElementById('xml-upload')?.click()}
                    >
                        <input type="file" id="xml-upload" className="hidden" multiple accept=".xml,.zip" onChange={handleFileUpload} />
                        
                        {importStatus === 'IDLE' && (
                            <>
                                <UploadCloud size={64} className="text-gray-400 mb-4" />
                                <h4 className="font-bold text-gray-700 dark:text-gray-200 text-lg mb-2">Arraste seus XMLs ou ZIP aqui</h4>
                                <p className="text-gray-500 text-sm text-center">Formato suportado: XML de NF-e e NFC-e, ou arquivos ZIP.<br/>O sistema ignora automaticamente notas canceladas ou denegadas.</p>
                                <button className="mt-6 bg-slate-900 text-white px-6 py-2 rounded-md font-medium hover:bg-slate-800 focus:ring-2 focus:ring-gold focus:outline-none transition-all">
                                    Selecionar Arquivos
                                </button>
                            </>
                        )}

                        {(importStatus === 'UPLOADING' || importStatus === 'PROCESSING') && (
                            <div className="w-full max-w-md flex flex-col items-center">
                                <RefreshCw size={48} className="text-gold animate-spin mb-4" />
                                <h4 className="font-bold text-gold text-lg mb-2">{importStatus === 'UPLOADING' ? 'Enviando arquivos...' : 'Processando lotes...'}</h4>
                                <div className="w-full bg-gray-200 dark:bg-slate-800 rounded-full h-4 mt-2 mb-1 overflow-hidden">
                                     <div className="bg-gold h-4 rounded-full transition-all duration-300 ease-out flex items-center justify-center text-[10px] font-bold text-slate-900" style={{ width: `${importProgress}%` }}>
                                         {importProgress}%
                                     </div>
                                </div>
                                <p className="text-gray-500 text-sm">{importProgress < 50 ? 'Fazendo upload seguro para a nuvem.' : 'Extraindo valores e consolidando...'}</p>
                            </div>
                        )}

                        {importStatus === 'SUCCESS' && importedData && (
                            <div className="w-full flex flex-col items-center animation-bounce-in">
                                <CheckCircle2 size={64} className="text-green-500 mb-4" />
                                <h4 className="font-bold text-green-600 dark:text-green-400 text-lg mb-2">Importação Concluída com Sucesso!</h4>
                                <p className="text-gray-500 text-sm text-center">Os dados foram extraídos e a receita bruta calculada. O valor já está disponível na calculadora Guia DAS.</p>
                                <button onClick={(e) => { e.stopPropagation(); setImportStatus('IDLE'); setImportProgress(0); setImportedData(null); }} className="mt-4 text-gold hover:underline text-sm">Realizar nova importação</button>
                            </div>
                        )}
                    </div>

                    <div className="mt-4 flex flex-col sm:flex-row gap-4 px-4 py-3 bg-blue-50 dark:bg-slate-900/50 rounded-md border border-blue-100 dark:border-slate-800">
                        <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-gray-300 cursor-pointer">
                            <input type="checkbox" checked={isIgnoreCancelledChecked} onChange={(e) => setIsIgnoreCancelledChecked(e.target.checked)} className="rounded text-gold focus:ring-gold bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600" />
                            Ignorar notas canceladas/denegadas
                        </label>
                        <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-gray-300 cursor-pointer">
                            <input type="checkbox" checked={isUpdateDuplicatesChecked} onChange={(e) => setIsUpdateDuplicatesChecked(e.target.checked)} className="rounded text-gold focus:ring-gold bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600" />
                            Atualizar notas já importadas (se houver divergência)
                        </label>
                    </div>
                </Card>
            </div>

            <div className="space-y-6">
                <Card title="Resumo do Lote" icon={<TableProperties size={18} className="text-gold" />}>
                     {importStatus === 'SUCCESS' && importedData ? (
                         <div className="space-y-4">
                             <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                                 <p className="text-xs font-bold text-green-800 dark:text-green-400 uppercase tracking-wider mb-1">Receita Bruta Importada</p>
                                 <p className="text-2xl font-black text-green-700 dark:text-green-500">R$ {importedData.receitaTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                             </div>
                             
                             <div className="grid grid-cols-2 gap-2 mt-4 text-sm">
                                 <div className="flex flex-col p-2 bg-gray-50 dark:bg-slate-900 rounded border border-gray-100 dark:border-slate-800">
                                     <span className="text-gray-500 mb-1 flex items-center gap-1"><CheckCircle2 size={14} className="text-green-500" /> Sucesso</span>
                                     <span className="font-bold text-lg">{importedData.totalXmls} XMLs</span>
                                 </div>
                                 <div className="flex flex-col p-2 bg-gray-50 dark:bg-slate-900 rounded border border-gray-100 dark:border-slate-800">
                                     <span className="text-gray-500 mb-1 flex items-center gap-1"><AlertTriangle size={14} className="text-red-500" /> Erros</span>
                                     <span className="font-bold text-lg">{importedData.errors} XMLs</span>
                                 </div>
                                 <div className="flex flex-col p-2 bg-gray-50 dark:bg-slate-900 rounded border border-gray-100 dark:border-slate-800">
                                     <span className="text-gray-500 mb-1 flex items-center gap-1"><RefreshCw size={14} className="text-blue-500" /> Duplicados</span>
                                     <span className="font-bold text-lg">{importedData.duplicates} XMLs</span>
                                 </div>
                                 <div className="flex flex-col p-2 bg-gray-50 dark:bg-slate-900 rounded border border-gray-100 dark:border-slate-800">
                                     <span className="text-gray-500 mb-1 flex items-center gap-1"><TableProperties size={14} className="text-gold" /> Competência</span>
                                     <span className="font-bold text-lg">{importedData.competencia || 'N/A'}</span>
                                 </div>
                             </div>

                             {importedData.errors > 0 && importedData.errorDetails && Object.keys(importedData.errorDetails).length > 0 && (
                                 <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-800/30 rounded-lg">
                                     <h5 className="text-xs font-bold text-red-700 dark:text-red-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                                         <AlertTriangle size={12} /> Detalhe dos Erros / Rejeições
                                     </h5>
                                     <ul className="text-xs space-y-1 text-red-600 dark:text-red-300">
                                         {Object.entries(importedData.errorDetails).map(([msg, count]) => (
                                             <li key={msg} className="flex justify-between items-center bg-white dark:bg-slate-900 px-2 py-1.5 rounded">
                                                 <span className="truncate pr-2" title={msg}>{msg}</span>
                                                 <span className="font-bold bg-red-100 dark:bg-red-800 text-red-800 dark:text-red-200 px-1.5 py-0.5 rounded text-[10px]">{count}x</span>
                                             </li>
                                         ))}
                                     </ul>
                                 </div>
                             )}

                             {importedData.cfopTotals && Object.keys(importedData.cfopTotals).length > 0 && (
                                 <div className="mt-6 pt-4 border-t border-gray-200 dark:border-slate-800">
                                     <h4 className="font-bold text-gray-700 dark:text-gray-200 mb-3 flex items-center gap-2">
                                         <Calculator size={18} className="text-gold" /> Totalização por CFOP
                                     </h4>
                                     <div className="overflow-x-auto rounded border border-gray-200 dark:border-slate-700">
                                         <table className="w-full text-sm text-left">
                                             <thead className="bg-slate-100 dark:bg-slate-900 text-gray-700 dark:text-gray-300">
                                                 <tr>
                                                     <th className="px-3 py-2">CFOP</th>
                                                     <th className="px-3 py-2">Descrição</th>
                                                     <th className="px-3 py-2 text-right">Qtd</th>
                                                     <th className="px-3 py-2 text-right">Valor Total</th>
                                                     <th className="px-3 py-2 text-right">ICMS ST</th>
                                                     <th className="px-3 py-2 text-right">Monofásico</th>
                                                     <th className="px-3 py-2">Anexo SN</th>
                                                 </tr>
                                             </thead>
                                             <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                                                 {Object.entries(importedData.cfopTotals as Record<string, { descricao: string, qtd: number, vTotal: number, vST: number, vMonofasico: number, anexo: string }>).sort((a, b) => a[0].localeCompare(b[0])).map(([cfop, data]) => (
                                                     <tr key={cfop} className="hover:bg-slate-50 dark:hover:bg-slate-900/50">
                                                         <td className="px-3 py-2 font-mono text-gold font-bold">{cfop}</td>
                                                         <td className="px-3 py-2 text-xs text-gray-600 dark:text-gray-400">{data.descricao}</td>
                                                         <td className="px-3 py-2 text-right">{data.qtd}</td>
                                                         <td className="px-3 py-2 text-right">{formatCurrency(data.vTotal)}</td>
                                                         <td className="px-3 py-2 text-right text-red-500">{formatCurrency(data.vST)}</td>
                                                         <td className="px-3 py-2 text-right text-orange-500">{formatCurrency(data.vMonofasico)}</td>
                                                         <td className="px-3 py-2 text-xs"><span className="bg-slate-200 dark:bg-slate-800 px-2 py-0.5 rounded">{data.anexo || '—'}</span></td>
                                                     </tr>
                                                 ))}
                                             </tbody>
                                             <tfoot className="bg-slate-50 dark:bg-slate-900/80 font-bold border-t-2 border-slate-300 dark:border-slate-700">
                                                 <tr>
                                                     <td colSpan={3} className="px-3 py-2 text-right uppercase text-xs">Soma de Ajustes:</td>
                                                     <td className="px-3 py-2 text-right">{formatCurrency(importedData.receitaTotal)}</td>
                                                     <td className="px-3 py-2 text-right text-red-500">{formatCurrency(Object.values(importedData.cfopTotals as Record<string, { vST: number }>).reduce((sum, val) => sum + val.vST, 0))}</td>
                                                     <td className="px-3 py-2 text-right text-orange-500">{formatCurrency(Object.values(importedData.cfopTotals as Record<string, { vMonofasico: number }>).reduce((sum, val) => sum + val.vMonofasico, 0))}</td>
                                                     <td></td>
                                                 </tr>
                                                 <tr className="bg-gold/10 text-gold">
                                                     <td colSpan={3} className="px-3 py-2 text-right uppercase text-xs">Base de Cálculo Sugerida:</td>
                                                     <td colSpan={4} className="px-3 py-2 text-left">
                                                         {formatCurrency(importedData.receitaTotal - Object.values(importedData.cfopTotals as Record<string, { vST: number, vMonofasico: number }>).reduce((sum, val) => sum + val.vST + val.vMonofasico, 0))}
                                                     </td>
                                                 </tr>
                                             </tfoot>
                                         </table>
                                     </div>
                                 </div>
                             )}

                             <button 
                               onClick={() => {
                                   const baseSugerida = importedData.receitaTotal - Object.values(importedData.cfopTotals as Record<string, { vST: number, vMonofasico: number }> || {}).reduce((sum, val) => sum + val.vST + val.vMonofasico, 0);
                                   setDas(prev => ({...prev, revMensal: baseSugerida, valorGuia: baseSugerida * (prev.aliqEfetiva / 100)}));
                                   setActiveTab('DAS');
                               }}
                               className="w-full mt-4 bg-transparent border border-gold text-gold px-4 py-2 rounded font-bold hover:bg-gold hover:text-slate-900 transition-colors flex justify-center items-center gap-2"
                             >
                                 Lançar Base Sugerida na Guia DAS <ChevronDown className="-rotate-90" size={16} />
                             </button>
                         </div>
                     ) : (
                         <div className="h-64 flex flex-col items-center justify-center text-gray-400 text-sm text-center px-4">
                             <FileArchive size={48} className="mb-4 opacity-30" />
                             <p>O resumo do lote aparecerá aqui após o processamento dos arquivos XML.</p>
                         </div>
                     )}
                </Card>
            </div>
         </div>
      </div>
    );
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'IMPORTACAO_XML': return renderImportacaoXML();
      case 'ANALISE_SEQUENCIA_NF': return <AnaliseSequenciaNF company={company} />;
      case 'COMPRAS': return renderCompras();
      case 'SAIDAS': return renderSaidas();
      case 'ICMS_ST': return renderIcmsSt();
      case 'LUCRO_REAL': return renderLucroReal();
      case 'DEMONSTRATIVOS': return renderDemonstrativos();
      
      case 'ICMS_NORMAL':
        // SPED CALCULATION
        const totalDebitos = icmsNormal.debitoSaidas + ap.valorAp;
        const totalCreditos = icmsNormal.creditoEntradas + icmsNormal.saldoAnterior;
        const saldoResultante = totalDebitos - totalCreditos;
        const saldoTransportar = saldoResultante < 0 ? Math.abs(saldoResultante) : 0;
        const impostoRecolher = saldoResultante > 0 ? saldoResultante : 0;

        return (
          <div className="space-y-6 animate-fadeIn">
             <Card 
               title="Apuração ICMS Normal (Estilo SPED)" 
               action={<div className="flex items-center"><Scale className="text-gold" /><ExportActions title="Apuracao_ICMS_Normal" /></div>}
             >
                {/* ... existing ICMS Normal content ... */}
                <div className="p-3 mb-6 bg-slate-100 dark:bg-slate-800 rounded text-sm text-gray-600 dark:text-gray-300 border-l-4 border-gold">
                   <span><strong>Regime de Apuração:</strong> Débito e Crédito (Lucro Presumido/Real). Integração automática com Antecipação.</span>
                </div>
                {/* Simplified layout for brevity, logic remains */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                   <div className="bg-red-50 dark:bg-red-900/10 p-6 rounded-lg border border-red-100 dark:border-red-800/30">
                      <h4 className="font-bold text-red-700 dark:text-red-400 mb-4 border-b border-red-200 pb-2">Saídas e Débitos</h4>
                      <div className="space-y-4">
                         <Input label="Débitos por Saídas (R$)" type="number" value={icmsNormal.debitoSaidas} onChange={e => setIcmsNormal({...icmsNormal, debitoSaidas: parseFloat(e.target.value)})} />
                         <div className="flex flex-col gap-1 w-full"><label className="text-sm font-medium text-gray-600 dark:text-gray-400">(+) Outros Débitos (Integração AP)</label><input className="px-3 py-2 rounded-md border text-sm bg-gray-100 dark:bg-slate-900 border-gray-200 text-gray-500 cursor-not-allowed font-bold" value={ap.valorAp.toFixed(2)} readOnly /><span className="text-[10px] text-gray-400">* Valor puxado do módulo ICMS AP</span></div>
                         <div className="flex justify-between items-center pt-2 border-t border-red-200"><span className="font-bold text-red-800 dark:text-red-300">Total Débitos:</span><span className="font-bold text-lg">{formatCurrency(totalDebitos)}</span></div>
                      </div>
                   </div>
                   <div className="bg-blue-50 dark:bg-blue-900/10 p-6 rounded-lg border border-blue-100 dark:border-blue-800/30">
                      <h4 className="font-bold text-blue-700 dark:text-blue-400 mb-4 border-b border-blue-200 pb-2">Entradas e Créditos</h4>
                      <div className="space-y-4">
                         <Input label="Saldo Credor Mês Anterior (R$)" type="number" value={icmsNormal.saldoAnterior} onChange={e => setIcmsNormal({...icmsNormal, saldoAnterior: parseFloat(e.target.value)})} />
                         <Input label="Créditos por Entradas (R$)" type="number" value={icmsNormal.creditoEntradas} onChange={e => setIcmsNormal({...icmsNormal, creditoEntradas: parseFloat(e.target.value)})} />
                         <div className="flex justify-between items-center pt-2 border-t border-blue-200 mt-12"><span className="font-bold text-blue-800 dark:text-blue-300">Total Créditos:</span><span className="font-bold text-lg">{formatCurrency(totalCreditos)}</span></div>
                      </div>
                   </div>
                </div>
                <div className="mt-8 bg-slate-900 text-white p-6 rounded-lg shadow-xl relative overflow-hidden">
                   <div className="absolute top-0 right-0 p-4 opacity-10"><Scale size={100} /></div>
                   <h3 className="text-gold font-bold uppercase tracking-widest text-sm mb-4">Resultado da Apuração Mensal</h3>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10">
                      {saldoTransportar > 0 ? (
                        <div className="bg-green-600/20 border border-green-500/30 p-4 rounded flex flex-col justify-between">
                           <div><span className="block text-green-400 text-xs font-bold uppercase">Saldo Credor a Transportar (Para Mês Seguinte)</span><span className="text-3xl font-bold text-white">{formatCurrency(saldoTransportar)}</span></div>
                           {userRole === UserRole.ADMIN && (<button onClick={() => { handleRegisterEntry('Saldo Credor ICMS a Transportar', saldoTransportar, 'D', '1.1.2.05'); setIcmsNormal(prev => ({...prev, saldoAnterior: saldoTransportar})); }} className="mt-2 w-full flex items-center justify-center gap-2 bg-green-700 hover:bg-green-600 text-white p-2 rounded text-xs font-bold transition-colors"><BookPlus size={14} /> Registrar Crédito e Atualizar Saldo</button>)}
                        </div>
                      ) : (<div className="bg-slate-800 border border-slate-700 p-4 rounded opacity-50"><span className="block text-gray-400 text-xs font-bold uppercase">Saldo Credor a Transportar</span><span className="text-xl font-bold text-gray-500">R$ 0,00</span></div>)}
                      {impostoRecolher > 0 ? (
                        <div className="bg-red-600/20 border border-red-500/30 p-4 rounded flex flex-col justify-between">
                           <div className="flex justify-between items-start"><div><span className="block text-red-400 text-xs font-bold uppercase">ICMS a Recolher</span><div className="flex items-baseline gap-2"><span className="text-3xl font-bold text-white">{formatCurrency(impostoRecolher)}</span><span className="text-[10px] bg-red-900 text-red-200 px-2 py-1 rounded font-mono">CÓD: 001</span></div></div><button onClick={() => handleSave('Apuração ICMS Normal', {impostoRecolher})} className="bg-gold text-slate-900 p-2 rounded-full hover:scale-105 transition-transform" title="Gerar Guia"><FileText size={20} /></button></div>
                           {userRole === UserRole.ADMIN && (<button onClick={() => handleRegisterEntry('ICMS a Recolher - Apuração Mensal', impostoRecolher, 'C', '2.1.3.01')} className="mt-2 w-full flex items-center justify-center gap-2 bg-red-800 hover:bg-red-700 text-white p-2 rounded text-xs font-bold transition-colors"><BookPlus size={14} /> Registrar Obrigação (Passivo)</button>)}
                        </div>
                      ) : (<div className="bg-slate-800 border border-slate-700 p-4 rounded opacity-50"><span className="block text-gray-400 text-xs font-bold uppercase">Imposto a Recolher</span><span className="text-xl font-bold text-gray-500">R$ 0,00</span></div>)}
                   </div>
                </div>
             </Card>
          </div>
        );

      case 'CONSOLIDACAO':
        return renderConsolidacao();

      case 'FATOR_R':
        return (
          <div className="space-y-6 animate-fadeIn">
            <Card title="Cálculo do Fator R (Anexo III vs V)" action={<div className="flex items-center"><Percent className="text-gold" /><ExportActions title="Memoria_Fator_R" /></div>}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="Massa Salarial (12 Meses)" type="number" value={fatorR.folha12} onChange={e => handleFatorRChange('folha12', e.target.value)} />
                <Input label="Receita Bruta (12 Meses)" type="number" value={fatorR.rbt12} onChange={e => handleFatorRChange('rbt12', e.target.value)} />
              </div>
              <div className="mt-6 p-4 bg-slate-100 dark:bg-slate-800 rounded border-l-4 border-gold">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-700 dark:text-gray-300">Índice Encontrado:</span>
                  <div className="flex items-center gap-2">
                     <input type="number" value={fatorR.ratio.toFixed(2)} onChange={e => setFatorR({...fatorR, ratio: parseFloat(e.target.value)})} className="w-24 text-right font-bold text-xl bg-transparent border-b border-gray-400 focus:outline-none" />
                     <span className="text-xl">%</span>
                  </div>
                </div>
                <p className={`mt-2 text-sm font-bold ${fatorR.ratio >= 28 ? 'text-green-600' : 'text-red-600'}`}>
                  {fatorR.ratio >= 28 ? 'Permitido Anexo III (Menor Tributação)' : 'Obrigatório Anexo V (Maior Tributação)'}
                </p>
              </div>
            </Card>
          </div>
        );

      case 'DIFAL':
        return (
          <div className="space-y-6 animate-fadeIn">
            <Card title="ICMS Diferencial de Alíquota (Base Dupla)" action={<div className="flex items-center"><Truck className="text-gold" /><ExportActions title="Memoria_DIFAL" /></div>}>
               {/* Existing DIFAL Content (abbreviated for brevity, logic remains) */}
               <div className="p-3 mb-6 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 text-blue-800 dark:text-blue-200 text-xs rounded-md flex items-center gap-2"><Calculator size={14} /> Fórmula Aplicada: [(Mercadoria + Frete + IPI - ICMS Origem) / (1 - Aliq. Interna)] * Aliq. Interna - ICMS Origem</div>
               <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 pb-6 border-b border-gray-100 dark:border-slate-700">
                  <div className="md:col-span-3"><Input label="Número da Nota Fiscal (NF-e)" placeholder="Ex: 000.123.456" value={difal.nfNumero} onChange={e => handleDifalChange('nfNumero', e.target.value)} /></div>
                  <div className="md:col-span-1"><div className="flex flex-col gap-1 w-full"><label className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1"><MapPin size={12} /> UF Origem</label><select value={difal.ufOrigem} onChange={e => handleDifalChange('ufOrigem', e.target.value)} className="px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600 focus:ring-2 focus:ring-gold">{['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'].map(uf => (<option key={uf} value={uf}>{uf}</option>))}</select></div></div>
               </div>
               <h4 className="font-serif font-bold text-gray-700 dark:text-gray-200 mb-3">1. Composição dos Valores</h4>
               <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6"><Input label="Valor Mercadoria (R$)" type="number" value={difal.valorMercadoria} onChange={e => handleDifalChange('valorMercadoria', e.target.value)} /><Input label="Frete FOB (R$)" type="number" value={difal.freteFob} onChange={e => handleDifalChange('freteFob', e.target.value)} /><Input label="Seguros / Outras (R$)" type="number" value={difal.seguro} onChange={e => handleDifalChange('seguro', e.target.value)} /><Input label="IPI Destacado (R$)" type="number" value={difal.ipi} onChange={e => handleDifalChange('ipi', e.target.value)} /></div>
               <h4 className="font-serif font-bold text-gray-700 dark:text-gray-200 mb-3">2. Parâmetros Tributários</h4>
               <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6"><Input label="Alíquota Origem (%)" type="number" value={difal.aliqOrigem} onChange={e => handleDifalChange('aliqOrigem', e.target.value)} /><Input label="Alíquota Destino (Interna) (%)" type="number" value={difal.aliqDestino} onChange={e => handleDifalChange('aliqDestino', e.target.value)} /><Input label="ICMS Origem (Cálculado) R$" type="number" value={difal.icmsOrigemValor.toFixed(2)} onChange={e => handleDifalChange('icmsOrigemValor', e.target.value)} className="bg-slate-100 dark:bg-slate-900 border-slate-300 text-gray-500" /></div>
               <div className="mt-6 bg-slate-50 dark:bg-slate-900 p-6 rounded-lg border border-gray-200 dark:border-slate-700">
                  <div className="flex flex-col md:flex-row justify-between items-center gap-4"><div className="text-sm text-gray-500"><p>Base de Cálculo Ajustada: <strong className="text-gray-700 dark:text-gray-300">{formatCurrency(difal.baseCalculoDestino)}</strong></p><p className="text-xs mt-1">(Incluindo imposto por dentro)</p></div><div className="flex items-center gap-4"><div className="text-right"><span className="block text-sm text-gray-500 font-bold uppercase">Diferencial a Recolher</span><div className="flex items-center gap-2 justify-end"><span className="text-[10px] bg-slate-200 dark:bg-slate-800 text-gray-600 dark:text-gray-300 px-2 py-1 rounded font-mono">CÓD: 115</span><input type="number" value={difal.valorDifal.toFixed(2)} onChange={e => setDifal({...difal, valorDifal: parseFloat(e.target.value)})} className="text-4xl font-serif font-bold text-gold bg-transparent border-none text-right focus:ring-0 w-48" /></div></div>{userRole === UserRole.ADMIN && (<button onClick={() => handleSave('DIFAL', difal)} className="bg-gold hover:bg-yellow-500 text-slate-900 p-3 rounded-full shadow-lg transition-transform hover:scale-105" title="Salvar DIFAL"><Save size={24} /></button>)}</div></div>
               </div>
            </Card>
          </div>
        );

      case 'TVI':
        const baseCalculoTvi = tvi.valorMercadoria + tvi.frete;
        const debitoBasicoTvi = baseCalculoTvi * (tvi.aliqInterna / 100);
        const adicionalTvi = tvi.isDifal ? 0 : debitoBasicoTvi * 0.30;
        return (
          <div className="space-y-6 animate-fadeIn">
             <Card title="Cálculo do TVI (Antecipação / Regime Especial)" action={<div className="flex items-center"><Package className="text-gold" /><ExportActions title="Memoria_TVI" /></div>}>
               {/* TVI Content */}
               <div className="p-3 mb-6 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 text-yellow-800 dark:text-yellow-200 text-xs rounded-md flex items-center justify-between"><div className="flex items-center gap-2"><AlertTriangle size={14} /><span>Regra PI: Acréscimo de 30% sobre o débito (exceto DIFAL).</span></div><label className="flex items-center gap-2 cursor-pointer bg-white dark:bg-slate-800 px-2 py-1 rounded border border-yellow-300"><input type="checkbox" checked={tvi.isDifal} onChange={e => handleTviChange('isDifal', e.target.checked)} className="text-gold focus:ring-gold rounded" /><span className="font-bold text-slate-700 dark:text-slate-300">Operação é DIFAL?</span></label></div>
               <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 pb-6 border-b border-gray-100 dark:border-slate-700">
                  <div className="md:col-span-3"><Input label="Número da Nota Fiscal (NF-e)" placeholder="Ex: 12345" value={tvi.nfNumero} onChange={e => handleTviChange('nfNumero', e.target.value)} /></div>
                  <div className="md:col-span-1"><div className="flex flex-col gap-1 w-full"><label className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1"><MapPin size={12} /> UF Origem</label><select value={tvi.ufOrigem} onChange={e => handleTviChange('ufOrigem', e.target.value)} className="px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600 focus:ring-2 focus:ring-gold">{['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'].map(uf => (<option key={uf} value={uf}>{uf}</option>))}</select></div></div>
               </div>
               <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6"><Input label="Valor Mercadoria (R$)" type="number" value={tvi.valorMercadoria} onChange={e => handleTviChange('valorMercadoria', e.target.value)} /><Input label="Frete FOB (R$)" type="number" value={tvi.frete} onChange={e => handleTviChange('frete', e.target.value)} /><Input label="Alíquota Interna (%)" type="number" value={tvi.aliqInterna} onChange={e => handleTviChange('aliqInterna', e.target.value)} /><Input label="ICMS Origem (Crédito)" type="number" value={tvi.icmsOrigem} onChange={e => handleTviChange('icmsOrigem', e.target.value)} /></div>
               <div className="mt-6 border-t border-gray-200 dark:border-slate-700 pt-4"><h4 className="text-sm font-bold text-gray-500 mb-4">Memória de Cálculo</h4><div className="space-y-2 text-sm text-gray-600 dark:text-gray-400 font-mono"><div className="flex justify-between border-b border-gray-100 dark:border-slate-800 pb-1"><span>(+) Base de Cálculo (Merc. + Frete)</span><span>{formatCurrency(baseCalculoTvi)}</span></div><div className="flex justify-between border-b border-gray-100 dark:border-slate-800 pb-1"><span>(*) ICMS Débito ({tvi.aliqInterna}%)</span><span>{formatCurrency(debitoBasicoTvi)}</span></div><div className={`flex justify-between border-b border-gray-100 dark:border-slate-800 pb-1 ${tvi.isDifal ? 'line-through opacity-50' : 'text-red-600 font-bold'}`}><span>(+) Adicional (30%)</span><span>{formatCurrency(adicionalTvi)}</span></div><div className="flex justify-between border-b border-gray-100 dark:border-slate-800 pb-1 text-green-600 font-bold"><span>(-) Crédito Origem</span><span>- {formatCurrency(tvi.icmsOrigem)}</span></div></div><div className="mt-6 flex justify-between items-center bg-slate-50 dark:bg-slate-900 p-6 rounded border border-gray-200 dark:border-slate-700"><div><span className="font-serif font-bold text-gray-700 dark:text-gray-300 text-lg">ICMS TVI a Recolher</span>{tvi.isDifal && <span className="block text-xs text-blue-500 font-bold mt-1">DIFAL - Sem adicional de 30%</span>}</div><div className="flex items-center gap-4"><input type="number" value={tvi.valorTvi.toFixed(2)} onChange={e => setTvi({...tvi, valorTvi: parseFloat(e.target.value)})} className="text-4xl font-bold text-slate-800 dark:text-white bg-transparent border-b-2 border-gold text-right w-64 focus:outline-none" />{userRole === UserRole.ADMIN && (<button onClick={() => handleSave('TVI', tvi)} className="bg-gold hover:bg-yellow-500 text-slate-900 p-3 rounded-full shadow-lg transition-transform hover:scale-105" title="Salvar TVI"><Save size={24} /></button>)}</div></div></div>
             </Card>
          </div>
        );

      case 'ICMS_AP':
        const apBase = ap.valorMercadoria + ap.frete;
        const apCarga = ap.isCestaBasica ? 7.0 : ap.aliqInterna;
        const apDebito = apBase * (apCarga / 100);
        const apCredito = apBase * (ap.aliqOrigem / 100);
        return (
          <div className="space-y-6 animate-fadeIn">
             <Card title="Cálculo ICMS Antecipação Parcial (AP)" action={<div className="flex items-center"><ArrowRightLeft className="text-gold" /><ExportActions title="Memoria_ICMS_AP" /></div>}>
               {/* AP Content */}
               <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 pb-6 border-b border-gray-100 dark:border-slate-700"><div className="md:col-span-3"><Input label="Número da Nota Fiscal" placeholder="Ex: 555000" value={ap.nfNumero} onChange={e => handleApChange('nfNumero', e.target.value)} /></div><div className="md:col-span-1"><div className="flex flex-col gap-1 w-full"><label className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1"><MapPin size={12} /> UF Origem</label><select value={ap.ufOrigem} onChange={e => handleApChange('ufOrigem', e.target.value)} className="px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600 focus:ring-2 focus:ring-gold">{['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'].map(uf => (<option key={uf} value={uf}>{uf}</option>))}</select></div></div></div>
               <h4 className="font-serif font-bold text-gray-700 dark:text-gray-200 mb-3 flex items-center gap-2"><Coins size={16} /> Valores Base</h4><div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6"><Input label="Valor da Mercadoria (R$)" type="number" value={ap.valorMercadoria} onChange={e => handleApChange('valorMercadoria', e.target.value)} /><Input label="Frete / Despesas Acessórias (R$)" type="number" value={ap.frete} onChange={e => handleApChange('frete', e.target.value)} /></div>
               <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-lg border border-gray-200 dark:border-slate-700 mb-6"><div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end"><Input label="Alíquota Interestadual (Origem %)" type="number" value={ap.aliqOrigem} onChange={e => handleApChange('aliqOrigem', e.target.value)} /><Input label="Alíquota Interna (Destino %)" type="number" value={ap.aliqInterna} onChange={e => handleApChange('aliqInterna', e.target.value)} disabled={userRole !== UserRole.ADMIN} /><label className={`flex items-center justify-center gap-2 p-2 rounded cursor-pointer border transition-colors h-[42px] ${ap.isCestaBasica ? 'bg-green-50 dark:bg-green-900/20 border-green-400 text-green-700 dark:text-green-300' : 'bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600 text-gray-600'}`}><input type="checkbox" checked={ap.isCestaBasica} onChange={e => handleApChange('isCestaBasica', e.target.checked)} className="w-5 h-5 rounded text-green-600 focus:ring-green-500" /><span className="font-bold text-sm">Produto da Cesta Básica?</span></label></div>{ap.isCestaBasica && (<div className="mt-2 text-xs text-green-600 font-bold flex items-center gap-1"><CheckCircle2 size={12} /> Carga Tributária reduzida para 7% (Benefício Fiscal PI).</div>)}</div>
               <div className="border-t border-gray-200 dark:border-slate-700 pt-4"><h4 className="text-sm font-bold text-gray-500 mb-3 uppercase tracking-wider">Memória de Cálculo (Algoritmo)</h4><div className="grid grid-cols-1 md:grid-cols-2 gap-8"><div className="text-sm space-y-2 font-mono text-gray-600 dark:text-gray-400"><div className="flex justify-between"><span>Base de Cálculo:</span><span>{formatCurrency(apBase)}</span></div><div className="flex justify-between text-blue-600 dark:text-blue-400"><span>(+) Débito Destino ({apCarga}%):</span><span>{formatCurrency(apDebito)}</span></div><div className="flex justify-between text-green-600 dark:text-green-400"><span>(-) Crédito Origem ({ap.aliqOrigem}%):</span><span>- {formatCurrency(apCredito)}</span></div></div><div className="flex flex-col justify-end"><div className="bg-slate-900 text-white p-4 rounded-lg shadow-lg"><span className="text-gold text-xs font-bold uppercase block mb-1">Valor do ICMS Antecipado a Recolher</span><div className="flex items-center justify-between"><div className="flex items-center gap-2"><span className="text-[10px] bg-slate-700 text-slate-300 px-2 py-1 rounded font-mono">CÓD: 013</span><span className="text-2xl font-serif font-bold">{formatCurrency(ap.valorAp)}</span></div><div className="flex gap-2">{userRole === UserRole.ADMIN && (<><button onClick={() => handleRegisterEntry(`ICMS Antecipação - NF ${ap.nfNumero}`, ap.valorAp, 'C', '2.1.3.05')} className="flex items-center gap-1 bg-slate-700 hover:bg-slate-600 text-white px-2 py-1 rounded text-xs font-bold transition-colors" title="Lançar na Contabilidade"><BookPlus size={14} /></button><button onClick={() => handleSave('ICMS Antecipação Parcial', ap)} className="flex items-center gap-2 bg-gold hover:bg-yellow-500 text-slate-900 px-3 py-1 rounded text-xs font-bold transition-colors"><Save size={14} /> Salvar e Gerar Guia</button></>)}</div></div><span className="text-[10px] text-gray-400 mt-2 block">Integração: Valor somado automaticamente à Apuração Mensal (Outros Débitos).</span></div></div></div></div>
             </Card>
          </div>
        );

      case 'EXTRATO':
        return renderExtrato();

      case 'CLASSIFICACAO':
        return renderClassificacao();
        
      case 'DAS':
        return (
          <div className="space-y-6 animate-fadeIn">
            <DasCalculator company={company} competencia={competencia} importedData={importedData} onRegisterEntry={onRegisterEntry} />
          </div>
        );

      case 'IRPJ':
        return (
          <div className="space-y-6 animate-fadeIn">
             <Card title="Cálculo IRPJ (Lucro Presumido - Trimestral)" action={<div className="flex items-center"><Landmark className="text-gold" /><ExportActions title="Apuracao_IRPJ_CSLL" /></div>}>
                {/* IRPJ Content */}
                <div className="flex justify-between items-center mb-6 bg-slate-50 dark:bg-slate-900 p-4 rounded-lg border border-gray-200 dark:border-slate-700"><div className="flex items-center gap-2 text-slate-700 dark:text-slate-300"><Calendar size={18} /><span className="font-bold">Período de Apuração:</span></div><div className="flex gap-2">{['1', '2', '3', '4'].map(q => (<button key={q} onClick={() => handleIrpjChange('trimestre', q)} className={`w-10 h-10 rounded-full font-bold flex items-center justify-center transition-all ${irpj.trimestre === q ? 'bg-slate-900 text-gold shadow-lg ring-2 ring-gold ring-offset-2 dark:ring-offset-slate-800' : 'bg-white dark:bg-slate-800 text-gray-500 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>{q}ºT</button>))}</div></div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                   <div className="space-y-6"><h4 className="font-serif font-bold text-gray-700 dark:text-gray-200 flex items-center gap-2 border-b pb-2"><TrendingUp size={16} /> Receitas do Trimestre</h4><div className="space-y-4"><Input label="Revenda / Indústria / Transp. Carga" type="number" value={irpj.recComercio} onChange={e => handleIrpjChange('recComercio', e.target.value)} placeholder="Presunção: 8% IRPJ / 12% CSLL" /><Input label="Serviços Gerais / Transp. Passageiros" type="number" value={irpj.recServicos} onChange={e => handleIrpjChange('recServicos', e.target.value)} placeholder="Presunção: 32% IRPJ / 32% CSLL" /><Input label="Outras Receitas (Financeiras / Capital)" type="number" value={irpj.recOutras} onChange={e => handleIrpjChange('recOutras', e.target.value)} placeholder="Entra 100% na base" /></div><h4 className="font-serif font-bold text-gray-700 dark:text-gray-200 flex items-center gap-2 border-b pb-2 pt-4"><Coins size={16} /> Deduções (Retenções)</h4><div className="grid grid-cols-2 gap-4"><Input label="IRRF Retido (R$)" type="number" value={irpj.retencaoIr} onChange={e => handleIrpjChange('retencaoIr', e.target.value)} /><Input label="CSLL/CSRF Retida (R$)" type="number" value={irpj.retencaoCsll} onChange={e => handleIrpjChange('retencaoCsll', e.target.value)} /></div></div>
                   <div className="space-y-6"><div className="bg-blue-50 dark:bg-blue-900/10 rounded-lg p-5 border border-blue-200 dark:border-blue-800"><div className="flex justify-between items-start mb-4"><div><h3 className="font-bold text-blue-800 dark:text-blue-300 text-lg">IRPJ a Pagar</h3><span className="text-xs text-blue-600 dark:text-blue-400 font-mono bg-blue-100 dark:bg-blue-900 px-2 py-0.5 rounded">Cód. Receita: 2089</span></div><span className="text-2xl font-bold text-blue-900 dark:text-white">{formatCurrency(irpj.valorIrTotal)}</span></div><div className="space-y-1 text-sm text-blue-700 dark:text-blue-300 font-mono"><div className="flex justify-between"><span>Base Cálculo (Presumida):</span><span>{formatCurrency(irpj.baseIr)}</span></div><div className="flex justify-between"><span>Imposto Base (15%):</span><span>{formatCurrency(irpj.baseIr * 0.15)}</span></div>{irpj.irAdicional > 0 && (<div className="flex justify-between text-orange-600 dark:text-orange-400 font-bold"><span>Adicional (10% sobre {'>'}60k):</span><span>+ {formatCurrency(irpj.irAdicional)}</span></div>)}<div className="flex justify-between opacity-70"><span>(-) Retenções:</span><span>- {formatCurrency(irpj.retencaoIr)}</span></div></div>{userRole === UserRole.ADMIN && (<button onClick={() => handleRegisterEntry('Provisão IRPJ Trimestral', irpj.valorIrTotal, 'C', '2.1.3.02')} className="mt-4 w-full flex items-center justify-center gap-2 bg-blue-700 hover:bg-blue-600 text-white p-2 rounded text-xs font-bold transition-colors"><BookPlus size={14} /> Registrar Provisão</button>)}</div><div className="bg-teal-50 dark:bg-teal-900/10 rounded-lg p-5 border border-teal-200 dark:border-teal-800"><div className="flex justify-between items-start mb-4"><div><h3 className="font-bold text-teal-800 dark:text-teal-300 text-lg">CSLL a Pagar</h3><span className="text-xs text-teal-600 dark:text-teal-400 font-mono bg-teal-100 dark:bg-teal-900 px-2 py-0.5 rounded">Cód. Receita: 2372</span></div><span className="text-2xl font-bold text-teal-900 dark:text-white">{formatCurrency(irpj.valorCsllTotal)}</span></div><div className="space-y-1 text-sm text-teal-700 dark:text-teal-300 font-mono"><div className="flex justify-between"><span>Base Cálculo (Presumida):</span><span>{formatCurrency(irpj.baseCsll)}</span></div><div className="flex justify-between"><span>Alíquota (9%):</span><span>{formatCurrency(irpj.baseCsll * 0.09)}</span></div><div className="flex justify-between opacity-70"><span>(-) Retenções:</span><span>- {formatCurrency(irpj.retencaoCsll)}</span></div></div>{userRole === UserRole.ADMIN && (<button onClick={() => handleRegisterEntry('Provisão CSLL Trimestral', irpj.valorCsllTotal, 'C', '2.1.3.03')} className="mt-4 w-full flex items-center justify-center gap-2 bg-teal-700 hover:bg-teal-600 text-white p-2 rounded text-xs font-bold transition-colors"><BookPlus size={14} /> Registrar Provisão</button>)}</div><div className="flex justify-between items-center p-3 bg-slate-100 dark:bg-slate-800 rounded"><div className="text-xs text-gray-500">* O adicional de IRPJ incide sobre a parcela da Base de Cálculo que excede R$ 60.000,00 no trimestre.</div>{userRole === UserRole.ADMIN && (<button onClick={() => handleSave('IRPJ/CSLL Trimestral', irpj)} className="bg-gold hover:bg-yellow-500 text-slate-900 px-4 py-2 rounded font-bold text-xs uppercase tracking-wide transition-colors">Fechar Trimestre</button>)}</div></div>
                </div>
             </Card>
          </div>
        );

      case 'PIS_COFINS':
        return (
          <div className="space-y-6 animate-fadeIn">
             <Card title="Cálculo PIS/COFINS (Regime Cumulativo)" action={<div className="flex items-center"><Coins className="text-gold" /><ExportActions title="Apuracao_PIS_COFINS" /></div>}>
                {/* PIS COFINS Content */}
                <div className="p-3 mb-6 bg-slate-100 dark:bg-slate-800 rounded text-sm text-gray-600 dark:text-gray-300 flex items-center justify-between border-l-4 border-gold"><span><strong>Regra do Lucro Presumido:</strong> Alíquotas de 0,65% (PIS) e 3,00% (COFINS). Vedado aproveitamento de créditos.</span></div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                   <div className="space-y-6"><h4 className="font-serif font-bold text-gray-700 dark:text-gray-200 border-b pb-2">Composição da Receita Bruta</h4><Input label="Faturamento Bruto Total (R$)" type="number" value={piscofins.receitaBruta} onChange={e => handlePisCofinsChange('receitaBruta', e.target.value)} className="text-lg font-bold" /><div className="bg-red-50 dark:bg-red-900/10 p-4 rounded-lg border border-red-100 dark:border-red-800/30"><h5 className="text-sm font-bold text-red-700 dark:text-red-400 mb-3 flex items-center gap-2"><TrendingUp className="rotate-180" size={14} /> Exclusões da Base de Cálculo</h5><div className="space-y-3"><Input label="Receitas Monofásicas (CST 02/04)" type="number" value={piscofins.receitaMonofasica} onChange={e => handlePisCofinsChange('receitaMonofasica', e.target.value)} placeholder="Produtos com Tributação Concentrada" /><Input label="Receitas Alíquota Zero (CST 06)" type="number" value={piscofins.receitaAliqZero} onChange={e => handlePisCofinsChange('receitaAliqZero', e.target.value)} placeholder="Produtos de Cesta Básica, Livros, etc." /></div></div><div className="flex justify-between items-center p-3 bg-white dark:bg-slate-900 rounded border border-gray-200 dark:border-slate-700"><span className="text-sm text-gray-500">Base de Cálculo Ajustada:</span><span className="text-xl font-bold text-slate-800 dark:text-white">{formatCurrency(piscofins.baseCalculo)}</span></div></div>
                   <div className="space-y-6"><h4 className="font-serif font-bold text-gray-700 dark:text-gray-200 border-b pb-2">Apuração dos Impostos</h4><div className="grid grid-cols-1 gap-4"><div className="bg-cyan-50 dark:bg-cyan-900/10 p-4 rounded-lg border border-cyan-200 dark:border-cyan-800 relative overflow-hidden"><div className="absolute top-0 right-0 bg-cyan-200 dark:bg-cyan-800 text-cyan-800 dark:text-cyan-100 text-[10px] font-bold px-2 py-1 rounded-bl">DARF 0608</div><div className="flex justify-between items-end"><div><span className="block text-sm font-bold text-cyan-700 dark:text-cyan-400">PIS (0,65%)</span><span className="text-xs text-gray-500 dark:text-gray-400">Cumulativo</span></div><span className="text-2xl font-bold text-cyan-900 dark:text-white">{formatCurrency(piscofins.valorPis)}</span></div></div><div className="bg-emerald-50 dark:bg-emerald-900/10 p-4 rounded-lg border border-emerald-200 dark:border-emerald-800 relative overflow-hidden"><div className="absolute top-0 right-0 bg-emerald-200 dark:bg-emerald-800 text-emerald-800 dark:text-emerald-100 text-[10px] font-bold px-2 py-1 rounded-bl">DARF 2172</div><div className="flex justify-between items-end"><div><span className="block text-sm font-bold text-emerald-700 dark:text-emerald-400">COFINS (3,00%)</span><span className="text-xs text-gray-500 dark:text-gray-400">Cumulativo</span></div><span className="text-2xl font-bold text-emerald-900 dark:text-white">{formatCurrency(piscofins.valorCofins)}</span></div></div></div><div className="mt-4 p-4 bg-slate-900 rounded-lg text-slate-300 text-xs font-mono border border-slate-700 relative"><div className="flex items-center gap-2 mb-2 text-gold"><Layers size={14} /><span className="font-bold uppercase">Integração Contábil Automática</span></div><div className="space-y-1"><div className="flex justify-between"><span>D - Despesas Tributárias (PIS/COFINS)</span><span>{formatCurrency(piscofins.valorPis + piscofins.valorCofins)}</span></div><div className="flex justify-between pl-4 text-gray-500"><span>C - PIS a Recolher (Passivo Circulante)</span><span>{formatCurrency(piscofins.valorPis)}</span></div><div className="flex justify-between pl-4 text-gray-500"><span>C - COFINS a Recolher (Passivo Circulante)</span><span>{formatCurrency(piscofins.valorCofins)}</span></div></div>{userRole === UserRole.ADMIN && (<div className="absolute bottom-4 right-4 flex gap-2"><button onClick={() => handleRegisterEntry('Provisão PIS/COFINS Cumulativo', piscofins.valorPis + piscofins.valorCofins, 'C', '2.1.3.08')} className="bg-slate-700 hover:bg-slate-600 text-white p-2 rounded shadow-lg transition-colors" title="Lançar Provisão"><BookPlus size={16} /></button><button onClick={() => handleSave('PIS/COFINS Cumulativo', piscofins)} className="bg-blue-600 hover:bg-blue-500 text-white p-2 rounded shadow-lg transition-colors" title="Processar"><Save size={16} /></button></div>)}</div></div>
                </div>
             </Card>
          </div>
        );

      case 'CONTROLE_SEQUENCIA':
        return <ControleSequenciaNF company={company} />;

      default:
        return null;
    }
  };
  
  // (Menu logic remains same)
  const getAllMenuItems = () => {
      let items = [ 
      { id: 'CONSOLIDACAO' as SubModuleType, label: 'Consolidação do Grupo', icon: <Layers size={18} />, allowed: [TaxRegime.SIMPLES] },
      { id: 'EXTRATO' as SubModuleType, label: 'Extrato de Notas', icon: <TableProperties size={18} />, allowed: [TaxRegime.SIMPLES, TaxRegime.LUCRO_PRESUMIDO, TaxRegime.LUCRO_REAL] },
      { id: 'CLASSIFICACAO' as SubModuleType, label: 'Classificação S.N.', icon: <Calculator size={18} />, allowed: [TaxRegime.SIMPLES] },
      { id: 'DAS' as SubModuleType, label: 'Cálculo Guia DAS', icon: <Calculator size={18} />, allowed: [TaxRegime.SIMPLES] }, 
      { id: 'FATOR_R' as SubModuleType, label: 'Cálculo Fator R', icon: <Percent size={18} />, allowed: [TaxRegime.SIMPLES] }, 
      { id: 'DIFAL' as SubModuleType, label: 'ICMS Diferencial', icon: <Truck size={18} />, allowed: [TaxRegime.SIMPLES, TaxRegime.LUCRO_PRESUMIDO, TaxRegime.LUCRO_REAL] }, 
      { id: 'ICMS_ST' as SubModuleType, label: 'ICMS ST', icon: <Calculator size={18} />, allowed: [TaxRegime.SIMPLES, TaxRegime.LUCRO_PRESUMIDO, TaxRegime.LUCRO_REAL] },
      { id: 'TVI' as SubModuleType, label: 'Cálculo do TVI', icon: <Package size={18} />, allowed: [TaxRegime.SIMPLES, TaxRegime.LUCRO_PRESUMIDO, TaxRegime.LUCRO_REAL] }, 
      { id: 'ICMS_AP' as SubModuleType, label: 'Cálculo ICMS AP', icon: <ArrowRightLeft size={18} />, allowed: [TaxRegime.SIMPLES, TaxRegime.LUCRO_PRESUMIDO, TaxRegime.LUCRO_REAL] }, 
      { id: 'COMPRAS' as SubModuleType, label: 'Entradas (Compras)', icon: <ShoppingCart size={18} />, allowed: [TaxRegime.SIMPLES, TaxRegime.LUCRO_PRESUMIDO, TaxRegime.LUCRO_REAL] },
      { id: 'SAIDAS' as SubModuleType, label: 'Saídas (Faturamento)', icon: <ShoppingBag size={18} />, allowed: [TaxRegime.SIMPLES, TaxRegime.LUCRO_PRESUMIDO, TaxRegime.LUCRO_REAL] },
      { id: 'ICMS_NORMAL' as SubModuleType, label: 'Apuração ICMS Normal', icon: <Scale size={18} />, allowed: [TaxRegime.LUCRO_PRESUMIDO, TaxRegime.LUCRO_REAL] }, 
      { id: 'IRPJ' as SubModuleType, label: 'Apuração IRPJ/CSLL', icon: <Landmark size={18} />, allowed: [TaxRegime.LUCRO_PRESUMIDO, TaxRegime.LUCRO_REAL] }, 
      { id: 'PIS_COFINS' as SubModuleType, label: 'Apuração PIS/COFINS', icon: <Coins size={18} />, allowed: [TaxRegime.LUCRO_PRESUMIDO, TaxRegime.LUCRO_REAL] }, 
      { id: 'LUCRO_REAL' as SubModuleType, label: 'Apuração Lucro Real', icon: <Landmark size={18} />, allowed: [TaxRegime.LUCRO_REAL] }, 
      { id: 'DEMONSTRATIVOS' as SubModuleType, label: 'Demonstrativos Consolidados', icon: <TableProperties size={18} />, allowed: [TaxRegime.SIMPLES, TaxRegime.LUCRO_PRESUMIDO, TaxRegime.LUCRO_REAL] }, 
      { id: 'CONTROLE_SEQUENCIA' as SubModuleType, label: 'Controle de Sequência NF', icon: <ListOrdered size={18} />, allowed: [TaxRegime.SIMPLES, TaxRegime.LUCRO_PRESUMIDO, TaxRegime.LUCRO_REAL] },
      ];
      if (company.tipoVinculo === 'isolada' || !company.tipoVinculo) {
         items = items.filter(i => i.id !== 'CONSOLIDACAO');
      }
      return items;
    };
  const visibleMenuItems = getAllMenuItems().filter(item => item.allowed.includes(company.regime));

  const generateCompetenciaOptions = () => {
      const options = [];
      const d = new Date();
      d.setDate(1); // Set to 1st of month to avoid roll-over bugs when using setMonth
      for(let i=0; i<24; i++) {
          const comp = `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
          options.push(comp);
          d.setMonth(d.getMonth() - 1);
      }
      return options;
  };

  return (
    <div className="h-full relative flex flex-col">
      {notification && ( <div className="fixed top-6 right-6 z-50 animate-bounce-in"> <div className="bg-slate-900 border-l-4 border-green-500 text-white p-4 rounded-r shadow-2xl flex gap-4 max-w-sm"> <div className="pt-1"> <CheckCircle2 className="text-green-500" size={24} /> </div> <div className="flex-1"> <h4 className="font-bold text-sm mb-1">{notification.title}</h4> <p className="text-xs text-gray-400 leading-relaxed">{notification.msg}</p> </div> <button onClick={() => setNotification(null)} className="text-gray-500 hover:text-white"> <X size={16} /> </button> </div> </div> )}
      
      {!activeTab ? (
        <div className="flex flex-col items-center justify-center flex-1 text-center p-8 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 shadow-sm opacity-80 mt-4">
          <FileText size={48} className="text-gold mb-4 opacity-50" />
          <h2 className="text-xl font-serif font-bold text-gray-700 dark:text-gray-200 mb-2">Módulo Fiscal & Tributário</h2>
          <p className="text-gray-500 dark:text-gray-400 max-w-md">Selecione uma calculadora ou demonstrativo no menu lateral esquerdo para começar.</p>
        </div>
      ) : (
        <div className="flex-1 max-w-full mx-auto w-full flex flex-col space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 p-4 rounded-lg flex flex-col md:flex-row justify-between items-center shadow-sm">
             <div className="flex items-center gap-3">
                 <CalendarClock size={20} className="text-gold" />
                 <h2 className="font-bold text-gray-800 dark:text-gray-200">Competência Ativa:</h2>
             </div>
             <div className="mt-2 md:mt-0">
                 <select 
                   value={competencia} 
                   onChange={e => setCompetencia(e.target.value)} 
                   className="bg-slate-100 dark:bg-slate-800 border-gray-300 dark:border-slate-700 rounded-md px-4 py-2 font-mono text-sm font-bold shadow-inner focus:ring-2 focus:ring-gold outline-none cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                 >
                     {generateCompetenciaOptions().map(c => (
                         <option key={c} value={c}>{c}</option>
                     ))}
                 </select>
             </div>
          </div>
          <div className="pb-8">
              {renderContent()}
          </div>
        </div>
      )}
    </div>
  );
};
