import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Compass,
  FlaskConical,
  Search,
  X,
} from 'lucide-react';
import { useCloudSync } from '../../context/CloudSyncContext';
import {
  PHYSICS_PROBLEMS,
  SimulatorId,
  THEORY_MODULES,
  THEORY_PARTS,
  TheoryModule,
  TheoryPart,
  TheoryPartId,
} from '../../physics/curriculum';
import { getRichChapterContent } from '../../physics/chapterContent';
import { MathTex } from '../MathTex';
import { ChapterArticleView } from './ChapterArticleView';

interface TheoryViewProps {
  initialPartId?: TheoryPartId | null;
  initialChapterId?: string | null;
  onOpenSimulator: (sim: SimulatorId) => void;
  onOpenLab: () => void;
  onOpenProblems: (moduleId: string) => void;
}

export const TheoryView: React.FC<TheoryViewProps> = ({
  initialPartId,
  initialChapterId,
  onOpenSimulator,
  onOpenLab,
  onOpenProblems,
}) => {
  const { completedTopics, toggleTopicMastery } = useCloudSync();

  const [partFilter, setPartFilter] = useState<'all' | TheoryPartId>(initialPartId ?? 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'full' | 'summary'>('full');
  const [selectedId, setSelectedId] = useState<string>(() => {
    if (initialChapterId && THEORY_MODULES.some((m) => m.id === initialChapterId)) {
      return initialChapterId;
    }
    if (initialPartId) {
      const firstInPart = THEORY_MODULES.find((m) => m.partId === initialPartId);
      if (firstInPart) return firstInPart.id;
    }
    return THEORY_MODULES[0].id;
  });

  useEffect(() => {
    if (initialChapterId && THEORY_MODULES.some((m) => m.id === initialChapterId)) {
      setSelectedId(initialChapterId);
      setPartFilter('all');
    } else if (initialPartId) {
      setPartFilter(initialPartId);
      const firstInPart = THEORY_MODULES.find((m) => m.partId === initialPartId);
      if (firstInPart) setSelectedId(firstInPart.id);
    }
  }, [initialPartId, initialChapterId]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredModules = useMemo(() => {
    return THEORY_MODULES.filter((mod) => {
      if (partFilter !== 'all' && mod.partId !== partFilter) return false;
      if (!normalizedQuery) return true;
      return (
        mod.title.toLowerCase().includes(normalizedQuery) ||
        mod.summary.toLowerCase().includes(normalizedQuery) ||
        mod.index.toLowerCase().includes(normalizedQuery) ||
        mod.subtopics.some((s) => s.toLowerCase().includes(normalizedQuery)) ||
        mod.formulas.some((f) => f.label.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [partFilter, normalizedQuery]);

  const groupedParts = useMemo(() => {
    return THEORY_PARTS.map((part) => ({
      part,
      chapters: filteredModules.filter((m) => m.partId === part.id),
    })).filter((g) => g.chapters.length > 0);
  }, [filteredModules]);

  const activeModule: TheoryModule =
    THEORY_MODULES.find((m) => m.id === selectedId) ?? filteredModules[0] ?? THEORY_MODULES[0];

  const activePart: TheoryPart =
    THEORY_PARTS.find((p) => p.id === activeModule.partId) ?? THEORY_PARTS[0];

  const activeGlobalIndex = THEORY_MODULES.findIndex((m) => m.id === activeModule.id);
  const prevChapter = activeGlobalIndex > 0 ? THEORY_MODULES[activeGlobalIndex - 1] : null;
  const nextChapter =
    activeGlobalIndex >= 0 && activeGlobalIndex < THEORY_MODULES.length - 1
      ? THEORY_MODULES[activeGlobalIndex + 1]
      : null;

  const prerequisiteChapters = useMemo(
    () =>
      activeModule.prerequisites
        .map((id) => THEORY_MODULES.find((m) => m.id === id))
        .filter((m): m is TheoryModule => Boolean(m)),
    [activeModule]
  );

  const isCompleted = completedTopics.includes(activeModule.id);
  const hasLinkedProblems = PHYSICS_PROBLEMS.some((p) => p.moduleId === activeModule.id);
  const richContent = useMemo(
    () => getRichChapterContent(activeModule.id),
    [activeModule.id]
  );

  const handleSelectPartFilter = (next: 'all' | TheoryPartId) => {
    setPartFilter(next);
    if (next !== 'all') {
      const first = THEORY_MODULES.find((m) => m.partId === next);
      if (first) setSelectedId(first.id);
    }
  };

  const handleJumpChapter = (mod: TheoryModule) => {
    setSelectedId(mod.id);
    if (partFilter !== 'all' && mod.partId !== partFilter) {
      setPartFilter('all');
    }
  };

  return (
    <section
      aria-label="Índice de teoría"
      className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-24 md:pb-14"
    >
      {/* Depured Minimal Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
            Índice
          </h1>
          <div className="mt-1.5 flex items-center gap-2 text-xs text-[#6E6E73] dark:text-[#A1A1A6] font-mono-tabular">
            <span>{THEORY_MODULES.length} capítulos</span>
            <span aria-hidden="true">·</span>
            <span>
              {completedTopics.length}/{THEORY_MODULES.length} dominados
            </span>
          </div>
        </div>

        {/* Minimal inline progress bar */}
        <div className="w-full md:w-56">
          <div className="h-1.5 w-full rounded-full bg-[#E5E5EA] dark:bg-[#2C2C2E] overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-[var(--accent)] origin-left"
              initial={false}
              animate={{
                scaleX: Math.min(1, completedTopics.length / THEORY_MODULES.length),
              }}
              transition={{ type: 'spring', stiffness: 260, damping: 28 }}
            />
          </div>
        </div>
      </div>

      {/* Part Filter Bar + Quick Topic Search */}
      <div className="mt-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filtrar por parte"
          className="flex items-center gap-0.5 p-1 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] overflow-x-auto max-w-full"
        >
          {(
            [
              { id: 'all' as const, label: 'Todas' },
              ...THEORY_PARTS.map((p) => ({ id: p.id, label: p.shortLabel })),
            ] as const
          ).map((tab) => {
            const active = partFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectPartFilter(tab.id)}
                className={`relative px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-[var(--accent-fg)]'
                    : 'text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="theoryPartTab"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute inset-0 rounded-lg bg-[var(--accent)]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Clean chapter search input */}
        <div className="relative w-full lg:w-64 shrink-0">
          <Search
            className="w-3.5 h-3.5 text-[#6E6E73] dark:text-[#A1A1A6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar tema..."
            aria-label="Buscar tema"
            className="w-full pl-8 pr-8 py-2 rounded-xl text-xs bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#6E6E73] dark:placeholder:text-[#A1A1A6] focus:outline-none focus:border-[var(--accent)]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6E6E73] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Two-column editorial layout */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Grouped Syllabus Index Rail */}
        <nav
          aria-label="Capítulos"
          className="lg:col-span-4 lg:sticky lg:top-20 space-y-5 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:pr-1"
        >
          {groupedParts.length === 0 ? (
            <div className="p-5 rounded-2xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
              Sin resultados para “{searchQuery}”.
            </div>
          ) : (
            groupedParts.map(({ part, chapters }) => {
              const partDone = chapters.filter((c) => completedTopics.includes(c.id)).length;
              return (
                <div key={part.id} className="space-y-1.5">
                  <div className="px-2 flex items-center justify-between gap-2 text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                    <span>
                      {part.roman} · {part.title}
                    </span>
                    <span className="font-mono-tabular shrink-0">
                      {partDone}/{chapters.length}
                    </span>
                  </div>

                  <div className="space-y-1">
                    {chapters.map((mod) => {
                      const active = mod.id === activeModule.id;
                      const done = completedTopics.includes(mod.id);
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() => setSelectedId(mod.id)}
                          className={`w-full text-left px-3.5 py-3 rounded-xl border transition-colors cursor-pointer ${
                            active
                              ? 'bg-white dark:bg-[#141416] border-[var(--accent)] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-xs'
                              : 'bg-transparent border-transparent hover:bg-white/70 dark:hover:bg-[#141416]/70 text-[#6E6E73] dark:text-[#A1A1A6]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-mono-tabular">{mod.index}</span>
                            {done ? (
                              <CheckCircle2
                                className="w-3.5 h-3.5 text-[var(--accent)] shrink-0"
                                aria-label="Dominado"
                              />
                            ) : (
                              <Circle
                                className="w-3.5 h-3.5 opacity-25 shrink-0"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <div
                            className={`mt-1 text-[13px] font-semibold leading-snug ${
                              active
                                ? 'text-[#1D1D1F] dark:text-[#F5F5F7]'
                                : 'text-[#1D1D1F]/80 dark:text-[#F5F5F7]/80'
                            }`}
                          >
                            {mod.title}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </nav>

        {/* Active chapter content surface */}
        <div className="lg:col-span-8">
          <AnimatePresence mode="wait">
            <motion.article
              key={activeModule.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-2xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-6 sm:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-[#6E6E73] dark:text-[#A1A1A6] font-mono-tabular">
                  {activePart.roman} · {activePart.title} · {activeModule.index}
                </div>
                <div className="flex items-center gap-2">
                  {richContent && (
                    <div
                      role="tablist"
                      aria-label="Modo de lectura"
                      className="inline-flex items-center p-0.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E]"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={viewMode === 'full'}
                        onClick={() => setViewMode('full')}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          viewMode === 'full'
                            ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-xs'
                            : 'text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                        }`}
                      >
                        Lectura
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={viewMode === 'summary'}
                        onClick={() => setViewMode('summary')}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          viewMode === 'summary'
                            ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-xs'
                            : 'text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                        }`}
                      >
                        Ficha rápida
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => void toggleTopicMastery(activeModule.id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isCompleted
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
                        : 'bg-[#F5F5F7] dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-[#F5F5F7] border border-[#E5E5EA] dark:border-[#2C2C2E] hover:border-[var(--accent)]'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isCompleted ? 'Dominado' : 'Marcar dominado'}
                  </button>
                </div>
              </div>

              <h2 className="mt-3 text-xl sm:text-2xl font-semibold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] text-balance">
                {activeModule.title}
              </h2>
              {(!richContent || viewMode === 'summary') && (
                <p className="mt-2.5 text-sm sm:text-[15px] text-[#6E6E73] dark:text-[#A1A1A6] leading-relaxed max-w-[68ch]">
                  {activeModule.summary}
                </p>
              )}

              {/* Clickable Prerequisites (Study Path) */}
              {prerequisiteChapters.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
                  <span className="font-medium">Base previa:</span>
                  {prerequisiteChapters.map((pre, idx) => {
                    const preDone = completedTopics.includes(pre.id);
                    return (
                      <React.Fragment key={pre.id}>
                        <button
                          type="button"
                          onClick={() => handleJumpChapter(pre)}
                          className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline cursor-pointer"
                        >
                          {preDone && <CheckCircle2 className="w-3 h-3" />}
                          <span>
                            {pre.index} · {pre.title}
                          </span>
                        </button>
                        {idx < prerequisiteChapters.length - 1 && (
                          <span aria-hidden="true" className="opacity-40">
                            ·
                          </span>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              )}

              {richContent && viewMode === 'full' ? (
                <ChapterArticleView content={richContent} />
              ) : (
                <>
                  {/* Clean unboxed subtopics list */}
                  <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
                    {activeModule.subtopics.map((sub, i) => (
                      <React.Fragment key={sub}>
                        <span className="font-mono-tabular">{sub}</span>
                        {i < activeModule.subtopics.length - 1 && (
                          <span aria-hidden="true" className="opacity-40">
                            ·
                          </span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>

                  {/* Equations Grid */}
                  <div className="mt-8">
                    <h3 className="text-xs font-semibold text-[#6E6E73] dark:text-[#A1A1A6] tracking-wide">
                      Ecuaciones
                    </h3>
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {activeModule.formulas.map((f) => (
                        <div
                          key={f.label}
                          className="px-4 py-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA]/70 dark:border-[#2C2C2E]"
                        >
                          <div className="flex items-center justify-between text-[11px] text-[#6E6E73] dark:text-[#A1A1A6]">
                            <span>{f.label}</span>
                            <span className="font-mono-tabular">{f.units}</span>
                          </div>
                          <div className="mt-2 text-[#1D1D1F] dark:text-[#F5F5F7] overflow-x-auto py-0.5">
                            <MathTex tex={f.latex} display />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Core Physical Principles */}
                  <div className="mt-8 pt-6 border-t border-[#E5E5EA] dark:border-[#2C2C2E]">
                    <h3 className="text-xs font-semibold text-[#6E6E73] dark:text-[#A1A1A6] tracking-wide">
                      Principios
                    </h3>
                    <ul className="mt-3 space-y-2.5">
                      {activeModule.principles.map((p, i) => (
                        <li
                          key={p}
                          className="flex items-baseline gap-3 text-sm text-[#1D1D1F] dark:text-[#F5F5F7]/90 leading-relaxed"
                        >
                          <span className="font-mono-tabular text-xs text-[var(--accent)] shrink-0">
                            0{i + 1}.
                          </span>
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Variable Legend */}
                  <div className="mt-8 pt-6 border-t border-[#E5E5EA] dark:border-[#2C2C2E]">
                    <h3 className="text-xs font-semibold text-[#6E6E73] dark:text-[#A1A1A6] tracking-wide">
                      Notación
                    </h3>
                    <dl className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {activeModule.variables.map((v) => (
                        <div key={v.symbolLatex} className="text-xs">
                          <dt className="text-sm text-[#1D1D1F] dark:text-[#F5F5F7]">
                            <MathTex tex={v.symbolLatex} />
                          </dt>
                          <dd className="mt-1 text-[#6E6E73] dark:text-[#A1A1A6] leading-snug">
                            {v.meaning}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </>
              )}

              {/* Direct Actions to Simulator / Lab / Problems */}
              <div className="mt-8 pt-6 border-t border-[#E5E5EA] dark:border-[#2C2C2E] flex flex-wrap items-center gap-3">
                {activeModule.linkedSimulator && (
                  <button
                    type="button"
                    onClick={() => onOpenSimulator(activeModule.linkedSimulator!)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    Simulador
                  </button>
                )}
                {activeModule.linkedLab && (
                  <button
                    type="button"
                    onClick={onOpenLab}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FlaskConical className="w-3.5 h-3.5" />
                    Laboratorio
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenProblems(activeModule.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-[#F5F5F7] dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-[#F5F5F7] border border-[#E5E5EA] dark:border-[#2C2C2E] hover:border-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {hasLinkedProblems ? 'Problemas del capítulo' : 'Problemas'}
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Sequential Chapter Navigation */}
              <div className="mt-6 pt-5 border-t border-[#E5E5EA] dark:border-[#2C2C2E] flex items-center justify-between gap-4 text-xs">
                {prevChapter ? (
                  <button
                    type="button"
                    onClick={() => handleJumpChapter(prevChapter)}
                    className="inline-flex items-center gap-1.5 text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[var(--accent)] transition-colors min-w-0 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {prevChapter.index}: {prevChapter.title}
                    </span>
                  </button>
                ) : (
                  <span />
                )}

                {nextChapter ? (
                  <button
                    type="button"
                    onClick={() => handleJumpChapter(nextChapter)}
                    className="inline-flex items-center gap-1.5 text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[var(--accent)] transition-colors min-w-0 text-right cursor-pointer"
                  >
                    <span className="truncate">
                      {nextChapter.index}: {nextChapter.title}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                ) : (
                  <span />
                )}
              </div>
            </motion.article>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};
