import React from 'react';
import { Cable, Database } from 'lucide-react';
import { useCadStore } from '../store/useCadStore';
import { TerminalsAndBomView } from './TerminalsAndBomView';
import { SymbolManagerView } from './SymbolManagerView';

export const DocsAndCatalogView: React.FC = () => {
  const { docsSubTab, setDocsSubTab, theme } = useCadStore();
  const isDark = theme === 'dark';

  return (
    <div className={`flex flex-col flex-1 h-full min-h-0 overflow-hidden ${isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <div className={`flex items-center gap-2 px-3 py-2 border-b shrink-0 ${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200'}`}>
        <button
          onClick={() => setDocsSubTab('terminals_bom')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition touch-manipulation ${
            docsSubTab === 'terminals_bom'
              ? 'bg-sky-600 text-white shadow-sm'
              : isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Cable className="w-3.5 h-3.5" /> Borneras, Cables y BOM
        </button>
        <button
          onClick={() => setDocsSubTab('symbols')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition touch-manipulation ${
            docsSubTab === 'symbols'
              ? 'bg-sky-600 text-white shadow-sm'
              : isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Database className="w-3.5 h-3.5" /> Catálogo y Editor IEC
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
        {docsSubTab === 'terminals_bom' ? <TerminalsAndBomView /> : <SymbolManagerView />}
      </div>
    </div>
  );
};
