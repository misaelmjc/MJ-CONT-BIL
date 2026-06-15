import React, { useState, useEffect } from 'react';
import { ObligationTask, TaskStatus, Company, User, TaskTimelineEvent, TimelineEventType, TaskClientUser, TaskChecklistItem } from '../../types';
import { Search, Filter, Play, CheckCircle2, ChevronDown, ChevronRight, Share2, UploadCloud, X, Plus, Mail, MessageSquare, FileText, Eye, Info, Clock, AlertCircle, Pencil, RefreshCw, Pin, Trash2, MessageCircle, Download } from 'lucide-react';
import { nanoid } from 'nanoid';
import { supabase } from '../../lib/supabase';

// --- MOCK DATA FOR DEMONSTRATION ---
const MOCK_TASKS: ObligationTask[] = [
  {
    id: 't1',
    tipo_obrigacao: 'DAS',
    empresa_id: 'c1',
    responsavel_id: 'u1',
    criado_por_id: 'system',
    meta: '2026-05-20',
    data_legal: '2026-05-20',
    departamento: 'Fiscal',
    competencia: '04/2026',
    notificar_email: true,
    notificar_whatsapp: false,
    email_tarefa: 'tarefa-das-c1@mjcont.com.br',
    status: TaskStatus.ABERTA,
    tempo_registrado: 3600,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 't2',
    tipo_obrigacao: 'Folha de Pagamento',
    empresa_id: 'c2',
    responsavel_id: 'u1',
    criado_por_id: 'system',
    meta: '2026-05-05',
    data_legal: '2026-05-07',
    departamento: 'Pessoal',
    competencia: '04/2026',
    notificar_email: true,
    notificar_whatsapp: true,
    email_tarefa: 'tarefa-folha-c2@mjcont.com.br',
    status: TaskStatus.CONCLUIDA,
    tempo_registrado: 7200,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
];

const MOCK_TIMELINE: TaskTimelineEvent[] = [
  {
    id: 'tl1',
    tarefa_id: 't1',
    tipo: TimelineEventType.MENSAGEM,
    descricao: 'Cliente enviou o extrato bancário',
    usuario_id: 'c1',
    created_at: new Date().toISOString()
  }
];

interface ObligationsModuleProps {
  company: Company | null;
  companies: Company[];
  user: User; // Current user
  users?: User[]; // Optional users list
}

export const ObligationsModule: React.FC<ObligationsModuleProps> = ({ company, companies, user, users = [] }) => {
  const [tasks, setTasks] = useState<ObligationTask[]>([]);
  const [timeline, setTimeline] = useState<TaskTimelineEvent[]>(MOCK_TIMELINE);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  useEffect(() => {
    const fetchTasks = async () => {
      const { data, error } = await supabase.from('tasks').select('*');
      if (error) {
        console.error('Error fetching tasks from Supabase:', error);
        setTasks(MOCK_TASKS); // fallback
      } else if (data) {
        setTasks(data.length > 0 ? data : MOCK_TASKS); // load data or mock as fallback if empty for UI demonstration
      }
    };
    fetchTasks();
  }, []);

  // Filters
  const [filterCompany, setFilterCompany] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [notification, setNotification] = useState('');

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  
  // Create / Edit Form State
  const [formData, setFormData] = useState<Partial<ObligationTask>>({});
  const [recorrenciaTipo, setRecorrenciaTipo] = useState<'UNICA' | 'RECORRENTE' | 'ESPECIFICA'>('UNICA');
  const [recorrenciaPeriodo, setRecorrenciaPeriodo] = useState('mensal');
  const [recorrenciaDate, setRecorrenciaDate] = useState('');
  const [editModo, setEditModo] = useState<'ESTA' | 'FUTURAS' | 'TODAS'>('ESTA');

  const [isWppModalOpen, setIsWppModalOpen] = useState(false);
  const [wppSelectedContact, setWppSelectedContact] = useState<any>(null);
  const [wppEditableMessage, setWppEditableMessage] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, {name: string, url: string}[]>>({});
  
  const wppContactsList = React.useMemo(() => {
     try { return JSON.parse(localStorage.getItem('wppContacts') || '[]'); } catch { return []; }
  }, []);
  const wppBaseTemplate = React.useMemo(() => {
     return localStorage.getItem('wppTemplate') || `Olá {{nome_destinatario}}!\n\nSegue em anexo {{tipo_obrigacao}} referente à competência {{competencia}} da {{empresa}}.\n\nDocumentos:\n{{lista_anexos}}\n\nQualquer dúvida, estamos à disposição.\n\nAtt,\n{{nome_remetente}} - MJ CONT`;
  }, []);

  useEffect(() => {
      if(isWppModalOpen && selectedTaskId) {
         const task = tasks.find(t => t.id === selectedTaskId);
         const comp = task ? companies.find(c => c.id === task.empresa_id) : null;
         
         const foundContact = wppContactsList.find((c: any) => c.company === comp?.name || c.company === comp?.fantasyName);
         setWppSelectedContact(foundContact || (wppContactsList.length > 0 ? wppContactsList[0] : null));
         
         const defaultContactName = foundContact ? foundContact.name : (wppContactsList.length > 0 ? wppContactsList[0].name : "Cliente");
         
         let msg = wppBaseTemplate;
         msg = msg.replace(/{{nome_destinatario}}/g, defaultContactName);
         msg = msg.replace(/{{empresa}}/g, comp?.name || 'Empresa');
         msg = msg.replace(/{{tipo_obrigacao}}/g, task?.tipo_obrigacao || 'Documento');
         msg = msg.replace(/{{competencia}}/g, task?.competencia || 'Atual');
         
         const uf = uploadedFiles[selectedTaskId] || [];
         const list = uf.length > 0 ? uf.map(f => `• ${f.name}`).join('\n') : `• ${task?.title || 'Documento'}.pdf\n• Comprovante de Pagamento.pdf`;
         
         msg = msg.replace(/{{lista_anexos}}/g, list);
         msg = msg.replace(/{{nome_remetente}}/g, user?.name || 'Mikael');
         setWppEditableMessage(msg);
      }
  }, [isWppModalOpen, selectedTaskId, tasks, companies, wppContactsList, wppBaseTemplate, user, uploadedFiles]);

  const gerarLinkWhatsApp = (telefone: string, mensagem: string) => {
    const numeroLimpo = telefone.replace(/\D/g, '');
    const numeroCompleto = numeroLimpo.startsWith('55') ? numeroLimpo : '55' + numeroLimpo;
    const mensagemCodificada = encodeURIComponent(mensagem);
    return `https://web.whatsapp.com/send?phone=${numeroCompleto}&text=${mensagemCodificada}`;
  };

  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    users: false,
    emails: false,
    attachments: false,
    no_attachments: false,
    checklist: false,
    associated: false
  });

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const getStatusColorClass = (status: TaskStatus) => {
    switch (status) {
      case TaskStatus.ABERTA: return 'bg-amber-500';
      case TaskStatus.CONCLUIDA: return 'bg-emerald-500';
      case TaskStatus.DESCONSIDERADA: return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };
  
  const getStatusBadgeClass = (status: TaskStatus) => {
    switch (status) {
      case TaskStatus.ABERTA: return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200 dark:border-amber-800';
      case TaskStatus.CONCLUIDA: return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800';
      case TaskStatus.DESCONSIDERADA: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300 border-gray-200 dark:border-gray-700';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300 border-gray-200 dark:border-gray-700';
    }
  };

  const selectedTask = tasks.find(t => t.id === selectedTaskId);
  const taskCompany = selectedTask ? companies.find(c => c.id === selectedTask.empresa_id) : null;
  const filteredTasks = tasks.filter(t => {
    if (filterCompany !== 'all' && t.empresa_id !== filterCompany) return false;
    if (filterType !== 'all' && t.tipo_obrigacao !== filterType) return false;
    if (searchQuery && !t.tipo_obrigacao.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const allTypes = Array.from(new Set(tasks.map(t => t.tipo_obrigacao)));

  // Task Selection & Timers
  const [isPlaying, setIsPlaying] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  
  useEffect(() => {
    if (selectedTask) {
      setTimerSeconds(selectedTask.tempo_registrado || 0);
      setIsPlaying(false);
    }
  }, [selectedTask]);

  useEffect(() => {
    let interval: any;
    if (isPlaying) {
      interval = setInterval(() => {
        setTimerSeconds(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPlaying]);

  const formatTime = (totalSeconds: number) => {
    const h = Math.floor(totalSeconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, '0');
    const s = (totalSeconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  const [isProcessingCompletion, setIsProcessingCompletion] = useState(false);
  const [completionMessage, setCompletionMessage] = useState('');

  const updateTask = (id: string, updates: Partial<ObligationTask>) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
    
    // Optimistic sync with Supabase
    supabase.from('tasks').update(updates).eq('id', id).then(({error}) => {
       if (error) console.error('Error updating task in Supabase:', error);
    });
  };
  
  const handleStatusChange = async (newStatus: TaskStatus) => {
    if (!selectedTask) return;
    
    // Se não for concluir, apenas atualiza e volta
    if (newStatus !== TaskStatus.CONCLUIDA) {
       updateTask(selectedTask.id, { status: newStatus });
       return;
    }

    // Fluxo de conclusão
    setIsProcessingCompletion(true);
    setCompletionMessage('Verificando configurações de envio...');

    try {
       // Buscar configurações no Supabase
       const { data: obsData } = await supabase
          .from('global_settings')
          .select('*')
          .eq('key', 'obrigacoes')
          .single();
       
       const autoSendSettings = obsData ? obsData.value : null;

       // If auto send is off, just update status
       if (!autoSendSettings?.autoSendEnabled) {
          updateTask(selectedTask.id, { status: newStatus });
          setIsProcessingCompletion(false);
          return;
       }

       // Fetch API keys for sending
       const { data: emailData } = await supabase
          .from('email_configs')
          .select('*')
          .eq('company_id', selectedTask.empresa_id)
          .single();
       const resendConfig = emailData ? { apiKey: emailData.api_key, senderEmail: emailData.sender_email, senderName: emailData.sender_name } : null;
       
       const { data: evoData } = await supabase
          .from('whatsapp_configs')
          .select('*')
          .eq('company_id', selectedTask.empresa_id)
          .single();
       const evoConfig = evoData ? { apiKey: evoData.api_key, apiUrl: evoData.api_url, instanceName: evoData.instance_name, status: evoData.status } : null;

       // If user set "confirm", ask first
       if (autoSendSettings.behavior === 'confirm') {
          if (!window.confirm('Deseja enviar os documentos automaticamente para os clientes agora?')) {
             updateTask(selectedTask.id, { status: newStatus });
             setIsProcessingCompletion(false);
             return;
          }
       }

       setCompletionMessage('Enviando notificações...');
       
       // Prepara dados pro Backend
       const payload = {
          enviarNotificacoes: true,
          tarefa: {
             tipo_obrigacao: selectedTask.tipo_obrigacao,
             competencia: selectedTask.competencia,
             empresa_nome: companies.find(c => c.id === selectedTask.empresa_id)?.name || 'Empresa'
          },
          anexos: [
             {
                 nomeArquivo: `guia_${selectedTask.tipo_obrigacao}_${selectedTask.competencia.replace('/','_')}.pdf`,
                 tamanho: 1048576,
                 base64: 'data:application/pdf;base64,JVBERi0xLjcK...dummy'
             }
          ],
          contatos: [
             { nome: 'Contato Principal', email: selectedTask.email_tarefa, whatsapp: '5511999999999' }
          ],
          evoConfig,
          resendConfig,
          autoSendSettings
       };

       const response = await fetch(`/api/obrigacoes/tarefas/${selectedTask.id}/concluir`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
       });

       const data = await response.json();
       
       if (data.sucesso) {
          updateTask(selectedTask.id, { status: newStatus });
          
          let logMessage = `Status alterado para CONCLUIDA.`;
          if (data.resultados && data.resultados.length > 0) {
             logMessage += ` Notificações: ${data.resultados.map((r: any) => `${r.canal} -> ${r.contato} (${r.status})`).join(', ')}`;
          } else {
             logMessage += ` (Nenhuma notificação: ${data.mensagem})`;
          }

          setTimeline([{ 
              id: nanoid(), tarefa_id: selectedTask.id, 
              tipo: TimelineEventType.CONCLUSAO, 
              descricao: logMessage, 
              usuario_id: user.id, created_at: new Date().toISOString() 
          }, ...timeline]);

          alert(data.mensagem);
       } else {
          alert('Erro ao concluir tarefa: ' + data.error);
       }
    } catch(err: any) {
       console.error("Erro no fluxo de conclusão: ", err);
       alert('Ocorreu um erro interno: ' + err.message);
       // Fallback: Update status without sending
       updateTask(selectedTask.id, { status: newStatus });
    } finally {
       setIsProcessingCompletion(false);
       setCompletionMessage('');
    }
  };
  
  const handleApontar = () => {
    if (selectedTask) {
      updateTask(selectedTask.id, { tempo_registrado: timerSeconds });
      setIsPlaying(false);
      // Timeline notification
      setTimeline([{ 
          id: nanoid(), tarefa_id: selectedTask.id, 
          tipo: TimelineEventType.MENSAGEM, 
          descricao: `Tempo apontado: ${formatTime(timerSeconds)}`, 
          usuario_id: user.id, created_at: new Date().toISOString() 
      }, ...timeline]);
    }
  };

  return (
    <div className="flex h-[calc(100vh-64px)] w-full overflow-hidden bg-gray-50 dark:bg-slate-900 relative">
      {notification && (
          <div className="absolute top-6 left-1/2 -translate-x-1/2 z-[100] animate-in slide-in-from-top-2 bg-green-500 text-white p-4 rounded-lg shadow-xl flex items-center justify-between gap-4 font-medium transition-all"> 
             <div className="flex items-center gap-3"><CheckCircle2 size={20} /> {notification}</div>
             <button onClick={() => setNotification('')}><X size={16}/></button>
          </div>
      )}
      
      {/* 1. PAINEL ESQUERDO - LISTA DE TAREFAS */}
      <div className="w-80 flex-shrink-0 border-r border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex flex-col h-full anim-slide-right">
        
        {/* Filtros Container */}
        <div className="p-4 border-b border-gray-200 dark:border-slate-700 space-y-3 shrink-0">
          <select 
            value={filterCompany}
            onChange={(e) => setFilterCompany(e.target.value)}
            className="w-full text-sm rounded bg-gray-100 dark:bg-slate-700 border-transparent focus:border-gold focus:ring-1 focus:ring-gold py-1.5 px-3"
          >
            <option value="all">Todos os clientes</option>
            {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          
          <select 
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="w-full text-sm rounded bg-gray-100 dark:bg-slate-700 border-transparent focus:border-gold focus:ring-1 focus:ring-gold py-1.5 px-3"
          >
            <option value="all">Todas as tarefas</option>
            {allTypes.map(t => <option key={t} value={t}>{t}</option>)}
          </select>

          <div className="relative">
            <Search className="absolute left-2.5 top-1.5 text-gray-400" size={16} />
            <input 
              type="text" 
              placeholder="Buscar complemento..." 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full text-sm rounded bg-gray-100 dark:bg-slate-700 border-transparent focus:border-gold focus:ring-1 focus:ring-gold py-1.5 pl-8 pr-3"
            />
          </div>

          <div className="flex justify-between items-center text-xs text-gray-500 pt-2">
            <span>{filteredTasks.length} | {tasks.length} Tarefas</span>
            <div className="flex items-center gap-3">
              <button className="text-gold hover:text-gold/80 font-medium cursor-pointer">Selecionar</button>
              <button 
                onClick={() => {
                  setFormData({ status: TaskStatus.ABERTA, notificar_email: true, notificar_whatsapp: false });
                  setRecorrenciaTipo('UNICA');
                  setIsCreateModalOpen(true);
                }}
                className="flex items-center gap-1 bg-[#FF6B35] hover:bg-[#FF8B45] text-white px-2 py-1 rounded text-xs font-bold transition-all hover:scale-105 hover:shadow"
              >
                <Plus size={14} /> Nova Tarefa
              </button>
            </div>
          </div>
        </div>

        {/* Lista Scrollável */}
        <div className="flex-1 overflow-y-auto w-full p-2 space-y-2">
          {filteredTasks.map(task => {
            const c = companies.find(comp => comp.id === task.empresa_id);
            return (
              <div 
                key={task.id} 
                onClick={() => setSelectedTaskId(task.id)}
                className={`flex bg-white dark:bg-slate-800 rounded-lg shadow-sm border cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 overflow-hidden group
                  ${selectedTaskId === task.id ? 'border-l-4 border-l-gold border-gray-300 dark:border-slate-600 bg-gold/5 dark:bg-gold/10' : 'border-gray-200 dark:border-slate-700 border-l-4 ' + (task.status === TaskStatus.ABERTA ? 'border-l-amber-500' : task.status === TaskStatus.CONCLUIDA ? 'border-l-emerald-500' : 'border-l-gray-400')}
                `}
              >
                <div className="p-3 w-full flex flex-col gap-1 relative">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-1.5">
                      {task.recorrente_id ? 
                        <RefreshCw size={12} className="text-blue-500" title="Recorrente" /> : 
                        <Pin size={12} className="text-gray-400" title="Tarefa única" />
                      }
                      <span className="font-bold text-sm text-gray-800 dark:text-gray-200">{task.tipo_obrigacao}</span>
                    </div>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase border ${getStatusBadgeClass(task.status)}`}>
                      {task.status.substring(0, 4)}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 line-clamp-1">{c?.cnpj || 'Sem Cnpj'} - {c?.name || 'Empresa'}</div>
                  
                  <div className="flex justify-between items-end mt-2">
                    <div className="flex items-center gap-1.5 text-xs text-gray-400">
                      <Clock size={12} />
                      {new Date(task.meta).toLocaleDateString()}
                    </div>
                    {task.status === TaskStatus.CONCLUIDA && <CheckCircle2 size={14} className="text-emerald-500" />}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. PAINEL CENTRAL - DETALHE DA TAREFA */}
      <div className="flex-1 border-r border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex flex-col h-full anim-slide-up delay-2">
        {selectedTask ? (
          <>
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-slate-700 pb-4 shrink-0 transition-all duration-300">
              <div className="flex items-center gap-3">
                 <div className={`p-2 rounded-lg text-white shadow-sm flex items-center justify-center ${getStatusColorClass(selectedTask.status)}`}>
                    <FileText size={20} />
                 </div>
                 <div>
                    <h2 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
                      {selectedTask.tipo_obrigacao} 
                      <button 
                         onClick={() => {
                           setFormData({ ...selectedTask });
                           if (selectedTask.recorrente_id) setRecorrenciaTipo('RECORRENTE');
                           else setRecorrenciaTipo('UNICA');
                           setIsEditModalOpen(true);
                         }}
                         className="text-gray-400 hover:text-gold"
                      >
                         <Pencil size={12} />
                      </button>
                      <button className="text-gray-400 hover:text-gold"><Info size={12} /></button>
                    </h2>
                    <p className="text-sm text-gray-500">{taskCompany?.name || 'Cliente'}</p>
                 </div>
              </div>
              <div className="flex items-center gap-3">
                 <span className="text-xs bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300 px-2 py-1 rounded">2 Colaboradores</span>
                 <select className="text-sm bg-transparent border-none text-gold font-medium focus:ring-0 cursor-pointer outline-none">
                    <option>Visualizar: tudo</option>
                 </select>
              </div>
            </div>

            {/* Scrollable Form Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 relative">
              {isProcessingCompletion && (
                  <div className="absolute inset-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center animate-fadeIn rounded-lg">
                     <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gold mb-4"></div>
                     <h3 className="text-xl font-bold text-gray-800 dark:text-gray-200">Processando Conclusão...</h3>
                     <p className="text-sm text-gray-500 mt-2">{completionMessage}</p>
                  </div>
              )}
               
              {/* Form Grid */}
              <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                 
                 <div className="flex flex-col gap-1">
                   <label className="text-xs text-gray-500 font-medium">Responsável</label>
                   <select 
                     className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded p-2 text-sm text-gray-800 dark:text-gray-200"
                     value={selectedTask.responsavel_id}
                     onChange={e => updateTask(selectedTask.id, { responsavel_id: e.target.value })}
                   >
                     <option value="u1">Eu mesmo (Logado)</option>
                     <option value="u2">João Contador</option>
                   </select>
                 </div>

                 <div className="flex flex-col gap-1">
                   <label className="text-xs text-gray-500 font-medium">Criado por</label>
                   <input disabled readOnly value="Gerada pelo sistema" className="bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded p-2 text-sm text-gray-500 cursor-not-allowed" />
                 </div>

                 <div className="flex flex-col gap-1">
                   <label className="text-xs text-gray-500 font-medium">Data Meta</label>
                   <input type="date" value={selectedTask.meta} onChange={e => updateTask(selectedTask.id, { meta: e.target.value })} className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded p-2 text-sm text-gray-800 dark:text-gray-200" />
                 </div>

                 <div className="flex flex-col gap-1">
                   <label className="text-xs text-gray-500 font-medium">Data Legal</label>
                   <input type="date" value={selectedTask.data_legal} onChange={e => updateTask(selectedTask.id, { data_legal: e.target.value })} className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded p-2 text-sm text-gray-800 dark:text-gray-200" />
                 </div>

                 <div className="flex flex-col gap-1">
                   <label className="text-xs text-gray-500 font-medium">Departamento</label>
                   <input value={selectedTask.departamento} onChange={e => updateTask(selectedTask.id, { departamento: e.target.value })} className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded p-2 text-sm text-gray-800 dark:text-gray-200" />
                 </div>

                 <div className="flex flex-col gap-1">
                   <label className="text-xs text-gray-500 font-medium">Competência</label>
                   <input value={selectedTask.competencia} onChange={e => updateTask(selectedTask.id, { competencia: e.target.value })} className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded p-2 text-sm text-gray-800 dark:text-gray-200" />
                 </div>
                 
                 <div className="flex flex-col gap-1 col-span-2">
                   <label className="text-xs text-gray-500 font-medium">E-mail da tarefa</label>
                   <div className="flex relative">
                     <input readOnly value={selectedTask.email_tarefa} className="w-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded p-2 text-sm text-gray-800 dark:text-gray-200" />
                     <button title="Copiar E-mail" onClick={() => navigator.clipboard.writeText(selectedTask.email_tarefa)} className="absolute right-2 top-1.5 p-1 text-gray-400 hover:text-gold rounded transition-colors"><FileText size={16} /></button>
                   </div>
                 </div>
              </div>

              {/* Toggles and Extras */}
              <div className="flex items-center gap-6 p-4 bg-gray-50 dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-700">
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="nEmail" checked={selectedTask.notificar_email} onChange={e => updateTask(selectedTask.id, { notificar_email: e.target.checked })} className="rounded text-gold focus:ring-gold w-4 h-4" />
                  <label htmlFor="nEmail" className="text-sm cursor-pointer text-gray-700 dark:text-gray-300">Notificar e-mail</label>
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="nWpp" checked={selectedTask.notificar_whatsapp} onChange={e => updateTask(selectedTask.id, { notificar_whatsapp: e.target.checked })} className="rounded text-gold focus:ring-gold w-4 h-4" />
                  <label htmlFor="nWpp" className="text-sm cursor-pointer text-gray-700 dark:text-gray-300">Notificar WhatsApp</label>
                </div>
                
                <div className="flex-1 flex justify-end items-center gap-2">
                   <select 
                     className={`text-sm rounded font-bold px-3 py-1.5 focus:ring-2 focus:ring-offset-1 focus:outline-none transition-colors ${getStatusBadgeClass(selectedTask.status)}`}
                     value={selectedTask.status}
                     onChange={e => handleStatusChange(e.target.value as TaskStatus)}
                   >
                      <option value={TaskStatus.ABERTA}>ABERTA</option>
                      <option value={TaskStatus.CONCLUIDA}>CONCLUIDA</option>
                      <option value={TaskStatus.DESCONSIDERADA}>DESCONSIDERADA</option>
                   </select>
                </div>
              </div>

              {/* Timer Apontamento */}
              <div className="flex justify-between items-center bg-slate-800 dark:bg-slate-950 p-4 rounded-xl text-white shadow-lg overflow-hidden relative">
                 <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-5 rounded-full blur-2xl transform translate-x-10 -translate-y-10"></div>
                 <div className="flex items-center gap-4 relative z-10">
                    <button 
                      onClick={() => setIsPlaying(!isPlaying)}
                      className={`w-12 h-12 flex items-center justify-center rounded-full transition-transform active:scale-95 ${isPlaying ? 'bg-red-500 hover:bg-red-600' : 'bg-[#FF6B35] hover:bg-[#FF8B45]'}`}
                    >
                      {isPlaying ? <span className="w-4 h-4 bg-white block rounded-sm"></span> : <Play fill="currentColor" />}
                    </button>
                    <div className="flex flex-col">
                      <span className="text-xs text-gray-400 font-medium">Tempo investido</span>
                      <span className="text-2xl font-mono tracking-wider font-bold">{formatTime(timerSeconds)}</span>
                    </div>
                 </div>
                 <button onClick={handleApontar} className="relative z-10 bg-white/10 hover:bg-white/20 px-4 py-2 rounded font-medium text-sm transition-colors border border-white/10">
                    Apontar Tempo
                 </button>
              </div>

              {/* Accordions */}
              <div className="space-y-3">
                {/* Usuários de Cliente */}
                <div className="border border-gray-200 dark:border-slate-700 rounded-lg overflow-hidden transition-all duration-300">
                  <button onClick={() => toggleSection('users')} className="w-full flex items-center justify-between p-3 bg-gray-50 dark:bg-slate-800/50 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                    <div className="flex items-center gap-2 font-medium text-gray-700 dark:text-gray-300 text-sm">
                      <ChevronRight size={16} className={`transition-transform duration-300 ${expandedSections['users'] ? 'rotate-90' : ''}`} />
                      Usuários de Cliente
                      <span className="bg-gray-200 dark:bg-slate-700 text-xs px-2 py-0.5 rounded-full ml-1">0</span>
                    </div>
                  </button>
                  {expandedSections['users'] && (
                    <div className="p-4 bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-slate-700 animate-in slide-in-from-top-2 duration-300">
                       <p className="text-sm text-gray-500 mb-3">Nenhum usuário vinculado a esta tarefa.</p>
                       <button className="text-sm text-gold hover:text-gold/80 flex items-center gap-1 font-medium"><Plus size={14}/> Adicionar novo usuário</button>
                    </div>
                  )}
                </div>

                {/* E-mails Adicionais */}
                <div className="border border-gray-200 dark:border-slate-700 rounded-lg overflow-hidden transition-all duration-300">
                  <button onClick={() => toggleSection('emails')} className="w-full flex items-center justify-between p-3 bg-gray-50 dark:bg-slate-800/50 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                    <div className="flex items-center gap-2 font-medium text-gray-700 dark:text-gray-300 text-sm">
                      <ChevronRight size={16} className={`transition-transform duration-300 ${expandedSections['emails'] ? 'rotate-90' : ''}`} />
                      E-mails Adicionais
                    </div>
                  </button>
                  {expandedSections['emails'] && (
                    <div className="p-4 bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-slate-700 animate-in slide-in-from-top-2 duration-300">
                       <p className="text-sm text-gray-500 mb-3">Nenhum e-mail adicional cadastrado.</p>
                       <button className="text-sm bg-[#FF6B35] text-white px-3 py-1.5 rounded hover:bg-[#FF8B45] font-medium transition-colors">Cadastre agora</button>
                    </div>
                  )}
                </div>

                {/* Atividades com Anexo */}
                <div className="border border-gray-200 dark:border-slate-700 rounded-lg overflow-hidden transition-all duration-300">
                  <button onClick={() => toggleSection('attachments')} className="w-full flex items-center justify-between p-3 bg-gray-50 dark:bg-slate-800/50 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                    <div className="flex items-center gap-2 font-medium text-gray-700 dark:text-gray-300 text-sm">
                      <ChevronRight size={16} className={`transition-transform duration-300 ${expandedSections['attachments'] ? 'rotate-90' : ''}`} />
                      Atividades com Anexo
                      <span className="bg-gray-200 dark:bg-slate-700 text-xs px-2 py-0.5 rounded-full ml-1">{(uploadedFiles[selectedTaskId || '']?.length || 0)} documento(s)</span>
                    </div>
                  </button>
                  {expandedSections['attachments'] && (
                    <div className="bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-slate-700 animate-in slide-in-from-top-2 duration-300">
                        <div className="p-4 border-b border-gray-100 dark:border-slate-800">
                           <div className="flex flex-col gap-3">
                              {(uploadedFiles[selectedTaskId || ''] || []).length > 0 ? (
                                 uploadedFiles[selectedTaskId || ''].map((file, idx) => (
                                   <div key={idx} className="flex justify-between items-center bg-gray-50 dark:bg-slate-800 p-3 rounded-lg border border-gray-200 dark:border-slate-700">
                                      <div className="flex gap-3 items-center">
                                         <div className="bg-white dark:bg-slate-700 p-2 rounded shadow-sm">
                                           <FileText className="text-blue-500" size={24} />
                                         </div>
                                         <div className="flex flex-col max-w-[200px] sm:max-w-xs md:max-w-sm lg:max-w-md xl:max-w-lg">
                                            <p className="text-sm font-bold text-gray-700 dark:text-gray-300 truncate">{file.name}</p>
                                            <p className="text-xs text-gray-500">Adicionado recentemente</p>
                                         </div>
                                      </div>
                                      <div className="flex gap-2">
                                         <a href={file.url} download={file.name} className="text-xs font-bold text-slate-700 dark:text-gray-300 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-600 px-3 py-1.5 rounded flex items-center gap-1 hover:bg-gray-100 dark:hover:bg-slate-800 transition"><Download size={14}/> Baixar</a>
                                         <button onClick={() => setIsWppModalOpen(true)} className="text-xs font-bold text-white bg-green-600 px-3 py-1.5 rounded flex items-center gap-1 hover:bg-green-700 transition shadow-sm"><MessageCircle size={14}/> Enviar WhatsApp</button>
                                      </div>
                                   </div>
                                 ))
                              ) : (
                                 <div className="text-sm text-gray-500 text-center py-4">Nenhum anexo disponível. Selecione arquivos abaixo.</div>
                              )}
                           </div>
                        </div>
                        <label className="flex flex-col items-center justify-center p-8 border-dashed border-2 m-4 rounded hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors cursor-pointer text-gray-400">
                            <input type="file" className="hidden" multiple onChange={(e) => {
                                if (e.target.files && e.target.files.length > 0 && selectedTaskId) {
                                    const newFiles = Array.from(e.target.files).map((f: File) => ({
                                       name: f.name,
                                       url: URL.createObjectURL(f)
                                    }));
                                    setUploadedFiles(prev => ({
                                       ...prev,
                                       [selectedTaskId]: [...(prev[selectedTaskId] || []), ...newFiles]
                                    }));
                                }
                            }} />
                            <UploadCloud size={32} className="mb-2" />
                            <span className="text-sm font-medium">Arraste arquivos ou clique para upload</span>
                        </label>
                    </div>
                  )}
                </div>

                {/* Atividades sem Anexo */}
                <div className="border border-gray-200 dark:border-slate-700 rounded-lg overflow-hidden transition-all duration-300">
                  <button onClick={() => toggleSection('no_attachments')} className="w-full flex items-center justify-between p-3 bg-gray-50 dark:bg-slate-800/50 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                    <div className="flex items-center gap-2 font-medium text-gray-700 dark:text-gray-300 text-sm">
                      <ChevronRight size={16} className={`transition-transform duration-300 ${expandedSections['no_attachments'] ? 'rotate-90' : ''}`} />
                      Atividades sem Anexo
                      <span className="bg-gray-200 dark:bg-slate-700 text-xs px-2 py-0.5 rounded-full ml-1">0 / 0 itens</span>
                    </div>
                  </button>
                  {expandedSections['no_attachments'] && (
                    <div className="p-4 bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-slate-700 animate-in slide-in-from-top-2 duration-300">
                       <p className="text-sm text-gray-500 mb-3">Nenhum processo adicionado.</p>
                       <button className="text-sm text-gold hover:text-gold/80 flex items-center gap-1 font-medium"><Plus size={14}/> Adicionar</button>
                    </div>
                  )}
                </div>

                {/* Checklist */}
                <div className="border border-gray-200 dark:border-slate-700 rounded-lg overflow-hidden transition-all duration-300">
                  <button onClick={() => toggleSection('checklist')} className="w-full flex items-center justify-between p-3 bg-gray-50 dark:bg-slate-800/50 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                    <div className="flex items-center gap-2 font-medium text-gray-700 dark:text-gray-300 text-sm">
                      <ChevronRight size={16} className={`transition-transform duration-300 ${expandedSections['checklist'] ? 'rotate-90' : ''}`} />
                      Checklist
                      <span className="bg-gray-200 dark:bg-slate-700 text-xs px-2 py-0.5 rounded-full ml-1">0 / 0 itens</span>
                    </div>
                  </button>
                  {expandedSections['checklist'] && (
                    <div className="p-4 bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-slate-700 animate-in slide-in-from-top-2 duration-300">
                       <p className="text-sm text-gray-500 mb-3">Nenhuma etapa adicionada.</p>
                       <button className="text-sm text-gold hover:text-gold/80 flex items-center gap-1 font-medium"><Plus size={14}/> Adicionar item</button>
                    </div>
                  )}
                </div>

                {/* Tarefas Associadas */}
                <div className="border border-gray-200 dark:border-slate-700 rounded-lg overflow-hidden transition-all duration-300">
                  <button onClick={() => toggleSection('associated')} className="w-full flex items-center justify-between p-3 bg-gray-50 dark:bg-slate-800/50 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                    <div className="flex items-center gap-2 font-medium text-gray-700 dark:text-gray-300 text-sm">
                      <ChevronRight size={16} className={`transition-transform duration-300 ${expandedSections['associated'] ? 'rotate-90' : ''}`} />
                      Tarefas Associadas
                      <span className="bg-gray-200 dark:bg-slate-700 text-xs px-2 py-0.5 rounded-full ml-1">0</span>
                    </div>
                  </button>
                  {expandedSections['associated'] && (
                    <div className="p-4 bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-slate-700 animate-in slide-in-from-top-2 duration-300">
                       <p className="text-sm text-gray-500 mb-3">Lista de tarefas vinculadas vazia.</p>
                       <button className="text-sm text-gold hover:text-gold/80 flex items-center gap-1 font-medium"><Plus size={14}/> Vincular tarefa</button>
                    </div>
                  )}
                </div>

              </div>

            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-8">
            <FileText size={48} className="mb-4 opacity-20" />
            <p className="text-lg font-medium text-gray-500">Nenhuma tarefa selecionada</p>
            <p className="text-sm mt-2 text-center max-w-sm">Selecione uma tarefa na lista à esquerda para editar seus detalhes, apontar horas e visualizar a timeline.</p>
          </div>
        )}
      </div>

      {/* 3. PAINEL DIREITO - TIMELINE */}
      <div className="w-80 flex-shrink-0 bg-gray-50 dark:bg-slate-850 flex flex-col h-full anim-slide-right delay-4 border-l border-white/5 relative">
        <div className="absolute inset-0 bg-white/50 dark:bg-slate-800 overflow-hidden z-0 shadow-[-10px_0_30px_-15px_rgba(0,0,0,0.1)]"></div>
        {selectedTask ? (
          <div className="flex flex-col h-full relative z-10">
            {/* Timeline Headers & Filters */}
            <div className="p-4 border-b border-gray-200 dark:border-slate-700 space-y-3 shrink-0 bg-white dark:bg-slate-800">
              <input type="text" placeholder="01/05/2026 - 31/05/2026" className="w-full text-sm rounded bg-gray-100 dark:bg-slate-700 border-transparent py-1.5 px-3" />
              <div className="flex gap-2">
                <select className="flex-1 text-sm rounded bg-gray-100 dark:bg-slate-700 border-transparent py-1.5 px-3">
                  <option>Data Meta</option>
                  <option>Data Legal</option>
                </select>
                <button className="px-3 rounded bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-600"><Filter size={14}/></button>
              </div>
            </div>

            {/* Timeline Scroll */}
            <div className="flex-1 overflow-y-auto p-4 space-y-6">
               {timeline.filter(e => e.tarefa_id === selectedTask.id).length === 0 && (
                 <p className="text-xs text-gray-500 text-center mt-10">Nenhum evento registrado ainda.</p>
               )}
               {timeline.filter(e => e.tarefa_id === selectedTask.id).map((event, idx, arr) => (
                 <div key={event.id} className="relative pl-6">
                    {/* Vertical Line */}
                    {idx !== arr.length - 1 && <div className="absolute left-[11px] top-6 bottom-[-24px] w-px bg-gray-200 dark:bg-slate-700"></div>}
                    
                    {/* Event Node */}
                    <div className="absolute left-0 top-1 w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 border-2 border-white dark:border-slate-800">
                       <MessageSquare size={10} />
                    </div>

                    <div className="bg-white dark:bg-slate-800 p-3 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700 anim-fade">
                       <div className="flex justify-between items-start mb-1">
                         <span className="text-[10px] text-gray-400 font-medium">{new Date(event.created_at).toLocaleString()}</span>
                       </div>
                       <p className="text-sm text-gray-700 dark:text-gray-300 leading-snug">{event.descricao}</p>
                    </div>
                 </div>
               ))}
               {timeline.filter(e => e.tarefa_id === selectedTask.id).length > 0 && (
                  <button className="w-full py-2 text-xs font-bold text-gold hover:bg-gold/10 rounded transition-colors mt-4">Carregar mais</button>
               )}
            </div>

            {/* Input Bottom */}
            <div className="p-4 bg-white dark:bg-slate-800 border-t border-gray-200 dark:border-slate-700 shrink-0">
               <div className="relative">
                 <input 
                   type="text" 
                   placeholder="Escreva uma mensagem..." 
                   className="w-full text-sm rounded-full bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 py-2.5 pl-4 pr-10 focus:ring-2 focus:ring-gold focus:border-transparent outline-none"
                 />
                 <button className="absolute right-2 top-2 w-7 h-7 flex items-center justify-center text-gold hover:bg-gold/10 rounded-full transition-colors">
                   <Share2 size={14} className="rotate-90" />
                 </button>
               </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-400 relative z-10">
             <span className="text-sm">Selecione uma tarefa</span>
          </div>
        )}
      </div>

      {/* 4. MODALS DE CADASTRO/EDIÇÃO */}
      {isWppModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 anim-fade">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto anim-scale flex flex-col">
            <div className="sticky top-0 bg-white/90 dark:bg-slate-800/90 backdrop-blur border-b border-gray-200 dark:border-slate-700 p-5 flex justify-between items-center z-10 rounded-t-xl">
              <h3 className="font-bold text-lg text-gray-800 dark:text-gray-100 flex items-center gap-2">
                <MessageCircle size={18} className="text-green-500" /> Enviar via WhatsApp Web
              </h3>
              <button onClick={() => setIsWppModalOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 bg-gray-100 dark:bg-slate-700/50 hover:bg-gray-200 dark:hover:bg-slate-700 p-1.5 rounded-lg transition-colors">
                <X size={18} />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="flex flex-col gap-1.5 mb-4">
                 <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Destinatário:</label>
                 <select 
                    className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-gold outline-none"
                    value={wppSelectedContact?.id || ''}
                    onChange={(e) => setWppSelectedContact(wppContactsList.find((c: any) => c.id === parseInt(e.target.value)))}
                 >
                    {wppContactsList.length === 0 && <option value="">Nenhum contato cadastrado</option>}
                    {wppContactsList.map((c: any) => (
                       <option key={c.id} value={c.id}>{c.name} (+{c.phone}) - {c.company}</option>
                    ))}
                 </select>
                 {wppContactsList.length === 0 && (
                    <span className="text-xs text-amber-600 font-medium">Você precisa cadastrar contatos no menu Comunicação.</span>
                 )}
              </div>

              <div className="flex flex-col gap-1.5 flex-1">
                 <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Mensagem pré-preenchida:</label>
                 <textarea 
                    className="w-full h-64 p-3 text-sm bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg resize-none focus:ring-2 focus:ring-gold outline-none"
                    value={wppEditableMessage}
                    onChange={e => setWppEditableMessage(e.target.value)}
                 />
                 <span className="text-xs text-gray-500 text-right">(mensagem editável antes de enviar)</span>
              </div>

              <div className="mt-4 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 rounded flex gap-3 text-amber-800 dark:text-amber-500">
                  <AlertCircle size={20} className="shrink-0 mt-0.5" />
                  <p className="text-xs">
                     Você será redirecionado para o WhatsApp Web. Certifique-se de que já está logado no seu navegador.<br/><br/>
                     <b className="font-bold">Aviso:</b> O anexo deverá ser inserido manualmente lá no WhatsApp Web se for necessário.
                  </p>
              </div>
            </div>
            
            <div className="p-5 border-t border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-900 flex justify-end gap-3 rounded-b-xl shrink-0">
              <button 
                onClick={() => setIsWppModalOpen(false)} 
                className="px-4 py-2 border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-300 rounded-lg font-bold text-sm hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
               >
                Cancelar
              </button>
              <button 
                disabled={!wppSelectedContact}
                onClick={() => {
                   if(wppSelectedContact) {
                      const link = gerarLinkWhatsApp(wppSelectedContact.phone, wppEditableMessage);
                      window.open(link, '_blank');
                      setIsWppModalOpen(false);
                      setNotification('Link gerado! Redirecionando...');
                      setTimeout(() => setNotification(''), 3000);
                   }
                }} 
                className="px-6 py-2 bg-green-500 hover:bg-green-600 disabled:opacity-50 text-white rounded-lg font-bold shadow-sm flex items-center gap-2 transition-transform active:scale-95 text-sm"
              >
                <MessageCircle size={16} /> Abrir WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}

      {(isCreateModalOpen || isEditModalOpen) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 anim-fade">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto anim-scale flex flex-col">
            <div className="sticky top-0 bg-white/90 dark:bg-slate-800/90 backdrop-blur border-b border-gray-200 dark:border-slate-700 p-5 flex justify-between items-center z-10 rounded-t-xl">
              <h3 className="font-bold text-lg text-gray-800 dark:text-gray-100 flex items-center gap-2">
                {isCreateModalOpen ? <><Plus size={18} className="text-[#FF6B35]" /> Nova Tarefa</> : <><Pencil size={18} className="text-[#FF6B35]" /> Editar Tarefa {(formData as any).id?.substring(0, 8)}</>}
              </h3>
              <button onClick={() => { setIsCreateModalOpen(false); setIsEditModalOpen(false); }} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 bg-gray-100 dark:bg-slate-700/50 hover:bg-gray-200 dark:hover:bg-slate-700 p-1.5 rounded-lg transition-colors">
                <X size={18} />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-5">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Tipo de Obrigação *</label>
                  <select value={formData.tipo_obrigacao || ''} onChange={e => setFormData({...formData, tipo_obrigacao: e.target.value})} className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-gold outline-none">
                    <option value="">Selecione...</option>
                    {['DAS', 'DARF', 'GFIP', 'ISS', 'ICMS', 'Folha de Pagamento', 'IRPJ', 'CSLL', 'SPED'].map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Empresa/Cliente *</label>
                  <select value={formData.empresa_id || ''} onChange={e => setFormData({...formData, empresa_id: e.target.value})} className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-gold outline-none">
                    <option value="">Buscar empresa...</option>
                    {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5 col-span-2">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Responsável *</label>
                  <select value={formData.responsavel_id || ''} onChange={e => setFormData({...formData, responsavel_id: e.target.value})} className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-gold outline-none">
                    <option value="">Selecione...</option>
                    <option value={user.id}>{user.name} - (Atual)</option>
                    {users?.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Competência *</label>
                  <input type="text" placeholder="MM/YYYY" value={formData.competencia || ''} onChange={e => setFormData({...formData, competencia: e.target.value})} className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-gold outline-none" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Meta *</label>
                  <input type="date" value={formData.meta || ''} onChange={e => setFormData({...formData, meta: e.target.value})} className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-gold outline-none" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Data Legal</label>
                  <input type="date" value={formData.data_legal || ''} onChange={e => setFormData({...formData, data_legal: e.target.value})} className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-gold outline-none" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Departamento</label>
                  <input type="text" value={formData.departamento || ''} onChange={e => setFormData({...formData, departamento: e.target.value})} className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-gold outline-none" />
                </div>
              </div>

              {/* Recurrence Section */}
              <div className="border hover:border-blue-400 dark:border-slate-700 dark:hover:border-blue-500 rounded-lg p-4 bg-slate-50 dark:bg-slate-800/50 transition-colors">
                <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-bold mb-4">
                  <RefreshCw size={16} /> <span>RECORRÊNCIA</span>
                </div>
                <div className="space-y-4">
                  <label className="flex items-start gap-3 cursor-pointer group">
                    <input type="radio" name="recur" checked={recorrenciaTipo === 'UNICA'} onChange={() => setRecorrenciaTipo('UNICA')} className="mt-0.5 text-blue-600 focus:ring-blue-500" />
                    <div>
                      <span className="block font-medium text-gray-800 dark:text-gray-200">Tarefa única (este mês apenas)</span>
                    </div>
                  </label>
                  
                  <label className="flex items-start gap-3 cursor-pointer group">
                    <input type="radio" name="recur" checked={recorrenciaTipo === 'RECORRENTE'} onChange={() => setRecorrenciaTipo('RECORRENTE')} className="mt-0.5 text-blue-600 focus:ring-blue-500" />
                    <div className="w-full">
                      <span className="block font-medium text-gray-800 dark:text-gray-200">Recorrente (repetir todo mês)</span>
                      {recorrenciaTipo === 'RECORRENTE' && (
                        <div className="mt-3 p-3 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-md anim-fade flex flex-col gap-3">
                          <div className="flex items-center gap-2">
                             <span className="text-sm text-gray-500 pr-2">Repetir até:</span>
                             <select value={recorrenciaPeriodo} onChange={e => setRecorrenciaPeriodo(e.target.value)} className="bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded px-2 py-1.5 text-sm outline-none">
                               <option value="mensal">Mensal</option>
                               <option value="bimestral">Bimestral</option>
                               <option value="trimestral">Trimestral</option>
                               <option value="semestral">Semestral</option>
                               <option value="anual">Anual</option>
                             </select>
                          </div>
                          <div className="flex items-center gap-2">
                             <span className="text-sm text-gray-500 pr-2">Data fim:</span>
                             <input type="text" placeholder="MM/YYYY" value={recorrenciaDate} onChange={e => setRecorrenciaDate(e.target.value)} className="bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded px-2 py-1.5 text-sm flex-1 max-w-[120px] outline-none" />
                             <span className="text-xs text-gray-400">ou deixe em branco para sem data fim</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </label>

                  <label className="flex items-start gap-3 cursor-pointer group">
                    <input type="radio" name="recur" checked={recorrenciaTipo === 'ESPECIFICA'} onChange={() => setRecorrenciaTipo('ESPECIFICA')} className="mt-0.5 text-blue-600 focus:ring-blue-500" />
                    <div className="w-full">
                      <span className="block font-medium text-gray-800 dark:text-gray-200">Tarefa específica (mês X)</span>
                      {recorrenciaTipo === 'ESPECIFICA' && (
                        <div className="mt-3 p-3 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-md anim-fade flex items-center gap-2">
                           <span className="text-sm text-gray-500">Executar em:</span>
                           <input type="text" placeholder="MM/YYYY" value={recorrenciaDate} onChange={e => setRecorrenciaDate(e.target.value)} className="bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded px-2 py-1.5 text-sm max-w-[120px] outline-none" />
                           <span className="text-xs text-gray-400">(apenas este mês)</span>
                        </div>
                      )}
                    </div>
                  </label>
                </div>
              </div>

              {/* Edit Recurrence modes */}
              {isEditModalOpen && formData.recorrente_id && recorrenciaTipo === 'RECORRENTE' && (
                <div className="border border-blue-200 dark:border-blue-900/50 bg-blue-50 dark:bg-blue-900/10 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-bold mb-3">
                    <RefreshCw size={14} /> <span>ESTA TAREFA É RECORRENTE</span>
                  </div>
                  <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="editMode" checked={editModo === 'ESTA'} onChange={() => setEditModo('ESTA')} className="text-blue-600 focus:ring-blue-500" />
                      Editar apenas esta tarefa ({formData.competencia})
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="editMode" checked={editModo === 'FUTURAS'} onChange={() => setEditModo('FUTURAS')} className="text-blue-600 focus:ring-blue-500" />
                      Editar todas as futuras (de {formData.competencia} em diante)
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="editMode" checked={editModo === 'TODAS'} onChange={() => setEditModo('TODAS')} className="text-blue-600 focus:ring-blue-500" />
                      Editar todas (passadas e futuras)
                    </label>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-6 p-4 rounded-lg bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700">
                 <div>
                   <h4 className="font-semibold text-sm mb-2 text-gray-800 dark:text-gray-200">Notificações</h4>
                   <div className="flex items-center gap-4">
                     <label className="flex items-center gap-2 text-sm cursor-pointer dark:text-gray-300">
                       <input type="checkbox" checked={formData.notificar_email || false} onChange={e => setFormData({...formData, notificar_email: e.target.checked})} className="text-gold rounded focus:ring-gold" /> E-mail
                     </label>
                     <label className="flex items-center gap-2 text-sm cursor-pointer dark:text-gray-300">
                       <input type="checkbox" checked={formData.notificar_whatsapp || false} onChange={e => setFormData({...formData, notificar_whatsapp: e.target.checked})} className="text-gold rounded focus:ring-gold" /> WhatsApp
                     </label>
                   </div>
                 </div>
              </div>

              {formData.tipo_obrigacao && formData.empresa_id && (
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">E-mail da tarefa (auto-gerado)</label>
                  <div className="flex relative">
                    <input readOnly value={`${formData.tipo_obrigacao?.toLowerCase()}-${formData.empresa_id}@tarefas.mjcont.com`} className="w-full bg-gray-100 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-md p-2.5 text-sm text-gray-600 dark:text-gray-400 outline-none" />
                    <button onClick={() => navigator.clipboard.writeText(`${formData.tipo_obrigacao?.toLowerCase()}-${formData.empresa_id}@tarefas.mjcont.com`)} className="absolute right-2 top-2 p-1 text-gray-400 hover:text-gold rounded transition-colors" title="Copiar"><FileText size={16}/></button>
                  </div>
                </div>
              )}

            </div>
            
            <div className="sticky bottom-0 bg-white dark:bg-slate-800 border-t border-gray-200 dark:border-slate-700 p-5 flex justify-between items-center z-10 rounded-b-xl">
              {isEditModalOpen ? (
                <button onClick={() => { 
                   if (window.confirm('Excluir esta tarefa?')) {
                     setTasks(tasks.filter(t => t.id !== formData.id));
                     supabase.from('tasks').delete().eq('id', formData.id).then(({error}) => {
                        if (error) console.error("Error deleting in Supabase:", error);
                     });
                     setIsEditModalOpen(false);
                     if (selectedTaskId === formData.id) setSelectedTaskId(null);
                   }
                }} className="text-red-500 hover:text-white hover:bg-red-500 px-3 py-1.5 rounded-lg text-sm font-bold flex items-center gap-1 transition-colors">
                  <Trash2 size={16} /> Excluir
                </button>
              ) : <div></div>}
              <div className="flex items-center gap-3">
                <button onClick={() => { setIsCreateModalOpen(false); setIsEditModalOpen(false); }} className="px-4 py-2 text-sm font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors">Cancelar</button>
                <button onClick={() => {
                  if (isCreateModalOpen) {
                    const novaTarefa: ObligationTask = {
                      id: nanoid(),
                      tipo_obrigacao: formData.tipo_obrigacao || 'Geral',
                      empresa_id: formData.empresa_id || companies[0]?.id || 'unknown',
                      responsavel_id: formData.responsavel_id || user.id,
                      criado_por_id: user.id,
                      meta: formData.meta || new Date().toISOString().split('T')[0],
                      data_legal: formData.data_legal || '',
                      departamento: formData.departamento || 'Fiscal',
                      competencia: formData.competencia || '05/2026',
                      notificar_email: formData.notificar_email || false,
                      notificar_whatsapp: formData.notificar_whatsapp || false,
                      email_tarefa: `${formData.tipo_obrigacao?.toLowerCase() || 'tarefa'}-${formData.empresa_id || 'cli'}@tarefas.mjcont.com`,
                      status: TaskStatus.ABERTA,
                      tempo_registrado: 0,
                      recorrente_id: recorrenciaTipo === 'RECORRENTE' ? nanoid() : undefined,
                      created_at: new Date().toISOString(),
                      updated_at: new Date().toISOString()
                    };
                    setTasks([novaTarefa, ...tasks]);
                    supabase.from('tasks').insert([novaTarefa]).then(({error}) => {
                       if (error) console.error("Error creating in Supabase:", error);
                    });
                  } else if (isEditModalOpen && formData.id) {
                    const updated = { ...formData } as any;
                    if (recorrenciaTipo === 'RECORRENTE' && !formData.recorrente_id) {
                       updated.recorrente_id = nanoid();
                    } else if (recorrenciaTipo !== 'RECORRENTE') {
                       updated.recorrente_id = undefined;
                    }
                    updateTask(formData.id, updated);
                  }
                  setIsCreateModalOpen(false);
                  setIsEditModalOpen(false);
                }} className="bg-[#FF6B35] hover:bg-[#FF8B45] text-white px-6 py-2 rounded-lg text-sm font-bold transition-all hover:scale-105 shadow-md">
                  {isCreateModalOpen ? 'Criar Tarefa' : 'Salvar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
