
import React, { useState } from 'react';
import { UserRole, FeeContract, OfficeTransaction } from '../../types';
import { MOCK_FEE_CONTRACTS, MOCK_OFFICE_TRANSACTIONS } from '../../constants';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { 
  Briefcase, DollarSign, Wallet, FileText, Landmark, RefreshCw, 
  ChevronDown, Search, AlertCircle, Plus, CheckCircle2, TrendingUp,
  CreditCard, Banknote, ShieldAlert, BarChart3, Calculator
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

interface FeesModuleProps {
  userRole: UserRole;
  onNavigateHome: () => void;
}

export const FeesModule: React.FC<FeesModuleProps> = ({ userRole, onNavigateHome }) => {
  // SECURITY CHECK
  if (userRole !== UserRole.ADMIN) {
      return (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center animate-fadeIn">
              <ShieldAlert size={64} className="text-red-500 mb-4" />
              <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">Acesso Negado</h2>
              <p className="text-gray-500 mb-6">Este módulo é exclusivo para a gestão administrativa do escritório.</p>
              <button 
                onClick={onNavigateHome}
                className="bg-slate-900 text-gold px-6 py-2 rounded font-bold hover:bg-slate-800 transition-colors"
              >
                Voltar ao Início
              </button>
          </div>
      );
  }

  const [activePillar, setActivePillar] = useState<'HONORARIOS' | 'PROCESSOS' | 'MOVIMENTACAO' | 'RELATORIOS'>('HONORARIOS');
  const [subView, setSubView] = useState<string>('CONTRATOS');
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  
  // State
  const [contracts, setContracts] = useState<FeeContract[]>(MOCK_FEE_CONTRACTS);
  const [officeTransactions, setOfficeTransactions] = useState<OfficeTransaction[]>(MOCK_OFFICE_TRANSACTIONS);
  const [notification, setNotification] = useState<string | null>(null);

  // Simulation State
  const [simParams, setSimParams] = useState({ employees: 5, revenue: 50000, complexity: 'MEDIA' });

  const showNotification = (msg: string) => {
      setNotification(msg);
      setTimeout(() => setNotification(null), 3000);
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
                className="absolute left-0 top-full w-64 bg-white dark:bg-slate-900 shadow-xl border border-gray-200 dark:border-slate-700 z-50 rounded-b-lg overflow-hidden animate-fadeIn"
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

  const renderHonorarios = () => {
      if (subView === 'CONTRATOS') {
          return (
              <div className="space-y-6 animate-fadeIn">
                  <div className="flex justify-between items-center bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700">
                      <div>
                          <h3 className="font-bold text-gray-800 dark:text-white">Gestão de Contratos</h3>
                          <p className="text-sm text-gray-500">Clientes Ativos e Recorrentes</p>
                      </div>
                      <button className="bg-gold text-slate-900 px-4 py-2 rounded font-bold flex items-center gap-2 hover:bg-yellow-500 transition-colors">
                          <Plus size={18} /> Novo Contrato
                      </button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {contracts.map(contract => (
                          <div key={contract.id} className={`bg-white dark:bg-slate-800 p-6 rounded-lg shadow-sm border-l-4 ${contract.status === 'INADIMPLENTE' ? 'border-red-500' : 'border-green-500'} border-y border-r border-gray-200 dark:border-slate-700`}>
                              <div className="flex justify-between items-start mb-4">
                                  <h4 className="font-bold text-lg text-slate-800 dark:text-gray-100">{contract.companyName}</h4>
                                  <span className={`text-[10px] px-2 py-1 rounded font-bold uppercase ${contract.status === 'INADIMPLENTE' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>{contract.status}</span>
                              </div>
                              <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                                  <div className="flex justify-between"><span>Valor Mensal:</span><span className="font-bold text-slate-900 dark:text-white">R$ {contract.monthlyValue.toFixed(2)}</span></div>
                                  <div className="flex justify-between"><span>Vencimento:</span><span>Dia {contract.dueDateDay}</span></div>
                                  <div className="flex justify-between"><span>Reajuste:</span><span>{new Date(contract.lastReadjustment).toLocaleDateString()}</span></div>
                              </div>
                              {contract.status === 'INADIMPLENTE' && (
                                  <div className="mt-4 p-2 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 text-xs rounded flex items-center gap-2">
                                      <AlertCircle size={14} />
                                      {contract.pendingMonths} mensalidades em aberto.
                                  </div>
                              )}
                              <div className="mt-4 pt-4 border-t border-gray-100 dark:border-slate-700 flex justify-end gap-2">
                                  <button className="text-xs text-blue-600 hover:underline">Histórico</button>
                                  <button className="text-xs text-gold hover:underline">Reajustar</button>
                              </div>
                          </div>
                      ))}
                  </div>
              </div>
          );
      }
      if (subView === 'INADIMPLENCIA') return (
          <Card title="Gestão de Inadimplência">
               <div className="bg-red-50 dark:bg-red-900/10 p-6 rounded-lg border border-red-200 dark:border-red-800 text-center mb-6">
                   <h3 className="text-2xl font-bold text-red-800 dark:text-red-300">R$ 1.600,00</h3>
                   <p className="text-red-600 dark:text-red-400 text-sm">Total Vencido (Cobrança Pendente)</p>
               </div>
               <table className="w-full text-sm text-left">
                   <thead className="bg-gray-100 dark:bg-slate-900 font-bold uppercase text-gray-600 dark:text-gray-400">
                       <tr><th className="px-4 py-2">Cliente</th><th className="px-4 py-2">Meses</th><th className="px-4 py-2">Valor Base</th><th className="px-4 py-2">Multa/Juros</th><th className="px-4 py-2 text-right">Total</th><th className="px-4 py-2 text-center">Ação</th></tr>
                   </thead>
                   <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                       {contracts.filter(c => c.status === 'INADIMPLENTE').map(c => {
                           const juros = c.monthlyValue * c.pendingMonths * 0.05; // 5% mock interest
                           return (
                               <tr key={c.id}>
                                   <td className="px-4 py-2">{c.companyName}</td>
                                   <td className="px-4 py-2">{c.pendingMonths}</td>
                                   <td className="px-4 py-2">R$ {(c.monthlyValue * c.pendingMonths).toFixed(2)}</td>
                                   <td className="px-4 py-2 text-red-500">+ R$ {juros.toFixed(2)}</td>
                                   <td className="px-4 py-2 text-right font-bold">R$ {(c.monthlyValue * c.pendingMonths + juros).toFixed(2)}</td>
                                   <td className="px-4 py-2 text-center">
                                       <button onClick={() => showNotification('Cobrança enviada por e-mail e WhatsApp!')} className="bg-green-600 text-white px-2 py-1 rounded text-xs font-bold hover:bg-green-700">Reenviar Boleto</button>
                                   </td>
                               </tr>
                           )
                       })}
                   </tbody>
               </table>
          </Card>
      );
      if (subView === 'EXTRAS') return (
          <Card title="Serviços Extras e Eventuais">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <Input label="Cliente" placeholder="Selecione..." />
                  <Input label="Descrição do Serviço" placeholder="Ex: Alteração Contratual" />
                  <Input label="Valor (R$)" type="number" />
              </div>
              <button onClick={() => showNotification('Serviço extra lançado para faturamento!')} className="bg-slate-900 text-gold px-4 py-2 rounded font-bold text-sm">Lançar no Próximo Faturamento</button>
          </Card>
      )
      return null;
  };

  const renderProcessos = () => {
      if (subView === 'FATURAMENTO') return (
          <div className="space-y-6 animate-fadeIn">
              <div className="bg-slate-900 p-6 rounded-lg text-white shadow-xl flex justify-between items-center">
                  <div>
                      <h3 className="text-xl font-bold flex items-center gap-2"><RefreshCw className="text-gold"/> Faturamento em Lote</h3>
                      <p className="text-gray-400 text-sm">Competência: {new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric'})}</p>
                  </div>
                  <button onClick={() => showNotification('Processo de faturamento iniciado. Boletos sendo gerados...')} className="bg-gold text-slate-900 px-6 py-3 rounded font-bold shadow-lg hover:bg-yellow-500 transition-colors animate-pulse">
                      Gerar Faturamento Mensal
                  </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card title="Boletos e Notas Fiscais">
                      <div className="space-y-4">
                          <button className="w-full text-left p-3 border rounded hover:bg-gray-50 dark:hover:bg-slate-800 flex justify-between items-center">
                              <span>Emissão de NFS-e (Prefeitura)</span>
                              <FileText size={16} className="text-gray-400"/>
                          </button>
                          <button className="w-full text-left p-3 border rounded hover:bg-gray-50 dark:hover:bg-slate-800 flex justify-between items-center">
                              <span>Remessa Bancária (CNAB 400/240)</span>
                              <Banknote size={16} className="text-gray-400"/>
                          </button>
                          <button className="w-full text-left p-3 border rounded hover:bg-gray-50 dark:hover:bg-slate-800 flex justify-between items-center">
                              <span>Reemissão / Segunda Via</span>
                              <RefreshCw size={16} className="text-gray-400"/>
                          </button>
                      </div>
                  </Card>
                  <Card title="Integração e-CAC">
                       <div className="p-4 bg-gray-50 dark:bg-slate-900 rounded border border-gray-200 dark:border-slate-700 text-center">
                           <Landmark size={48} className="mx-auto text-gray-400 mb-2"/>
                           <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Acesse o portal e-CAC para verificar pagamentos de DARF Previdenciário.</p>
                           <button className="text-blue-600 hover:underline text-sm font-bold">Abrir Portal e-CAC</button>
                       </div>
                  </Card>
              </div>
          </div>
      );
      if (subView === 'FINANCEIRO_INTERNO') {
          const receita = officeTransactions.filter(t => t.type === 'RECEITA').reduce((acc, t) => acc + t.value, 0);
          const despesa = officeTransactions.filter(t => t.type === 'DESPESA').reduce((acc, t) => acc + t.value, 0);
          return (
              <div className="space-y-6 animate-fadeIn">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="bg-white dark:bg-slate-800 p-6 rounded shadow border-b-4 border-green-500">
                          <span className="text-xs text-gray-500 uppercase font-bold">Receitas do Mês</span>
                          <p className="text-2xl font-bold text-green-600">R$ {receita.toFixed(2)}</p>
                      </div>
                      <div className="bg-white dark:bg-slate-800 p-6 rounded shadow border-b-4 border-red-500">
                          <span className="text-xs text-gray-500 uppercase font-bold">Despesas do Mês</span>
                          <p className="text-2xl font-bold text-red-600">R$ {despesa.toFixed(2)}</p>
                      </div>
                      <div className="bg-slate-900 p-6 rounded shadow border-b-4 border-gold text-white">
                          <span className="text-xs text-gold uppercase font-bold">Saldo Operacional</span>
                          <p className="text-2xl font-bold">R$ {(receita - despesa).toFixed(2)}</p>
                      </div>
                  </div>
                  <Card title="Contas a Pagar e Receber (Escritório)">
                       <table className="w-full text-sm text-left">
                           <thead className="bg-gray-100 dark:bg-slate-900 text-gray-600 dark:text-gray-400 uppercase font-bold">
                               <tr><th className="px-4 py-2">Data</th><th className="px-4 py-2">Descrição</th><th className="px-4 py-2">Categoria</th><th className="px-4 py-2 text-right">Valor</th><th className="px-4 py-2 text-center">Status</th></tr>
                           </thead>
                           <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                               {officeTransactions.map(t => (
                                   <tr key={t.id}>
                                       <td className="px-4 py-2">{new Date(t.date).toLocaleDateString()}</td>
                                       <td className="px-4 py-2">{t.description}</td>
                                       <td className="px-4 py-2 text-xs text-gray-500">{t.category}</td>
                                       <td className={`px-4 py-2 text-right font-bold ${t.type === 'RECEITA' ? 'text-green-600' : 'text-red-600'}`}>
                                           {t.type === 'DESPESA' ? '-' : ''} R$ {t.value.toFixed(2)}
                                       </td>
                                       <td className="px-4 py-2 text-center">
                                           <span className={`px-2 py-1 rounded text-[10px] font-bold ${t.status === 'PAGO' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{t.status}</span>
                                       </td>
                                   </tr>
                               ))}
                           </tbody>
                       </table>
                  </Card>
              </div>
          )
      }
      return null;
  }

  const renderMovimentacao = () => {
      if (subView === 'CONCILIACAO') return (
          <Card title="Conciliação Bancária (OFX)">
              <div className="border-2 border-dashed border-gray-300 dark:border-slate-700 rounded-lg p-8 text-center bg-gray-50 dark:bg-slate-900">
                  <Banknote size={48} className="mx-auto text-gray-400 mb-4"/>
                  <p className="text-gray-600 dark:text-gray-300 font-bold">Arraste o arquivo .OFX ou .CSV do banco aqui</p>
                  <p className="text-sm text-gray-400 mt-2">Identificação automática de pagamentos de honorários</p>
                  <button className="mt-4 bg-slate-800 text-white px-4 py-2 rounded text-sm hover:bg-slate-700">Selecionar Arquivo</button>
              </div>
          </Card>
      );
      if (subView === 'CHEQUES') return (
          <Card title="Controle de Cheques">
              <div className="text-center py-10 text-gray-500">Nenhum cheque em custódia no momento.</div>
          </Card>
      );
      return null;
  }

  const renderRelatorios = () => {
      if (subView === 'RENTABILIDADE') return (
          <div className="space-y-6 animate-fadeIn">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card title="Faturamento por Tipo de Serviço">
                       <div className="h-64">
                           <ResponsiveContainer>
                               <PieChart>
                                   <Pie data={[{name: 'Recorrente', value: 85}, {name: 'Eventual', value: 15}]} cx="50%" cy="50%" innerRadius={60} outerRadius={80} dataKey="value">
                                       <Cell fill="#0f172a" />
                                       <Cell fill="#c5a059" />
                                   </Pie>
                                   <Tooltip />
                                   <Legend />
                               </PieChart>
                           </ResponsiveContainer>
                       </div>
                  </Card>
                  <Card title="Análise de Rentabilidade (Honorário vs. Custo Hora)">
                       <div className="h-64 flex items-center justify-center text-gray-500 text-sm">
                           O gráfico será gerado após o fechamento das horas do Módulo DP.
                       </div>
                  </Card>
              </div>
          </div>
      );
      if (subView === 'SIMULADOR') {
          const suggestedFee = (simParams.employees * 50) + (simParams.revenue * 0.005) + (simParams.complexity === 'ALTA' ? 500 : 200);
          return (
              <Card title="Simulador de Honorários">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                      <Input label="Nº Funcionários" type="number" value={simParams.employees} onChange={e => setSimParams({...simParams, employees: parseInt(e.target.value)})} />
                      <Input label="Faturamento Mensal (R$)" type="number" value={simParams.revenue} onChange={e => setSimParams({...simParams, revenue: parseFloat(e.target.value)})} />
                      <div className="flex flex-col gap-1">
                          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Complexidade Fiscal</label>
                          <select value={simParams.complexity} onChange={e => setSimParams({...simParams, complexity: e.target.value})} className="px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600">
                              <option value="BAIXA">Baixa (Simples)</option>
                              <option value="MEDIA">Média (Presumido)</option>
                              <option value="ALTA">Alta (Lucro Real/Importação)</option>
                          </select>
                      </div>
                  </div>
                  <div className="bg-slate-900 text-white p-6 rounded-lg text-center">
                      <span className="text-gold text-xs font-bold uppercase tracking-widest">Honorário Sugerido</span>
                      <p className="text-4xl font-serif font-bold mt-2">R$ {suggestedFee.toFixed(2)}</p>
                      <p className="text-gray-400 text-xs mt-2">*Baseado nos custos operacionais atuais do escritório.</p>
                  </div>
              </Card>
          )
      }
      return null;
  }

  return (
    <div className="flex flex-col h-full relative">
       {/* Top Navigation Bar */}
       <div className="bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 px-4 flex items-center gap-2 mb-6 rounded-lg shadow-sm">
           <div className="flex items-center gap-2 px-4 py-3 border-r border-gray-200 dark:border-slate-700 mr-2">
               <ShieldAlert className="text-red-600" size={20} />
               <span className="text-sm font-bold text-slate-800 dark:text-white uppercase tracking-wider">Área Admin</span>
           </div>

           <NavDropdown 
             id="HONORARIOS" 
             label="Honorários" 
             icon={<Briefcase size={16} />} 
             items={[
                 { id: 'CONTRATOS', label: 'Gestão de Contratos' },
                 { id: 'INADIMPLENCIA', label: 'Inadimplência' },
                 { id: 'EXTRAS', label: 'Serviços Extras' }
             ]} 
           />
           <NavDropdown 
             id="PROCESSOS" 
             label="Faturamento & Financeiro" 
             icon={<Wallet size={16} />} 
             items={[
                 { id: 'FATURAMENTO', label: 'Emissão de Cobranças' },
                 { id: 'FINANCEIRO_INTERNO', label: 'Contas a Pagar/Receber' }
             ]} 
           />
           <NavDropdown 
             id="MOVIMENTACAO" 
             label="Movimentação Bancária" 
             icon={<CreditCard size={16} />} 
             items={[
                 { id: 'CONCILIACAO', label: 'Importar Extrato (OFX)' },
                 { id: 'CHEQUES', label: 'Controle de Cheques' }
             ]} 
           />
           <NavDropdown 
             id="RELATORIOS" 
             label="Relatórios & Ferramentas" 
             icon={<BarChart3 size={16} />} 
             items={[
                 { id: 'RENTABILIDADE', label: 'Rentabilidade do Escritório' },
                 { id: 'SIMULADOR', label: 'Simulador de Preços' }
             ]} 
           />
       </div>

       {notification && ( <div className="fixed top-6 right-6 z-50 animate-bounce-in bg-green-500 text-white p-4 rounded shadow-lg flex items-center gap-2"> <CheckCircle2 size={20} /> {notification} </div> )}

       {/* Content Area */}
       <div className="flex-1">
           {activePillar === 'HONORARIOS' && renderHonorarios()}
           {activePillar === 'PROCESSOS' && renderProcessos()}
           {activePillar === 'MOVIMENTACAO' && renderMovimentacao()}
           {activePillar === 'RELATORIOS' && renderRelatorios()}
       </div>
    </div>
  );
};
