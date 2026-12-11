import React from 'react';

export interface CadeSheetFrameProps {
  projectName: string;
  nodeCount: number;
  wireCount: number;
  simRunning: boolean;
  paperWhite: boolean;
  sheetLabel?: string;
}

export const CadeSheetFrame: React.FC<CadeSheetFrameProps> = ({
  projectName,
  nodeCount,
  wireCount,
  simRunning,
  paperWhite,
  sheetLabel = '1/1',
}) => {
  const borderCol = paperWhite ? 'border-slate-500' : 'border-slate-600';
  const textCol = paperWhite ? 'text-slate-700' : 'text-slate-300';
  const bgCell = paperWhite ? 'bg-white/95' : 'bg-slate-950/95';

  return (
    <>
      {/* Perímetro Normativo Verde Doble CADe_SIMU (Columnas A..H arriba y Filas 1..8 a los lados) — oculto en móvil para despejar área táctil */}
      <div className={`hidden md:flex absolute inset-1.5 border ${borderCol} pointer-events-none z-10 flex-col justify-between`}>
        {/* Margen Superior de Columnas (A..H) */}
        <div className={`grid grid-cols-8 text-center text-[9px] font-mono font-bold border-b ${borderCol} ${textCol} ${bgCell}`}>
          {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((col) => (
            <div key={col} className={`py-0.5 border-r last:border-r-0 ${borderCol}`}>{col}</div>
          ))}
        </div>

        {/* Márgenes Laterales de Filas (1..7) */}
        <div className="flex-1 flex justify-between">
          <div className={`w-4 flex flex-col justify-around text-center text-[9px] font-mono font-bold border-r ${borderCol} ${textCol} ${bgCell}`}>
            {[1, 2, 3, 4, 5, 6, 7].map((r) => <div key={r}>{r}</div>)}
          </div>
          <div className={`w-4 flex flex-col justify-around text-center text-[9px] font-mono font-bold border-l ${borderCol} ${textCol} ${bgCell}`}>
            {[1, 2, 3, 4, 5, 6, 7].map((r) => <div key={r}>{r}</div>)}
          </div>
        </div>

        {/* Cajetín / Rótulo Inferior Clásico CADe_SIMU (UNE-EN 60617) */}
        <div className={`mx-4 mb-0.5 border-t ${borderCol} ${bgCell} ${textCol} font-mono text-[9px] grid grid-cols-12`}>
          <div className={`col-span-4 border-r ${borderCol} grid grid-rows-3`}>
            <div className={`grid grid-cols-[1.2fr_0.8fr_1fr] gap-1 items-center border-b ${borderCol} px-1.5 py-0.5`}>
              <span></span><span className="font-bold truncate">Fecha</span><span className="font-bold truncate">Nombre</span>
            </div>
            <div className={`grid grid-cols-[1.2fr_0.8fr_1fr] gap-1 items-center border-b ${borderCol} px-1.5 py-0.5`}>
              <span className="font-bold truncate">Dibujado</span><span className="truncate">24/10</span><span className="truncate">Artemis Studio</span>
            </div>
            <div className="grid grid-cols-[1.2fr_0.8fr_1fr] gap-1 items-center px-1.5 py-0.5">
              <span className="font-bold truncate">Comprob.</span><span className="truncate">IEC</span><span className="truncate">OK</span>
            </div>
          </div>

          <div className={`col-span-3 border-r ${borderCol} p-1 flex flex-col justify-between`}>
            <div className="text-[8px] opacity-75">Entidad / Norma:</div>
            <div className="font-bold text-[10px]">IEC 60617</div>
            <div className="text-[8px]">Nodos: {nodeCount} | Conductores: {wireCount}</div>
          </div>

          <div className={`col-span-3 border-r ${borderCol} p-1 flex flex-col justify-between`}>
            <div className="text-[8px] opacity-75">Título del Esquema Eléctrico:</div>
            <div className="font-bold text-[11px] truncate">{projectName}</div>
            <div className="text-[8px]">Esquema de Fuerza (Izq.) y Mando (Der.)</div>
          </div>

          <div className="col-span-2 p-1 flex flex-col justify-between">
            <div className="flex justify-between"><span>Escala: 1:1</span><span className="font-bold">Hoja: {sheetLabel}</span></div>
            <div className="font-bold">Archivo: .cad.json</div>
            <div className={`px-1 rounded text-center font-bold ${simRunning ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-700'}`}>
              {simRunning ? 'MODO: SIMULACIÓN' : 'MODO: EDICIÓN'}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
