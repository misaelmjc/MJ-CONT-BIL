import React, { useState, useEffect, useRef } from 'react';
import { Search, History } from 'lucide-react';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  navItems: any[];
  onSelect: (parentId: string, subId?: string) => void;
}

const calculateRelativeTime = (isoString: string) => {
  const diff = Date.now() - new Date(isoString).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'agora mesmo';
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  return `há ${days} d`;
};

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose, navItems, onSelect }) => {
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [recentItems, setRecentItems] = useState<any[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const touchStartY = useRef<number | null>(null);
  const touchEndY = useRef<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSearch('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
      try {
        const stored = localStorage.getItem('mj_recent_commands');
        if (stored) {
          setRecentItems(JSON.parse(stored));
        }
      } catch (e) {}
    }
  }, [isOpen]);

  // Flatten items for search
  const flattenedItems = React.useMemo(() => {
    const items: any[] = [];
    navItems.forEach(parent => {
      // Main module
      items.push({
        id: parent.id,
        parentId: parent.id,
        label: parent.label,
        category: 'Módulo Principal',
        icon: parent.icon,
        keywords: [parent.label.toLowerCase(), parent.id]
      });
      // Submodules
      if (parent.subItems) {
        parent.subItems.forEach((sub: any) => {
          let keywords = [sub.label.toLowerCase(), sub.id.toLowerCase(), parent.label.toLowerCase()];
          
          if (parent.id === 'fiscal') keywords.push('imposto', 'tributo', 'icms', 'iss', 'pis', 'cofins', 'ir', 'csll', 'calcular imposto', 'apuração', 'substituição tributária');
          if (parent.id === 'personnel') keywords.push('folha', 'salário', 'funcionário', 'rh', 'trabalhista', 'inss', 'fgts', 'holerite', 'dissídio', 'férias', '13º');
          if (parent.id === 'financial') keywords.push('dre', 'resultado', 'financeiro', 'fluxo de caixa', 'balanço', 'lucro', 'prejuízo', 'receita', 'despesa');

          items.push({
            id: `${parent.id}-${sub.id}`,
            parentId: parent.id,
            subId: sub.id,
            label: sub.label,
            category: parent.label,
            icon: sub.icon,
            keywords: keywords
          });
        });
      }
    });
    return items;
  }, [navItems]);

  const filteredItems = React.useMemo(() => {
    if (!search.trim()) return [];
    const term = search.toLowerCase();
    return flattenedItems.filter(item => 
      item.keywords.some((k: string) => k.includes(term))
    ).slice(0, 10);
  }, [search, flattenedItems]);

  const displayItems = search.trim() ? filteredItems : recentItems;

  const handleSelect = (item: any) => {
    const accessRecents = [{ ...item, accessedAt: new Date().toISOString() }, ...recentItems.filter(i => i.id !== item.id)].slice(0, 5);
    setRecentItems(accessRecents);
    localStorage.setItem('mj_recent_commands', JSON.stringify(accessRecents));
    onSelect(item.parentId, item.subId);
    onClose();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % displayItems.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + displayItems.length) % displayItems.length);
      } else if (e.key === 'Enter' && displayItems[selectedIndex]) {
        e.preventDefault();
        handleSelect(displayItems[selectedIndex]);
      } else if (/^[1-9]$/.test(e.key)) {
        const idx = parseInt(e.key) - 1;
        if (displayItems[idx]) {
           e.preventDefault();
           handleSelect(displayItems[idx]);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, displayItems, selectedIndex, handleSelect]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = () => {
    if (touchStartY.current && touchEndY.current) {
      if (touchEndY.current - touchStartY.current > 50) {
        onClose();
      }
    }
    touchStartY.current = null;
    touchEndY.current = null;
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-[99999] flex items-start justify-center pt-0 md:pt-[15vh]"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity" onClick={onClose} />
      <div 
        className="relative w-full h-[100dvh] md:h-auto md:max-w-2xl bg-white dark:bg-slate-800 md:rounded-xl shadow-2xl overflow-hidden md:border border-gray-200 dark:border-slate-700 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-5 md:motion-safe:zoom-in-95 duration-200 flex flex-col"
      >
        <div className="px-4 py-2 flex justify-center md:hidden">
           <div className="w-12 h-1.5 bg-gray-300 dark:bg-slate-600 rounded-full"></div>
        </div>
        <div className="flex items-center px-4 border-b border-gray-200 dark:border-slate-700">
          <Search className="text-gray-400 shrink-0" size={20} />
          <input
            ref={inputRef}
            className="flex-1 w-full bg-transparent border-0 py-4 px-4 text-slate-800 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-0 text-lg"
            placeholder="Buscar módulos, ferramentas... (Ex: ICMS, folha, DRE)"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSelectedIndex(0);
            }}
          />
          <div className="flex items-center gap-1 text-xs text-gray-400 font-medium">
            <kbd className="bg-gray-100 dark:bg-slate-700 px-1.5 py-0.5 rounded">ESC</kbd>
          </div>
        </div>

        <div className="max-h-[60vh] overflow-y-auto w-full">
          {!search && recentItems.length > 0 && (
            <div className="px-2 py-2">
              <div className="px-3 py-1 mb-1 text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                 <History size={12} />
                 Acessados Recentemente
              </div>
              {recentItems.map((item, index) => (
                <div
                  key={`recent-${item.id}`}
                  className={`flex items-center justify-between px-3 py-3 mx-1 mb-1 rounded-lg cursor-pointer motion-safe:transition-all motion-safe:duration-200 border ${selectedIndex === index ? 'bg-gold/10 text-gold border-gold/30 shadow-md motion-safe:transform motion-safe:-translate-y-0.5' : 'text-slate-700 dark:text-gray-200 border-transparent hover:bg-slate-50 dark:hover:bg-slate-700/50'}`}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(index)}
                >
                  <div className="flex items-center gap-3">
                    <span className="opacity-80">{item.icon}</span>
                    <div>
                      <span className="font-medium text-sm">{item.label}</span>
                      <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">{item.category}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {item.accessedAt && (
                      <span className="text-xs text-gray-400">
                        {calculateRelativeTime(item.accessedAt)}
                      </span>
                    )}
                    {index < 9 && (
                      <div className="hidden md:flex items-center justify-center min-w-[20px] h-5 text-[10px] text-gray-400 border border-gray-200 dark:border-slate-600 rounded opacity-50 font-mono">
                        {index + 1}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {search && displayItems.length > 0 && (
            <div className="py-2 px-2">
              <div className="px-3 py-1 mb-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                 Resultados
              </div>
              {displayItems.map((item, index) => (
                <div
                  key={item.id}
                  className={`flex items-center justify-between px-3 py-3 mx-1 mb-1 rounded-lg cursor-pointer motion-safe:transition-all motion-safe:duration-200 border ${selectedIndex === index ? 'bg-gold/10 text-gold border-gold/30 shadow-md motion-safe:transform motion-safe:-translate-y-0.5' : 'text-slate-700 dark:text-gray-200 border-transparent hover:bg-slate-50 dark:hover:bg-slate-700/50'}`}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(index)}
                >
                  <div className="flex items-center gap-3">
                    <span className="opacity-80">{item.icon}</span>
                    <div>
                      <span className="font-medium text-sm">{item.label}</span>
                      <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">{item.category}</span>
                    </div>
                  </div>
                  {index < 9 && (
                    <div className="hidden md:flex items-center justify-center min-w-[20px] h-5 text-[10px] text-gray-400 border border-gray-200 dark:border-slate-600 rounded opacity-50 font-mono">
                      {index + 1}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {search && displayItems.length === 0 && (
            <div className="py-12 text-center text-gray-500">
              <Search className="mx-auto mb-3 opacity-20" size={48} />
              <p className="text-lg font-medium text-gray-800 dark:text-gray-200">Nenhum resultado para "{search}"</p>
              <p className="text-sm mt-1">Tente buscar por "imposto", "DRE", "folha", etc.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
