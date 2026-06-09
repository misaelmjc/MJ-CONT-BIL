import React, { useState, useEffect } from 'react';
import { Company } from '../../types';
import { Mail, Send, List, Settings, Paperclip, CheckCircle2, AlertCircle, FileText, Trash2, Eye, Save } from 'lucide-react';
import { Input } from '../ui/Input';
import { supabase } from '../../lib/supabase';

interface CommunicationModuleProps {
  company: Company | null;
}

interface ResendConfig {
  apiKey: string;
  senderEmail: string;
  senderName: string;
}

export const CommunicationModule: React.FC<CommunicationModuleProps> = ({ company }) => {
  const [activeTab, setActiveTab] = useState<'ENVIAR_EMAIL' | 'CONTATOS_WPP' | 'TEMPLATES' | 'TEMPLATE_WPP' | 'LOGS' | 'CONFIG_API'>('ENVIAR_EMAIL');
  
  const [config, setConfig] = useState<ResendConfig>({ apiKey: '', senderEmail: '', senderName: '' });
  const [evoConfig, setEvoConfig] = useState<{apiKey: string; apiUrl: string; instanceName: string; status: string}>({
    apiKey: '',
    apiUrl: '',
    instanceName: 'mj-cont-producao',
    status: 'disconnected'
  });
  
  const [isConfigLoaded, setIsConfigLoaded] = useState(false);
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [isTestingEvo, setIsTestingEvo] = useState(false);

  // Email form state
  const [emailTo, setEmailTo] = useState('');
  const [emailName, setEmailName] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [attachments, setAttachments] = useState<File[]>([]);
  const [isSending, setIsSending] = useState(false);

  // Wpp State
  const [wppContacts, setWppContacts] = useState<any[]>(() => {
     try { return JSON.parse(localStorage.getItem('wppContacts') || '[]'); } catch { return []; }
  });
  const [wppTemplate, setWppTemplate] = useState(() => {
     return localStorage.getItem('wppTemplate') || `Olá {{nome_destinatario}}!

Segue em anexo {{tipo_obrigacao}} referente à competência {{competencia}} da {{empresa}}.

Documentos:
{{lista_anexos}}

Qualquer dúvida, estamos à disposição.

Att,
{{nome_remetente}} - MJ CONT`;
  });

  useEffect(() => {
      localStorage.setItem('wppContacts', JSON.stringify(wppContacts));
  }, [wppContacts]);

  useEffect(() => {
      localStorage.setItem('wppTemplate', wppTemplate);
  }, [wppTemplate]);

  // Logs state
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    const handleNavigation = (e: CustomEvent) => {
      setActiveTab(e.detail);
    };
    window.addEventListener('NAVIGATE_COMMUNICATION', handleNavigation as EventListener);
    return () => window.removeEventListener('NAVIGATE_COMMUNICATION', handleNavigation as EventListener);
  }, []);

  useEffect(() => {
    if (company) {
      loadConfig();
      if (activeTab === 'LOGS') {
        loadLogs();
      }
    }
  }, [company, activeTab]);

  const loadConfig = async () => {
    if (!company) return;
    try {
      const { data: emailData } = await supabase
        .from('email_configs')
        .select('*')
        .eq('company_id', company.id)
        .single();
        
      if (emailData) {
        setConfig({ apiKey: emailData.api_key, senderEmail: emailData.sender_email, senderName: emailData.sender_name });
      }
      
      const { data: evoData } = await supabase
        .from('whatsapp_configs')
        .select('*')
        .eq('company_id', company.id)
        .single();
        
      if (evoData) {
        setEvoConfig({
          apiKey: evoData.api_key,
          apiUrl: evoData.api_url,
          instanceName: evoData.instance_name,
          status: evoData.status || 'disconnected'
        });
      }
    } catch (e) {
      console.error('Erro ao carregar config:', e);
    } finally {
      setIsConfigLoaded(true);
    }
  };

  const saveConfig = async () => {
    if (!company) return;
    setIsSavingConfig(true);
    try {
      await supabase
        .from('email_configs')
        .upsert({
          company_id: company.id,
          api_key: config.apiKey,
          sender_email: config.senderEmail,
          sender_name: config.senderName,
          updated_at: new Date().toISOString()
        }, { onConflict: 'company_id' });
      
      await supabase
        .from('whatsapp_configs')
        .upsert({
          company_id: company.id,
          api_key: evoConfig.apiKey,
          api_url: evoConfig.apiUrl,
          instance_name: evoConfig.instanceName,
          status: evoConfig.status,
          updated_at: new Date().toISOString()
        }, { onConflict: 'company_id' });
      
      alert('Configurações salvas com sucesso!');
    } catch (e) {
      console.error('Erro ao salvar config:', e);
      alert('Erro ao salvar configurações.');
    } finally {
      setIsSavingConfig(false);
    }
  };

  const testarEvolution = async () => {
    setIsTestingEvo(true);
    try {
       const url = evoConfig.apiUrl?.trim().replace(/\/$/, '');
       if(!url || !evoConfig.apiKey || !evoConfig.instanceName) {
          alert('Preencha os campos obrigatórios da API WhatsApp antes de testar.');
          setIsTestingEvo(false);
          return;
       }
       
       const res = await fetch(`${url}/instance/connectionState/${evoConfig.instanceName}`, {
         headers: { apikey: evoConfig.apiKey }
       });
       
       const data = await res.json();
       if (data.instance?.state === 'open') {
          setEvoConfig({...evoConfig, status: 'connected'});
          alert('Conexão com WhatsApp estabelecida com sucesso!');
       } else {
          setEvoConfig({...evoConfig, status: 'disconnected'});
          alert(`WhatsApp Desconectado. Status: ${data.instance?.state || 'Desconhecido'}`);
       }
    } catch(err: any) {
       setEvoConfig({...evoConfig, status: 'disconnected'});
       alert('Erro ao testar conexão. Verifique URL, API Key ou se a API está online.');
    } finally {
       setIsTestingEvo(false);
    }
  };

  const loadLogs = async () => {
    if (!company) return;
    try {
      const { data, error } = await supabase
        .from('email_logs')
        .select('*')
        .eq('company_id', company.id)
        .order('sent_at', { ascending: false });
        
      if (data) {
        setLogs(data);
      }
    } catch (e) {
      console.error('Erro ao carregar logs:', e);
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        resolve(result.split(',')[1]);
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleSendEmail = async () => {
    if (!config.apiKey) {
      alert('Por favor, configure sua API Key da Resend na aba Configurações.');
      setActiveTab('CONFIG_API');
      return;
    }
    if (!emailTo || !emailSubject || !emailBody) {
      alert('Preencha os campos obrigatórios (Destinatário, Assunto, Corpo).');
      return;
    }

    setIsSending(true);
    try {
      const processedAttachments = await Promise.all(attachments.map(async (file) => {
         const content = await fileToBase64(file);
         return {
           filename: file.name,
           content
         };
      }));

      // Send request to our backend
      const res = await fetch('/api/email/enviar', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          senderName: config.senderName,
          senderEmail: config.senderEmail,
          to: emailTo,
          subject: emailSubject,
          html: emailBody.replaceAll('\n', '<br/>'),
          attachments: processedAttachments.length > 0 ? processedAttachments : undefined,
          apiKey: config.apiKey
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Erro ao enviar via Resend');
      }

      // Save log
      await supabase
        .from('email_logs')
        .insert([{
          company_id: company.id,
          to_email: emailTo,
          subject: emailSubject,
          resend_id: data.id,
          status: 'enviado',
          attachments_count: attachments.length,
          sent_at: new Date().toISOString()
        }]);

      alert('Email enviado com sucesso!');
      setEmailTo('');
      setEmailName('');
      setEmailSubject('');
      setEmailBody('');
      setAttachments([]);

    } catch (e: any) {
      console.error('Erro de envio:', e);
      alert(`Falha no envio: ${e.message}`);
    } finally {
      setIsSending(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      setAttachments(prev => [...prev, ...files]);
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-6">
      <div className="flex bg-slate-100 dark:bg-slate-900 rounded p-1 overflow-x-auto">
        <button onClick={() => setActiveTab('ENVIAR_EMAIL')} className={`flex-1 py-2 px-3 whitespace-nowrap text-sm font-bold rounded ${activeTab === 'ENVIAR_EMAIL' ? 'bg-white dark:bg-slate-800 text-gold shadow' : 'text-gray-500'}`}>Enviar Email</button>
        <button onClick={() => setActiveTab('CONTATOS_WPP')} className={`flex-1 py-2 px-3 whitespace-nowrap text-sm font-bold rounded ${activeTab === 'CONTATOS_WPP' ? 'bg-white dark:bg-slate-800 text-gold shadow' : 'text-gray-500'}`}>Contatos WhatsApp</button>
        <button onClick={() => setActiveTab('TEMPLATES')} className={`flex-1 py-2 px-3 whitespace-nowrap text-sm font-bold rounded ${activeTab === 'TEMPLATES' ? 'bg-white dark:bg-slate-800 text-gold shadow' : 'text-gray-500'}`}>Templates Email</button>
        <button onClick={() => setActiveTab('TEMPLATE_WPP')} className={`flex-1 py-2 px-3 whitespace-nowrap text-sm font-bold rounded ${activeTab === 'TEMPLATE_WPP' ? 'bg-white dark:bg-slate-800 text-gold shadow' : 'text-gray-500'}`}>Template WhatsApp</button>
        <button onClick={() => setActiveTab('LOGS')} className={`flex-1 py-2 px-3 whitespace-nowrap text-sm font-bold rounded ${activeTab === 'LOGS' ? 'bg-white dark:bg-slate-800 text-gold shadow' : 'text-gray-500'}`}>Logs de Envio</button>
        <button onClick={() => setActiveTab('CONFIG_API')} className={`flex-1 py-2 px-3 whitespace-nowrap text-sm font-bold rounded ${activeTab === 'CONFIG_API' ? 'bg-white dark:bg-slate-800 text-gold shadow' : 'text-gray-500'}`}>Configurações API</button>
      </div>

      {activeTab === 'ENVIAR_EMAIL' && (
        <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-slate-700 animate-fadeIn">
          <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-200 dark:border-slate-700">
             <div>
                <h2 className="text-xl font-bold flex items-center gap-2"><Send className="text-gold" /> Enviar Email</h2>
                <p className="text-sm text-gray-500 mt-1">Dispare emails e relatórios diretamente pelo sistema.</p>
             </div>
          </div>
          
          {config.senderEmail?.includes('@gmail.com') || config.senderEmail?.includes('@hotmail.com') || config.senderEmail === 'onboarding@resend.dev' ? (
             <div className="mb-6 p-4 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 text-sm flex gap-3 items-start">
                <AlertCircle className="shrink-0 mt-0.5 text-blue-600" size={18} />
                <div>
                   <span className="font-bold block mb-1">Modo de Teste / Domínio Não Verificado</span>
                   Como você está utilizando um remetente gratuito ou de teste ({config.senderEmail || 'onboarding@resend.dev'}), a Resend <b>só permite o envio de emails para o seu próprio email</b> (o email cadastrado na sua conta Resend). Para enviar aos seus clientes, verifique um domínio próprio na aba "Configurações API".
                </div>
             </div>
          ) : null}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
             <Input label="Destinatário (Email) *" value={emailTo} onChange={e => setEmailTo(e.target.value)} placeholder="cliente@email.com" />
             <Input label="Nome do Cliente" value={emailName} onChange={e => setEmailName(e.target.value)} placeholder="Nome completo" />
          </div>

          <div className="mb-4">
             <Input label="Assunto *" value={emailSubject} onChange={e => setEmailSubject(e.target.value)} placeholder="Título do email" />
          </div>

          <div className="mb-6">
             <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Corpo do Email *</label>
                <div className="flex gap-2 text-xs">
                   <button className="text-gray-500 hover:text-gold border border-gray-300 dark:border-slate-600 px-2 py-1 rounded">{'{{nome_cliente}}'}</button>
                   <button className="text-gray-500 hover:text-gold border border-gray-300 dark:border-slate-600 px-2 py-1 rounded">{'{{nome_empresa}}'}</button>
                   <button className="text-gray-500 hover:text-gold border border-gray-300 dark:border-slate-600 px-2 py-1 rounded">{'{{competencia}}'}</button>
                </div>
             </div>
             <textarea 
                className="w-full h-48 px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-900 border-gray-300 dark:border-slate-700 focus:ring-2 focus:ring-gold focus:outline-none"
                placeholder="Escreva sua mensagem aqui... (Suporta variáveis)"
                value={emailBody}
                onChange={e => setEmailBody(e.target.value)}
             />
          </div>

          <div className="mb-6 border border-gray-200 dark:border-slate-700 rounded-lg p-4 bg-gray-50 dark:bg-slate-900/50">
             <div className="flex items-center justify-between mb-2">
                 <h4 className="font-bold text-sm text-gray-700 dark:text-gray-300 flex items-center gap-2"><Paperclip size={16} /> Anexos</h4>
                 <div className="flex gap-2">
                    <button className="text-xs font-bold text-gold bg-gold/10 hover:bg-gold/20 px-3 py-1.5 rounded flex items-center gap-1 transition">
                       + Relatório do Sistema
                    </button>
                    <label className="text-xs font-bold text-white bg-slate-700 hover:bg-slate-600 px-3 py-1.5 rounded flex items-center gap-1 transition cursor-pointer">
                       + Arquivo
                       <input type="file" multiple className="hidden" onChange={handleFileChange} />
                    </label>
                 </div>
             </div>
             <div className="space-y-2 mt-4">
                 {attachments.length === 0 ? (
                     <div className="text-center text-sm text-gray-400 py-4">Nenhum anexo adicionado.</div>
                 ) : (
                     attachments.map((a, idx) => (
                         <div key={idx} className="flex justify-between items-center bg-white dark:bg-slate-800 p-2 border border-gray-200 dark:border-slate-700 rounded text-sm">
                             <div className="flex items-center gap-2">
                                <FileText size={16} className="text-gray-400" />
                                <span className="font-medium">{a.name}</span>
                                <span className="text-xs text-gray-500">{(a.size / 1024).toFixed(1)} KB</span>
                             </div>
                             <button onClick={() => removeAttachment(idx)} className="text-red-400 hover:text-red-600"><Trash2 size={16} /></button>
                         </div>
                     ))
                 )}
             </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-slate-700">
              <button className="px-4 py-2 border border-gray-300 dark:border-slate-600 rounded font-bold text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-700 flex items-center gap-2">
                  <Eye size={16} /> Pré-visualizar
              </button>
              <button onClick={handleSendEmail} disabled={isSending} className="px-6 py-2 bg-gold hover:bg-yellow-500 text-slate-900 rounded font-bold shadow flex items-center gap-2">
                  <Send size={16} /> {isSending ? 'Enviando...' : 'Enviar Email'}
              </button>
          </div>
        </div>
      )}

      {activeTab === 'CONFIG_API' && (
         <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-slate-700 animate-fadeIn space-y-8">
            <div>
               <h2 className="text-xl font-bold flex items-center gap-2 mb-2"><Settings className="text-gold" /> Integração Resend (Email)</h2>
               <p className="text-sm text-gray-500 mb-6 pb-6 border-b border-gray-200 dark:border-slate-700">
                  Configure a API da Resend para habilitar o envio de emails.<br/>
                  <span className="text-amber-600 font-medium">Importante: A Resend exige a verificação do domínio. Não é possível enviar emails usando endereços gratuitos. Para testes, utilize <b>onboarding@resend.dev</b></span>
               </p>

               {isConfigLoaded ? (
                  <div className="max-w-xl space-y-4">
                      <div className="flex flex-col gap-1">
                         <label className="text-sm font-medium text-gray-700 dark:text-gray-300">API Key Resend *</label>
                         <input 
                            type="password" 
                            value={config.apiKey} 
                            onChange={e => setConfig({...config, apiKey: e.target.value})}
                            placeholder="re_XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
                            className="px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-900 border-gray-300 dark:border-slate-700 focus:ring-2 focus:ring-gold focus:outline-none" 
                         />
                      </div>
                      <div className="flex flex-col gap-1">
                         <Input label="Email do Remetente *" value={config.senderEmail} onChange={e => setConfig({...config, senderEmail: e.target.value})} placeholder="ex: contato@suacontabilidade.com.br" />
                         {config.senderEmail?.includes('@gmail.com') && (
                            <span className="text-xs text-amber-600 font-medium bg-amber-50 p-2 rounded">
                                A Resend não permite envios usando domínios gratuitos como @gmail.com.
                            </span>
                         )}
                      </div>
                      <Input label="Nome do Remetente" value={config.senderName} onChange={e => setConfig({...config, senderName: e.target.value})} placeholder="Ex: MJ CONT" />
                  </div>
               ) : (
                   <div className="text-center py-10 text-gray-500">Carregando configurações...</div>
               )}
            </div>

            <div>
               <h2 className="text-xl font-bold flex items-center gap-2 mb-2"><Settings className="text-green-600" /> Integração Evolution (WhatsApp)</h2>
               <p className="text-sm text-gray-500 mb-6 pb-6 border-b border-gray-200 dark:border-slate-700">
                  Configure a Evolution API para envios de mensagens de WhatsApp e anexos.
               </p>

               {isConfigLoaded ? (
                  <div className="max-w-xl space-y-4 relative">
                      <div className="flex justify-between items-center bg-gray-50 dark:bg-slate-900 p-3 rounded border border-gray-200 dark:border-slate-700 mb-4">
                         <span className="text-sm font-bold text-gray-700 dark:text-gray-300">Status</span>
                         {evoConfig.status === 'connected' ? (
                            <span className="flex items-center gap-1 text-green-600 text-sm font-bold"><CheckCircle2 size={16}/> Conectado</span>
                         ) : (
                            <span className="flex items-center gap-1 text-red-500 text-sm font-bold"><AlertCircle size={16}/> Desconectado</span>
                         )}
                      </div>

                      <div className="flex flex-col gap-1">
                         <label className="text-sm font-medium text-gray-700 dark:text-gray-300">URL da API Evolution *</label>
                         <input 
                            type="text" 
                            value={evoConfig.apiUrl} 
                            onChange={e => setEvoConfig({...evoConfig, apiUrl: e.target.value})}
                            placeholder="http://localhost:8080"
                            className="px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-900 border-gray-300 dark:border-slate-700 focus:ring-2 focus:ring-gold focus:outline-none" 
                         />
                      </div>
                      <div className="flex flex-col gap-1">
                         <label className="text-sm font-medium text-gray-700 dark:text-gray-300">API Key *</label>
                         <input 
                            type="password" 
                            value={evoConfig.apiKey} 
                            onChange={e => setEvoConfig({...evoConfig, apiKey: e.target.value})}
                            placeholder="Sua chave secreta"
                            className="px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-900 border-gray-300 dark:border-slate-700 focus:ring-2 focus:ring-gold focus:outline-none" 
                         />
                      </div>
                      <div className="flex flex-col gap-1">
                         <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Nome da Instância *</label>
                         <input 
                            type="text" 
                            value={evoConfig.instanceName} 
                            onChange={e => setEvoConfig({...evoConfig, instanceName: e.target.value})}
                            placeholder="mj-cont-producao"
                            className="px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-900 border-gray-300 dark:border-slate-700 focus:ring-2 focus:ring-gold focus:outline-none" 
                         />
                      </div>

                      <div className="pt-4 flex gap-3">
                         <button onClick={testarEvolution} disabled={isTestingEvo} className="text-sm bg-gray-200 dark:bg-slate-700 px-4 py-2 rounded font-bold hover:bg-gray-300 dark:hover:bg-slate-600 text-gray-700 dark:text-gray-200 transition-colors">
                             {isTestingEvo ? 'Testando...' : 'Testar Conexão'}
                         </button>
                      </div>

                      {evoConfig.status !== 'connected' && evoConfig.apiUrl && (
                         <div className="mt-4 p-4 rounded-lg bg-yellow-50 dark:bg-yellow-900/10 border border-yellow-200 dark:border-yellow-700">
                            <h4 className="font-bold text-yellow-800 dark:text-yellow-400 mb-2">Conectar WhatsApp</h4>
                            <p className="text-sm text-yellow-800 dark:text-yellow-500 mb-4">Certifique-se de que a instância <strong>{evoConfig.instanceName}</strong> não está conectada no Manager da Evolution e leia o QR Code.</p>
                            
                            <a href={`${evoConfig.apiUrl.replace(/\/$/, '')}/manager`} target="_blank" rel="noopener noreferrer" className="text-xs bg-yellow-200 text-yellow-900 px-3 py-1.5 rounded font-bold hover:bg-yellow-300">
                               Abrir Evolution Manager
                            </a>
                         </div>
                      )}
                  </div>
               ) : null}
            </div>

            <div className="pt-6 mt-6 flex items-center justify-end">
                <button onClick={saveConfig} disabled={isSavingConfig} className="bg-gold text-slate-900 px-6 py-2 rounded font-bold hover:bg-yellow-500 flex items-center gap-2">
                    <Save size={16} /> Salvar Tudo
                </button>
            </div>
         </div>
      )}

      {activeTab === 'CONTATOS_WPP' && (
         <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-slate-700 animate-fadeIn">
            <h2 className="text-xl font-bold flex items-center gap-2 mb-2"><FileText className="text-gold" /> Contatos WhatsApp</h2>
            <p className="text-sm text-gray-500 mb-6 pb-6 border-b border-gray-200 dark:border-slate-700">
               Gerencie os contatos para envio direto de mensagens via WhatsApp Web.
            </p>

            <div className="max-w-xl space-y-4 mb-6 p-4 border border-gray-200 dark:border-slate-700 rounded bg-gray-50 dark:bg-slate-900/50">
                <h3 className="font-bold text-sm text-gray-700 dark:text-gray-300">Novo Contato</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input label="Nome" placeholder="Ex: Financeiro - Fox" id="wpp-name" />
                    <Input label="WhatsApp (apenas números ou +55)" placeholder="+55 (11) 98765-4321" id="wpp-phone" />
                    <Input label="Empresa Vinculada" placeholder="Ex: FOX INLINE" id="wpp-company" />
                </div>
                <button className="bg-slate-900 text-gold px-4 py-2 rounded text-sm font-bold flex items-center gap-2 hover:bg-slate-800" onClick={() => {
                    const name = (document.getElementById('wpp-name') as HTMLInputElement).value;
                    const phone = (document.getElementById('wpp-phone') as HTMLInputElement).value;
                    const comp = (document.getElementById('wpp-company') as HTMLInputElement).value;
                    if(name && phone) {
                        const cleanPhone = phone.replace(/\D/g, '');
                        if(cleanPhone.length < 10) { alert('Número inválido'); return; }
                        setWppContacts([...wppContacts, { id: Date.now(), name, phone: cleanPhone, company: comp }]);
                        (document.getElementById('wpp-name') as HTMLInputElement).value = '';
                        (document.getElementById('wpp-phone') as HTMLInputElement).value = '';
                        (document.getElementById('wpp-company') as HTMLInputElement).value = '';
                    }
                }}>
                    Adicionar Contato
                </button>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left">
                   <thead>
                      <tr className="border-b border-gray-200 dark:border-slate-700 text-sm">
                         <th className="pb-3 text-gray-500">Nome</th>
                         <th className="pb-3 text-gray-500">WhatsApp</th>
                         <th className="pb-3 text-gray-500">Empresa</th>
                         <th className="pb-3 text-gray-500 text-right">Ação</th>
                      </tr>
                   </thead>
                   <tbody>
                      {wppContacts.length === 0 ? (
                         <tr><td colSpan={4} className="py-6 text-center text-gray-500">Nenhum contato adicionado.</td></tr>
                      ) : (
                         wppContacts.map(c => (
                            <tr key={c.id} className="border-b border-gray-50 dark:border-slate-800/50 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/80">
                               <td className="py-3 px-1 font-bold">{c.name}</td>
                               <td className="py-3 px-1 font-mono text-gray-600 dark:text-gray-300">+{c.phone}</td>
                               <td className="py-3 px-1 text-gray-600 dark:text-gray-300">{c.company}</td>
                               <td className="py-3 px-1 text-right">
                                  <button onClick={() => setWppContacts(wppContacts.filter(x => x.id !== c.id))} className="text-red-400 hover:text-red-600 p-1"><Trash2 size={16}/></button>
                               </td>
                            </tr>
                         ))
                      )}
                   </tbody>
                </table>
            </div>
         </div>
      )}

      {activeTab === 'TEMPLATE_WPP' && (
         <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-slate-700 animate-fadeIn">
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-200 dark:border-slate-700">
               <div>
                  <h2 className="text-xl font-bold flex items-center gap-2"><FileText className="text-gold" /> Template WhatsApp</h2>
                  <p className="text-sm text-gray-500 mt-1">Configure o modelo de mensagem preenchido automaticamente no WhatsApp Web.</p>
               </div>
            </div>

            <div className="mb-6">
               <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Mensagem Padrão *</label>
               </div>
               <textarea 
                  className="w-full h-48 px-3 py-2 rounded-md border text-sm bg-white dark:bg-slate-900 border-gray-300 dark:border-slate-700 focus:ring-2 focus:ring-gold focus:outline-none"
                  value={wppTemplate}
                  onChange={e => setWppTemplate(e.target.value)}
               />
               <div className="mt-4 p-4 rounded-lg bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700">
                   <h4 className="font-bold text-sm mb-2 text-gray-700 dark:text-gray-300">Variáveis Suportadas:</h4>
                   <ul className="text-xs text-gray-500 space-y-1">
                       <li><b>{'{'}nome_destinatario{'}'}</b> - Nome do contato</li>
                       <li><b>{'{'}empresa{'}'}</b> - Nome da empresa enviada</li>
                       <li><b>{'{'}tipo_obrigacao{'}'}</b> - Tipo de obrigação (DAS, DARF, etc)</li>
                       <li><b>{'{'}competencia{'}'}</b> - Mês/Ano da obrigação</li>
                       <li><b>{'{'}lista_anexos{'}'}</b> - Lista dos arquivos gerados</li>
                       <li><b>{'{'}nome_remetente{'}'}</b> - Seu nome (usuário logado)</li>
                   </ul>
               </div>
            </div>
            
            <div className="flex justify-end pt-4 border-t border-gray-200 dark:border-slate-700">
                <button className="bg-gold text-slate-900 px-6 py-2 rounded font-bold hover:bg-yellow-500 flex items-center gap-2">
                    <Save size={16} /> Salvar Template
                </button>
            </div>
         </div>
      )}

      {activeTab === 'TEMPLATES' && (
         <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-slate-700 animate-fadeIn">
            <h2 className="text-xl font-bold flex items-center gap-2 mb-2"><FileText className="text-gold" /> Templates de Email</h2>
            <p className="text-sm text-gray-500 mb-6 pb-6 border-b border-gray-200 dark:border-slate-700">
               Crie modelos padronizados de mensagens para comunicar guias, impostos e relatórios.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {['Guia DAS Mês Atual', 'Lembrete de Vencimento', 'Relatório Mensal', 'Boas Vindas'].map((t, idx) => (
                    <div key={idx} className="border border-gray-200 dark:border-slate-700 p-4 rounded-lg bg-gray-50 dark:bg-slate-900/50 hover:border-gold transition cursor-pointer">
                        <div className="flex justify-between items-center mb-2">
                           <h4 className="font-bold text-slate-800 dark:text-white">{t}</h4>
                           <span className="text-xs bg-slate-200 dark:bg-slate-700 px-2 py-0.5 rounded text-gray-600 dark:text-gray-300">Padrão</span>
                        </div>
                        <p className="text-xs text-gray-500 line-clamp-2">Template automático utilizado para comunicação padrão do escritório contábil.</p>
                    </div>
                ))}
            </div>
         </div>
      )}

      {activeTab === 'LOGS' && (
         <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-slate-700 animate-fadeIn">
            <h2 className="text-xl font-bold flex items-center gap-2 mb-2"><List className="text-gold" /> Histórico de Envios</h2>
            <p className="text-sm text-gray-500 mb-6 pb-6 border-b border-gray-200 dark:border-slate-700">
               Acompanhe os emails enviados a partir deste ambiente.
            </p>

            <div className="overflow-x-auto">
                <table className="w-full text-left">
                   <thead>
                      <tr className="border-b border-gray-200 dark:border-slate-700 text-sm">
                         <th className="pb-3 text-gray-500">Data</th>
                         <th className="pb-3 text-gray-500">Destinatário</th>
                         <th className="pb-3 text-gray-500">Assunto</th>
                         <th className="pb-3 text-gray-500">Anexos</th>
                         <th className="pb-3 text-gray-500">Status</th>
                      </tr>
                   </thead>
                   <tbody>
                      {logs.length === 0 ? (
                         <tr><td colSpan={5} className="py-6 text-center text-gray-500">Nenhum envio registrado.</td></tr>
                      ) : (
                         logs.map(log => (
                            <tr key={log.id} className="border-b border-gray-50 dark:border-slate-800/50 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/80">
                               <td className="py-3 px-1">{log.sentAt?.toDate?.()?.toLocaleString('pt-BR') || 'Recente'}</td>
                               <td className="py-3 px-1 font-medium">{log.to}</td>
                               <td className="py-3 px-1 text-gray-600 dark:text-gray-300 truncate max-w-[200px]">{log.subject}</td>
                               <td className="py-3 px-1">{log.attachmentsCount}</td>
                               <td className="py-3 px-1">
                                  <span className="flex items-center gap-1 text-green-600 text-xs font-bold"><CheckCircle2 size={12}/> {log.status}</span>
                               </td>
                            </tr>
                         ))
                      )}
                   </tbody>
                </table>
            </div>
         </div>
      )}
    </div>
  );
};
