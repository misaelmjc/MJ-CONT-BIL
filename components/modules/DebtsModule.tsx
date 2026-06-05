
import React, { useState } from 'react';
import { UserRole, Company, InstallmentPlan, InstallmentItem, TaxDebt, ActiveDebt, DebtAgency } from '../../types';
import { MOCK_PLANS, MOCK_INSTALLMENTS, MOCK_OPEN_DEBTS, MOCK_ACTIVE_DEBTS } from '../../constants';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { 
  FileWarning, 
  Landmark, 
  CalendarClock, 
  Gavel, 
  ChevronDown, 
  Plus, 
  Search, 
  CheckCircle2, 
  AlertTriangle,
  History,
  TrendingDown,
  Edit2,
  Save,
  X,
  Mail,
  MoreVertical
} from 'lucide-react';

interface DebtsModuleProps {
  userRole: UserRole;
  company: Company;
}

export const DebtsModule: React.FC<DebtsModuleProps> = ({ userRole, company }) => {
  const isAdmin = userRole === UserRole.ADMIN;
  const [activePillar, setActivePillar] = useState<'PARCELAMENTOS' | 'SITUACAO_FISCAL' | 'DIVIDA_ATIVA' | 'DASHBOARD'>('DASHBOARD');
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  // State Management
  const [plans, setPlans] = useState<InstallmentPlan[]>(MOCK_PLANS.filter(p => p.companyId === company.id));
  const [installments, setInstallments] = useState<InstallmentItem[]>(MOCK_INSTALLMENTS);
  const [openDebts, setOpenDebts] = useState<TaxDebt[]>(MOCK_OPEN_DEBTS.filter(d => d.companyId === company.id));
  const [activeDebts, setActiveDebts] = useState<ActiveDebt[]>(MOCK_ACTIVE_DEBTS.filter(a => a.companyId === company.id));

  // Temporary State for Creations
  const [newPlan, setNewPlan] = useState<Partial<InstallmentPlan>>({ taxType: '', agency: 'RFB', totalValue: 0, installmentsCount: 0, startDate: '' });
  const [isCreatingPlan, setIsCreatingPlan] = useState(false);
  
  // Selection
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [editingInstallmentId, setEditingInstallmentId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState<string>('');

  const showNotification = (msg: string) => {
      setNotification(msg);
      setTimeout(() => setNotification(null), 3000);
  };

  const NavDropdown = ({ label, id, icon, onClick }: any) => (
    <button 
        onClick={() => { setActivePillar(id); if(onClick) onClick(); }}
        className={`flex items-center gap-2 px-4 py-3 text-sm font-bold transition-colors ${activePillar === id ? 'text-gold bg-slate-900 border-b-2 border-gold' : 'text-gray-600 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
    >
        {icon} {label}
    </button>
  );

  // --- ACTIONS ---

  const handleCreatePlan = () => {
    if(newPlan.taxType && newPlan.totalValue && newPlan.installmentsCount && newPlan.startDate) {
        const planId = Math.random().toString(36).substr(2, 9);
        const plan: InstallmentPlan = {
            id: planId,
            companyId: company.id,
            taxType: newPlan.taxType!,
            agency: newPlan.agency as DebtAgency,
            totalValue: newPlan.totalValue!,
            installmentsCount: newPlan.installmentsCount!,
            startDate: newPlan.startDate!,
            status: 'ATIVO',
            processNumber: newPlan.processNumber
        };

        // Generate Installments Logic
        const generatedInstallments: InstallmentItem[] = [];
        const baseValue = newPlan.totalValue! / newPlan.installmentsCount!;
        const startDate = new Date(newPlan.startDate!);

        for (let i = 0; i < newPlan.installmentsCount!; i++) {
            const dueDate = new Date(startDate);
            dueDate.setMonth(startDate.getMonth() + i);
            
            generatedInstallments.push({
                id: Math.random().toString(36).substr(2, 9),
                planId: planId,
                number: i + 1,
                dueDate: dueDate.toISOString().split('T')[0],
                originalValue: baseValue,
                updatedValue: baseValue,
                status: 'A_VENCER'
            });
        }

        setPlans([...plans, plan]);
        setInstallments([...installments, ...generatedInstallments]);
        setIsCreatingPlan(false);
        setNewPlan({ taxType: '', agency: 'RFB', totalValue: 0, installmentsCount: 0, startDate: '' });
        showNotification('Parcelamento consolidado gerado com sucesso!');
    }
  };

  const handlePayInstallment = (id: string) => {
      setInstallments(prev => prev.map(i => i.id === id ? { ...i, status: 'PAGO', paidDate: new Date().toISOString() } : i));
      showNotification('Parcela baixada com sucesso.');
  };

  const handleUpdateInstallmentValue = (id: string) => {
      const val = parseFloat(editingValue);
      if(!isNaN(val)) {
          setInstallments(prev => prev.map(i => i.id === id ? { ...i, updatedValue: val } : i));
          setEditingInstallmentId(null);
          showNotification('Valor atualizado (SELIC/Juros).');
      }
  };

  // --- RENDERERS ---

  const renderDashboard = () => {
      const totalDebt = plans.reduce((acc, p) => acc + p.totalValue, 0) + openDebts.reduce((acc, d) => acc + d.value, 0) + activeDebts.reduce((acc, a) => acc + a.value, 0);
      const overdueInstallments = installments.filter(i => i.status === 'VENCIDO' && plans.some(p => p.id === i.planId && p.companyId === company.id));
      const nextInstallment = installments
        .filter(i => i.status === 'A_VENCER' && plans.some(p => p.id === i.planId && p.companyId === company.id))
        .sort((a,b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())[0];

      return (
          <div className="space-y-6 animate-fadeIn">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-slate-900 text-white p-6 rounded-lg shadow-lg border-l-4 border-gold">
                      <h4 className="text-gray-400 text-xs font-bold uppercase tracking-widest">Endividamento Tributário Total</h4>
                      <p className="text-3xl font-serif font-bold mt-2">R$ {totalDebt.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</p>
                      <p className="text-xs text-gray-500 mt-1">Soma de Parcelamentos, Pendências e Dívida Ativa.</p>
                  </div>
                  <div className={`p-6 rounded-lg shadow-lg border-l-4 ${overdueInstallments.length > 0 ? 'bg-red-50 dark:bg-red-900/20 border-red-500 text-red-800 dark:text-red-300' : 'bg-green-50 dark:bg-green-900/20 border-green-500 text-green-800 dark:text-green-300'}`}>
                      <h4 className="text-xs font-bold uppercase tracking-widest">Regularidade Fiscal</h4>
                      <div className="flex items-center gap-2 mt-2">
                          {overdueInstallments.length > 0 ? <AlertTriangle size={32} /> : <CheckCircle2 size={32} />}
                          <span className="text-xl font-bold">{overdueInstallments.length > 0 ? `${overdueInstallments.length} Parcelas Vencidas` : 'Nenhuma Pendência Vencida'}</span>
                      </div>
                  </div>
                  <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700">
                      <h4 className="text-gray-500 text-xs font-bold uppercase tracking-widest">Próximo Vencimento</h4>
                      {nextInstallment ? (
                          <div className="mt-2">
                              <p className="text-xl font-bold text-slate-800 dark:text-white">{new Date(nextInstallment.dueDate).toLocaleDateString()}</p>
                              <p className="text-sm text-gold font-bold">R$ {nextInstallment.updatedValue.toFixed(2)}</p>
                          </div>
                      ) : (
                          <p className="mt-2 text-sm text-gray-400">Sem previsões futuras.</p>
                      )}
                  </div>
              </div>

              {isAdmin && (
                  <div className="flex justify-end">
                      <button onClick={() => showNotification('Notificação enviada ao cliente com sucesso!')} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded shadow hover:bg-blue-700 transition-colors text-sm font-bold">
                          <Mail size={16} /> Notificar Cliente (Cobrança)
                      </button>
                  </div>
              )}
          </div>
      );
  };

  const renderParcelamentos = () => {
      if (selectedPlanId) {
          const plan = plans.find(p => p.id === selectedPlanId);
          const items = installments.filter(i => i.planId === selectedPlanId).sort((a,b) => a.number - b.number);
          
          return (
              <div className="space-y-6 animate-fadeIn">
                  <button onClick={() => setSelectedPlanId(null)} className="text-sm text-gray-500 hover:text-gold mb-2 flex items-center gap-1">← Voltar para lista</button>
                  <Card title={`Detalhes: ${plan?.taxType} (${plan?.processNumber || 'S/N'})`}>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 bg-slate-50 dark:bg-slate-900 p-4 rounded border border-gray-200 dark:border-slate-700">
                          <div><span className="text-xs text-gray-500 block">Órgão</span><span className="font-bold">{plan?.agency}</span></div>
                          <div><span className="text-xs text-gray-500 block">Valor Consolidado</span><span className="font-bold">R$ {plan?.totalValue.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span></div>
                          <div><span className="text-xs text-gray-500 block">Parcelas</span><span className="font-bold">{plan?.installmentsCount}x</span></div>
                          <div><span className="text-xs text-gray-500 block">Status</span><span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded font-bold">{plan?.status}</span></div>
                      </div>

                      <div className="overflow-x-auto">
                          <table className="w-full text-sm text-left">
                              <thead className="bg-gray-100 dark:bg-slate-950 text-gray-600 dark:text-gray-400 uppercase font-bold">
                                  <tr>
                                      <th className="px-4 py-2">Parc.</th>
                                      <th className="px-4 py-2">Vencimento</th>
                                      <th className="px-4 py-2">Valor Base</th>
                                      <th className="px-4 py-2">Valor Atual (SELIC)</th>
                                      <th className="px-4 py-2 text-center">Status</th>
                                      {isAdmin && <th className="px-4 py-2 text-right">Ações</th>}
                                  </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                                  {items.map(item => (
                                      <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                                          <td className="px-4 py-2">{item.number}</td>
                                          <td className="px-4 py-2">{new Date(item.dueDate).toLocaleDateString()}</td>
                                          <td className="px-4 py-2 text-gray-500">R$ {item.originalValue.toFixed(2)}</td>
                                          <td className="px-4 py-2 font-bold text-slate-800 dark:text-white">
                                              {editingInstallmentId === item.id ? (
                                                  <div className="flex gap-1">
                                                      <input autoFocus type="number" className="w-20 border rounded px-1 text-sm bg-white dark:bg-slate-900" value={editingValue} onChange={e => setEditingValue(e.target.value)} />
                                                      <button onClick={() => handleUpdateInstallmentValue(item.id)} className="text-green-600"><CheckCircle2 size={16}/></button>
                                                      <button onClick={() => setEditingInstallmentId(null)} className="text-red-500"><X size={16}/></button>
                                                  </div>
                                              ) : (
                                                  <div className="flex items-center gap-2 group">
                                                      <span>R$ {item.updatedValue.toFixed(2)}</span>
                                                      {isAdmin && item.status !== 'PAGO' && <button onClick={() => { setEditingInstallmentId(item.id); setEditingValue(item.updatedValue.toString()); }} className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-gold"><Edit2 size={12}/></button>}
                                                  </div>
                                              )}
                                          </td>
                                          <td className="px-4 py-2 text-center">
                                              <span className={`px-2 py-1 rounded text-[10px] font-bold ${
                                                  item.status === 'PAGO' ? 'bg-green-100 text-green-700' : 
                                                  item.status === 'VENCIDO' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                                              }`}>
                                                  {item.status.replace('_', ' ')}
                                              </span>
                                          </td>
                                          {isAdmin && (
                                              <td className="px-4 py-2 text-right">
                                                  {item.status !== 'PAGO' && (
                                                      <button onClick={() => handlePayInstallment(item.id)} className="bg-slate-900 text-gold px-2 py-1 rounded text-xs font-bold hover:bg-slate-700">Baixar</button>
                                                  )}
                                              </td>
                                          )}
                                      </tr>
                                  ))}
                              </tbody>
                          </table>
                      </div>
                  </Card>
              </div>
          );
      }

      return (
          <div className="space-y-6 animate-fadeIn">
              {isAdmin && (
                  <div className="flex justify-between items-center bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700">
                      <div>
                          <h3 className="font-bold text-gray-800 dark:text-white">Gestão de Parcelamentos</h3>
                          <p className="text-sm text-gray-500">Controle de acordos firmados (RFB, PGFN)</p>
                      </div>
                      <button onClick={() => setIsCreatingPlan(true)} className="bg-gold text-slate-900 px-4 py-2 rounded font-bold flex items-center gap-2 hover:bg-yellow-500 transition-colors">
                          <Plus size={18} /> Novo Parcelamento
                      </button>
                  </div>
              )}

              {isCreatingPlan && (
                  <Card title="Cadastrar Novo Parcelamento">
                      <div className="space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              <Input label="Tipo de Imposto/Débito" placeholder="Ex: Simples Nacional 2023" value={newPlan.taxType} onChange={e => setNewPlan({...newPlan, taxType: e.target.value})} />
                              <div className="flex flex-col gap-1">
                                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Órgão</label>
                                  <select value={newPlan.agency} onChange={e => setNewPlan({...newPlan, agency: e.target.value as any})} className="px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600">
                                      <option value="RFB">Receita Federal (RFB)</option>
                                      <option value="PGFN">PGFN (Dívida Ativa)</option>
                                      <option value="SEFAZ">Secretaria Fazenda (Estadual)</option>
                                      <option value="PREFEITURA">Prefeitura (Municipal)</option>
                                  </select>
                              </div>
                              <Input label="Nº Processo/Recibo" value={newPlan.processNumber} onChange={e => setNewPlan({...newPlan, processNumber: e.target.value})} />
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              <Input label="Valor Consolidado (R$)" type="number" value={newPlan.totalValue} onChange={e => setNewPlan({...newPlan, totalValue: parseFloat(e.target.value)})} />
                              <Input label="Nº Parcelas" type="number" value={newPlan.installmentsCount} onChange={e => setNewPlan({...newPlan, installmentsCount: parseInt(e.target.value)})} />
                              <Input label="Data 1ª Parcela" type="date" value={newPlan.startDate} onChange={e => setNewPlan({...newPlan, startDate: e.target.value})} />
                          </div>
                          <div className="flex justify-end gap-2 pt-2">
                              <button onClick={() => setIsCreatingPlan(false)} className="px-4 py-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-700 rounded transition-colors">Cancelar</button>
                              <button onClick={handleCreatePlan} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded font-bold transition-colors">Gerar Cronograma</button>
                          </div>
                      </div>
                  </Card>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {plans.map(p => (
                      <div key={p.id} onClick={() => setSelectedPlanId(p.id)} className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700 cursor-pointer hover:border-gold transition-colors group relative overflow-hidden">
                          <div className="absolute top-0 right-0 bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded-bl text-[10px] font-bold text-gray-500">{p.agency}</div>
                          <h4 className="font-bold text-lg text-slate-800 dark:text-white mb-2">{p.taxType}</h4>
                          <p className="text-xs text-gray-500 mb-4">Proc: {p.processNumber || 'N/A'}</p>
                          <div className="flex justify-between items-end">
                              <div>
                                  <span className="text-xs text-gray-400 block">Saldo Devedor Estimado</span>
                                  <span className="text-xl font-bold text-slate-700 dark:text-gray-200">R$ {p.totalValue.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
                              </div>
                              <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded font-bold">{p.installmentsCount} Parcelas</span>
                          </div>
                      </div>
                  ))}
              </div>
          </div>
      );
  };

  const renderSituacaoFiscal = () => (
      <div className="space-y-6 animate-fadeIn">
          <Card title="Situação Fiscal (Espelho e-CAC)">
              <div className="bg-slate-100 dark:bg-slate-900 p-4 rounded border border-slate-200 dark:border-slate-800 mb-6 flex items-start gap-3">
                  <FileWarning className="text-orange-500 shrink-0 mt-1" />
                  <div className="text-sm text-gray-600 dark:text-gray-300">
                      <p className="font-bold">Atenção:</p>
                      <p>Os débitos listados abaixo são pendências que <strong>ainda não foram parceladas</strong> ou pagas. Eles impedem a emissão automática da CND (Certidão Negativa de Débitos).</p>
                  </div>
              </div>

              {isAdmin && (
                  <div className="mb-4 flex gap-2 justify-end">
                      <button className="text-xs bg-slate-800 text-white px-3 py-1.5 rounded hover:bg-slate-700 transition-colors flex items-center gap-1"><Plus size={14}/> Adicionar Pendência</button>
                  </div>
              )}

              <table className="w-full text-sm text-left">
                  <thead className="bg-gray-100 dark:bg-slate-950 text-gray-600 dark:text-gray-400 uppercase font-bold">
                      <tr>
                          <th className="px-4 py-2">Origem</th>
                          <th className="px-4 py-2">Natureza</th>
                          <th className="px-4 py-2">Vencimento</th>
                          <th className="px-4 py-2 text-right">Valor Original</th>
                          <th className="px-4 py-2 text-center">Impacto CND</th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                      {openDebts.map(d => (
                          <tr key={d.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                              <td className="px-4 py-2 font-bold text-slate-700 dark:text-gray-200">{d.origin}</td>
                              <td className="px-4 py-2 text-gray-500">{d.nature}</td>
                              <td className="px-4 py-2">{new Date(d.dueDate).toLocaleDateString()}</td>
                              <td className="px-4 py-2 text-right font-mono text-red-600">R$ {d.value.toFixed(2)}</td>
                              <td className="px-4 py-2 text-center">
                                  {d.blocksCND ? 
                                      <span className="bg-red-100 text-red-800 text-[10px] px-2 py-1 rounded font-bold">IMPEDITIVO</span> : 
                                      <span className="bg-yellow-100 text-yellow-800 text-[10px] px-2 py-1 rounded font-bold">ALERTA</span>
                                  }
                              </td>
                          </tr>
                      ))}
                  </tbody>
              </table>
          </Card>
      </div>
  );

  const renderDividaAtiva = () => (
      <div className="space-y-6 animate-fadeIn">
          <Card title="Controle de Dívida Ativa (CDA) e Execuções">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {activeDebts.map(a => (
                      <div key={a.id} className="border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-900/10 p-4 rounded-lg">
                          <div className="flex justify-between items-start mb-2">
                              <div>
                                  <span className="text-xs font-bold text-red-600 uppercase tracking-wide">{a.agency} - Dívida Ativa</span>
                                  <h4 className="font-bold text-lg text-slate-800 dark:text-white mt-1">{a.cdaNumber}</h4>
                              </div>
                              <span className="bg-red-200 text-red-900 text-xs px-2 py-1 rounded font-bold">{a.status}</span>
                          </div>
                          <div className="text-sm text-gray-600 dark:text-gray-300 space-y-1 mb-4">
                              <p>Valor Inscrito: <span className="font-bold">R$ {a.value.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span></p>
                              {a.processNumber && <p>Proc. Judicial: {a.processNumber}</p>}
                          </div>
                          {a.observations && (
                              <div className="bg-white dark:bg-slate-800 p-2 rounded text-xs text-gray-500 italic border border-gray-100 dark:border-slate-700">
                                  "{a.observations}"
                              </div>
                          )}
                          {isAdmin && (
                              <div className="mt-4 flex gap-2 justify-end">
                                  <button className="text-xs text-blue-600 hover:underline">Atualizar Status</button>
                                  <button className="text-xs text-blue-600 hover:underline">Anexar Defesa</button>
                              </div>
                          )}
                      </div>
                  ))}
              </div>
          </Card>
      </div>
  );

  return (
    <div className="flex flex-col h-full relative">
       {/* Top Navigation Bar */}
       <div className="bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 px-4 flex items-center gap-2 mb-6 rounded-lg shadow-sm overflow-x-auto">
           <NavDropdown id="DASHBOARD" label="Visão Geral" icon={<CalendarClock size={16} />} />
           <NavDropdown id="PARCELAMENTOS" label="Parcelamentos" icon={<Landmark size={16} />} onClick={() => setSelectedPlanId(null)} />
           <NavDropdown id="SITUACAO_FISCAL" label="Situação Fiscal (Pendências)" icon={<FileWarning size={16} />} />
           <NavDropdown id="DIVIDA_ATIVA" label="Dívida Ativa & Execuções" icon={<Gavel size={16} />} />
       </div>

       {notification && ( <div className="fixed top-6 right-6 z-50 animate-bounce-in bg-green-500 text-white p-4 rounded shadow-lg flex items-center gap-2"> <CheckCircle2 size={20} /> {notification} </div> )}

       {/* Content Area */}
       <div className="flex-1">
           {activePillar === 'DASHBOARD' && renderDashboard()}
           {activePillar === 'PARCELAMENTOS' && renderParcelamentos()}
           {activePillar === 'SITUACAO_FISCAL' && renderSituacaoFiscal()}
           {activePillar === 'DIVIDA_ATIVA' && renderDividaAtiva()}
       </div>
    </div>
  );
};
