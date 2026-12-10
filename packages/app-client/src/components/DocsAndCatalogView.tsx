import React from 'react';
import { Cable, Database } from 'lucide-react';
import { useCadStore } from '../store/useCadStore';
import { TerminalsAndBomView } from './TerminalsAndBomView';
import { SymbolManagerView } from './SymbolManagerView';

export const DocsAndCatalogView: React.FC = () => {
  const { docsSubTab, setDocsSubTab, theme } = useCadStore();
  const isDark = theme === 'dark';

  return (
    <div className={`flex flex-col flex-1 h-full min-h-0 overflow-hidden ${isDark ? 'bg-[#000000] text-[#F5F5F7]' : 'bg-[#FFFFFF] text-[#1D1D1F]'}`}>
      <div className={`flex items-center justify-center sm:justify-start px-4 py-2.5 border-b shrink-0 ${isDark ? 'bg-[#141416]/80 border-white/[0.08]' : 'bg-[#F5F5F7]/80 border-black/[0.06]'}`}>
        <div
          className={`inline-flex items-center p-0.5 rounded-full border ${
            isDark ? 'bg-white/[0.07] border-white/[0.06]' : 'bg-black/[0.05] border-transparent'
          }`}
        >
          <button
            onClick={() => setDocsSubTab('terminals_bom')}
            className={`px-3.5 py-1.5 rounded-full text-[12px] font-medium flex items-center gap-1.5 transition-all touch-manipulation ${
              docsSubTab === 'terminals_bom'
                ? isDark
                  ? 'bg-[#2C2C2E] text-white shadow-sm'
                  : 'bg-white text-[#1D1D1F] shadow-sm'
                : isDark
                  ? 'text-[#A1A1A6] hover:text-white'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F]'
            }`}
          >
            <Cable className="w-3.5 h-3.5" /> Borneras, Cables y BOM
          </button>
          <button
            onClick={() => setDocsSubTab('symbols')}
            className={`px-3.5 py-1.5 rounded-full text-[12px] font-medium flex items-center gap-1.5 transition-all touch-manipulation ${
              docsSubTab === 'symbols'
                ? isDark
                  ? 'bg-[#2C2C2E] text-white shadow-sm'
                  : 'bg-white text-[#1D1D1F] shadow-sm'
                : isDark
                  ? 'text-[#A1A1A6] hover:text-white'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F]'
            }`}
          >
            <Database className="w-3.5 h-3.5" /> Catálogo y Editor IEC
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
        {docsSubTab === 'terminals_bom' ? <TerminalsAndBomView /> : <SymbolManagerView />}
      </div>
    </div>
  );
};
