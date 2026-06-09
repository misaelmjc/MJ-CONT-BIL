
import React, { useState } from 'react';
import { UserRole, Company, InstallmentPlan, InstallmentItem, TaxDebt, ActiveDebt, DebtAgency } from '../../types';
import { MOCK_PLANS, MOCK_INSTALLMENTS, MOCK_OPEN_DEBTS, MOCK_ACTIVE_DEBTS } from '../../constants';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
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
  MoreVertical,
  ClipboardList,
  Trash2,
  Download
} from 'lucide-react';

interface DebtsModuleProps {
  userRole: UserRole;
  company: Company;
}

export const DebtsModule: React.FC<DebtsModuleProps> = ({ userRole, company }) => {
  const isAdmin = userRole === UserRole.ADMIN;
  const [activePillar, setActivePillar] = useState<'PARCELAMENTOS' | 'SITUACAO_FISCAL' | 'DIVIDA_ATIVA' | 'DASHBOARD' | 'DIAGNOSTICO'>('DASHBOARD');
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  const [diagPercentage, setDiagPercentage] = useState<number>(85);
  const [diagStatus, setDiagStatus] = useState<'Regular' | 'Em Atenção' | 'Crítico' | 'Irregular'>('Regular');
  const [diagObs, setDiagObs] = useState<string>('Empresa em processo de regularização fiscal. Parcelamento do DAS aprovado, aguardando retorno da Receita sobre DARF. Recomenda-se acompanhamento quinzenal.');

  const [diagDebts, setDiagDebts] = useState<{ id: string, type: string, value: number, dueDate: string }[]>([
    { id: '1', type: 'DAS', value: 15000, dueDate: '2026-05-10' },
    { id: '2', type: 'DARF', value: 20000, dueDate: '2026-05-15' },
    { id: '3', type: 'ISS', value: 10000, dueDate: '2026-05-20' },
  ]);

  const [diagActions, setDiagActions] = useState<{ id: string, desc: string, status: string, resp: string, deadline: string }[]>([
    { id: '1', desc: 'Parcelamento DAS — solicitado', status: 'Concluída', resp: 'Mikael', deadline: '' },
    { id: '2', desc: 'DARF — aguardando análise', status: 'Em andamento', resp: '', deadline: '2026-06-15' },
    { id: '3', desc: 'ISS — proposta de pagamento', status: 'Não iniciada', resp: '', deadline: '2026-06-20' },
  ]);

  const [editingDiagField, setEditingDiagField] = useState<string | null>(null);
  const [isEditingObs, setIsEditingObs] = useState(false);
  const [isAddingDebt, setIsAddingDebt] = useState(false);
  const [isAddingAction, setIsAddingAction] = useState(false);
  
  const [newDiagDebt, setNewDiagDebt] = useState({ type: 'DAS', value: 0, dueDate: '' });
  const [newDiagAction, setNewDiagAction] = useState({ desc: '', status: 'Não iniciada', resp: '', deadline: '' });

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

  const renderDiagnostic = () => {
      const totalDiagValue = diagDebts.reduce((sum, d) => sum + d.value, 0);
      const concludedActs = diagActions.filter(a => a.status === 'Concluída').length;
      
      const handleGeneratePDF = () => {
          const doc = new jsPDF();
          
          doc.setFontSize(16);
          doc.text('MJ CONT — ASSESSORIA CONTÁBIL', 14, 20);
          doc.setFontSize(14);
          doc.text('RELATÓRIO DE DIAGNÓSTICO EMPRESARIAL', 14, 30);
          
          doc.setFontSize(10);
          doc.text(`Empresa: ${company.name}`, 14, 40);
          doc.text(`CNPJ: ${company.cnpj}`, 14, 45);
          doc.text(`Período: Junho/2026`, 14, 50);
          doc.text(`Gerado em: ${new Date().toLocaleString()}`, 14, 55);
          
          doc.setFontSize(12);
          doc.text(`ÍNDICE DE REGULARIDADE FISCAL: ${diagPercentage}% - ${diagStatus}`, 14, 70);
          
          doc.text(`DÉBITOS EM ABERTO (Total: R$ ${totalDiagValue.toLocaleString('pt-BR', {minimumFractionDigits:2})})`, 14, 85);
          
          const debtData = diagDebts.map(d => [d.type, `R$ ${d.value.toFixed(2)}`, new Date(d.dueDate).toLocaleDateString()]);
          autoTable(doc, {
             startY: 90,
             head: [['Tipo', 'Valor', 'Vencimento']],
             body: debtData,
          });
          
          const finalY = (doc as any).lastAutoTable.finalY || 90;
          doc.text(`INICIATIVAS DE REGULARIZAÇÃO (${concludedActs} de ${diagActions.length})`, 14, finalY + 15);
          
          const actionData = diagActions.map(a => [a.desc, a.status, a.resp, a.deadline ? new Date(a.deadline).toLocaleDateString() : '']);
          autoTable(doc, {
             startY: finalY + 20,
             head: [['Descrição', 'Status', 'Responsável', 'Prazo']],
             body: actionData,
          });
          
          const finalY2 = (doc as any).lastAutoTable.finalY || finalY + 20;
          
          doc.text(`OBSERVAÇÕES:`, 14, finalY2 + 15);
          doc.setFontSize(10);
          const splitObs = doc.splitTextToSize(diagObs, 180);
          doc.text(splitObs, 14, finalY2 + 22);
          
          doc.save(`Diagnostico_${company.name}.pdf`);
      };

      return (
          <div className="space-y-6 animate-fadeIn pb-12">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-slate-900 text-white p-6 rounded-lg shadow-lg border-l-4 border-gold">
                      <h4 className="text-gray-400 text-xs font-bold uppercase tracking-widest text-center">Regularidade</h4>
                      <p className="text-4xl font-serif font-bold mt-2 text-center text-gold">{diagPercentage}%</p>
                  </div>
                  <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700">
                      <h4 className="text-gray-500 text-xs font-bold uppercase tracking-widest text-center">Débitos Abertos</h4>
                      <div className="flex items-center mt-2 justify-center">
                          <span className="text-2xl font-bold text-red-500">R$ {totalDiagValue.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
                      </div>
                  </div>
                  <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700">
                      <h4 className="text-gray-500 text-xs font-bold uppercase tracking-widest text-center">Ações Pendentes</h4>
                      <p className="text-3xl font-bold mt-2 text-slate-800 dark:text-white text-center">{diagActions.length - concludedActs}</p>
                  </div>
              </div>

              <div className="flex justify-end">
                  <button onClick={handleGeneratePDF} className="bg-slate-800 text-white hover:bg-slate-700 px-4 py-2 rounded-lg font-bold flex items-center gap-2 transition-colors">
                      <Download size={18} /> Gerar Relatório PDF
                  </button>
              </div>

              <Card title="Regularidade Fiscal">
                 <div className="space-y-6 text-sm text-slate-700 dark:text-gray-300">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="flex items-center gap-4">
                           <span className="font-bold w-24">Percentual:</span>
                           {editingDiagField === 'perc' ? (
                              <div className="flex gap-2">
                                 <input type="number" className="border border-gold px-2 py-1 rounded w-20 bg-white dark:bg-slate-900 focus:outline-none" value={diagPercentage} onChange={e => setDiagPercentage(Number(e.target.value))} />
                                 <button onClick={() => setEditingDiagField(null)} className="text-green-600"><CheckCircle2 size={18}/></button>
                              </div>
                           ) : (
                              <div className="flex gap-4 items-center">
                                 <span className="bg-slate-100 dark:bg-slate-900 px-3 py-1 rounded border border-gray-200 dark:border-slate-700 font-mono">{diagPercentage}%</span>
                                 <button onClick={() => setEditingDiagField('perc')} className="text-gray-400 hover:text-gold"><Edit2 size={14}/></button>
                              </div>
                           )}
                        </div>
                        
                        <div className="flex items-center gap-4">
                           <span className="font-bold w-24">Status:</span>
                           {editingDiagField === 'status' ? (
                              <div className="flex gap-2">
                                 <select className="border border-gold px-2 py-1 rounded bg-white dark:bg-slate-900 focus:outline-none" value={diagStatus} onChange={e => setDiagStatus(e.target.value as any)}>
                                    <option>Regular</option><option>Em Atenção</option><option>Crítico</option><option>Irregular</option>
                                 </select>
                                 <button onClick={() => setEditingDiagField(null)} className="text-green-600"><CheckCircle2 size={18}/></button>
                              </div>
                           ) : (
                              <div className="flex gap-4 items-center">
                                 <span className="bg-slate-100 dark:bg-slate-900 px-3 py-1 rounded font-bold border border-gray-200 dark:border-slate-700">{diagStatus}</span>
                                 <button onClick={() => setEditingDiagField('status')} className="text-gray-400 hover:text-gold"><Edit2 size={14}/></button>
                              </div>
                           )}
                        </div>
                    </div>

                    <div>
                        <span className="font-bold block mb-2 text-gold">Observações do Status</span>
                        {isEditingObs ? (
                            <div className="space-y-2">
                                <textarea className="w-full border border-gold rounded p-3 bg-white dark:bg-slate-900 min-h-[100px] focus:outline-none" value={diagObs} onChange={e => setDiagObs(e.target.value)} />
                                <button onClick={() => setIsEditingObs(false)} className="bg-gold text-slate-900 px-4 py-2 rounded font-bold text-xs flex items-center gap-2"><Save size={14} /> Salvar Observação</button>
                            </div>
                        ) : (
                            <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-lg flex justify-between items-start border border-gray-200 dark:border-slate-700">
                                <p className="italic text-gray-600 dark:text-gray-400 leading-relaxed">{diagObs}</p>
                                <button onClick={() => setIsEditingObs(true)} className="text-gray-400 hover:text-gold shrink-0 ml-4 p-1"><Edit2 size={16}/></button>
                            </div>
                        )}
                    </div>
                 </div>
              </Card>

              <Card title="Débitos em Aberto">
                 {isAddingDebt && (
                    <div className="mb-4 bg-slate-50 dark:bg-slate-900 p-4 rounded-lg border border-gold flex flex-col md:flex-row gap-4 items-end animate-fadeIn">
                       <div className="flex-1 w-full"><Input label="Tipo (ex: DAS, DARF)" value={newDiagDebt.type} onChange={e=>setNewDiagDebt({...newDiagDebt, type: e.target.value})} /></div>
                       <div className="flex-1 w-full"><Input label="Valor R$" type="number" value={newDiagDebt.value} onChange={e=>setNewDiagDebt({...newDiagDebt, value: Number(e.target.value)})} /></div>
                       <div className="flex-1 w-full"><Input label="Vencimento" type="date" value={newDiagDebt.dueDate} onChange={e=>setNewDiagDebt({...newDiagDebt, dueDate: e.target.value})} /></div>
                       <div className="flex gap-2 w-full md:w-auto">
                          <button onClick={() => { setDiagDebts([...diagDebts, { ...newDiagDebt, id: Date.now().toString() }]); setIsAddingDebt(false); setNewDiagDebt({ type:'DAS', value:0, dueDate:'' }); showNotification("Débito inserido no diagnóstico"); }} className="bg-green-600 text-white px-4 py-2 rounded flex-1 md:flex-none flex items-center justify-center gap-2"><Save size={16}/> Salvar</button>
                          <button onClick={() => setIsAddingDebt(false)} className="bg-gray-300 text-slate-800 px-4 py-2 rounded flex-1 md:flex-none flex items-center justify-center gap-2"><X size={16}/> Cancel</button>
                       </div>
                    </div>
                 )}
                 <div className="overflow-x-auto mb-4 border border-gray-200 dark:border-slate-700 rounded-lg">
                    <table className="w-full text-sm text-left">
                       <thead className="bg-gray-100 dark:bg-slate-950 text-gray-600 dark:text-gray-400 font-bold uppercase text-xs">
                           <tr><th className="px-4 py-3">Tipo</th><th className="px-4 py-3">Valor</th><th className="px-4 py-3">Vencimento</th><th className="px-4 py-3 text-right">Ação</th></tr>
                       </thead>
                       <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                          {diagDebts.map(d => (
                             <tr key={d.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                                <td className="px-4 py-3 font-bold text-slate-800 dark:text-gray-200">{d.type}</td>
                                <td className="px-4 py-3 text-red-500 font-mono font-bold">R$ {d.value.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</td>
                                <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{d.dueDate ? new Date(d.dueDate).toLocaleDateString() : '-'}</td>
                                <td className="px-4 py-3 text-right">
                                   <button onClick={() => { setDiagDebts(diagDebts.filter(x => x.id !== d.id)); showNotification("Removido"); }} className="text-red-400 hover:text-red-600 p-1"><Trash2 size={16}/></button>
                                </td>
                             </tr>
                          ))}
                       </tbody>
                    </table>
                 </div>
                 {!isAddingDebt && <button onClick={() => setIsAddingDebt(true)} className="text-sm font-bold bg-slate-900 text-gold px-4 py-2 rounded flex items-center gap-2 hover:bg-slate-800 transition-colors"><Plus size={16} /> Adicionar Débito</button>}
              </Card>

              <Card title="Iniciativas de Regularização">
                 {isAddingAction && (
                    <div className="mb-4 bg-slate-50 dark:bg-slate-900 p-4 rounded-lg border border-gold flex flex-col gap-4 animate-fadeIn">
                       <Input label="Ação" placeholder="Descreva a iniciativa" value={newDiagAction.desc} onChange={e=>setNewDiagAction({...newDiagAction, desc: e.target.value})} />
                       <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="flex flex-col gap-1"><label className="text-sm font-medium text-gray-700 dark:text-gray-300">Status</label><select className="w-full border rounded px-3 py-2 text-sm bg-white dark:bg-slate-800 dark:border-slate-600" value={newDiagAction.status} onChange={e=>setNewDiagAction({...newDiagAction, status: e.target.value})}>
                              <option>Não iniciada</option><option>Em andamento</option><option>Concluída</option><option>Cancelada</option>
                          </select></div>
                          <div className="w-full"><Input label="Responsável" value={newDiagAction.resp} onChange={e=>setNewDiagAction({...newDiagAction, resp: e.target.value})} /></div>
                          <div className="w-full"><Input label="Prazo" type="date" value={newDiagAction.deadline} onChange={e=>setNewDiagAction({...newDiagAction, deadline: e.target.value})} /></div>
                       </div>
                       <div className="flex gap-2 justify-end mt-2">
                           <button onClick={() => setIsAddingAction(false)} className="bg-gray-300 text-slate-800 px-4 py-2 rounded text-sm font-bold">Cancelar</button>
                           <button onClick={() => { setDiagActions([...diagActions, { ...newDiagAction, id: Date.now().toString() }]); setIsAddingAction(false); setNewDiagAction({ desc:'', status:'Não iniciada', resp:'', deadline:'' }); showNotification("Ação incluída"); }} className="bg-green-600 text-white px-4 py-2 rounded text-sm font-bold flex items-center gap-2"><Save size={16}/> Salvar Ação</button>
                       </div>
                    </div>
                 )}
                 <div className="space-y-3 mb-4">
                    {diagActions.map(a => (
                       <div key={a.id} className="flex flex-col md:flex-row md:items-center justify-between bg-white dark:bg-slate-900 p-4 rounded-lg border border-gray-200 dark:border-slate-700 hover:border-gold transition-colors">
                          <div className="flex items-start md:items-center gap-4">
                             <input type="checkbox" checked={a.status === 'Concluída'} onChange={(e) => {
                                setDiagActions(diagActions.map(x => x.id === a.id ? { ...x, status: e.target.checked ? 'Concluída' : 'Em andamento' } : x));
                             }} className="w-5 h-5 text-gold border-gray-300 rounded focus:ring-gold flex-shrink-0 mt-0.5 md:mt-0 cursor-pointer" />
                             <div>
                                <p className={`text-base font-bold ${a.status === 'Concluída' ? 'line-through text-gray-400' : 'text-slate-800 dark:text-gray-100'}`}>{a.desc}</p>
                                <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 mt-1">
                                   <span className={`px-2 py-0.5 rounded font-bold uppercase tracking-wider text-[10px] ${a.status === 'Concluída'? 'bg-green-100 text-green-700' : a.status === 'Em andamento' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-gray-400'}`}>{a.status}</span>
                                   {a.resp && <span>Resp: <strong className="text-gray-700 dark:text-gray-300">{a.resp}</strong></span>}
                                   {a.deadline && <span>Prazo: <strong className="text-gray-700 dark:text-gray-300">{new Date(a.deadline).toLocaleDateString()}</strong></span>}
                                </div>
                             </div>
                          </div>
                          <button onClick={() => { setDiagActions(diagActions.filter(x => x.id !== a.id)); showNotification("Ação removida"); }} className="text-gray-400 hover:text-red-500 self-end md:self-center mt-3 md:mt-0 p-2"><Trash2 size={18}/></button>
                       </div>
                    ))}
                 </div>
                 {!isAddingAction && <button onClick={() => setIsAddingAction(true)} className="text-sm font-bold bg-slate-900 text-gold px-4 py-2 rounded flex items-center gap-2 hover:bg-slate-800 transition-colors"><Plus size={16} /> Nova Iniciativa</button>}
              </Card>
          </div>
      );
  };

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
           <NavDropdown id="DIAGNOSTICO" label="Diagnóstico Empresarial" icon={<ClipboardList size={16} />} />
           <NavDropdown id="PARCELAMENTOS" label="Parcelamentos" icon={<Landmark size={16} />} onClick={() => setSelectedPlanId(null)} />
           <NavDropdown id="SITUACAO_FISCAL" label="Situação Fiscal (Pendências)" icon={<FileWarning size={16} />} />
           <NavDropdown id="DIVIDA_ATIVA" label="Dívida Ativa & Execuções" icon={<Gavel size={16} />} />
       </div>

       {notification && ( <div className="fixed top-6 right-6 z-50 animate-bounce-in bg-green-500 text-white p-4 rounded shadow-lg flex items-center gap-2"> <CheckCircle2 size={20} /> {notification} </div> )}

       {/* Content Area */}
       <div className="flex-1">
           {activePillar === 'DASHBOARD' && renderDashboard()}
           {activePillar === 'DIAGNOSTICO' && renderDiagnostic()}
           {activePillar === 'PARCELAMENTOS' && renderParcelamentos()}
           {activePillar === 'SITUACAO_FISCAL' && renderSituacaoFiscal()}
           {activePillar === 'DIVIDA_ATIVA' && renderDividaAtiva()}
       </div>
    </div>
  );
};
