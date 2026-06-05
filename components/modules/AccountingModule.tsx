
import React, { useState, useEffect } from 'react';
import { JournalEntry, UserRole, Company, TaxRegime } from '../../types';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { 
  Book, Edit2, Save, X, CalendarClock, Printer, Plus, FileText, Download, 
  FileSpreadsheet, Filter, FolderTree, ListChecks, FileInput, Landmark, 
  RefreshCw, Scale, Search, ChevronDown, Archive, Activity, PieChart as PieIcon,
  AlertTriangle, Calculator, Layers
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer, 
  LineChart, Line, PieChart, Pie, Cell 
} from 'recharts';

interface AccountingModuleProps {
  userRole: UserRole;
  company: Company;
  entries: JournalEntry[];
  setEntries: React.Dispatch<React.SetStateAction<JournalEntry[]>>;
}

// Mock Plan of Accounts
const MOCK_CHART_ACCOUNTS = [
  { code: '1', name: 'ATIVO', type: 'D' },
  { code: '1.1', name: 'ATIVO CIRCULANTE', type: 'D' },
  { code: '1.1.1', name: 'CAIXA E EQUIVALENTES', type: 'D' },
  { code: '1.1.1.01', name: 'Caixa Geral', type: 'D' },
  { code: '1.1.1.02', name: 'Banco Conta Movimento', type: 'D' },
  { code: '2', name: 'PASSIVO', type: 'C' },
  { code: '2.1', name: 'PASSIVO CIRCULANTE', type: 'C' },
  { code: '2.1.1', name: 'OBRIGAÇÕES SOCIAIS', type: 'C' },
  { code: '3', name: 'RECEITAS', type: 'C' },
  { code: '4', name: 'CUSTOS E DESPESAS', type: 'D' },
];

export const AccountingModule: React.FC<AccountingModuleProps> = ({ userRole, company, entries, setEntries }) => {
  const isAdmin = userRole === UserRole.ADMIN;
  
  // Navigation State
  const [activePillar, setActivePillar] = useState<'ARQUIVOS' | 'MOVIMENTOS' | 'RELATORIOS' | 'UTILITARIOS'>('MOVIMENTOS');
  const [subView, setSubView] = useState<string>('LANCAMENTOS');
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  useEffect(() => {
    const handleNav = (e: any) => {
      const v = e.detail;
      if (v === 'LANCAMENTOS') { setActivePillar('MOVIMENTOS'); setSubView('LANCAMENTOS'); }
      else if (v === 'BALANCETE' || v === 'RAZAO' || v === 'DRE') { setActivePillar('RELATORIOS'); setSubView('DEMONSTRATIVOS'); }
      else { setSubView(v); }
    };
    window.addEventListener('NAVIGATE_ACCOUNTING', handleNav);
    return () => window.removeEventListener('NAVIGATE_ACCOUNTING', handleNav);
  }, []);


  // Filter State
  const [filterStartDate, setFilterStartDate] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
  const [filterEndDate, setFilterEndDate] = useState(new Date().toISOString().split('T')[0]);

  // LALUR State (Lucro Real)
  const [lalurEntries, setLalurEntries] = useState<{desc: string, val: number, type: 'ADICAO' | 'EXCLUSAO'}[]>([
    { desc: 'Multas Indedutíveis', val: 1500.00, type: 'ADICAO' },
    { desc: 'Brindes', val: 500.00, type: 'ADICAO' },
  ]);

  // Entry Management State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newEntry, setNewEntry] = useState({ date: new Date().toISOString().split('T')[0], description: '', value: '', type: 'D', accountCode: '' });

  // --- HELPERS ---
  const handleDownload = (name: string, type: 'PDF' | 'EXCEL') => {
    import('../../lib/export.frontend').then(({ gerarPDFNoFrontend, gerarExcelNoFrontend }) => {
      try {
        const table = document.querySelector('.animate-fadeIn table');
        if (type === 'PDF') {
          gerarPDFNoFrontend(name, table, '');
        } else {
          gerarExcelNoFrontend(name, table, '');
        }
      } catch (err) {
        console.error('Export Error:', err);
      }
    });
  };

  const handleAddEntry = () => {
    if (!newEntry.description || !newEntry.value || !newEntry.accountCode) return;
    const entry: JournalEntry = { 
      id: Math.random().toString(36).substr(2, 9), 
      date: new Date(newEntry.date + 'T12:00:00').toISOString(), 
      description: newEntry.description, 
      value: parseFloat(newEntry.value), 
      type: newEntry.type as 'D' | 'C', 
      accountCode: newEntry.accountCode 
    };
    setEntries(prev => [entry, ...prev].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    setNewEntry({ ...newEntry, description: '', value: '', type: 'D', accountCode: '' });
  };

  const getFilteredEntries = () => {
    const start = new Date(filterStartDate + 'T00:00:00').getTime();
    const end = new Date(filterEndDate + 'T23:59:59').getTime();
    return entries.filter(e => {
        const d = new Date(e.date).getTime();
        return d >= start && d <= end;
    });
  };

  const NavDropdown = ({ label, id, icon, items }: any) => (
    <div className="relative group">
        <button 
            onClick={() => { setActivePillar(id); setOpenDropdown(openDropdown === id ? null : id); }}
            onMouseEnter={() => setOpenDropdown(id)}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-bold transition-colors ${activePillar === id ? 'text-gold bg-slate-900' : 'text-gray-600 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
        >
            {icon} {label} <ChevronDown size={14} />
        </button>
        {openDropdown === id && (
            <div 
                className="absolute left-0 top-full w-56 bg-white dark:bg-slate-900 shadow-xl border border-gray-200 dark:border-slate-700 z-50 rounded-b-lg overflow-hidden animate-fadeIn"
                onMouseLeave={() => setOpenDropdown(null)}
            >
                {items.map((item: any) => (
                    <button
                        key={item.id}
                        onClick={() => { setSubView(item.id); setOpenDropdown(null); }}
                        className="block w-full text-left px-4 py-3 text-sm text-gray-600 dark:text-gray-300 hover:bg-gold hover:text-slate-900 transition-colors border-b border-gray-100 dark:border-slate-800 last:border-0"
                    >
                        {item.label}
                    </button>
                ))}
            </div>
        )}
    </div>
  );

  // --- RENDERERS ---

  const renderArquivos = () => {
      if (subView === 'PLANO_CONTAS') {
          return (
              <Card title="Plano de Contas (Estrutura Hierárquica)" action={<button className="text-sm bg-blue-600 text-white px-3 py-1 rounded">Nova Conta</button>}>
                  <div className="space-y-1">
                      {MOCK_CHART_ACCOUNTS.map(acc => (
                          <div key={acc.code} className={`flex justify-between p-2 border-b border-gray-100 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800 ${acc.code.length <= 3 ? 'font-bold' : 'pl-8'}`}>
                              <span className="font-mono text-slate-500 dark:text-slate-400 w-24">{acc.code}</span>
                              <span className="flex-1">{acc.name}</span>
                              <span className={`font-bold w-10 text-center ${acc.type === 'D' ? 'text-blue-600' : 'text-green-600'}`}>{acc.type}</span>
                          </div>
                      ))}
                  </div>
              </Card>
          );
      }
      return <div className="text-center py-10 text-gray-500">Selecione uma opção em Arquivos.</div>;
  };

  const renderMovimentos = () => {
      if (subView === 'LANCAMENTOS') {
          return (
            <div className="space-y-6 animate-fadeIn">
              {isAdmin && (
                <Card title="Entrada de Dados (Partidas Dobradas)">
                   <div className="grid grid-cols-1 md:grid-cols-6 gap-4 items-end">
                      <div className="md:col-span-1"><Input label="Data" type="date" value={newEntry.date} onChange={e => setNewEntry({...newEntry, date: e.target.value})} /></div>
                      <div className="md:col-span-2"><Input label="Histórico / Descrição" value={newEntry.description} onChange={e => setNewEntry({...newEntry, description: e.target.value})} placeholder="Ex: Vr ref nf..." /></div>
                      <div className="md:col-span-1"><Input label="Conta Reduzida" value={newEntry.accountCode} onChange={e => setNewEntry({...newEntry, accountCode: e.target.value})} placeholder="Código" /></div>
                      <div className="md:col-span-1"><Input label="Valor (R$)" type="number" value={newEntry.value} onChange={e => setNewEntry({...newEntry, value: e.target.value})} placeholder="0,00" /></div>
                      <div className="flex gap-2">
                          <select value={newEntry.type} onChange={e => setNewEntry({...newEntry, type: e.target.value})} className="px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600 focus:ring-2 focus:ring-gold"><option value="D">Débito</option><option value="C">Crédito</option></select>
                          <button onClick={handleAddEntry} className="bg-gold hover:bg-yellow-500 text-slate-900 px-4 py-2 rounded font-bold"><Plus size={20} /></button>
                      </div>
                   </div>
                </Card>
              )}
              
              <div className="bg-white dark:bg-slate-800 rounded-lg shadow overflow-hidden">
                  <div className="p-4 bg-slate-50 dark:bg-slate-900 border-b border-gray-200 dark:border-slate-700 flex justify-between items-center">
                      <h3 className="font-bold flex items-center gap-2"><ListChecks size={18} className="text-gold"/> Diário Geral</h3>
                      <div className="flex gap-2 items-center">
                          <select 
                            className="bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600 rounded px-2 py-1 text-xs" 
                            onChange={(e) => {
                                // optional: quick filter by competencia
                            }}
                          >
                              <option value="">Todas as competências</option>
                              {Array.from(new Set(entries.map(e => e.competencia).filter(Boolean))).map(cmp => (
                                  <option key={cmp} value={cmp}>{cmp}</option>
                              ))}
                          </select>
                          <Input label="" type="date" value={filterStartDate} onChange={e => setFilterStartDate(e.target.value)} className="w-32" />
                          <span className="text-xs">até</span>
                          <Input label="" type="date" value={filterEndDate} onChange={e => setFilterEndDate(e.target.value)} className="w-32" />
                      </div>
                  </div>
                  <table className="w-full text-sm text-left">
                      <thead className="bg-gray-100 dark:bg-slate-950 text-gray-600 dark:text-gray-400 uppercase font-bold text-xs">
                          <tr><th className="px-6 py-3">Data</th><th className="px-6 py-3">Comp.</th><th className="px-6 py-3">Conta</th><th className="px-6 py-3">Histórico</th><th className="px-6 py-3 text-center">D/C</th><th className="px-6 py-3 text-right">Valor</th></tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                          {getFilteredEntries().map(e => (
                              <tr key={e.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                                  <td className="px-6 py-3">{new Date(e.date).toLocaleDateString()}</td>
                                  <td className="px-6 py-3 text-xs font-mono">{e.competencia || '--'}</td>
                                  <td className="px-6 py-3 font-mono">{e.accountCode} {e.contaCredito ? ` | ${e.contaCredito}` : ''}</td>
                                  <td className="px-6 py-3">{e.description}</td>
                                  <td className="px-6 py-3 text-center">
                                      {e.contaCredito ? (
                                           <span className="px-2 py-1 rounded text-xs font-bold bg-purple-100 text-purple-700">P. Dobrada</span>
                                      ) : (
                                          <span className={`px-2 py-1 rounded text-xs font-bold ${e.type === 'D' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>{e.type}</span>
                                      )}
                                  </td>
                                  <td className="px-6 py-3 text-right font-bold">{e.value.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</td>
                              </tr>
                          ))}
                      </tbody>
                  </table>
              </div>
            </div>
          );
      }
      if (subView === 'CONCILIACAO') {
          return (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fadeIn">
                  <Card title="Razão Contábil (Interno)">
                      <div className="space-y-2">
                          {getFilteredEntries().slice(0, 5).map(e => (
                              <div key={e.id} className="flex justify-between border-b p-2">
                                  <span>{e.description}</span>
                                  <span className={e.type === 'D' ? 'text-red-500' : 'text-green-500'}>{e.type === 'D' ? '-' : '+'}{e.value}</span>
                              </div>
                          ))}
                      </div>
                  </Card>
                  <Card title="Extrato Bancário (OFX/Importado)" action={<button className="text-xs bg-slate-700 text-white px-2 py-1 rounded">Importar OFX</button>}>
                      <div className="text-center py-10 text-gray-400 flex flex-col items-center gap-2">
                          <Landmark size={32} />
                          <p>Nenhum arquivo importado para conciliar.</p>
                      </div>
                  </Card>
              </div>
          );
      }
      return null;
  };

  const renderRelatorios = () => {
      if (subView === 'DEMONSTRATIVOS') {
          return (
              <div className="space-y-6 animate-fadeIn">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <Card title="Balanço Patrimonial" action={<Download size={16} className="cursor-pointer"/>}>
                          <div className="h-48 flex items-center justify-center border-2 border-dashed border-gray-200 dark:border-slate-700 rounded-lg bg-gray-50 dark:bg-slate-900">
                              <p className="text-gray-400 flex items-center gap-2"><FileSpreadsheet/> Visualização Simplificada</p>
                          </div>
                      </Card>
                      <Card title="DRE - Demonstração do Resultado" action={<Download size={16} className="cursor-pointer"/>}>
                          <div className="h-48 flex items-center justify-center border-2 border-dashed border-gray-200 dark:border-slate-700 rounded-lg bg-gray-50 dark:bg-slate-900">
                              <p className="text-gray-400 flex items-center gap-2"><FileSpreadsheet/> Visualização Simplificada</p>
                          </div>
                      </Card>
                  </div>
                  <Card title="Dashboards de Análise Financeira">
                      <div className="h-64">
                          <ResponsiveContainer>
                              <BarChart data={[{name: 'Receitas', val: 150000}, {name: 'Despesas', val: 98000}, {name: 'Lucro', val: 52000}]}>
                                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                  <XAxis dataKey="name" />
                                  <YAxis />
                                  <RechartsTooltip contentStyle={{backgroundColor: '#1e293b', border: 'none', color: '#fff'}} />
                                  <Bar dataKey="val" fill="#c5a059" radius={[4,4,0,0]} />
                              </BarChart>
                          </ResponsiveContainer>
                      </div>
                  </Card>
              </div>
          );
      }
      if (subView === 'LIVROS') return <Card title="Livros Oficiais"><div className="p-4 text-center text-gray-500">Geração de Livro Diário (Termos de Abertura/Encerramento) e Razão.</div></Card>;
      return null;
  };

  const renderUtilitarios = () => {
      // Logic for LALUR
      const isLucroReal = company.regime === TaxRegime.LUCRO_REAL;
      
      if (subView === 'LALUR') {
          if (!isLucroReal) return <div className="p-8 text-center text-gray-500 bg-gray-100 dark:bg-slate-800 rounded"><AlertTriangle className="mx-auto mb-2 text-yellow-500"/>Módulo disponível apenas para empresas do Lucro Real.</div>;
          
          const totalAdicoes = lalurEntries.filter(l => l.type === 'ADICAO').reduce((a,b) => a+b.val, 0);
          const totalExclusoes = lalurEntries.filter(l => l.type === 'EXCLUSAO').reduce((a,b) => a+b.val, 0);
          const lucroContabil = 50000; // Mock from Accounting
          const lucroRealBase = lucroContabil + totalAdicoes - totalExclusoes;

          return (
              <div className="space-y-6 animate-fadeIn">
                  <div className="bg-slate-900 p-6 rounded-lg text-white shadow-xl">
                      <h3 className="text-xl font-bold flex items-center gap-2"><Scale className="text-gold"/> e-LALUR / e-LACS</h3>
                      <p className="text-gray-400 text-sm">Apuração do Lucro Real (Adições e Exclusões)</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <Card title="Ajustes do Lucro Líquido">
                          <div className="space-y-2 mb-4">
                              <div className="flex gap-2">
                                  <Input label="Descrição do Ajuste" placeholder="Ex: Multas" className="flex-1" />
                                  <Input label="Valor" type="number" placeholder="0.00" className="w-32" />
                                  <div className="flex flex-col gap-1 w-32">
                                      <label className="text-sm">Tipo</label>
                                      <select className="px-2 py-2 rounded border bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600"><option>Adição</option><option>Exclusão</option></select>
                                  </div>
                                  <button className="mt-6 bg-gold text-slate-900 p-2 rounded hover:scale-105"><Plus size={18}/></button>
                              </div>
                          </div>
                          <table className="w-full text-sm">
                              <thead><tr className="border-b"><th className="text-left">Descrição</th><th className="text-right">Valor</th><th className="text-center">Tipo</th></tr></thead>
                              <tbody>
                                  {lalurEntries.map((l, i) => (
                                      <tr key={i} className="border-b border-gray-100 dark:border-slate-800">
                                          <td className="py-2">{l.desc}</td>
                                          <td className="py-2 text-right">{l.val.toFixed(2)}</td>
                                          <td className="py-2 text-center"><span className={`text-xs font-bold px-2 py-1 rounded ${l.type === 'ADICAO' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'}`}>{l.type}</span></td>
                                      </tr>
                                  ))}
                              </tbody>
                          </table>
                      </Card>
                      <Card title="Demonstrativo de Cálculo">
                          <div className="space-y-4 font-mono text-sm">
                              <div className="flex justify-between border-b pb-2"><span>1. Lucro Contábil (DRE)</span><span className="font-bold">{lucroContabil.toFixed(2)}</span></div>
                              <div className="flex justify-between text-blue-600"><span>2. (+) Adições</span><span>{totalAdicoes.toFixed(2)}</span></div>
                              <div className="flex justify-between text-orange-600"><span>3. (-) Exclusões</span><span>({totalExclusoes.toFixed(2)})</span></div>
                              <div className="flex justify-between pt-4 border-t-2 border-black dark:border-white text-lg font-bold">
                                  <span>(=) LUCRO REAL</span>
                                  <span className={lucroRealBase > 0 ? 'text-green-600' : 'text-red-600'}>{lucroRealBase.toFixed(2)}</span>
                              </div>
                              <div className="mt-4 p-4 bg-slate-100 dark:bg-slate-900 rounded">
                                  <p className="text-xs text-gray-500">Base para IRPJ (15% + 10%) e CSLL (9%)</p>
                              </div>
                          </div>
                      </Card>
                  </div>
              </div>
          );
      }

      if (subView === 'AUDITORIA') {
          const debits = getFilteredEntries().filter(e => e.type === 'D').reduce((a,b) => a+b.value, 0);
          const credits = getFilteredEntries().filter(e => e.type === 'C').reduce((a,b) => a+b.value, 0);
          const diff = debits - credits;
          
          return (
              <Card title="Auditoria de Integridade">
                  <div className={`p-6 rounded-lg text-center ${diff === 0 ? 'bg-green-50 border border-green-200 text-green-800' : 'bg-red-50 border border-red-200 text-red-800'}`}>
                      {diff === 0 ? <Activity size={48} className="mx-auto mb-2 text-green-600"/> : <AlertTriangle size={48} className="mx-auto mb-2 text-red-600"/>}
                      <h3 className="text-xl font-bold">{diff === 0 ? 'Integridade Validada' : 'Inconsistência Detectada'}</h3>
                      <p>Método das Partidas Dobradas</p>
                      <div className="flex justify-center gap-8 mt-4 font-mono text-sm">
                          <div><span className="block text-gray-500">Total Débitos</span>{debits.toFixed(2)}</div>
                          <div><span className="block text-gray-500">Total Créditos</span>{credits.toFixed(2)}</div>
                          <div className="font-bold"><span className="block text-gray-500">Diferença</span>{diff.toFixed(2)}</div>
                      </div>
                  </div>
              </Card>
          );
      }

      return (
          <div className="text-center py-10 text-gray-500">
              {subView === 'ZERAMENTO' && <p>Rotina de Encerramento do Exercício Social (Transferência para Lucros/Prejuízos Acumulados).</p>}
              {subView === 'IMPORTACAO' && <p>Importação de Arquivos (Layout Dominio, Alterdata, Contmatic).</p>}
          </div>
      );
  };

  // --- MAIN LAYOUT ---
  return (
    <div className="flex flex-col h-full relative">
       {/* Top Navigation Bar */}
       <div className="bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 px-4 flex items-center gap-2 mb-6 rounded-lg shadow-sm">
           <NavDropdown 
             id="ARQUIVOS" 
             label="Arquivos (Cadastros)" 
             icon={<Archive size={16} />} 
             items={[
                 { id: 'PLANO_CONTAS', label: 'Plano de Contas' },
                 { id: 'HISTORICOS', label: 'Históricos Padrão' },
                 { id: 'NOTAS_EXPLICATIVAS', label: 'Notas Explicativas' },
                 { id: 'CONFIG_INTEGRACAO', label: 'Config. Integração' }
             ]} 
           />
           <NavDropdown 
             id="MOVIMENTOS" 
             label="Movimentos" 
             icon={<RefreshCw size={16} />} 
             items={[
                 { id: 'LANCAMENTOS', label: 'Lançamentos (Diário)' },
                 { id: 'CONCILIACAO', label: 'Conciliação Bancária' },
                 { id: 'ROTINAS_AUTO', label: 'Rotinas Automáticas' }
             ]} 
           />
           <NavDropdown 
             id="RELATORIOS" 
             label="Relatórios Oficiais" 
             icon={<Printer size={16} />} 
             items={[
                 { id: 'LIVROS', label: 'Diário e Razão' },
                 { id: 'DEMONSTRATIVOS', label: 'Balanço / DRE / DLPA' },
                 { id: 'ACOMPANHAMENTOS', label: 'Analíticos de Conferência' }
             ]} 
           />
           <NavDropdown 
             id="UTILITARIOS" 
             label="Utilitários" 
             icon={<Layers size={16} />} 
             items={[
                 { id: 'ZERAMENTO', label: 'Encerramento (Zeramento)' },
                 { id: 'CUSTOS', label: 'Apuração de Custos' },
                 { id: 'AUDITORIA', label: 'Auditoria de Saldos' },
                 { id: 'LALUR', label: 'e-LALUR (Lucro Real)' },
                 { id: 'IMPORTACAO', label: 'Importação/Exportação' }
             ]} 
           />
       </div>

       {/* Content Area */}
       <div className="flex-1">
           {activePillar === 'ARQUIVOS' && renderArquivos()}
           {activePillar === 'MOVIMENTOS' && renderMovimentos()}
           {activePillar === 'RELATORIOS' && renderRelatorios()}
           {activePillar === 'UTILITARIOS' && renderUtilitarios()}
       </div>
    </div>
  );
};
