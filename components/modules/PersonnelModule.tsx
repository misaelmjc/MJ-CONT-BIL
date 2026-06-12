import React, { useState, useEffect } from 'react';
import { UserRole, Employee, Company, TaxRegime } from '../../types';
import { IRRF_TABLE_2024, IRRF_DEDUCTION_PER_DEPENDENT, MINIMUM_WAGE_2024 } from '../../constants';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { EmptyState } from '../ui/EmptyState';
import { 
  Users, Briefcase, Printer, AlertCircle, Lock, Calculator, TrendingUp, 
  PiggyBank, ChevronDown, ChevronUp, Save, CheckCircle2, FileSpreadsheet, 
  FileText, Play, FileCode, PieChart, BarChart as BarChartIcon, DollarSign,
  CalendarClock, UserMinus, Umbrella, Plus, User, Search, X, UserPlus, Pencil
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart as RePieChart, Pie, Cell } from 'recharts';
import { CalculadorasTrabalhistas } from './calculators/CalculadorasTrabalhistas';

interface PersonnelModuleProps {
  userRole: UserRole;
  company: Company;
  employees: Employee[];
  onAddEmployee: (e: Employee) => void;
  onUpdateEmployee?: (e: Employee) => void;
  onDeleteEmployee?: (id: string) => void;
}

const INITIAL_EMPLOYEE_FORM: Partial<Employee> = { name: '', cpf: '', rg: '', pis: '', voterTitle: '', birthDate: '', admissionDate: '', address: '', salary: 0, position: '', dependents: 0, isApprentice: false, status: 'ATIVO', bankInfo: { bankName: '', agency: '', account: '', type: 'CORRENTE' } };

// Mock Data for Dashboards
const SECTOR_COST_DATA = [
  { name: 'Administrativo', custo: 45000 },
  { name: 'Comercial', custo: 32000 },
  { name: 'Operacional', custo: 85000 },
  { name: 'TI', custo: 28000 },
];
const MONTHLY_EVOLUTION_DATA = [
  { name: 'Jan', valor: 185000 }, { name: 'Fev', valor: 188000 }, { name: 'Mar', valor: 186000 },
  { name: 'Abr', valor: 190000 }, { name: 'Mai', valor: 192000 }, { name: 'Jun', valor: 210000 }, // June includes 1st installment of 13th often
];

export const PersonnelModule: React.FC<PersonnelModuleProps> = ({ userRole, company, employees, onAddEmployee, onUpdateEmployee, onDeleteEmployee }) => {
  const isReadOnly = userRole === UserRole.USER;
  const [activePillar, setActivePillar] = useState<'CADASTRO' | 'PROCESSOS' | 'RELATORIOS' | 'UTILITARIOS'>('CADASTRO');
  const [subView, setSubView] = useState<string>('LISTA_FUNCIONARIOS');
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  useEffect(() => {
    const handleNav = (e: any) => setActivePillar(e.detail);
    window.addEventListener('NAVIGATE_PERSONNEL', handleNav);
    return () => window.removeEventListener('NAVIGATE_PERSONNEL', handleNav);
  }, []);

  
  const [notification, setNotification] = useState<string | null>(null);
  
  // Selection State
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const selectedEmployee = employees.find(e => e.id === selectedEmployeeId);

  // New/Edit Employee Wizard State
  const [isAddingEmployee, setIsAddingEmployee] = useState(false);
  const [isEditingEmployee, setIsEditingEmployee] = useState(false);
  const [newEmployee, setNewEmployee] = useState<Partial<Employee>>(INITIAL_EMPLOYEE_FORM);
  const [originalSalary, setOriginalSalary] = useState<number | null>(null);
  const [wizardStep, setWizardStep] = useState(1);

  // Calculation States (Transient)
  const [calcParams, setCalcParams] = useState({ daysWorked: 30, insalubridadeLevel: 0, nightShiftHours: 0, overtime50: 0, overtime100: 0 });
  const [vacationParams, setVacationParams] = useState({ days: 30, sell10Days: false, advance13th: false });
  const [terminationParams, setTerminationParams] = useState({ reason: 'SEM_JUSTA_CAUSA', notice: 'TRABALHADO', date: new Date().toISOString().split('T')[0] });

  const showNotification = (msg: string) => {
      setNotification(msg);
      setTimeout(() => setNotification(null), 3000);
  };

  const handleSaveNewEmployee = () => {
    if (newEmployee.name && newEmployee.cpf && newEmployee.salary !== undefined) {
      const emp: Employee = {
        ...newEmployee,
        id: newEmployee.id || Math.random().toString(36).substr(2, 9),
        companyId: company.id,
      } as Employee;
      
      if (isEditingEmployee && onUpdateEmployee) {
         onUpdateEmployee(emp);
         showNotification('Funcionário atualizado com sucesso!');
      } else {
         onAddEmployee(emp);
         showNotification('Funcionário cadastrado com sucesso!');
      }
      setIsAddingEmployee(false);
      setIsEditingEmployee(false);
      setNewEmployee(INITIAL_EMPLOYEE_FORM);
      setWizardStep(1);
    }
  };

  const handleDeleteSelected = () => {
    if (isEditingEmployee && newEmployee.id && onDeleteEmployee) {
       onDeleteEmployee(newEmployee.id);
       setIsAddingEmployee(false);
       setIsEditingEmployee(false);
       setNewEmployee(INITIAL_EMPLOYEE_FORM);
       setWizardStep(1);
       showNotification('Funcionário excluído!');
    }
  };

  const openEditModal = (emp: Employee, event: React.MouseEvent) => {
    event.stopPropagation();
    setNewEmployee(emp);
    setOriginalSalary(emp.salary);
    setIsEditingEmployee(true);
    setIsAddingEmployee(true);
    setWizardStep(1);
  };

  // --- CORE CALCULATION ENGINE ---
  const calculatePayroll = (baseSalary: number, params: typeof calcParams, dependents: number) => {
    const proportionalSalary = (baseSalary / 30) * params.daysWorked;
    const insalubridadeValue = (MINIMUM_WAGE_2024 * (params.insalubridadeLevel / 100));
    const hourlyRate = baseSalary / 220;
    const overtime50Value = (hourlyRate * 1.5) * params.overtime50;
    const overtime100Value = (hourlyRate * 2.0) * params.overtime100;
    const nightShiftValue = (hourlyRate * 0.20) * params.nightShiftHours;
    
    const totalGross = proportionalSalary + insalubridadeValue + nightShiftValue + overtime50Value + overtime100Value;
    
    // INSS Logic
    let inss = 0;
    if (totalGross <= 1412) inss = totalGross * 0.075;
    else if (totalGross <= 2666.68) inss = (totalGross * 0.09) - 21.18;
    else if (totalGross <= 4000.03) inss = (totalGross * 0.12) - 101.18;
    else if (totalGross <= 7786.02) inss = (totalGross * 0.14) - 181.18;
    else inss = 7786.02 * 0.14 - 181.18;
    inss = Math.max(0, inss);

    // IRRF Logic
    const irrfBase = totalGross - inss - (dependents * IRRF_DEDUCTION_PER_DEPENDENT);
    const bracket = IRRF_TABLE_2024.find(b => irrfBase <= b.limit) || IRRF_TABLE_2024[IRRF_TABLE_2024.length - 1];
    const irrf = Math.max(0, (irrfBase * bracket.rate) - bracket.deduction);

    const fgts = totalGross * 0.08;
    
    return {
      proportionalSalary, insalubridadeValue, overtime50Value, overtime100Value, nightShiftValue,
      totalGross, inss, irrf, fgts,
      totalDiscounts: inss + irrf,
      netSalary: totalGross - (inss + irrf)
    };
  };

  const calculateVacation = (salary: number) => {
    const vacationDays = vacationParams.days; // Usually 30
    const vacationGross = (salary / 30) * vacationDays;
    const oneThird = vacationGross / 3;
    let abonoPecuniario = 0;
    let oneThirdAbono = 0;

    if (vacationParams.sell10Days) {
        abonoPecuniario = (salary / 30) * 10;
        oneThirdAbono = abonoPecuniario / 3;
    }

    const totalGross = vacationGross + oneThird + abonoPecuniario + oneThirdAbono;
    const inss = totalGross * 0.09; 
    const irrf = totalGross * 0.075; 
    
    return { vacationGross, oneThird, abonoPecuniario, oneThirdAbono, totalGross, inss, irrf, net: totalGross - inss - irrf };
  };

  const calculateTermination = (salary: number) => {
      const monthsWorkedYear = 5; // Mock
      const saldoSalario = salary; 
      const avisoPrevio = terminationParams.notice === 'INDENIZADO' ? salary : 0;
      const decimoTerceiroProp = (salary / 12) * monthsWorkedYear;
      const feriasProp = (salary / 12) * monthsWorkedYear;
      const oneThirdFerias = feriasProp / 3;
      
      const gross = saldoSalario + avisoPrevio + decimoTerceiroProp + feriasProp + oneThirdFerias;
      const multaFgts = terminationParams.reason === 'SEM_JUSTA_CAUSA' ? (salary * 12 * 0.08 * 0.40) : 0;

      return { saldoSalario, avisoPrevio, decimoTerceiroProp, feriasProp, oneThirdFerias, gross, multaFgts, total: gross + multaFgts };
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

  // --- WIZARD RENDERER ---
  const renderEmployeeWizard = () => (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-lg shadow-2xl w-full max-w-3xl animate-fadeIn">
        <div className="p-6 border-b border-gray-200 dark:border-slate-800 flex justify-between items-center">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <UserPlus className="text-gold"/> {isEditingEmployee ? 'Editar Funcionário' : 'Adicionar Funcionário'} (Passo {wizardStep}/3)
          </h3>
          <button onClick={() => { setIsAddingEmployee(false); setIsEditingEmployee(false); setNewEmployee(INITIAL_EMPLOYEE_FORM); }} className="text-gray-500 hover:text-red-500"><X size={24}/></button>
        </div>
        <div className="p-6 max-h-[60vh] overflow-y-auto">
          {wizardStep === 1 && (
            <div className="space-y-4">
              <h4 className="font-bold text-gray-700 dark:text-gray-300">Dados Pessoais</h4>
              <Input label="Nome Completo" value={newEmployee.name || ''} onChange={e => setNewEmployee({...newEmployee, name: e.target.value})} autoFocus />
              <div className="grid grid-cols-2 gap-4">
                <Input label="CPF" value={newEmployee.cpf || ''} onChange={e => setNewEmployee({...newEmployee, cpf: e.target.value})} />
                <Input label="RG" value={newEmployee.rg || ''} onChange={e => setNewEmployee({...newEmployee, rg: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Input label="Data de Nascimento" type="date" value={newEmployee.birthDate || ''} onChange={e => setNewEmployee({...newEmployee, birthDate: e.target.value})} />
                <Input label="Endereço" value={newEmployee.address || ''} onChange={e => setNewEmployee({...newEmployee, address: e.target.value})} />
              </div>
            </div>
          )}
          {wizardStep === 2 && (
            <div className="space-y-4">
              <h4 className="font-bold text-gray-700 dark:text-gray-300">Dados Contratuais</h4>
              <div className="grid grid-cols-3 gap-4">
                <Input label="Cargo/Função" value={newEmployee.position || ''} onChange={e => setNewEmployee({...newEmployee, position: e.target.value})} />
                <Input label="Salário Base (R$)" type="number" value={newEmployee.salary || 0} onChange={e => setNewEmployee({...newEmployee, salary: parseFloat(e.target.value) || 0})} />
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Status</label>
                  <select 
                    value={newEmployee.status || 'ATIVO'} 
                    onChange={e => setNewEmployee({...newEmployee, status: e.target.value as any})}
                    className="px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600 outline-none focus-within:border-gold"
                  >
                     <option value="ATIVO">Ativo</option>
                     <option value="INATIVO">Inativo</option>
                     <option value="FERIAS">Férias</option>
                     <option value="DEMITIDO">Demitido</option>
                  </select>
                </div>
              </div>
              
              {isEditingEmployee && originalSalary !== null && newEmployee.salary !== originalSalary && (
                 <div className="animate-fadeIn bg-blue-50 dark:bg-blue-900/20 p-3 rounded border border-blue-200 dark:border-blue-900/30 flex gap-2 items-start mt-2 text-sm text-blue-800 dark:text-blue-300">
                    <AlertCircle size={16} className="mt-0.5 shrink-0" />
                    <div>
                        <strong>Alteração Salarial Detectada!</strong>
                        <p>O salário foi alterado de R$ {originalSalary} para R$ {newEmployee.salary}. Esta alteração será registrada no histórico após salvar.</p>
                    </div>
                 </div>
              )}

              {newEmployee.status === 'DEMITIDO' && (
                 <div className="grid grid-cols-2 gap-4 animate-fadeIn bg-red-50 dark:bg-red-900/10 p-4 rounded border border-red-200 dark:border-red-900/30">
                    <Input label="Data da Demissão" type="date" value={newEmployee.terminationDate || ''} onChange={e => setNewEmployee({...newEmployee, terminationDate: e.target.value})} />
                    <Input label="Motivo da Demissão" value={newEmployee.terminationReason || ''} onChange={e => setNewEmployee({...newEmployee, terminationReason: e.target.value})} />
                 </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <Input label="Data de Admissão" type="date" value={newEmployee.admissionDate || ''} onChange={e => setNewEmployee({...newEmployee, admissionDate: e.target.value})} />
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Dependentes (IR)</label>
                  <input type="number" value={newEmployee.dependents || 0} onChange={e => setNewEmployee({...newEmployee, dependents: parseInt(e.target.value) || 0})} className="px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600 outline-none focus-within:border-gold" />
                </div>
              </div>
              <div className="flex items-center gap-2 mt-4">
                 <input type="checkbox" checked={!!newEmployee.isApprentice} onChange={e => setNewEmployee({...newEmployee, isApprentice: e.target.checked})} className="w-4 h-4 cursor-pointer accent-gold" />
                 <span className="text-sm">Contrato de Aprendizagem?</span>
              </div>
            </div>
          )}
          {wizardStep === 3 && (
            <div className="space-y-4">
              <h4 className="font-bold text-gray-700 dark:text-gray-300">Documentação Complementar & Bancária</h4>
              <div className="grid grid-cols-2 gap-4">
                <Input label="PIS/PASEP" value={newEmployee.pis || ''} onChange={e => setNewEmployee({...newEmployee, pis: e.target.value})} />
                <Input label="Título de Eleitor" value={newEmployee.voterTitle || ''} onChange={e => setNewEmployee({...newEmployee, voterTitle: e.target.value})} />
              </div>
              <div className="p-4 bg-slate-100 dark:bg-slate-800 rounded border border-gray-200 dark:border-slate-700">
                <h5 className="text-sm font-bold mb-2">Dados Bancários</h5>
                <div className="grid grid-cols-3 gap-2">
                   <Input label="Banco" value={newEmployee.bankInfo?.bankName || ''} onChange={e => setNewEmployee({...newEmployee, bankInfo: {...newEmployee.bankInfo!, bankName: e.target.value}})} />
                   <Input label="Agência" value={newEmployee.bankInfo?.agency || ''} onChange={e => setNewEmployee({...newEmployee, bankInfo: {...newEmployee.bankInfo!, agency: e.target.value}})} />
                   <Input label="Conta" value={newEmployee.bankInfo?.account || ''} onChange={e => setNewEmployee({...newEmployee, bankInfo: {...newEmployee.bankInfo!, account: e.target.value}})} />
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="p-6 border-t border-gray-200 dark:border-slate-800 flex justify-between items-center">
          <div className="flex gap-4">
             <button className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300" onClick={() => wizardStep > 1 ? setWizardStep(wizardStep - 1) : (setIsAddingEmployee(false), setIsEditingEmployee(false), setNewEmployee(INITIAL_EMPLOYEE_FORM))}>
               {wizardStep > 1 ? 'Voltar' : 'Cancelar'}
             </button>
             {isEditingEmployee && (
                <button onClick={() => { if(window.confirm('Excluir este funcionário?')) handleDeleteSelected(); }} className="text-red-500 hover:text-red-700 font-bold text-sm">
                   Excluir Funcionário
                </button>
             )}
          </div>
          <button 
            onClick={() => wizardStep < 3 ? setWizardStep(wizardStep + 1) : handleSaveNewEmployee()}
            className="bg-gold text-slate-900 px-6 py-2 rounded font-bold hover:bg-yellow-500 transition-colors shadow-sm"
          >
            {wizardStep < 3 ? 'Próximo' : (isEditingEmployee ? 'Salvar Alterações' : 'Finalizar Cadastro')}
          </button>
        </div>
      </div>
    </div>
  );

  // --- RENDERERS ---

  const renderCadastro = () => {
    if (subView === 'LISTA_FUNCIONARIOS' || !selectedEmployee) {
      return (
        <div className="space-y-6 animate-fadeIn">
          <div className="flex justify-between items-center bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700">
             <div>
                <h3 className="font-bold text-gray-800 dark:text-white">Quadro de Funcionários</h3>
                <p className="text-sm text-gray-500">{company.name}</p>
             </div>
             <button onClick={() => setIsAddingEmployee(true)} className="bg-gold text-slate-900 px-4 py-2 rounded font-bold flex items-center gap-2 hover:bg-yellow-500 transition-colors">
                <Plus size={18} /> Novo Funcionário
             </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
             {employees.length === 0 && (
               <div className="col-span-full">
                 <EmptyState 
                   title="Nenhum funcionário" 
                   description="Não há funcionários cadastrados para esta empresa ainda."
                   actionLabel="+ Cadastrar primeiro"
                   onAction={() => setIsAddingEmployee(true)} 
                 />
               </div>
             )}
             {employees.map(emp => (
               <div key={emp.id} onClick={() => { setSelectedEmployeeId(emp.id); setSubView('FOLHA_MENSAL'); }} className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700 cursor-pointer hover:border-gold transition-colors group relative">
                  <button 
                     onClick={(e) => openEditModal(emp, e)} 
                     className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gold hover:bg-gray-100 dark:hover:bg-slate-700 rounded-full transition-colors z-10"
                     title="Editar Funcionário"
                  >
                     <Pencil size={16} />
                  </button>
                  <div className="flex items-center gap-4 mb-4">
                     <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-gray-500 dark:text-gray-300 font-bold text-lg group-hover:text-gold transition-colors">
                        {emp.name.charAt(0)}
                     </div>
                     <div>
                        <h4 className="font-bold text-slate-800 dark:text-white pr-8">{emp.name}</h4>
                        <p className="text-xs text-gray-500">{emp.position}</p>
                     </div>
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                     <div className="flex justify-between"><span>Admissão:</span><span>{new Date(emp.admissionDate || '').toLocaleDateString('pt-BR')}</span></div>
                     <div className="flex justify-between"><span>Salário:</span><span className="font-bold text-slate-800 dark:text-white">R$ {emp.salary.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span></div>
                     <div className="flex justify-between mt-2 pt-2 border-t border-gray-100 dark:border-slate-700">
                        <span>Status:</span>
                        <span className={`font-bold ${emp.status === 'DEMITIDO' ? 'text-red-500' : emp.status === 'FERIAS' ? 'text-blue-500' : emp.status === 'INATIVO' ? 'text-gray-500' : 'text-green-500'}`}>{emp.status || 'ATIVO'}</span>
                     </div>
                  </div>
               </div>
             ))}
          </div>
        </div>
      );
    }

    // Single Employee View (Details)
    return (
      <div className="space-y-6 animate-fadeIn">
        <button onClick={() => setSelectedEmployeeId(null)} className="text-sm text-gray-500 hover:text-gold mb-2 flex items-center gap-1">← Voltar para lista</button>
        <Card title={`Ficha: ${selectedEmployee.name}`} action={<button onClick={(e) => openEditModal(selectedEmployee, e)} className="flex items-center gap-2 bg-gold text-slate-900 px-3 py-1.5 rounded text-xs font-bold hover:bg-yellow-500 transition-colors"><Pencil size={12}/> Editar</button>}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4"> 
              <div className="p-2 bg-gray-50 dark:bg-slate-900 rounded"><span className="text-xs text-gray-500 block">CPF</span><span className="font-bold">{selectedEmployee.cpf}</span></div>
              <div className="p-2 bg-gray-50 dark:bg-slate-900 rounded"><span className="text-xs text-gray-500 block">Cargo</span><span className="font-bold">{selectedEmployee.position}</span></div>
              <div className="p-2 bg-gray-50 dark:bg-slate-900 rounded"><span className="text-xs text-gray-500 block">Salário Base</span><span className="font-bold">R$ {selectedEmployee.salary.toFixed(2)}</span></div>
              <div className="p-2 bg-gray-50 dark:bg-slate-900 rounded"><span className="text-xs text-gray-500 block">Admissão</span><span className="font-bold">{new Date(selectedEmployee.admissionDate || '').toLocaleDateString()}</span></div>
              <div className="p-2 bg-gray-50 dark:bg-slate-900 rounded"><span className="text-xs text-gray-500 block">Dependentes</span><span className="font-bold">{selectedEmployee.dependents}</span></div>
          </div>
        </Card>
      </div>
    );
  };

  const renderProcesses = () => {
      if (!selectedEmployee) return <div className="text-center py-10 text-gray-500">Selecione um funcionário na aba 'Colaboradores' para realizar cálculos.</div>;

      const payroll = calculatePayroll(selectedEmployee.salary, calcParams, selectedEmployee.dependents);
      
      if (subView === 'FOLHA_MENSAL') return (
        <div className="space-y-6 animate-fadeIn">
            <button onClick={() => setSelectedEmployeeId(null)} className="text-sm text-gray-500 hover:text-gold mb-2 flex items-center gap-1">← Voltar para lista</button>
            <Card title={`Cálculo de Folha: ${selectedEmployee.name}`}>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 bg-slate-50 dark:bg-slate-900 p-4 rounded border border-gray-200 dark:border-slate-700">
                    <Input label="Dias Trabalhados" type="number" value={calcParams.daysWorked} onChange={e => setCalcParams({...calcParams, daysWorked: parseInt(e.target.value)})} />
                    <Input label="Horas Extras 50%" type="number" value={calcParams.overtime50} onChange={e => setCalcParams({...calcParams, overtime50: parseFloat(e.target.value)})} />
                    <Input label="Horas Extras 100%" type="number" value={calcParams.overtime100} onChange={e => setCalcParams({...calcParams, overtime100: parseFloat(e.target.value)})} />
                    <Input label="Adicional Noturno (h)" type="number" value={calcParams.nightShiftHours} onChange={e => setCalcParams({...calcParams, nightShiftHours: parseFloat(e.target.value)})} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="border rounded-lg p-4">
                        <h4 className="font-bold text-emerald-600 mb-4 border-b pb-2">PROVENTOS (+)</h4>
                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between"><span>Salário Base</span><span className="font-mono">{payroll.proportionalSalary.toFixed(2)}</span></div>
                            {payroll.overtime50Value > 0 && <div className="flex justify-between text-emerald-600"><span>H.E. 50%</span><span className="font-mono">{payroll.overtime50Value.toFixed(2)}</span></div>}
                            {payroll.overtime100Value > 0 && <div className="flex justify-between text-emerald-600"><span>H.E. 100%</span><span className="font-mono">{payroll.overtime100Value.toFixed(2)}</span></div>}
                            {payroll.insalubridadeValue > 0 && <div className="flex justify-between text-emerald-600"><span>Insalubridade</span><span className="font-mono">{payroll.insalubridadeValue.toFixed(2)}</span></div>}
                            <div className="flex justify-between font-bold pt-2 border-t"><span>Total Bruto</span><span>{payroll.totalGross.toFixed(2)}</span></div>
                        </div>
                    </div>
                    <div className="border rounded-lg p-4">
                        <h4 className="font-bold text-red-600 mb-4 border-b pb-2">DESCONTOS (-)</h4>
                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between text-red-600"><span>INSS</span><span className="font-mono">{payroll.inss.toFixed(2)}</span></div>
                            <div className="flex justify-between text-red-600"><span>IRRF</span><span className="font-mono">{payroll.irrf.toFixed(2)}</span></div>
                            <div className="flex justify-between font-bold pt-2 border-t"><span>Total Descontos</span><span>{payroll.totalDiscounts.toFixed(2)}</span></div>
                        </div>
                    </div>
                </div>
                <div className="mt-6 bg-slate-900 text-white p-6 rounded-lg flex justify-between items-center">
                    <div>
                        <span className="text-gold text-xs font-bold uppercase">Líquido a Receber</span>
                        <p className="text-sm text-gray-400">FGTS do Mês: R$ {payroll.fgts.toFixed(2)}</p>
                    </div>
                    <span className="text-4xl font-serif font-bold">R$ {payroll.netSalary.toFixed(2)}</span>
                </div>
            </Card>
        </div>
      );

      if (subView === 'FERIAS') {
          const ferias = calculateVacation(selectedEmployee.salary);
          return (
            <div className="space-y-6 animate-fadeIn">
                <button onClick={() => setSelectedEmployeeId(null)} className="text-sm text-gray-500 hover:text-gold mb-2 flex items-center gap-1">← Voltar para lista</button>
                <Card title={`Férias: ${selectedEmployee.name}`}>
                    <div className="flex gap-4 mb-6 bg-yellow-50 dark:bg-yellow-900/10 p-4 rounded border border-yellow-200 dark:border-yellow-800">
                        <Input label="Dias de Gozo" type="number" value={vacationParams.days} onChange={e => setVacationParams({...vacationParams, days: parseInt(e.target.value)})} />
                        <div className="flex items-end pb-2">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input type="checkbox" checked={vacationParams.sell10Days} onChange={e => setVacationParams({...vacationParams, sell10Days: e.target.checked})} className="w-4 h-4 text-gold focus:ring-gold rounded" />
                                <span className="text-sm font-bold text-gray-700 dark:text-gray-300">Vender 10 dias (Abono)?</span>
                            </label>
                        </div>
                    </div>
                    <div className="space-y-2 text-sm font-mono border-t pt-4">
                        <div className="flex justify-between"><span>Férias ({vacationParams.days}d)</span><span className="text-emerald-600">{ferias.vacationGross.toFixed(2)}</span></div>
                        <div className="flex justify-between"><span>1/3 Constitucional</span><span className="text-emerald-600">{ferias.oneThird.toFixed(2)}</span></div>
                        <div className="flex justify-between bg-slate-100 dark:bg-slate-800 p-2 font-bold mt-2"><span>LÍQUIDO FÉRIAS</span><span>R$ {ferias.net.toFixed(2)}</span></div>
                    </div>
                </Card>
            </div>
          );
      }

      if (subView === 'RESCISAO') {
          const rescisao = calculateTermination(selectedEmployee.salary);
          return (
            <div className="space-y-6 animate-fadeIn">
                <button onClick={() => setSelectedEmployeeId(null)} className="text-sm text-gray-500 hover:text-gold mb-2 flex items-center gap-1">← Voltar para lista</button>
                <Card title={`Rescisão: ${selectedEmployee.name}`}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                        <div className="flex flex-col gap-1">
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Motivo</label>
                            <select value={terminationParams.reason} onChange={e => setTerminationParams({...terminationParams, reason: e.target.value})} className="px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600">
                                <option value="SEM_JUSTA_CAUSA">Dispensa sem Justa Causa</option>
                                <option value="PEDIDO_DEMISSAO">Pedido de Demissão</option>
                                <option value="JUSTA_CAUSA">Justa Causa</option>
                            </select>
                        </div>
                        <div className="flex flex-col gap-1">
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Aviso Prévio</label>
                            <select value={terminationParams.notice} onChange={e => setTerminationParams({...terminationParams, notice: e.target.value})} className="px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600">
                                <option value="TRABALHADO">Trabalhado</option>
                                <option value="INDENIZADO">Indenizado</option>
                            </select>
                        </div>
                    </div>
                    <div className="space-y-3 text-sm border p-4 rounded bg-white dark:bg-slate-900">
                        <div className="flex justify-between border-t pt-2 font-bold text-lg"><span>Total Verbas</span><span className="text-emerald-600">{rescisao.gross.toFixed(2)}</span></div>
                    </div>
                </Card>
            </div>
          );
      }

      return null;
  };

  const renderReports = () => {
      // General Reports (not specific to employee unless selected, but let's show general)
      if (subView === 'DASHBOARDS') return (
          <div className="space-y-6 animate-fadeIn">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card title="Custo de Folha por Setor">
                      <div className="h-64 w-full">
                          <ResponsiveContainer>
                              <RePieChart>
                                  <Pie data={SECTOR_COST_DATA} dataKey="custo" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                                      {SECTOR_COST_DATA.map((entry, index) => <Cell key={`cell-${index}`} fill={['#1f1f1f', '#3b82f6', '#10b981', '#f59e0b'][index % 4]} />)}
                                  </Pie>
                                  <Tooltip formatter={(val: number) => `R$ ${val.toLocaleString()}`} />
                                  <Legend />
                              </RePieChart>
                          </ResponsiveContainer>
                      </div>
                  </Card>
                  <Card title="Evolução Mensal de Gastos">
                      <div className="h-64 w-full">
                          <ResponsiveContainer>
                              <BarChart data={MONTHLY_EVOLUTION_DATA}>
                                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                  <XAxis dataKey="name" />
                                  <YAxis />
                                  <Tooltip formatter={(val: number) => `R$ ${val.toLocaleString()}`} contentStyle={{backgroundColor: '#141414', color: '#fff', border: 'none'}} />
                                  <Bar dataKey="valor" fill="#c5a059" radius={[4,4,0,0]} />
                              </BarChart>
                          </ResponsiveContainer>
                      </div>
                  </Card>
              </div>
          </div>
      );
      // Other reports omitted for brevity in this refactor, but would follow same pattern
      return <div className="text-center py-10 text-gray-500">Selecione um relatório.</div>
  };

  return (
    <div className="flex flex-col h-full relative">
       {isAddingEmployee && renderEmployeeWizard()}

       {/* Top Navigation Bar */}
       <div className="bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 px-4 flex items-center gap-2 mb-6 rounded-lg shadow-sm">
           <button 
             onClick={() => { setActivePillar('CADASTRO'); setSubView('LISTA_FUNCIONARIOS'); setSelectedEmployeeId(null); }} 
             className={`px-4 py-3 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${activePillar === 'CADASTRO' ? 'border-gold text-gold' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
           >
               <Users size={16} /> Colaboradores
           </button>
           
           <div className="h-6 w-px bg-gray-200 dark:bg-slate-700 mx-2"></div>

           <NavDropdown 
             id="PROCESSOS" 
             label="Processos (Cálculos)" 
             icon={<Calculator size={16} />} 
             items={[
                 { id: 'FOLHA_MENSAL', label: 'Cálculo Mensal' },
                 { id: 'FERIAS', label: 'Férias' },
                 { id: 'RESCISAO', label: 'Rescisões' }
             ]} 
           />
           <NavDropdown 
             id="RELATORIOS" 
             label="Relatórios & Guias" 
             icon={<FileText size={16} />} 
             items={[
                 { id: 'DASHBOARDS', label: 'Dashboards Gerenciais' }
             ]} 
           />
       </div>

       {notification && ( <div className="fixed top-6 right-6 z-50 animate-bounce-in bg-green-500 text-white p-4 rounded shadow-lg flex items-center gap-2"> <CheckCircle2 size={20} /> {notification} </div> )}

       {/* Content Area */}
       <div className="flex-1">
           {activePillar === 'CADASTRO' && renderCadastro()}
           {activePillar === 'PROCESSOS' && renderProcesses()}
           {activePillar === 'RELATORIOS' && renderReports()}
           {activePillar === 'UTILITARIOS' && <div className="h-full pt-4"><CalculadorasTrabalhistas employees={employees} company={company} /></div>}
       </div>
    </div>
  );
};