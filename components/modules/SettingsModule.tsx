
import React, { useState, useRef, useEffect } from 'react';
import { User, UserRole, Company } from '../../types';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { Save, Lock, ShieldCheck, UserCircle, CheckCircle2, AlertTriangle, Upload, Users, UserPlus, Ban, Unlock, Trash2, Building, Send } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface SettingsModuleProps {
  user: User;
  onUpdatePassword: (newPassword: string) => void;
  users?: User[]; // Optional for non-admin context or if passed down
  onUpdateUsers?: (updatedUsers: User[]) => void;
  onUpdateCurrentUser?: (updatedUser: User) => void;
  companies?: Company[];
  onUpdateCompanies?: (updatedCompanies: Company[]) => void;
}

export const SettingsModule: React.FC<SettingsModuleProps> = ({ 
  user, 
  onUpdatePassword, 
  users = [], 
  onUpdateUsers,
  onUpdateCurrentUser,
  companies = [],
  onUpdateCompanies
}) => {
  const [activeTab, setActiveTab] = useState<'PROFILE' | 'USERS' | 'CLIENTS' | 'OBLIGATIONS'>('PROFILE');
  
  // Obligations Settings State
  const [obsSettings, setObsSettings] = useState({
      autoSendEnabled: false,
      behavior: 'confirm',
      startHour: '08:00',
      endHour: '18:00',
      outOfHoursBehavior: 'schedule',
      whatsappEnabled: false,
      webhookEnabled: false,
      notifyOnRead: false,
      defaultTemplate: 'Olá {{nome}}!\n\nSegue {{obrigacao}} de {{competencia}} da {{empresa}}.\n\nDocumentos:\n{{anexos}}\n\nAtt,\n{{remetente}}'
  });
  const [isSavingObs, setIsSavingObs] = useState(false);

  useEffect(() => {
    const loadObsSettings = async () => {
      try {
        const { data, error } = await supabase
          .from('global_settings')
          .select('*')
          .eq('key', 'obrigacoes')
          .single();
          
        if (data && data.value) {
          setObsSettings(prev => ({ ...prev, ...data.value }));
        }
      } catch (err) {
        console.error("Error loading obligations settings:", err);
      }
    };
    if (activeTab === 'OBLIGATIONS') {
      loadObsSettings();
    }
  }, [activeTab]);

  const handleSaveObsSettings = async () => {
    setIsSavingObs(true);
    try {
      await supabase
        .from('global_settings')
        .upsert({
          key: 'obrigacoes',
          value: obsSettings,
          updated_at: new Date().toISOString()
        }, { onConflict: 'key' });
        
      setSuccess('Configurações de Obrigações salvas!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error(err);
      setError('Erro ao salvar configurações.');
      setTimeout(() => setError(''), 3000);
    } finally {
      setIsSavingObs(false);
    }
  };

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // User Management State
  const [newUser, setNewUser] = useState({ name: '', cpf: '', mobile: '', role: 'USER', password: '', position: '' });
  const [isCreatingUser, setIsCreatingUser] = useState(false);

  const isAdmin = user.role === UserRole.ADMIN;

  const handlePasswordSubmit = () => {
    setError('');
    setSuccess('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('Por favor, preencha todos os campos.');
      return;
    }

    if (currentPassword !== user.password) {
      setError('A senha atual está incorreta.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('A nova senha e a confirmação não coincidem.');
      return;
    }

    if (newPassword.length < 6) {
      setError('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }

    onUpdatePassword(newPassword);
    setSuccess('Senha alterada com sucesso!');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        if (onUpdateCurrentUser) {
          onUpdateCurrentUser({ ...user, avatar: base64String });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreateUser = () => {
    if (!newUser.name || !newUser.cpf || !newUser.password) {
      setError('Preencha os campos obrigatórios (Nome, CPF, Senha).');
      return;
    }
    
    if (users.some(u => u.cpf === newUser.cpf)) {
        setError('CPF já cadastrado.');
        return;
    }

    const createdUser: User = {
        id: Math.random().toString(36).substr(2, 9),
        name: newUser.name,
        cpf: newUser.cpf,
        mobile: newUser.mobile,
        role: newUser.role as UserRole,
        password: newUser.password,
        position: newUser.position,
        isBlocked: false
    };

    if (onUpdateUsers) {
        onUpdateUsers([...users, createdUser]);
        setNewUser({ name: '', cpf: '', mobile: '', role: 'USER', password: '', position: '' });
        setIsCreatingUser(false);
        setSuccess('Usuário criado com sucesso.');
    }
  };

  const toggleBlockUser = (targetId: string) => {
      if (onUpdateUsers) {
          const updated = users.map(u => u.id === targetId ? { ...u, isBlocked: !u.isBlocked } : u);
          onUpdateUsers(updated);
      }
  };

  const toggleCompanyStatus = (targetId: string) => {
      if (onUpdateCompanies) {
          const updated = companies.map(c => c.id === targetId ? { ...c, isActive: !c.isActive } : c);
          onUpdateCompanies(updated);
      }
  };

  const renderProfileTab = () => (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fadeIn">
         {/* Sidebar Info */}
         <div className="space-y-6">
            <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700 flex flex-col items-center text-center">
                <div className="relative group cursor-pointer mb-4" onClick={() => fileInputRef.current?.click()}>
                    {user.avatar ? (
                        <img src={user.avatar} alt="Profile" className="w-32 h-32 rounded-full object-cover border-4 border-slate-200 dark:border-slate-700 group-hover:border-gold transition-colors" />
                    ) : (
                        <div className="w-32 h-32 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center border-4 border-slate-200 dark:border-slate-600 group-hover:border-gold transition-colors">
                            <span className="text-4xl font-serif text-slate-400 dark:text-slate-500">{user.name.charAt(0)}</span>
                        </div>
                    )}
                    <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Upload className="text-white" size={24} />
                    </div>
                    <input type="file" ref={fileInputRef} onChange={handlePhotoUpload} accept="image/*" className="hidden" />
                </div>
                <h3 className="text-xl font-bold text-gray-800 dark:text-white">{user.name}</h3>
                <p className="text-sm text-gray-500">{user.position || user.role}</p>
            </div>

            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
               <h4 className="font-bold text-blue-800 dark:text-blue-300 mb-2 flex items-center gap-2">
                  <Lock size={16} /> Segurança
               </h4>
               <p className="text-xs text-blue-700 dark:text-blue-400 leading-relaxed">
                  Mantenha sua senha segura. Recomenda-se alterá-la periodicamente. Não compartilhe suas credenciais com terceiros.
               </p>
            </div>
         </div>

         {/* Password Form */}
         <div className="md:col-span-2">
            <Card title="Alterar Senha de Acesso">
               <div className="space-y-4">
                  <Input 
                     label="Senha Atual" 
                     type="password" 
                     value={currentPassword} 
                     onChange={e => setCurrentPassword(e.target.value)}
                     placeholder="Digite sua senha atual"
                  />
                  
                  <hr className="border-gray-200 dark:border-slate-700 my-2" />
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <Input 
                        label="Nova Senha" 
                        type="password" 
                        value={newPassword} 
                        onChange={e => setNewPassword(e.target.value)}
                        placeholder="Mínimo 6 caracteres"
                     />
                     <Input 
                        label="Confirmar Nova Senha" 
                        type="password" 
                        value={confirmPassword} 
                        onChange={e => setConfirmPassword(e.target.value)}
                        placeholder="Repita a nova senha"
                     />
                  </div>

                  {error && (
                     <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-3 rounded text-sm flex items-center gap-2">
                        <AlertTriangle size={16} /> {error}
                     </div>
                  )}

                  {success && (
                     <div className="bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 p-3 rounded text-sm flex items-center gap-2">
                        <CheckCircle2 size={16} /> {success}
                     </div>
                  )}

                  <div className="pt-4 flex justify-end">
                     <button 
                        onClick={handlePasswordSubmit}
                        className="bg-gold hover:bg-yellow-500 text-slate-900 px-6 py-2 rounded-lg font-bold flex items-center gap-2 transition-transform active:scale-95 shadow-md"
                     >
                        <Save size={18} /> Atualizar Senha
                     </button>
                  </div>
               </div>
            </Card>
         </div>
    </div>
  );

  const renderUsersTab = () => (
      <div className="space-y-6 animate-fadeIn">
          {/* Header Actions */}
          <div className="flex justify-between items-center bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700">
              <div>
                  <h3 className="text-lg font-bold text-gray-800 dark:text-white">Gestão de Usuários</h3>
                  <p className="text-sm text-gray-500">Administração de acessos e permissões</p>
              </div>
              <button 
                onClick={() => setIsCreatingUser(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 text-sm transition-colors"
              >
                  <UserPlus size={18} /> Novo Usuário
              </button>
          </div>

          {/* Create User Form */}
          {isCreatingUser && (
              <Card title="Cadastrar Novo Usuário">
                  <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <Input label="Nome Completo" value={newUser.name} onChange={e => setNewUser({...newUser, name: e.target.value})} />
                          <Input label="CPF (Login)" value={newUser.cpf} onChange={e => setNewUser({...newUser, cpf: e.target.value})} />
                          <Input label="Celular (Recuperação)" value={newUser.mobile} onChange={e => setNewUser({...newUser, mobile: e.target.value})} />
                          <Input label="Cargo / Função" value={newUser.position} onChange={e => setNewUser({...newUser, position: e.target.value})} />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <Input label="Senha Inicial" type="password" value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} />
                          <div className="flex flex-col gap-1">
                              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Perfil de Acesso</label>
                              <select 
                                value={newUser.role} 
                                onChange={e => setNewUser({...newUser, role: e.target.value})}
                                className="px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600 focus:ring-2 focus:ring-gold"
                              >
                                  <option value="USER">USER (Operador)</option>
                                  <option value="ADMIN">ADMIN (Administrador)</option>
                              </select>
                          </div>
                      </div>
                      <div className="flex justify-end gap-2 pt-2">
                          <button onClick={() => setIsCreatingUser(false)} className="px-4 py-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-700 rounded transition-colors">Cancelar</button>
                          <button onClick={handleCreateUser} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded font-bold transition-colors">Salvar Usuário</button>
                      </div>
                  </div>
              </Card>
          )}

          {/* User List */}
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700 overflow-hidden">
              <table className="w-full text-sm text-left">
                  <thead className="bg-gray-100 dark:bg-slate-900 text-gray-600 dark:text-gray-400 font-bold uppercase">
                      <tr>
                          <th className="px-6 py-4">Usuário</th>
                          <th className="px-6 py-4">CPF</th>
                          <th className="px-6 py-4">Cargo</th>
                          <th className="px-6 py-4">Perfil</th>
                          <th className="px-6 py-4 text-center">Status</th>
                          <th className="px-6 py-4 text-right">Ações</th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                      {users.map(u => (
                          <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50">
                              <td className="px-6 py-4 flex items-center gap-3">
                                  {u.avatar ? (
                                      <img src={u.avatar} className="w-8 h-8 rounded-full object-cover" alt={u.name} />
                                  ) : (
                                      <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-600 flex items-center justify-center font-bold text-gray-600 dark:text-gray-300">
                                          {u.name.charAt(0)}
                                      </div>
                                  )}
                                  <span className="font-medium text-gray-900 dark:text-white">{u.name}</span>
                              </td>
                              <td className="px-6 py-4">{u.cpf}</td>
                              <td className="px-6 py-4 text-gray-500">{u.position || '-'}</td>
                              <td className="px-6 py-4">
                                  <span className={`px-2 py-1 rounded text-xs font-bold ${u.role === 'ADMIN' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-700'}`}>
                                      {u.role}
                                  </span>
                              </td>
                              <td className="px-6 py-4 text-center">
                                  <span className={`px-2 py-1 rounded-full text-xs font-bold ${u.isBlocked ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                      {u.isBlocked ? 'BLOQUEADO' : 'ATIVO'}
                                  </span>
                              </td>
                              <td className="px-6 py-4 text-right">
                                  {u.id !== user.id && ( // Cannot block self
                                      <button 
                                        onClick={() => toggleBlockUser(u.id)}
                                        className={`p-2 rounded hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors ${u.isBlocked ? 'text-green-600' : 'text-red-600'}`}
                                        title={u.isBlocked ? "Desbloquear Acesso" : "Bloquear Acesso"}
                                      >
                                          {u.isBlocked ? <Unlock size={18} /> : <Ban size={18} />}
                                      </button>
                                  )}
                              </td>
                          </tr>
                      ))}
                  </tbody>
              </table>
          </div>
      </div>
  );

  const renderClientsTab = () => (
      <div className="space-y-6 animate-fadeIn">
          {/* Header */}
          <div className="bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700">
              <h3 className="text-lg font-bold text-gray-800 dark:text-white">Gestão de Clientes (Empresas)</h3>
              <p className="text-sm text-gray-500">Controle de licenças e acesso das empresas cadastradas.</p>
          </div>

          {/* Companies List */}
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700 overflow-hidden">
              <table className="w-full text-sm text-left">
                  <thead className="bg-gray-100 dark:bg-slate-900 text-gray-600 dark:text-gray-400 font-bold uppercase">
                      <tr>
                          <th className="px-6 py-4">Empresa</th>
                          <th className="px-6 py-4">CNPJ</th>
                          <th className="px-6 py-4">Regime</th>
                          <th className="px-6 py-4 text-center">Status (Licença)</th>
                          <th className="px-6 py-4 text-right">Ações</th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                      {companies.map(c => (
                          <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/50">
                              <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">
                                {c.fantasyName || c.name}
                              </td>
                              <td className="px-6 py-4">{c.cnpj}</td>
                              <td className="px-6 py-4 text-gray-500">{(c.regime || 'SIMPLES_NACIONAL').replace('_', ' ')}</td>
                              <td className="px-6 py-4 text-center">
                                  <span className={`px-2 py-1 rounded-full text-xs font-bold ${c.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                      {c.isActive ? 'ATIVA' : 'INATIVA'}
                                  </span>
                              </td>
                              <td className="px-6 py-4 text-right">
                                  <button 
                                    onClick={() => toggleCompanyStatus(c.id)}
                                    className={`p-2 rounded hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors ${!c.isActive ? 'text-green-600' : 'text-red-600'}`}
                                    title={c.isActive ? "Desativar Empresa" : "Ativar Empresa"}
                                  >
                                      {c.isActive ? <Ban size={18} /> : <CheckCircle2 size={18} />}
                                  </button>
                              </td>
                          </tr>
                      ))}
                  </tbody>
              </table>
          </div>
      </div>
  );

  const renderObligationsTab = () => (
      <div className="space-y-6 animate-fadeIn">
          <div className="bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700">
              <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
                 <Send size={20} className="text-gold" /> Envio Automático (Obrigações)
              </h3>
              <p className="text-sm text-gray-500">Regras e automatizações aplicadas na conclusão de tarefas.</p>
          </div>

          <Card title="Comportamento de Envio">
              <div className="space-y-6">
                 <div>
                    <label className="flex items-center gap-2 cursor-pointer font-bold text-gray-800 dark:text-gray-200">
                       <input 
                         type="checkbox" 
                         checked={obsSettings.autoSendEnabled}
                         onChange={e => setObsSettings({...obsSettings, autoSendEnabled: e.target.checked})}
                         className="w-5 h-5 text-gold rounded border-gray-300 focus:ring-gold"
                       />
                       Ativar envio automático
                    </label>
                 </div>
                 
                 {obsSettings.autoSendEnabled && (
                    <div className="pl-7 space-y-6">
                       <div className="space-y-2">
                           <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Modo de Ação:</p>
                           <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                               <input type="radio" value="automatic" checked={obsSettings.behavior === 'automatic'} onChange={() => setObsSettings({...obsSettings, behavior: 'automatic'})} />
                               Enviar automaticamente SEM confirmação (mostra 10s para desfazer)
                           </label>
                           <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                               <input type="radio" value="confirm" checked={obsSettings.behavior === 'confirm'} onChange={() => setObsSettings({...obsSettings, behavior: 'confirm'})} />
                               Mostrar modal de confirmação antes de enviar
                           </label>
                       </div>

                       <div className="space-y-2">
                           <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Horário comercial (Intervalo Seguro):</p>
                           <div className="flex items-center gap-2">
                               <input type="time" value={obsSettings.startHour} onChange={e => setObsSettings({...obsSettings, startHour: e.target.value})} className="px-3 py-1.5 border rounded text-sm bg-white dark:bg-slate-900 border-gray-300 dark:border-slate-700" />
                               <span className="text-sm font-medium text-gray-500">até</span>
                               <input type="time" value={obsSettings.endHour} onChange={e => setObsSettings({...obsSettings, endHour: e.target.value})} className="px-3 py-1.5 border rounded text-sm bg-white dark:bg-slate-900 border-gray-300 dark:border-slate-700" />
                           </div>
                           <p className="text-xs text-gray-500">Somente em dias úteis (Segunda a Sexta).</p>
                       </div>

                       <div className="space-y-2">
                           <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Fora do horário comercial:</p>
                           <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                               <input type="radio" value="schedule" checked={obsSettings.outOfHoursBehavior === 'schedule'} onChange={() => setObsSettings({...obsSettings, outOfHoursBehavior: 'schedule'})} />
                               Agendar para próximo dia útil {obsSettings.startHour}
                           </label>
                           <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                               <input type="radio" value="immediate" checked={obsSettings.outOfHoursBehavior === 'immediate'} onChange={() => setObsSettings({...obsSettings, outOfHoursBehavior: 'immediate'})} />
                               Enviar imediatamente (Ignorar horário)
                           </label>
                       </div>

                       <div className="border-t border-gray-200 dark:border-slate-700 pt-4 space-y-2">
                           <h4 className="font-bold text-sm text-gray-700 dark:text-gray-300">Canais de Envio (Evolution / WhatsApp)</h4>
                           <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                               <input type="checkbox" checked={obsSettings.whatsappEnabled} onChange={e => setObsSettings({...obsSettings, whatsappEnabled: e.target.checked})} className="rounded text-gold focus:ring-gold" />
                               Enviar via WhatsApp caso cliente tenha número válido
                           </label>
                           <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 pl-6">
                               <input type="checkbox" checked={obsSettings.webhookEnabled && obsSettings.whatsappEnabled} disabled={!obsSettings.whatsappEnabled} onChange={e => setObsSettings({...obsSettings, webhookEnabled: e.target.checked})} className="rounded text-gold focus:ring-gold" />
                               Confirmar leitura (via Webhook)
                           </label>
                           <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 pl-6">
                               <input type="checkbox" checked={obsSettings.notifyOnRead && obsSettings.webhookEnabled} disabled={!obsSettings.webhookEnabled || !obsSettings.whatsappEnabled} onChange={e => setObsSettings({...obsSettings, notifyOnRead: e.target.checked})} className="rounded text-gold focus:ring-gold" />
                               Notificar no sistema quando documento for visualizado
                           </label>
                       </div>

                       <div className="border-t border-gray-200 dark:border-slate-700 pt-4">
                           <h4 className="font-bold text-sm text-gray-700 dark:text-gray-300 mb-2">Template padrão</h4>
                           <textarea 
                               className="w-full h-32 px-3 py-2 border rounded-md text-sm bg-white dark:bg-slate-900 border-gray-300 dark:border-slate-700 focus:ring-2 focus:ring-gold focus:outline-none"
                               value={obsSettings.defaultTemplate}
                               onChange={e => setObsSettings({...obsSettings, defaultTemplate: e.target.value})}
                           />
                           <p className="text-xs text-gray-500 mt-1">Variáveis disp.: {'{{nome}}'}, {'{{obrigacao}}'}, {'{{competencia}}'}, {'{{empresa}}'}, {'{{anexos}}'}, {'{{remetente}}'}</p>
                       </div>
                    </div>
                 )}

                 <div className="pt-4 flex justify-end">
                     <button 
                        onClick={handleSaveObsSettings}
                        disabled={isSavingObs}
                        className="bg-gold hover:bg-yellow-500 text-slate-900 px-6 py-2 rounded-lg font-bold flex items-center gap-2 shadow-md transition-colors"
                     >
                        <Save size={18} /> {isSavingObs ? 'Salvando...' : 'Salvar Configurações'}
                     </button>
                 </div>
                 {success && (
                    <div className="bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 p-3 rounded text-sm flex items-center justify-center gap-2 mt-2">
                       <CheckCircle2 size={16} /> {success}
                    </div>
                 )}
              </div>
          </Card>
      </div>
  );

  return (
    <div className="max-w-6xl mx-auto">
      {isAdmin && (
          <div className="flex gap-4 border-b border-gray-200 dark:border-slate-700 mb-6 overflow-x-auto">
              <button 
                onClick={() => setActiveTab('PROFILE')}
                className={`pb-2 px-4 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'PROFILE' ? 'border-gold text-gold' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
              >
                  <UserCircle size={18} /> Meu Perfil
              </button>
              <button 
                onClick={() => setActiveTab('USERS')}
                className={`pb-2 px-4 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'USERS' ? 'border-gold text-gold' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
              >
                  <Users size={18} /> Usuários do Sistema
              </button>
              <button 
                onClick={() => setActiveTab('CLIENTS')}
                className={`pb-2 px-4 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'CLIENTS' ? 'border-gold text-gold' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
              >
                  <Building size={18} /> Gestão de Clientes
              </button>
              <button 
                onClick={() => setActiveTab('OBLIGATIONS')}
                className={`pb-2 px-4 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'OBLIGATIONS' ? 'border-gold text-gold' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
              >
                  <Send size={18} /> Obrigações
              </button>
          </div>
      )}

      {activeTab === 'PROFILE' && renderProfileTab()}
      {activeTab === 'USERS' && renderUsersTab()}
      {activeTab === 'CLIENTS' && renderClientsTab()}
      {activeTab === 'OBLIGATIONS' && renderObligationsTab()}
    </div>
  );
};
