
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User, Company, UserRole, JournalEntry, ChatMessage, Employee, TaxRegime } from './types';
import { Layout } from './components/Layout';
import { FiscalModule } from './components/modules/FiscalModule';
import { PersonnelModule } from './components/modules/PersonnelModule';
import { FinancialModule } from './components/modules/FinancialModule';
import { AccountingModule } from './components/modules/AccountingModule';
import { TaxPlanningModule } from './components/modules/TaxPlanningModule';
import { ChatModule } from './components/modules/ChatModule';
import { SettingsModule } from './components/modules/SettingsModule';
import { AssetModule } from './components/modules/AssetModule';
import { FeesModule } from './components/modules/FeesModule';
import { DebtsModule } from './components/modules/DebtsModule';
import { CommunicationModule } from './components/modules/CommunicationModule';
import { ObligationsModule } from './components/modules/ObligationsModule';
import { Input } from './components/ui/Input';
import { EmptyState } from './components/ui/EmptyState';
import { supabase } from './lib/supabase';
import { MOCK_USERS, MOCK_COMPANIES, MOCK_EMPLOYEES, MOCK_JOURNAL_ENTRIES, MOCK_CHAT_MESSAGES } from './constants';
import { Lock, AlertCircle, Scale, BookOpen, KeyRound, ArrowLeft, CheckCircle2, Ban, Search, Plus, Building2, X, Pencil, Network, User as UserIcon } from 'lucide-react';

// --- MAPPERS ---

const removeUndefined = (obj: any) => Object.fromEntries(Object.entries(obj).filter(([_, v]) => v !== undefined));

const mapCompanyFromDB = (c: any): Company => ({
  ...c,
  fantasyName: c.fantasy_name,
  isActive: c.is_active,
} as Company);

const mapCompanyToDB = (c: Partial<Company>) => {
  const payload: any = {
    name: c.name,
    cnpj: c.cnpj,
    regime: c.regime,
  };
  if (c.fantasyName !== undefined) payload.fantasy_name = c.fantasyName;
  if (c.ie !== undefined) payload.ie = c.ie;
  if (c.im !== undefined) payload.im = c.im;
  if (c.cnae !== undefined) payload.cnae = c.cnae;
  if (c.isActive !== undefined) payload.is_active = c.isActive;
  
  if (c.rbt12 !== undefined) payload.rbt12 = Number.isNaN(c.rbt12) ? 0 : c.rbt12;
  if (c.rba !== undefined) payload.rba = Number.isNaN(c.rba) ? 0 : c.rba;
  if (c.rbaa !== undefined) payload.rbaa = Number.isNaN(c.rbaa) ? 0 : c.rbaa;
  if (c.rat !== undefined) payload.rat = Number.isNaN(c.rat) ? 0 : c.rat;
  if (c.fap !== undefined) payload.fap = Number.isNaN(c.fap) ? 0 : c.fap;
  
  return payload;
};

const mapEmployeeFromDB = (e: any): Employee => ({ ...e, companyId: e.company_id } as Employee);

const mapEmployeeToDB = (e: Employee) => ({ ...e, company_id: e.companyId });

const mapEntryFromDB = (e: any): JournalEntry => ({ ...e, companyId: e.company_id, accountCode: e.account_code } as JournalEntry);

const mapEntryToDB = (e: Omit<JournalEntry, 'id'>) => ({ company_id: (e as any).companyId, date: e.date, description: e.description, value: e.value, type: e.type, account_code: e.accountCode });

const mapMessageFromDB = (m: any): ChatMessage => ({ ...m, companyId: m.company_id, senderId: m.sender_id, senderName: m.sender_name, isRead: m.is_read, isAdmin: m.is_admin } as ChatMessage);

const mapMessageToDB = (m: Partial<ChatMessage>) => ({ company_id: m.companyId, sender_id: m.senderId, sender_name: m.senderName, text: m.text, is_read: m.isRead, is_admin: m.isAdmin, attachment: m.attachment });

// --- COMPONENTES AUXILIARES ---

interface LoginProps {
  onLogin: (user: User) => void;
  users: User[];
  onRecoverPassword: (cpf: string, mobile: string, newPass: string) => boolean;
}

const SplashScreen: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  useEffect(() => {
    const timer = setTimeout(onComplete, 1500);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ 
        opacity: 0,
        scale: [1, 1.2, 0],
        transition: { duration: 0.6, ease: [0.4, 0, 0.2, 1] }
      }}
      style={{
        position: 'fixed',
        inset: 0,
        background: '#0a0a0a',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999
      }}
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
      >
        <div style={{
          width: 120,
          height: 120,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          filter: 'drop-shadow(0 0 40px rgba(251, 191, 36, 0.15))',
          position: 'relative'
        }}>
           <Scale size={80} className="text-gold" style={{ animation: 'logo-glow 2s ease-in-out infinite' }} />
        </div>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.4 }}
          style={{
            color: '#fbbf24',
            textAlign: 'center',
            marginTop: 16,
            fontSize: 14,
            letterSpacing: 4,
            textTransform: 'uppercase',
            fontWeight: 'bold'
          }}
        >
          ASSESSORIA CONTÁBIL
        </motion.p>
      </motion.div>
    </motion.div>
  );
}

const Login: React.FC<LoginProps> = ({ onLogin, users }) => {
  const [appState, setAppState] = useState<'splash' | 'login' | 'transitioning'>('splash');
  const [cpf, setCpf] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  // We add this style dynamically for the splash logo glow
  useEffect(() => {
     const style = document.createElement('style');
     style.innerHTML = `
        @keyframes logo-glow {
          0%, 100% { filter: drop-shadow(0 0 20px rgba(251, 191, 36, 0.1)); }
          50% { filter: drop-shadow(0 0 40px rgba(251, 191, 36, 0.2)); }
        }
     `;
     document.head.appendChild(style);
     return () => { document.head.removeChild(style); };
  }, []);

  const handleLoginClick = () => {
    const user = users?.find(u => u.cpf === cpf && u.password === password);
    if (user) {
      if (user.isBlocked) {
          setError('Acesso bloqueado.');
      } else {
          setAppState('transitioning');
          setTimeout(() => {
              onLogin(user);
          }, 800);
      }
    } else {
      setError('Credenciais inválidas.');
    }
  };

  return (
    <div className="min-h-screen overflow-hidden bg-[#0a0a0a]" style={{ width: '100vw' }}>
      <AnimatePresence mode="wait">
        {appState === 'splash' && <SplashScreen key="splash" onComplete={() => setAppState('login')} />}
        {appState === 'login' && (
          <motion.div
            key="login"
            className="flex flex-col md:flex-row fixed inset-0 z-[100]"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ x: '-100%', opacity: 0 }}
            transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
          >
            {/* Painel Esquerdo - Branding */}
            <motion.div
              className="hidden md:flex flex-col justify-center items-center p-12 relative overflow-hidden"
              initial={{ x: -50, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.5 }}
              style={{
                width: '40%',
                background: 'linear-gradient(135deg, #1a1a1a 0%, #262626 100%)'
              }}
            >
              <div style={{
                position: 'absolute',
                width: 300,
                height: 300,
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(251,191,36,0.08) 0%, transparent 70%)',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)'
              }} />
              
              <div className="flex justify-center items-center w-20 h-20 bg-[#1a1a1a] rounded-full mb-6 border border-[#2a2a2a] shadow-lg">
                 <Scale size={40} className="text-gold" />
              </div>
              <h2 className="text-white text-2xl mb-2 font-serif font-bold">MJ CONT</h2>
              <p className="text-[#a3a3a3] text-sm mb-12 tracking-widest text-center">ASSESSORIA CONTÁBIL DIGITAL</p>
              
              <div className="flex gap-8 mt-auto z-10 relative">
                <div className="flex flex-col items-center gap-2">
                    <div className="w-10 h-10 rounded-full bg-[#1f1f1f] flex items-center justify-center border border-[#2a2a2a]">
                        <BookOpen size={16} className="text-gold" />
                    </div>
                    <span className="text-[#737373] text-xs font-medium">Gestão Fiscal</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                    <div className="w-10 h-10 rounded-full bg-[#1f1f1f] flex items-center justify-center border border-[#2a2a2a]">
                        <Building2 size={16} className="text-gold" />
                    </div>
                    <span className="text-[#737373] text-xs font-medium">Contabilidade</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                    <div className="w-10 h-10 rounded-full bg-[#1f1f1f] flex items-center justify-center border border-[#2a2a2a]">
                        <Lock size={16} className="text-gold" />
                    </div>
                    <span className="text-[#737373] text-xs font-medium">Segurança</span>
                </div>
              </div>
            </motion.div>

            {/* Painel Direito - Formulário */}
            <motion.div
              className="flex flex-col justify-center items-center p-8 md:p-12 w-full md:w-[60%] bg-[#f5f5f5] dark:bg-[#1f1f1f]"
              initial={{ x: 50, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.3, duration: 0.5 }}
            >
              <div className="w-full max-w-[400px]">
                <h1 className="text-[#171717] dark:text-white text-2xl md:text-3xl font-bold mb-2">Bem-vindo de volta 👋</h1>
                <p className="text-[#737373] dark:text-[#a3a3a3] text-sm mb-8">Insira suas credenciais para acessar o sistema</p>

                <div className="space-y-4 mb-6">
                  <div>
                    <label className="text-[#404040] dark:text-[#d4d4d4] text-[13px] font-medium block mb-1.5">CPF / Usuário</label>
                    <div className="flex items-center bg-white dark:bg-[#141414] border border-[#d4d4d4] dark:border-[#2a2a2a] rounded-lg p-3 transition-colors focus-within:border-gold focus-within:ring-1 focus-within:ring-gold">
                      <UserIcon size={18} className="text-[#a3a3a3] mr-3 shrink-0" />
                      <input 
                        type="text" 
                        value={cpf}
                        onChange={e => setCpf(e.target.value)}
                        placeholder="000.000.000-00"
                        className="border-none outline-none flex-1 text-sm text-[#171717] dark:text-white bg-transparent"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label className="text-[#404040] dark:text-[#d4d4d4] text-[13px] font-medium block mb-1.5">Senha</label>
                    <div className="flex items-center bg-white dark:bg-[#141414] border border-[#d4d4d4] dark:border-[#2a2a2a] rounded-lg p-3 transition-colors focus-within:border-gold focus-within:ring-1 focus-within:ring-gold">
                      <Lock size={18} className="text-[#a3a3a3] mr-3 shrink-0" />
                      <input 
                        type="password" 
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="border-none outline-none flex-1 text-sm text-[#171717] dark:text-white bg-transparent"
                      />
                    </div>
                  </div>
                </div>

                {error && (
                    <div className="bg-red-50 text-red-600 p-3 rounded mb-4 text-sm flex items-center gap-2">
                        <AlertCircle size={16} /> {error}
                    </div>
                )}

                <div className="flex justify-between items-center mb-6">
                  <label className="flex items-center gap-2 text-[#525252] dark:text-[#a3a3a3] text-[13px] cursor-pointer">
                    <input type="checkbox" className="accent-gold w-4 h-4 rounded border-[#d4d4d4]" />
                    Lembrar-me
                  </label>
                  <a href="#" className="text-gold text-[13px] hover:underline">Esqueceu a senha?</a>
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleLoginClick}
                  className="w-full p-3.5 bg-gold hover:bg-yellow-500 transition-colors text-[#0a0a0a] rounded-lg text-[15px] font-semibold cursor-pointer mb-6"
                >
                  Entrar
                </motion.button>

                <div className="flex items-center gap-4 mb-6">
                  <div className="flex-1 h-px bg-[#d4d4d4] dark:bg-[#2a2a2a]" />
                  <span className="text-[#a3a3a3] text-[13px]">ou</span>
                  <div className="flex-1 h-px bg-[#d4d4d4] dark:bg-[#2a2a2a]" />
                </div>

                <button className="w-full p-3 bg-white dark:bg-[#141414] border border-[#d4d4d4] dark:border-[#2a2a2a] rounded-lg flex items-center justify-center gap-3 cursor-pointer text-[14px] text-[#404040] dark:text-[#d4d4d4] hover:bg-gray-50 dark:hover:bg-[#1a1a1a] transition-colors">
                   <svg viewBox="0 0 24 24" width="20" height="20" xmlns="http://www.w3.org/2000/svg"><g transform="matrix(1, 0, 0, 1, 27.009001, -39.238998)"><path fill="#4285F4" d="M -3.264 51.509 C -3.264 50.719 -3.334 49.969 -3.454 49.239 L -14.754 49.239 L -14.754 53.749 L -8.284 53.749 C -8.574 55.229 -9.424 56.479 -10.684 57.329 L -10.684 60.329 L -6.824 60.329 C -4.564 58.239 -3.264 55.159 -3.264 51.509 Z"/><path fill="#34A853" d="M -14.754 63.239 C -11.514 63.239 -8.804 62.159 -6.824 60.329 L -10.684 57.329 C -11.764 58.049 -13.134 58.489 -14.754 58.489 C -17.884 58.489 -20.534 56.379 -21.484 53.529 L -25.464 53.529 L -25.464 56.619 C -23.494 60.539 -19.444 63.239 -14.754 63.239 Z"/><path fill="#FBBC05" d="M -21.484 53.529 C -21.734 52.809 -21.864 52.039 -21.864 51.239 C -21.864 50.439 -21.724 49.669 -21.484 48.949 L -21.484 45.859 L -25.464 45.859 C -26.284 47.479 -26.754 49.299 -26.754 51.239 C -26.754 53.179 -26.284 54.999 -25.464 56.619 L -21.484 53.529 Z"/><path fill="#EA4335" d="M -14.754 43.989 C -12.984 43.989 -11.404 44.599 -10.154 45.789 L -6.734 42.369 C -8.804 40.429 -11.514 39.239 -14.754 39.239 C -19.444 39.239 -23.494 41.939 -25.464 45.859 L -21.484 48.949 C -20.534 46.099 -17.884 43.989 -14.754 43.989 Z"/></g></svg>
                   Entrar com Google
                </button>

                <p className="text-center mt-6 text-[#737373] text-[13px]">
                   Novo aqui? <a href="#" className="text-gold hover:underline font-medium ml-1">Criar conta</a>
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}

        {appState === 'transitioning' && (
          <motion.div
            key="transitioning"
            className="fixed inset-0 z-[200] pointer-events-none"
          >
            {/* Painel de login saindo para esquerda em duas partes simuladas */}
            <motion.div
              initial={{ x: 0 }}
              animate={{ x: '-100%' }}
              transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
              className="absolute inset-0 flex"
            >
              <div className="hidden md:block w-[40%] bg-[#1a1a1a]" />
              <div className="w-full md:w-[60%] bg-[#f5f5f5] dark:bg-[#1f1f1f]" />
            </motion.div>

            {/* Dashboard fundo entrando da direita */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1], delay: 0.1 }}
              className="absolute inset-0 bg-[#0a0a0a]"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

interface CompanySelectionProps {
  companies: Company[];
  onSelect: (company: Company) => void;
  isAdmin: boolean;
  onAddCompany: (company: Partial<Company>) => Promise<void>;
  onUpdateCompany: (company: Company) => Promise<void>;
}

const CompanySelection: React.FC<CompanySelectionProps> = ({ companies, onSelect, isAdmin, onAddCompany, onUpdateCompany }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [newCompany, setNewCompany] = useState<Partial<Company>>({
    name: '', fantasyName: '', cnpj: '', regime: TaxRegime.SIMPLES, isActive: true, 
    tipoVinculo: 'isolada', matrizId: '', recolhimentoDas: 'unificado',
    rbt12: 0, rba: 0, rbaa: 0, cnae: ''
  });

  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [editTab, setEditTab] = useState<'dados' | 'vinculo' | 'configs'>('dados');
  const [editData, setEditData] = useState<Company | null>(null);

  const filteredCompanies = companies.filter(c => 
    ((c.name || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
     (c.fantasyName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
     (c.cnpj || '').includes(searchTerm))
  );

  const matrices = companies.filter(c => c.tipoVinculo === 'matriz');

  const handleCreate = async () => {
    if (newCompany.name && newCompany.cnpj) {
       try {
         if (newCompany.tipoVinculo === 'filial' && !newCompany.matrizId) {
             alert('Selecione uma matriz para a filial.');
             return;
         }
         await onAddCompany(newCompany);
         setIsAdding(false);
         setNewCompany({ name: '', fantasyName: '', cnpj: '', regime: TaxRegime.SIMPLES, isActive: true, tipoVinculo: 'isolada', matrizId: '', recolhimentoDas: 'unificado', rbt12: 0, rba: 0, rbaa: 0, cnae: '' });
       } catch (err: any) {
         console.error(err);
         alert(err?.message || "Ocorreu um erro ao salvar a empresa.");
       }
    } else {
      alert("Por favor, preencha Razão Social e CNPJ.");
    }
  };

  const handleEditClick = (c: Company, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingCompany(c);
    setEditData({ ...c });
    setEditTab('dados');
  };

  const saveEdit = async () => {
    if (!editData || !editingCompany) return;

    if (editingCompany.tipoVinculo === 'isolada' && editData.tipoVinculo === 'matriz') {
       alert('Esta empresa passará a ser tratada como Matriz. Verifique se há filiais para vincular.');
    } else if (editingCompany.tipoVinculo === 'matriz' && editData.tipoVinculo === 'filial') {
       const hasFiliais = companies.some(c => c.tipoVinculo === 'filial' && c.matrizId === editingCompany.id);
       if (hasFiliais) {
          alert('Desvincule todas as filiais antes de tornar esta empresa uma filial.');
          return;
       }
    } else if (editingCompany.tipoVinculo === 'matriz' && editData.tipoVinculo === 'isolada') {
       const hasFiliais = companies.some(c => c.tipoVinculo === 'filial' && c.matrizId === editingCompany.id);
       if (hasFiliais) {
          alert('Será necessário desvincular as filiais associadas manualmente.');
       }
    } else if (editData.tipoVinculo === 'filial') {
        const selectedMatriz = companies.find(c => c.id === editData.matrizId);
        if (!editData.matrizId) {
            alert('Por favor, selecione uma matriz.');
            return;
        }
        if (selectedMatriz && selectedMatriz.cnae && editData.cnae && selectedMatriz.cnae.split('-')[0] !== editData.cnae.split('-')[0]) {
            alert('Atenção: O CNAE da filial difere da matriz selecionada. O vínculo prosseguirá mas fique atento à tributação.');
        }
    }

    try {
        await onUpdateCompany(editData);
        setEditingCompany(null);
        setEditData(null);
    } catch (err) {
        console.error(err);
        alert('Erro ao atualizar empresa.');
    }
  };

  if (isAdding) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-xl w-full max-w-2xl animate-fadeIn">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2"><Building2 className="text-gold"/> Nova Empresa</h3>
            <button onClick={() => setIsAdding(false)}><X className="text-gray-500 hover:text-red-500" /></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <Input label="Razão Social" value={newCompany.name || ''} onChange={e => setNewCompany({...newCompany, name: e.target.value})} />
            <Input label="Nome Fantasia" value={newCompany.fantasyName || ''} onChange={e => setNewCompany({...newCompany, fantasyName: e.target.value})} />
            <Input label="CNPJ" value={newCompany.cnpj || ''} onChange={e => setNewCompany({...newCompany, cnpj: e.target.value})} />
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Regime Tributário</label>
              <select 
                value={newCompany.regime} 
                onChange={e => setNewCompany({...newCompany, regime: e.target.value as TaxRegime})}
                className="px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600"
              >
                <option value={TaxRegime.SIMPLES}>Simples Nacional</option>
                <option value={TaxRegime.LUCRO_PRESUMIDO}>Lucro Presumido</option>
                <option value={TaxRegime.LUCRO_REAL}>Lucro Real</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Tipo de Vínculo</label>
              <select 
                value={newCompany.tipoVinculo} 
                onChange={e => setNewCompany({...newCompany, tipoVinculo: e.target.value as any})}
                className="px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600"
              >
                <option value="isolada">Empresa Isolada</option>
                <option value="matriz">Matriz</option>
                <option value="filial">Filial</option>
              </select>
            </div>
            {newCompany.tipoVinculo === 'filial' && (
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Matriz Vinculada</label>
                <select 
                  value={newCompany.matrizId || ''} 
                  onChange={e => setNewCompany({...newCompany, matrizId: e.target.value})}
                  className="px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600"
                >
                  <option value="">Selecione...</option>
                  {matrices.map(m => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
            )}
            {newCompany.tipoVinculo === 'matriz' && (
               <div className="flex flex-col gap-1">
                 <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Recolhimento DAS Grupo</label>
                 <select 
                   value={newCompany.recolhimentoDas} 
                   onChange={e => setNewCompany({...newCompany, recolhimentoDas: e.target.value as any})}
                   className="px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600"
                 >
                   <option value="unificado">Unificado (Matriz recolhe)</option>
                   <option value="fracionado">Fracionado (Cada um recolhe)</option>
                 </select>
               </div>
            )}
            <Input label="RBT12 (R$)" type="number" value={newCompany.rbt12 === undefined || Number.isNaN(newCompany.rbt12) ? '' : newCompany.rbt12} onChange={e => setNewCompany({...newCompany, rbt12: parseFloat(e.target.value) || 0})} />
            <Input label="RBA (Ano Atual)" type="number" value={newCompany.rba === undefined || Number.isNaN(newCompany.rba) ? '' : newCompany.rba} onChange={e => setNewCompany({...newCompany, rba: parseFloat(e.target.value) || 0})} />
            <Input label="CNAE" value={newCompany.cnae || ''} onChange={e => setNewCompany({...newCompany, cnae: e.target.value})} placeholder="0000-0/00" />
          </div>
          <button onClick={handleCreate} className="w-full bg-gold hover:bg-yellow-500 text-slate-900 font-bold py-2 rounded">Cadastrar Empresa</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 p-4 md:p-8 flex flex-col items-center relative">
      {editingCompany && editData && (
         <div className="absolute inset-0 bg-slate-900/80 z-50 flex items-center justify-center p-4">
             <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-2xl w-full max-w-2xl border-t-4 border-gold">
                 <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-bold text-slate-800 dark:text-white">Editar Empresa — {editData.fantasyName || editData.name}</h3>
                    <button onClick={() => setEditingCompany(null)} className="text-gray-500 hover:text-red-500"><X size={24} /></button>
                 </div>
                 
                 <div className="flex border-b border-gray-200 dark:border-slate-700 mb-6">
                    <button onClick={() => setEditTab('dados')} className={`px-4 py-2 font-bold text-sm ${editTab === 'dados' ? 'border-b-2 border-gold text-gold' : 'text-gray-500'}`}>Dados Cadastrais</button>
                    <button onClick={() => setEditTab('vinculo')} className={`px-4 py-2 font-bold text-sm ${editTab === 'vinculo' ? 'border-b-2 border-gold text-gold' : 'text-gray-500'}`}>Vínculo Matriz-Filial</button>
                    <button onClick={() => setEditTab('configs')} className={`px-4 py-2 font-bold text-sm ${editTab === 'configs' ? 'border-b-2 border-gold text-gold' : 'text-gray-500'}`}>Configurações</button>
                 </div>

                 <div className="min-h-[250px] mb-6">
                     {editTab === 'dados' && (
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Input label="Nome Empresarial" value={editData.name || ''} onChange={e => setEditData({...editData, name: e.target.value})} />
                            <Input label="Nome Fantasia" value={editData.fantasyName || ''} onChange={e => setEditData({...editData, fantasyName: e.target.value})} />
                            <Input label="CNPJ" value={editData.cnpj || ''} onChange={e => setEditData({...editData, cnpj: e.target.value})} />
                            <Input label="CNAE Principal" value={editData.cnae || ''} onChange={e => setEditData({...editData, cnae: e.target.value})} />
                            <div className="flex flex-col gap-1">
                               <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Regime Tributário</label>
                               <select 
                                 value={editData.regime} 
                                 onChange={e => setEditData({...editData, regime: e.target.value as TaxRegime})}
                                 className="px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600"
                               >
                                 <option value={TaxRegime.SIMPLES}>Simples Nacional</option>
                                 <option value={TaxRegime.LUCRO_PRESUMIDO}>Lucro Presumido</option>
                                 <option value={TaxRegime.LUCRO_REAL}>Lucro Real</option>
                               </select>
                            </div>
                         </div>
                     )}

                     {editTab === 'vinculo' && (
                         <div className="space-y-4">
                            <div className="flex flex-col gap-1">
                               <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Tipo de Vínculo</label>
                               <select 
                                 value={editData.tipoVinculo || 'isolada'} 
                                 onChange={e => setEditData({...editData, tipoVinculo: e.target.value as any})}
                                 className="px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600 w-full max-w-sm"
                               >
                                 <option value="isolada">Empresa Isolada</option>
                                 <option value="matriz">Matriz</option>
                                 <option value="filial">Filial</option>
                               </select>
                            </div>

                            {editData.tipoVinculo === 'matriz' && (
                                <div className="mt-4 p-4 border border-gray-200 dark:border-slate-700 rounded-lg">
                                   <h4 className="font-bold text-sm mb-2 text-slate-700 dark:text-slate-300">Gerenciar Filiais</h4>
                                   <div className="text-sm text-gray-500 mb-2">Para adicionar uma filial, edite a filial e vincule-a a esta matriz.</div>
                                   <div className="space-y-2 max-h-32 overflow-y-auto">
                                       {companies.filter(c => c.tipoVinculo === 'filial' && c.matrizId === editData.id).map(filial => (
                                           <div key={filial.id} className="flex justify-between items-center bg-gray-50 dark:bg-slate-700/50 p-2 rounded">
                                               <span className="font-medium text-sm">{filial.fantasyName || filial.name}</span>
                                           </div>
                                       ))}
                                       {companies.filter(c => c.tipoVinculo === 'filial' && c.matrizId === editData.id).length === 0 && (
                                           <span className="text-xs text-gray-400">Nenhuma filial vinculada no momento.</span>
                                       )}
                                   </div>
                                </div>
                            )}

                            {editData.tipoVinculo === 'filial' && (
                                <div className="mt-4">
                                   <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Matriz Vinculada</label>
                                   <select 
                                     value={editData.matrizId || ''} 
                                     onChange={e => setEditData({...editData, matrizId: e.target.value})}
                                     className="px-3 py-2 mt-1 rounded-md border text-sm bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600 w-full max-w-sm block"
                                   >
                                     <option value="">Selecione a Matriz...</option>
                                     {matrices.filter(m => m.id !== editData.id).map(m => (
                                       <option key={m.id} value={m.id}>{m.fantasyName || m.name}</option>
                                     ))}
                                   </select>
                                   <div className="flex gap-2 mt-3">
                                       <button onClick={() => setEditData({...editData, tipoVinculo: 'isolada', matrizId: ''})} className="text-sm text-red-500 hover:underline">Remover Vínculo</button>
                                   </div>
                                </div>
                            )}
                         </div>
                     )}

                     {editTab === 'configs' && (
                         <div className="space-y-4">
                            <div className="flex flex-col gap-1 max-w-sm">
                               <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Recolhimento DAS Grupo (se for Matriz)</label>
                               <select 
                                 value={editData.recolhimentoDas || 'unificado'} 
                                 onChange={e => setEditData({...editData, recolhimentoDas: e.target.value as any})}
                                 className="px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600"
                               >
                                 <option value="unificado">Unificado (Matriz recolhe tudo)</option>
                                 <option value="fracionado">Fracionado (Cada empresa recolhe o seu)</option>
                               </select>
                            </div>
                            <div className="pt-4 mt-6 border-t border-gray-200 dark:border-slate-700 flex items-center justify-between">
                                <span className="text-sm text-gray-600 dark:text-gray-400 font-medium whitespace-nowrap mr-4">Status da Empresa:</span>
                                <button 
                                    onClick={() => setEditData({...editData, isActive: !editData.isActive})}
                                    className={`px-4 py-2 font-bold text-sm rounded ${editData.isActive ? 'bg-red-100 text-red-600 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400' : 'bg-green-100 text-green-600 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400'}`}
                                >
                                    {editData.isActive ? 'Inativar Empresa' : 'Ativar Empresa'}
                                </button>
                            </div>
                         </div>
                     )}
                 </div>

                 <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-slate-700">
                    <button onClick={() => setEditingCompany(null)} className="px-4 py-2 rounded font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700 transition">Cancelar</button>
                    <button onClick={saveEdit} className="px-6 py-2 rounded font-bold bg-gold hover:bg-yellow-500 text-slate-900 transition shadow">Salvar Alterações</button>
                 </div>
             </div>
         </div>
      )}
      <div className="w-full max-w-4xl space-y-6">
        <div className="text-center space-y-2 mb-8 animate-slideDown">
          <BookOpen size={48} className="text-gold mx-auto" />
          <h1 className="text-3xl font-serif font-bold text-white">Selecione o Contexto</h1>
          <p className="text-gray-400">Escolha a empresa para gerenciar a contabilidade</p>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-lg shadow-xl overflow-hidden animate-fadeIn">
          <div className="p-4 border-b border-gray-200 dark:border-slate-700 flex flex-col md:flex-row gap-4 justify-between items-center">
            <div className="relative w-full md:w-96">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder="Buscar por nome ou CNPJ..." 
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 dark:border-slate-600 bg-gray-50 dark:bg-slate-900 focus:ring-2 focus:ring-gold focus:outline-none"
              />
            </div>
            {isAdmin && (
              <button 
                onClick={() => setIsAdding(true)}
                className="bg-gold hover:bg-yellow-500 text-slate-900 px-4 py-2 rounded font-bold flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Plus size={18} /> Nova Empresa
              </button>
            )}
          </div>

          <div className="max-h-[60vh] overflow-y-auto">
            {filteredCompanies.length === 0 ? (
              <EmptyState 
                title="Nenhuma empresa encontrada" 
                description="Não localizamos nenhuma empresa com este nome ou CNPJ." 
                icon="search"
                actionLabel={isAdmin ? "+ Adicionar Empresa" : undefined}
                onAction={isAdmin ? () => setIsAdding(true) : undefined}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4">
                {filteredCompanies.map(c => (
                  <button 
                    key={c.id}
                    onClick={() => onSelect(c)}
                    className={`flex items-center gap-4 p-4 rounded-lg border hover:border-gold transition-all group text-left relative overflow-hidden ${!c.isActive ? 'border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/50 opacity-70' : 'border-gray-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50'}`}
                  >
                    {!c.isActive && (
                      <div className="absolute top-0 right-0 bg-gray-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-bl">INATIVA</div>
                    )}
                    {isAdmin && (
                        <div 
                          onClick={(e) => handleEditClick(c, e)}
                          className="absolute top-2 right-2 opacity-60 hover:opacity-100 text-gray-500 hover:text-gold transition-opacity cursor-pointer p-1"
                        >
                          <Pencil size={16} />
                        </div>
                    )}
                    <div className="w-12 h-12 shrink-0 bg-slate-100 dark:bg-slate-900 rounded-full flex items-center justify-center text-gold font-bold text-xl group-hover:scale-110 transition-transform">
                      {String(c.name || 'E').charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 pr-6">
                      <h3 className="font-bold text-slate-800 dark:text-white group-hover:text-gold transition-colors line-clamp-1">{c.fantasyName || c.name || 'Empresa Sem Nome'}</h3>
                      <p className="text-sm text-gray-500">{c.cnpj || 'Sem CNPJ'}</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                          <span className="text-xs bg-slate-200 dark:bg-slate-800 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded inline-block">
                            {(c.regime || 'SIMPLES').replace('_', ' ')}
                          </span>
                          {c.tipoVinculo === 'matriz' && (
                              <span className="text-xs bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 px-2 py-0.5 rounded inline-flex items-center gap-1 font-bold">
                                  <Network size={12} /> MATRIZ
                              </span>
                          )}
                          {c.tipoVinculo === 'filial' && (
                              <span className="text-xs bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 px-2 py-0.5 rounded inline-flex items-center gap-1 font-bold">
                                  FILIAL {companies.find(m => m.id === c.matrizId)?.name ? `DE ${companies.find(m => m.id === c.matrizId)?.name?.substring(0, 15)}...` : ''}
                              </span>
                          )}
                      </div>
                      {c.tipoVinculo === 'matriz' && (
                          <div className="text-[10px] text-gray-400 mt-1">
                              {companies.filter(f => f.tipoVinculo === 'filial' && f.matrizId === c.id).length} filiais vinculadas
                          </div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// --- APP PRINCIPAL ---

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [currentView, setCurrentView] = useState('fiscal');
  const [isLoading, setIsLoading] = useState(true);
  
  const [companies, setCompanies] = useState<Company[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  // Carregar dados iniciais do Supabase
  useEffect(() => {
    async function loadInitialData() {
      setIsLoading(true);
      
      try {
        if (!user) {
           setIsLoading(false);
           return;
        }

        // Carregar Empresas do Supabase
        let loadedFromSupabase: Company[] = [];
        try {
          const { data: cos, error: cosErr } = await supabase.from('companies').select('*');
          if (cos && cos.length > 0) {
            loadedFromSupabase = cos.map(mapCompanyFromDB);
          }
          if (cosErr) {
            console.warn("Aviso ao carregar empresas do Supabase:", cosErr.message);
          }
        } catch (supabaseSelectErr) {
          console.warn("Falha de conexão ou tabela ao acessar o Supabase:", supabaseSelectErr);
        }

        // Carregar do buffer localStorage para segurança/desenvolvimento
        let loadedFromLocal: Company[] = [];
        try {
          const localData = localStorage.getItem('mj_companies_storage');
          if (localData) {
            loadedFromLocal = JSON.parse(localData);
          }
        } catch (localErr) {
          console.error("Falha ao analisar local storage de empresas:", localErr);
        }

        // Combinar ambas as coleções
        const combinedCompanies = [...loadedFromSupabase];
        loadedFromLocal.forEach(lc => {
          if (!combinedCompanies.some(c => c.cnpj === lc.cnpj || c.id === lc.id)) {
            combinedCompanies.push(lc);
          }
        });

        if (combinedCompanies.length > 0) {
          setCompanies(combinedCompanies);
        } else {
          setCompanies(MOCK_COMPANIES);
        }

        // Se houver uma empresa selecionada, carregar dados específicos
        if (company) {
          const { data: emps, error: errEmps } = await supabase.from('employees').select('*').eq('company_id', company.id);
          if (emps && emps.length > 0) setEmployees(emps.map(mapEmployeeFromDB));
          else setEmployees(MOCK_EMPLOYEES.filter(e => e.companyId === company.id));

          const { data: entries, error: errEntries } = await supabase.from('journal_entries').select('*').eq('company_id', company.id).order('date', { ascending: false });
          if (entries && entries.length > 0) setJournalEntries(entries.map(mapEntryFromDB));
          else setJournalEntries(MOCK_JOURNAL_ENTRIES);

          const { data: msgs, error: errMsgs } = await supabase.from('chat_messages').select('*').eq('company_id', company.id);
          if (msgs && msgs.length > 0) setMessages(msgs.map(mapMessageFromDB));
          else setMessages(MOCK_CHAT_MESSAGES.filter(m => m.companyId === company.id));
        }
      } catch (error) {
        console.error("Erro geral no loadInitialData, usando fallback Mock:", error);
        
        // Em caso de erro geral, tentar usar do localStorage antes do mock puro
        let localFallback: Company[] = [];
        try {
          const raw = localStorage.getItem('mj_companies_storage');
          if (raw) localFallback = JSON.parse(raw);
        } catch(e) {}

        if (localFallback.length > 0) {
          setCompanies(localFallback);
        } else {
          setCompanies(MOCK_COMPANIES);
        }

        if (company) {
          setEmployees(MOCK_EMPLOYEES.filter(e => e.companyId === company.id));
          setJournalEntries(MOCK_JOURNAL_ENTRIES);
          setMessages(MOCK_CHAT_MESSAGES.filter(m => m.companyId === company.id));
        }
      } finally {
        setIsLoading(false);
      }
    }

    if (user) {
      loadInitialData();
    } else {
      setIsLoading(false);
    }
  }, [company?.id, user]);

  const handleAddCompany = async (c: Partial<Company>) => {
    if (!user) return;
    const payload = mapCompanyToDB(c);
    
    // Preparar objeto de fallback local resiliente
    const backupId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 11);
    const fallbackCompany: Company = {
      id: backupId,
      name: c.name || 'Nova Empresa',
      fantasyName: c.fantasyName || c.name || '',
      cnpj: c.cnpj || '',
      regime: c.regime || TaxRegime.SIMPLES,
      cnae: c.cnae || '',
      isActive: c.isActive !== undefined ? c.isActive : true,
      rbt12: c.rbt12 !== undefined && !Number.isNaN(c.rbt12) ? Number(c.rbt12) : 0,
      rba: c.rba !== undefined && !Number.isNaN(c.rba) ? Number(c.rba) : 0,
      rbaa: c.rbaa !== undefined && !Number.isNaN(c.rbaa) ? Number(c.rbaa) : 0,
      rat: c.rat !== undefined && !Number.isNaN(c.rat) ? Number(c.rat) : 0,
      fap: c.fap !== undefined && !Number.isNaN(c.fap) ? Number(c.fap) : 0,
      tipoVinculo: c.tipoVinculo || 'isolada',
      matrizId: c.matrizId || '',
      recolhimentoDas: c.recolhimentoDas || 'unificado'
    };

    try {
      console.log("Tentando cadastrar empresa no Supabase...", payload);
      const { data, error } = await supabase.from('companies').insert([payload]).select();
      
      if (error) {
         console.warn("Supabase recusou a inserção ou está offline. Salvando no backup local. Erro:", error.message);
         
         // Salvar no local storage local
         const curLocal = JSON.parse(localStorage.getItem('mj_companies_storage') || '[]');
         curLocal.push(fallbackCompany);
         localStorage.setItem('mj_companies_storage', JSON.stringify(curLocal));
         
         setCompanies(prev => [...prev, fallbackCompany]);
         alert(`Empresa cadastrada localmente com sucesso! (Supabase indisponível: ${error.message})`);
         return;
      }

      if (data && data[0]) {
        const savedCompany = mapCompanyFromDB(data[0]);
        // Mesclar propriedades de estrutura localmente
        const enrichedCompany: Company = {
          ...fallbackCompany,
          ...savedCompany
        };
        
        setCompanies(prev => [...prev, enrichedCompany]);

        // Sincronizar com local storage local
        const curLocal = JSON.parse(localStorage.getItem('mj_companies_storage') || '[]');
        if (!curLocal.some((item: any) => item.id === enrichedCompany.id)) {
          curLocal.push(enrichedCompany);
          localStorage.setItem('mj_companies_storage', JSON.stringify(curLocal));
        }
        alert("Empresa cadastrada com sucesso!");
      } else {
        // Se inseriu perfeitamente no Supabase mas o RLS de select bloqueou o retorno do select()
        setCompanies(prev => [...prev, fallbackCompany]);
        const curLocal = JSON.parse(localStorage.getItem('mj_companies_storage') || '[]');
        curLocal.push(fallbackCompany);
        localStorage.setItem('mj_companies_storage', JSON.stringify(curLocal));
        alert("Empresa cadastrada com sucesso!");
      }
    } catch (err: any) {
      console.warn("Exceção ao inserir empresa, ativando fallback local:", err);
      // Salvar no local storage local
      const curLocal = JSON.parse(localStorage.getItem('mj_companies_storage') || '[]');
      curLocal.push(fallbackCompany);
      localStorage.setItem('mj_companies_storage', JSON.stringify(curLocal));
      
      setCompanies(prev => [...prev, fallbackCompany]);
      alert("Empresa cadastrada com sucesso (Modo de contingência local ativo)!");
    }
  };

  const handleUpdateCompany = async (updated: Company) => {
    try {
      const payload = mapCompanyToDB(updated);
      const { data, error } = await supabase.from('companies').update(payload).eq('id', updated.id).select();
      
      if (error) {
         console.warn("Supabase update recusado ou offline, atualizando localmente. Erro:", error.message);
         
         // Atualizar local storage
         let curLocal = JSON.parse(localStorage.getItem('mj_companies_storage') || '[]');
         curLocal = curLocal.map((c: any) => c.id === updated.id ? updated : c);
         localStorage.setItem('mj_companies_storage', JSON.stringify(curLocal));
         
         setCompanies(prev => prev.map(c => c.id === updated.id ? updated : c));
         alert(`Cadastro atualizado localmente! (Supabase indisponível: ${error.message})`);
         return;
      }

      const returnedComp = data && data[0] ? mapCompanyFromDB(data[0]) : updated;
      const combinedUpdated = {
        ...updated,
        ...returnedComp
      };

      setCompanies(prev => prev.map(c => c.id === updated.id ? combinedUpdated : c));

      // Atualizar local
      let curLocal = JSON.parse(localStorage.getItem('mj_companies_storage') || '[]');
      if (curLocal.some((c: any) => c.id === updated.id)) {
        curLocal = curLocal.map((c: any) => c.id === updated.id ? combinedUpdated : c);
      } else {
        curLocal.push(combinedUpdated);
      }
      localStorage.setItem('mj_companies_storage', JSON.stringify(curLocal));
    } catch (err) {
      console.warn("Exceção ao atualizar empresa, atualizando localmente:", err);
      setCompanies(prev => prev.map(c => c.id === updated.id ? updated : c));
      
      let curLocal = JSON.parse(localStorage.getItem('mj_companies_storage') || '[]');
      curLocal = curLocal.map((c: any) => c.id === updated.id ? updated : c);
      localStorage.setItem('mj_companies_storage', JSON.stringify(curLocal));
      alert("Cadastro atualizado com sucesso localmente!");
    }
  };

  const handleAddEmployee = async (e: Employee) => {
    if (!company) return;
    const payload = mapEmployeeToDB(e);
    try {
      const { data, error } = await supabase.from('employees').insert([{ ...payload, company_id: company.id }]).select();
      if (data && data[0]) {
        setEmployees([...employees, mapEmployeeFromDB(data[0])]);
      } else {
        // Fallback for mock environment
        setEmployees([...employees, { ...e, companyId: company.id }]);
      }
    } catch (error) {
       console.error(error);
       setEmployees([...employees, { ...e, companyId: company.id }]);
    }
  };

  const handleUpdateEmployee = async (e: Employee) => {
    if (!company) return;
    const payload = mapEmployeeToDB(e);
    try {
      const { data, error } = await supabase.from('employees').update(payload).eq('id', e.id).select();
      if (data && data[0]) {
        setEmployees(prev => prev.map(emp => emp.id === e.id ? mapEmployeeFromDB(data[0]) : emp));
      } else {
        setEmployees(prev => prev.map(emp => emp.id === e.id ? e : emp));
      }
    } catch (error) {
       console.error(error);
       setEmployees(prev => prev.map(emp => emp.id === e.id ? e : emp));
    }
  };

  const handleDeleteEmployee = async (id: string) => {
    try {
      await supabase.from('employees').delete().eq('id', id);
      setEmployees(prev => prev.filter(emp => emp.id !== id));
    } catch (error) {
       console.error(error);
       setEmployees(prev => prev.filter(emp => emp.id !== id));
    }
  };

  const handleAddJournalEntry = async (entry: Omit<JournalEntry, 'id'>) => {
    if (!company) return;
    const payload = mapEntryToDB({...entry, companyId: company.id} as any);
    try {
      const { data, error } = await supabase.from('journal_entries').insert([payload]).select();
      if (data && data[0]) {
        setJournalEntries(prev => [mapEntryFromDB(data[0]), ...prev]);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleSendMessage = async (text: string, attachment?: string, targetCompanyId?: string) => {
    if (!user || (!company && !targetCompanyId)) return;
    const compId = targetCompanyId || company!.id;
    
    const msgPayload = mapMessageToDB({
      companyId: compId,
      senderId: user.id,
      senderName: user.name,
      text,
      timestamp: new Date().toISOString(),
      isRead: false,
      isAdmin: user.role === UserRole.ADMIN,
      attachment
    });
    
    try {
      const { data, error } = await supabase.from('chat_messages').insert([msgPayload]).select();
      if (data && data[0]) {
        setMessages(prev => [...prev, mapMessageFromDB(data[0])]);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleMarkAsRead = async (ids: string[]) => {
    if (!company) return;
    try {
      // Supabase lacks an easy IN statement updater with select but we can do a loop or match
      for (let id of ids) {
         await supabase.from('chat_messages').update({ is_read: true }).eq('id', id);
      }
      setMessages(prev => prev.map(m => ids.includes(m.id) ? { ...m, isRead: true } : m));
    } catch (error) {
      console.error(error);
    }
  };

  // Funções de Mock/Auth mantidas para compatibilidade visual
  const handleRecoverPassword = (cpf: string, mobile: string, newPass: string) => true;

  if (isLoading && !user) {
      return <div className="min-h-screen bg-slate-900 flex items-center justify-center text-gold font-serif">Carregando Sistema Contábil...</div>;
  }

  if (!user) {
    return <Login onLogin={setUser} users={MOCK_USERS} onRecoverPassword={handleRecoverPassword} />;
  }

  if (!company) {
    return (
      <CompanySelection 
        companies={companies} 
        onSelect={setCompany} 
        isAdmin={user.role === UserRole.ADMIN}
        onAddCompany={handleAddCompany}
        onUpdateCompany={handleUpdateCompany}
      />
    );
  }

  return (
    <Layout 
      user={user} 
      company={company} 
      currentView={currentView} 
      onChangeView={setCurrentView}
      onLogout={() => setUser(null)}
      onChangeCompany={() => setCompany(null)}
      unreadMessagesCount={messages.filter(m => !m.isRead).length}
    >
      {user.role === UserRole.USER && (
         <div className="mb-4 bg-slate-50 dark:bg-slate-800 border-l-4 border-gold p-4 shadow-sm flex items-center gap-3">
           <Lock size={16} className="text-gold" />
           <span className="text-sm text-slate-600 dark:text-slate-300">Modo Leitura: Dados sincronizados com Supabase Cloud.</span>
         </div>
      )}
      
      {/* Módulos renderizados aqui */}
      {currentView === 'fiscal' && <FiscalModule company={company} companies={companies} userRole={user.role} onRegisterEntry={handleAddJournalEntry} />}
      {currentView === 'accounting' && <AccountingModule company={company} userRole={user.role} entries={journalEntries} setEntries={setJournalEntries} />}
      {currentView === 'personnel' && <PersonnelModule userRole={user.role} company={company} employees={employees} onAddEmployee={handleAddEmployee} onUpdateEmployee={handleUpdateEmployee} onDeleteEmployee={handleDeleteEmployee} />}
      {currentView === 'financial' && <FinancialModule userRole={user.role} company={company} />}
      {currentView === 'assets' && <AssetModule userRole={user.role} company={company} onRegisterEntry={handleAddJournalEntry} />}
      {currentView === 'tax_planning' && <TaxPlanningModule company={company} />}
      {currentView === 'communication' && <CommunicationModule company={company} />}
      {currentView === 'chat' && <ChatModule user={user} company={company} companies={companies} messages={messages} onSendMessage={handleSendMessage} onMarkAsRead={handleMarkAsRead} />}
      {currentView === 'settings' && <SettingsModule user={user} onUpdatePassword={() => {}} />}
      {currentView === 'fees' && <FeesModule userRole={user.role} onNavigateHome={() => setCurrentView('fiscal')} />}
      {currentView === 'debts' && <DebtsModule userRole={user.role} company={company} />}
      {currentView === 'obligations' && <ObligationsModule company={company} companies={companies} user={user} users={[]} />}
    </Layout>
  );
};

export default App;
