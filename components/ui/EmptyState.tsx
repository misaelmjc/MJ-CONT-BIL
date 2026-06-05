import React from 'react';
import { Search, FolderOpen, AlertTriangle } from 'lucide-react';

interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: 'search' | 'folder' | 'alert';
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title = "Nenhum registro encontrado",
  description = "Não há dados para exibir neste período.",
  icon = "folder",
  actionLabel,
  onAction,
}) => {
  const renderIcon = () => {
    switch (icon) {
      case 'search': return <Search size={48} className="mx-auto mb-4 text-gray-300 dark:text-gray-600" />;
      case 'alert': return <AlertTriangle size={48} className="mx-auto mb-4 text-gray-300 dark:text-gray-600" />;
      case 'folder':
      default: return <FolderOpen size={48} className="mx-auto mb-4 text-gray-300 dark:text-gray-600" strokeWidth={1} />;
    }
  };

  return (
    <div className="w-full flex justify-center items-center py-12 px-4">
      <div className="text-center max-w-sm">
        {renderIcon()}
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-1">{title}</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">{description}</p>
        
        {actionLabel && onAction && (
          <button
            onClick={onAction}
            className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-gold hover:bg-yellow-600 focus:outline-none transition-colors"
          >
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
};
