
import React, { useState, useEffect } from 'react';
import { User, Company, UserRole, TaxRegime } from '../types';
import { 
  Calculator, 
  Users, 
  PieChart, 
  FileText, 
  LogOut, 
  Building2, 
  Sun, 
  Moon,
  ShieldCheck,
  Scale,
  ChevronDown,
  MoreVertical,
  BookOpen,
  TrendingUp,
  MessageSquare,
  Settings,
  ChevronsLeft,
  Box,
  Briefcase,
  Landmark,
  Percent,
  Truck,
  Package,
  ArrowRightLeft,
  Layers,
  ShoppingCart,
  ShoppingBag,
  Coins,
  TableProperties,
  PenLine,
  Star,
  Mail,
  Send,
  List,
  CircleHelp,
  Maximize,
  Minimize,
  Command,
  Phone
} from 'lucide-react';
import { CommandPalette } from './ui/CommandPalette';

interface LayoutProps {
  user: User;
  company: Company | null;
  currentView: string;
  onChangeView: (view: string) => void;
  onLogout: () => void;
  onChangeCompany: () => void;
  unreadMessagesCount?: number;
  children: React.ReactNode;
}

const TopClock: React.FC = () => {
    const [time, setTime] = useState(new Date());

    useEffect(() => {
        const interval = setInterval(() => setTime(new Date()), 60000);
        return () => clearInterval(interval);
    }, []);

    const hours = time.getHours();
    const isDay = hours >= 6 && hours < 18;

    const formatterDate = new Intl.DateTimeFormat('pt-BR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
    const formatterTime = new Intl.DateTimeFormat('pt-BR', {
        hour: '2-digit',
        minute: '2-digit'
    });

    const dateStr = formatterDate.format(time);
    const dateFormatted = dateStr.charAt(0).toUpperCase() + dateStr.slice(1);

    return (
        <div className="hidden lg:flex items-center gap-3 text-sm text-gray-600 dark:text-gray-300 mr-4">
            {isDay ? <Sun size={18} className="text-yellow-500" /> : <Moon size={18} className="text-blue-400" />}
            <div className="flex flex-col items-end leading-tight">
                <span className="font-bold text-gray-800 dark:text-gray-100">{formatterTime.format(time)}</span>
                <span className="text-[10px] opacity-70">{dateFormatted}</span>
            </div>
        </div>
    );
};

export const Layout: React.FC<LayoutProps> = ({ 
  user, 
  company, 
  currentView, 
  onChangeView, 
  onLogout, 
  onChangeCompany,
  unreadMessagesCount = 0,
  children 
}) => {
  const [isDark, setIsDark] = React.useState(() => {
    const saved = localStorage.getItem('theme');
    return saved ? saved === 'dark' : true;
  });
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarHovered, setIsSidebarHovered] = useState(false);
  const [expandedMenus, setExpandedMenus] = useState<string[]>([]);
  const [activeSubItemId, setActiveSubItemId] = useState<string | null>(null);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [pinnedItems, setPinnedItems] = useState<{parentId: string, subId: string}[]>(() => {
    try {
      const saved = localStorage.getItem('pinnedShortcuts');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  React.useEffect(() => {
    localStorage.setItem('pinnedShortcuts', JSON.stringify(pinnedItems));
  }, [pinnedItems]);

  React.useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  React.useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      // Ctrl+K or Cmd+K
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const handleCommandSelect = (parentId: string, subId?: string) => {
    if (subId) {
      setActiveSubItemId(subId);
      handleMobileNavClick(parentId);
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent(`NAVIGATE_${parentId.toUpperCase()}`, { detail: subId }));
      }, 50);
    } else {
      handleMobileNavClick(parentId);
    }
  };

  const toggleMenu = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedMenus(prev => 
      prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]
    );
  };

  const handleSubItemClick = (parentId: string, subId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveSubItemId(subId);
    handleMobileNavClick(parentId);
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent(`NAVIGATE_${parentId.toUpperCase()}`, { detail: subId }));
    }, 50);
  };

  const togglePin = (parentId: string, subId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const isPinned = pinnedItems.some(i => i.parentId === parentId && i.subId === subId);
    if (isPinned) {
      setPinnedItems(prev => prev.filter(i => !(i.parentId === parentId && i.subId === subId)));
    } else {
      if (pinnedItems.length >= 5) {
        alert("Limite de 5 atalhos atingido. Desfixe um para adicionar outro.");
        return;
      }
      setPinnedItems(prev => [...prev, { parentId, subId }]);
    }
  };

  // Retrieve all possible fiscal sub items with their rules
  const allFiscalSubItems = [ 
    { id: 'DAS', label: 'Cálculo Guia DAS', icon: <Calculator size={14} />, allowed: [TaxRegime.SIMPLES] }, 
    { id: 'FATOR_R', label: 'Cálculo Fator R', icon: <Percent size={14} />, allowed: [TaxRegime.SIMPLES] }, 
    { id: 'DIFAL', label: 'ICMS Diferencial', icon: <Truck size={14} />, allowed: [TaxRegime.SIMPLES, TaxRegime.LUCRO_PRESUMIDO, TaxRegime.LUCRO_REAL] }, 
    { id: 'ICMS_ST', label: 'ICMS ST', icon: <Calculator size={14} />, allowed: [TaxRegime.SIMPLES, TaxRegime.LUCRO_PRESUMIDO, TaxRegime.LUCRO_REAL] },
    { id: 'TVI', label: 'Cálculo do TVI', icon: <Package size={14} />, allowed: [TaxRegime.SIMPLES, TaxRegime.LUCRO_PRESUMIDO, TaxRegime.LUCRO_REAL] }, 
    { id: 'ICMS_AP', label: 'Cálculo ICMS AP', icon: <ArrowRightLeft size={14} />, allowed: [TaxRegime.SIMPLES, TaxRegime.LUCRO_PRESUMIDO, TaxRegime.LUCRO_REAL] }, 
    { id: 'COMPRAS', label: 'Entradas (Compras)', icon: <ShoppingCart size={14} />, allowed: [TaxRegime.SIMPLES, TaxRegime.LUCRO_PRESUMIDO, TaxRegime.LUCRO_REAL] },
    { id: 'SAIDAS', label: 'Saídas (Faturamento)', icon: <ShoppingBag size={14} />, allowed: [TaxRegime.SIMPLES, TaxRegime.LUCRO_PRESUMIDO, TaxRegime.LUCRO_REAL] },
    { id: 'ICMS_NORMAL', label: 'Apuração ICMS Normal', icon: <Scale size={14} />, allowed: [TaxRegime.LUCRO_PRESUMIDO, TaxRegime.LUCRO_REAL] }, 
    { id: 'IRPJ', label: 'Apuração IRPJ/CSLL', icon: <Landmark size={14} />, allowed: [TaxRegime.LUCRO_PRESUMIDO, TaxRegime.LUCRO_REAL] }, 
    { id: 'PIS_COFINS', label: 'Apuração PIS/COFINS', icon: <Coins size={14} />, allowed: [TaxRegime.LUCRO_PRESUMIDO, TaxRegime.LUCRO_REAL] }, 
    { id: 'LUCRO_REAL', label: 'Apuração Lucro Real', icon: <Landmark size={14} />, allowed: [TaxRegime.LUCRO_REAL] }, 
    { id: 'DEMONSTRATIVOS', label: 'Demonstrativos Consolidados', icon: <TableProperties size={14} />, allowed: [TaxRegime.SIMPLES, TaxRegime.LUCRO_PRESUMIDO, TaxRegime.LUCRO_REAL] }, 
    { id: 'IMPORTACAO_XML', label: 'Importação de XML', icon: <FileText size={14} />, allowed: [TaxRegime.SIMPLES, TaxRegime.LUCRO_PRESUMIDO, TaxRegime.LUCRO_REAL] },
    { id: 'ANALISE_SEQUENCIA_NF', label: 'Análise de Sequência NF', icon: <FileText size={14} />, allowed: [TaxRegime.SIMPLES, TaxRegime.LUCRO_PRESUMIDO, TaxRegime.LUCRO_REAL] },
  ];

  const visibleFiscalSubItems = company ? allFiscalSubItems.filter(item => item.allowed.includes(company.regime)).map(i => ({ id: i.id, label: i.label, icon: i.icon })) : [];

  const navItems = [
    { 
      id: 'fiscal', 
      label: 'Fiscal & Tributário', 
      icon: <Calculator size={20} />,
      subItems: visibleFiscalSubItems
    },
    { id: 'debts', label: 'Controle de Débitos', icon: <Landmark size={20} /> },
    { 
      id: 'personnel', 
      label: 'Pessoal (DP)', 
      icon: <Users size={20} />,
      subItems: [
        { id: 'CADASTRO', label: 'Painel de RH', icon: <Users size={14} /> },
        { id: 'PROCESSOS', label: 'Cálculos Trabalhistas', icon: <Calculator size={14} /> },
        { id: 'RELATORIOS', label: 'Relatórios & Guias', icon: <FileText size={14} /> },
        { id: 'UTILITARIOS', label: 'Ferramentas Ágeis', icon: <Briefcase size={14} /> },
      ]
    },
    { 
      id: 'financial', 
      label: 'Gestão Financeira', 
      icon: <PieChart size={20} />,
      subItems: [
        { id: 'VISAO_GERAL', label: 'Visão Geral', icon: <PieChart size={14} /> },
        { id: 'DRE_GERENCIAL', label: 'DRE Gerencial', icon: <FileText size={14} /> },
        { id: 'ANALISE_SKU', label: 'Análise por Produto', icon: <Box size={14} /> },
        { id: 'CUSTOS', label: 'Ponto de Equilíbrio', icon: <Landmark size={14} /> },
      ]
    },
    { 
      id: 'accounting', 
      label: 'Contabilidade', 
      icon: <BookOpen size={20} />,
      subItems: [
        { id: 'LANCAMENTOS', label: 'Lançamentos', icon: <PenLine size={14} /> },
        { id: 'BALANCETE', label: 'Balancete', icon: <FileText size={14} /> },
        { id: 'RAZAO', label: 'Razão Analítico', icon: <BookOpen size={14} /> },
        { id: 'DRE', label: 'DRE', icon: <Layers size={14} /> },
      ]
    },
    { id: 'assets', label: 'Patrimônio', icon: <Box size={20} /> },
    { id: 'tax_planning', label: 'Planejamento Tributário', icon: <TrendingUp size={20} /> },
    { id: 'obligations', label: 'Obrigações', icon: <FileText size={20} /> },
    { 
      id: 'communication', 
      label: 'Comunicação', 
      icon: <Mail size={20} />,
      subItems: [
        { id: 'ENVIAR_EMAIL', label: 'Enviar Email', icon: <Send size={14} /> },
        { id: 'CONTATOS_WPP', label: 'Contatos WhatsApp', icon: <Phone size={14} /> },
        { id: 'TEMPLATES', label: 'Templates Email', icon: <FileText size={14} /> },
        { id: 'TEMPLATE_WPP', label: 'Template WhatsApp', icon: <FileText size={14} /> },
        { id: 'LOGS', label: 'Logs de Envio', icon: <List size={14} /> },
        { id: 'CONFIG_RESEND', label: 'Configurações (API)', icon: <Settings size={14} /> },
      ]
    },
    // Fees module only for Admins
    ...(user.role === UserRole.ADMIN ? [{ id: 'fees', label: 'Honorários & Escritório', icon: <Briefcase size={20} /> }] : []),
    { id: 'chat', label: 'Suporte & Chat', icon: <MessageSquare size={20} />, hasBadge: true },
    { id: 'settings', label: 'Configurações', icon: <Settings size={20} /> },
  ];

  const handleMobileNavClick = (viewId: string) => {
    onChangeView(viewId);
    setIsMobileMenuOpen(false);
  };

  const UserAvatar = ({ size = "normal" }: { size?: "normal" | "small" }) => {
    const sizeClasses = size === "normal" ? "w-8 h-8" : "w-6 h-6";
    if (user.avatar) {
      return (
        <img 
          src={user.avatar} 
          alt={user.name} 
          className={`${sizeClasses} rounded-full object-cover border border-slate-700`}
        />
      );
    }
    return (
      <div className={`${sizeClasses} rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-gold font-bold font-serif`}>
         {user.name.charAt(0)}
      </div>
    );
  };

  return (
    <div className={`flex h-screen bg-gray-50 dark:bg-[#0a0a0a] transition-colors duration-200 animate-in fade-in duration-700 ${isFocusMode ? 'mj-focus-mode' : ''}`}>
      {/* Sidebar - Desktop (Hover Expandable) / Mobile (Hidden/Overlay) */}
      {!isFocusMode && (
      <aside 
        onMouseEnter={() => setIsSidebarHovered(true)}
        onMouseLeave={() => setIsSidebarHovered(false)}
        className={`
          fixed inset-y-0 left-0 z-30 bg-slate-900 border-r border-slate-800 flex flex-col transition-all duration-300 ease-in-out shadow-xl print:hidden
          ${isMobileMenuOpen ? 'translate-x-0 w-64' : '-translate-x-full'}
          md:translate-x-0 md:static
          ${isSidebarHovered ? 'md:w-64' : 'md:w-20'}
        `}
      >
        <div className={`p-4 h-20 border-b border-slate-800 bg-slate-950 flex items-center transition-all duration-300 ${isSidebarHovered ? 'justify-between px-6' : 'justify-center px-2'}`}>
           <div className="flex items-center gap-3 overflow-hidden whitespace-nowrap">
             <div className="shrink-0 flex items-center justify-center p-1">
               <Scale className="text-gold" size={28} />
             </div>
             <div className={`transition-opacity duration-300 ${isSidebarHovered ? 'opacity-100' : 'opacity-0 w-0'}`}>
               <h1 className="text-lg font-serif font-bold text-gray-100 tracking-wide">MJ CONT</h1>
               <span className="text-[10px] text-gray-400 uppercase tracking-widest block">Assessoria Contábil</span>
             </div>
           </div>
           
           {/* Close Button for Mobile (Double Arrow) */}
           <button 
             onClick={() => setIsMobileMenuOpen(false)}
             className="md:hidden text-gray-400 hover:text-white transition-colors p-1 border border-gray-700 rounded bg-slate-800 absolute right-4 top-5"
             title="Voltar"
           >
             <ChevronsLeft size={24} />
           </button>
        </div>

        <nav className="flex-1 p-2 space-y-2 overflow-y-auto overflow-x-hidden mt-2 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
          {pinnedItems.length > 0 && (
            <div className="mb-4 transition-all duration-300">
              <div className={`text-xs font-bold text-gray-500 mb-2 px-3 uppercase tracking-wider transition-opacity duration-300 ${isSidebarHovered ? 'opacity-100' : 'opacity-0 h-0 overflow-hidden m-0 p-0'}`}>
                Atalhos
              </div>
              <div className="space-y-1">
                {pinnedItems.map(pinned => {
                   const parent = navItems.find(p => p.id === pinned.parentId);
                   const subItem = parent?.subItems?.find(s => s.id === pinned.subId);
                   if (!subItem) return null;
                   
                   return (
                     <div key={`${pinned.parentId}-${pinned.subId}`} className={`group relative flex items-center justify-between text-xs font-medium rounded transition-colors ${isSidebarHovered ? 'px-3 py-2 bg-slate-800/30 hover:bg-slate-800 mx-1' : 'justify-center py-3 group-hover:bg-slate-800/50'}`}>
                        <button 
                          onClick={(e) => handleSubItemClick(pinned.parentId, pinned.subId, e)}
                          title={subItem.label}
                          className={`flex items-center w-full ${isSidebarHovered ? 'text-left' : 'justify-center'} ${activeSubItemId === pinned.subId && currentView === pinned.parentId ? 'text-gold' : 'text-gray-400 hover:text-gray-200'}`}
                        >
                          <span className={`shrink-0 transition-colors ${activeSubItemId === pinned.subId && currentView === pinned.parentId ? 'text-gold' : 'text-gray-400'} opacity-80`} style={isSidebarHovered ? {marginRight: '0.5rem'} : {}}>
                            {React.isValidElement(subItem.icon) ? React.cloneElement(subItem.icon as React.ReactElement, { size: isSidebarHovered ? 14 : 18 }) : subItem.icon}
                          </span>
                          
                          <span className={`whitespace-nowrap truncate transition-all duration-300 ${isSidebarHovered ? 'opacity-100 w-auto' : 'opacity-0 w-0 overflow-hidden'}`}>
                            {subItem.label}
                          </span>
                        </button>
                        {isSidebarHovered && (
                          <button 
                            onClick={(e) => togglePin(pinned.parentId, pinned.subId, e)} 
                            className="text-gray-600 hover:text-gold opacity-0 group-hover:opacity-100 transition-opacity ml-1 shrink-0"
                            aria-label="Desfixar atalho"
                          >
                             <Star size={12} fill="currentColor" className="text-gold" />
                          </button>
                        )}
                     </div>
                   );
                })}
              </div>
              <div className={`mt-3 border-b border-slate-800 ${isSidebarHovered ? 'mx-3' : 'mx-2'}`}></div>
            </div>
          )}
          {navItems.map((item) => {
            const isExpanded = expandedMenus.includes(item.id);
            return (
            <div key={item.id} className="flex flex-col">
              <button
                aria-expanded={isExpanded}
                aria-controls={`submenu-${item.id}`}
                onClick={(e) => {
                  if (item.subItems) {
                    toggleMenu(item.id, e);
                  } else {
                    handleMobileNavClick(item.id);
                  }
                }}
                className={`
                  relative flex items-center w-full px-3 py-3 rounded-md text-sm font-medium transition-all duration-200 group
                  ${currentView === item.id 
                    ? 'bg-slate-800 text-white' 
                    : 'text-gray-400 hover:bg-slate-800 hover:text-gray-200'}
                  ${isSidebarHovered ? 'justify-start' : 'justify-center'}
                `}
                title={!isSidebarHovered ? item.label : ''}
              >
                <span className={`shrink-0 transition-colors ${currentView === item.id ? 'text-gold' : ''}`}>
                  {item.icon}
                </span>
                
                <span className={`ml-3 whitespace-nowrap transition-all duration-300 ${isSidebarHovered ? 'opacity-100 w-auto' : 'opacity-0 w-0 overflow-hidden'}`}>
                  {item.label}
                </span>

                {item.subItems && (
                  <ChevronDown 
                    size={16} 
                    className={`ml-auto text-gray-400 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''} ${isSidebarHovered ? 'opacity-100' : 'opacity-0 w-0 overflow-hidden'}`} 
                  />
                )}

                {currentView === item.id && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-gold rounded-r-full"></div>
                )}

                {item.hasBadge && unreadMessagesCount > 0 && (
                  <span className={`
                    absolute bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse
                    ${isSidebarHovered 
                      ? 'right-2 top-1/2 -translate-y-1/2 px-2 py-0.5' 
                      : 'top-2 right-2 w-2.5 h-2.5 p-0 border border-slate-900'}
                  `}>
                     {isSidebarHovered ? (unreadMessagesCount > 9 ? '9+' : unreadMessagesCount) : ''}
                  </span>
                )}
              </button>

              {item.subItems && (
                <div id={`submenu-${item.id}`} className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${isExpanded && isSidebarHovered ? 'grid-rows-[1fr] opacity-100 mt-1' : 'grid-rows-[0fr] opacity-0'}`}>
                  <div className="overflow-hidden flex flex-col space-y-1">
                    {item.subItems.map(subItem => {
                      const isPinned = pinnedItems.some(p => p.parentId === item.id && p.subId === subItem.id);
                      return (
                      <div 
                        key={subItem.id}
                        className={`group/sub flex items-center justify-between w-full pl-11 pr-3 py-1.5 text-xs font-medium transition-colors ${activeSubItemId === subItem.id && currentView === item.id ? 'text-gold bg-slate-800 rounded' : 'text-gray-500 hover:text-gray-300 hover:bg-slate-800/50 rounded'}`}
                      >
                         <button 
                           className="flex items-center flex-1 overflow-hidden"
                           onClick={(e) => handleSubItemClick(item.id, subItem.id, e)}
                           title={subItem.label}
                         >
                            <span className="mr-2 opacity-70 shrink-0">{subItem.icon}</span>
                            <span className="whitespace-nowrap truncate">{subItem.label}</span>
                         </button>
                         <button 
                           onClick={(e) => togglePin(item.id, subItem.id, e)}
                           className={`p-1 shrink-0 transition-opacity ${isPinned ? 'opacity-100 text-gold' : 'opacity-0 group-hover/sub:opacity-100 text-gray-600 hover:text-gold'}`}
                           aria-label={isPinned ? "Desfixar atalho" : "Fixar atalho"}
                         >
                            <Star size={12} fill={isPinned ? "currentColor" : "none"} />
                         </button>
                      </div>
                    )})}
                  </div>
                </div>
              )}
            </div>
          )})}
        </nav>

        <div className="p-4 border-t border-slate-800 bg-slate-950 overflow-hidden whitespace-nowrap">
           <div className={`flex items-center transition-all duration-300 ${isSidebarHovered ? 'justify-between' : 'justify-center'}`}>
              <div className="flex items-center gap-3">
                <div className="shrink-0">
                  <UserAvatar />
                </div>
                <div className={`flex flex-col transition-all duration-300 ${isSidebarHovered ? 'opacity-100 w-auto' : 'opacity-0 w-0'}`}>
                   <span className="text-xs font-bold text-gray-200 truncate max-w-[100px]">{user.name.split(' ')[0]}</span>
                   <span className="text-[10px] text-gray-500 flex items-center gap-1">
                     <ShieldCheck size={10} />
                     {user.role}
                   </span>
                </div>
              </div>
              <button 
                onClick={onLogout}
                className={`text-gray-500 hover:text-red-400 transition-colors ${isSidebarHovered ? 'opacity-100' : 'opacity-0 w-0 overflow-hidden'}`}
                title="Sair"
              >
                <LogOut size={18} />
              </button>
           </div>
        </div>
      </aside>
      )}

      {/* Overlay for mobile sidebar */}
      {isMobileMenuOpen && !isFocusMode && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 md:hidden backdrop-blur-sm"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative w-full">
        {/* Header with Multisociedade Selector */}
        <header className="h-16 bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 flex items-center justify-between px-4 md:px-6 transition-colors shadow-sm z-10 print:hidden">
           
           <div className="flex items-center gap-2 md:gap-4">
              {/* Mobile Menu Trigger (Three Dots) */}
              <button 
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="md:hidden p-2 text-gray-600 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full"
              >
                 <MoreVertical size={24} />
              </button>

              {/* Contexto da Empresa (Multisociedade) */}
              {company ? (
                 <button 
                   onClick={onChangeCompany}
                   className="flex items-center gap-2 md:gap-3 px-2 md:px-4 py-2 bg-slate-100 dark:bg-slate-700 rounded-full hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors group max-w-[200px] md:max-w-none"
                   title="Trocar Empresa (Contexto)"
                 >
                    <div className="bg-gold p-1.5 rounded-full text-slate-900 shrink-0">
                       <Building2 size={16} />
                    </div>
                    <div className="flex flex-col items-start overflow-hidden">
                       <span className="text-xs font-bold text-slate-800 dark:text-gray-100 group-hover:text-gold transition-colors truncate w-full text-left">{company.name}</span>
                       <span className="text-[10px] text-gray-500 dark:text-gray-400 truncate w-full text-left">{company.cnpj}</span>
                    </div>
                    <ChevronDown size={14} className="text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-200 shrink-0" />
                 </button>
              ) : (
                <span className="text-gray-400 text-sm hidden md:block">Nenhuma empresa selecionada</span>
              )}
           </div>
           
           <div className="flex items-center gap-2 md:gap-4">
              <TopClock />
              
              <button
                onClick={() => setIsFocusMode(!isFocusMode)}
                className={`p-2 rounded-full transition-colors ${isFocusMode ? 'bg-gold text-slate-900 border-2 border-transparent' : 'hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-600 dark:text-gray-300'}`}
                data-tooltip={isFocusMode ? "Sair do modo foco" : "Modo Foco"}
              >
                {isFocusMode ? <Minimize size={20} /> : <Maximize size={20} />}
              </button>

              <div className="hidden md:flex flex-col items-end mx-2">
                 <span className="text-xs font-bold text-gray-700 dark:text-gray-200">{user.name}</span>
                 <span className="text-[10px] text-gray-500">{user.position || user.role}</span>
              </div>
              <div className="md:hidden">
                 <UserAvatar size="small" />
              </div>
              <div className="h-6 w-px bg-gray-200 dark:bg-slate-700 hidden md:block"></div>
              <button
                onClick={() => setIsCommandPaletteOpen(true)}
                className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-600 dark:text-gray-300 transition-colors"
                data-tooltip="Buscar (Comandos)"
                data-tooltip-shortcut="Ctrl+K"
              >
                <Command size={20} />
              </button>
              <button
                className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-600 dark:text-gray-300 transition-colors"
                data-tooltip="Precisa de ajuda?"
                data-tooltip-shortcut="?"
              >
                <CircleHelp size={20} />
              </button>
              <button 
                onClick={() => setIsDark(!isDark)}
                className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-600 dark:text-gray-300 transition-colors"
                title="Alternar Tema (Claro/Escuro)"
              >
                {isDark ? <Sun size={20} /> : <Moon size={20} />}
              </button>
           </div>
        </header>

        <div className="flex-1 overflow-auto p-4 md:p-6 bg-slate-50 dark:bg-slate-900 print:bg-white print:p-0">
          {children}
        </div>
      </main>

      <CommandPalette 
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        navItems={navItems}
        onSelect={handleCommandSelect}
      />
    </div>
  );
};
