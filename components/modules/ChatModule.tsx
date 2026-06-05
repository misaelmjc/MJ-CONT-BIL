
import React, { useState, useEffect, useRef } from 'react';
import { ChatMessage, Company, User, UserRole } from '../../types';
import { Card } from '../ui/Card';
import { Send, Paperclip, Search, User as UserIcon, MessageSquare, Check, CheckCheck } from 'lucide-react';

interface ChatModuleProps {
  user: User;
  company: Company | null; // Null if admin view overall, but admin needs to select context
  companies: Company[];
  messages: ChatMessage[];
  onSendMessage: (text: string, attachment?: string, targetCompanyId?: string) => void;
  onMarkAsRead: (messageIds: string[]) => void;
}

export const ChatModule: React.FC<ChatModuleProps> = ({ 
  user, 
  company, 
  companies, 
  messages, 
  onSendMessage,
  onMarkAsRead
}) => {
  const isAdmin = user.role === UserRole.ADMIN;
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(company?.id || null);
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // If user is client, they can only see their company
  useEffect(() => {
    if (!isAdmin && company) {
      setSelectedCompanyId(company.id);
    }
  }, [isAdmin, company]);

  // Determine active conversation
  const activeMessages = messages.filter(m => m.companyId === selectedCompanyId).sort((a,b) => 
    new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages]);

  // Mark messages as read when viewing
  useEffect(() => {
    if (selectedCompanyId) {
      const unreadIds = activeMessages
        .filter(m => !m.isRead && (isAdmin ? !m.isAdmin : m.isAdmin))
        .map(m => m.id);
      
      if (unreadIds.length > 0) {
        // Debounce read mark slightly
        const timer = setTimeout(() => onMarkAsRead(unreadIds), 1000);
        return () => clearTimeout(timer);
      }
    }
  }, [activeMessages, isAdmin, selectedCompanyId, onMarkAsRead]);

  const handleSend = () => {
    if (!inputText.trim() || !selectedCompanyId) return;
    onSendMessage(inputText, undefined, selectedCompanyId);
    setInputText('');
  };

  const handleAttachment = () => {
    if (!selectedCompanyId) return;
    // Simulating file upload
    const fakeFile = `documento_${Math.floor(Math.random() * 1000)}.pdf`;
    onSendMessage(`Enviei um arquivo: ${fakeFile}`, fakeFile, selectedCompanyId);
  };

  // --- Render Admin Sidebar ---
  const renderSidebar = () => {
    if (!isAdmin) return null;

    return (
      <div className="w-full md:w-80 bg-white dark:bg-slate-800 border-r border-gray-200 dark:border-slate-700 flex flex-col h-[calc(100vh-140px)] md:h-auto">
        <div className="p-4 border-b border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
          <h3 className="font-bold text-gray-700 dark:text-gray-200 mb-3 flex items-center gap-2">
            <MessageSquare className="text-gold" size={20} /> Conversas
          </h3>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input 
              type="text" 
              placeholder="Buscar cliente..." 
              className="w-full pl-9 pr-4 py-2 rounded-lg bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 text-sm focus:ring-2 focus:ring-gold focus:outline-none"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {companies.map(c => {
            const lastMsg = messages.filter(m => m.companyId === c.id).sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];
            const unreadCount = messages.filter(m => m.companyId === c.id && !m.isRead && !m.isAdmin).length;

            return (
              <button
                key={c.id}
                onClick={() => setSelectedCompanyId(c.id)}
                className={`w-full text-left p-4 border-b border-gray-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors ${selectedCompanyId === c.id ? 'bg-blue-50 dark:bg-slate-700/80 border-l-4 border-l-gold' : ''}`}
              >
                <div className="flex justify-between items-start mb-1">
                  <span className={`font-bold text-sm truncate ${selectedCompanyId === c.id ? 'text-slate-900 dark:text-white' : 'text-gray-700 dark:text-gray-300'}`}>
                    {c.name}
                  </span>
                  {lastMsg && <span className="text-[10px] text-gray-400">{new Date(lastMsg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>}
                </div>
                <div className="flex justify-between items-center">
                  <p className="text-xs text-gray-500 truncate max-w-[180px]">
                    {lastMsg ? (lastMsg.isAdmin ? `Você: ${lastMsg.text}` : lastMsg.text) : 'Nenhuma mensagem'}
                  </p>
                  {unreadCount > 0 && (
                    <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                      {unreadCount}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  // --- Render Chat Area ---
  return (
    <div className="flex flex-col md:flex-row h-[calc(100vh-140px)] bg-gray-100 dark:bg-slate-900 rounded-lg overflow-hidden border border-gray-200 dark:border-slate-700 shadow-sm animate-fadeIn">
      {/* Sidebar (Admin only) */}
      {renderSidebar()}

      {/* Main Chat Window */}
      <div className="flex-1 flex flex-col bg-[#e5ddd5] dark:bg-[#0b141a]">
        
        {/* Chat Header */}
        <div className="p-4 bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 flex items-center justify-between shadow-sm z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-gray-500 dark:text-gray-300">
              <UserIcon size={20} />
            </div>
            <div>
              <h3 className="font-bold text-gray-800 dark:text-gray-100">
                {selectedCompanyId 
                  ? companies.find(c => c.id === selectedCompanyId)?.name 
                  : 'Selecione uma conversa'}
              </h3>
              {selectedCompanyId && <span className="text-xs text-green-600 dark:text-green-400 font-medium">Online</span>}
            </div>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[url('https://site-assets.fontawesome.com/releases/v6.5.1/svgs/solid/message-lines.svg')] bg-opacity-5">
          {!selectedCompanyId ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 opacity-60">
              <MessageSquare size={64} className="mb-4" />
              <p>Selecione um cliente para iniciar o suporte.</p>
            </div>
          ) : (
            activeMessages.map((msg) => (
              <div 
                key={msg.id} 
                className={`flex ${msg.isAdmin === isAdmin ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`
                  max-w-[80%] md:max-w-[60%] rounded-lg p-3 shadow-sm relative
                  ${msg.isAdmin === isAdmin // If I sent it
                    ? 'bg-green-100 dark:bg-[#005c4b] text-gray-800 dark:text-gray-100 rounded-tr-none' 
                    : 'bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-100 rounded-tl-none'
                  }
                `}>
                  {isAdmin && !msg.isAdmin && (
                     <p className="text-[10px] font-bold text-orange-600 dark:text-orange-400 mb-1">{msg.senderName}</p>
                  )}
                  
                  {msg.attachment && (
                    <div className="mb-2 p-2 bg-black/5 rounded flex items-center gap-2 cursor-pointer hover:bg-black/10 transition-colors">
                       <div className="bg-red-500 text-white p-1.5 rounded">
                          <Paperclip size={16} />
                       </div>
                       <span className="text-sm font-medium underline decoration-dotted">{msg.attachment}</span>
                    </div>
                  )}

                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                  
                  <div className="flex justify-end items-center gap-1 mt-1">
                    <span className="text-[10px] text-gray-500 dark:text-gray-400">
                      {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </span>
                    {msg.isAdmin === isAdmin && (
                      <span className={msg.isRead ? 'text-blue-500' : 'text-gray-400'}>
                         {msg.isRead ? <CheckCheck size={14} /> : <Check size={14} />}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        {selectedCompanyId && (
          <div className="p-3 bg-white dark:bg-slate-800 border-t border-gray-200 dark:border-slate-700 flex items-center gap-2">
            <button 
              onClick={handleAttachment}
              className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors rounded-full hover:bg-gray-100 dark:hover:bg-slate-700"
              title="Anexar Arquivo"
            >
              <Paperclip size={20} />
            </button>
            <input 
              type="text" 
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Digite sua mensagem..."
              className="flex-1 py-2 px-4 rounded-full bg-gray-100 dark:bg-slate-700 border-none focus:ring-2 focus:ring-gold focus:outline-none text-sm dark:text-white"
            />
            <button 
              onClick={handleSend}
              className="p-2 bg-gold hover:bg-yellow-500 text-slate-900 rounded-full shadow-md transition-transform hover:scale-105"
            >
              <Send size={20} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
