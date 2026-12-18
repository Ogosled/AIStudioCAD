import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  RotateCcw,
  Send,
  Shuffle,
} from 'lucide-react';
import { useCloudSync } from '../../context/CloudSyncContext';
import {
  evaluateProblemAnswer,
  EvaluationResult,
  generateProblemVariant,
  PHYSICS_PROBLEMS,
  PhysicsProblem,
} from '../../physics/curriculum';
import { MathTex } from '../MathTex';

interface ProblemsViewProps {
  initialModuleFilter?: string | null;
}

const BRANCH_FILTERS = [
  'Todos',
  'Repaso',
  'Mecánica',
  'Ondas y Óptica',
  'Termodinámica',
  'Electromagnetismo',
  'Moderna y Lab',
] as const;

export const ProblemsView: React.FC<ProblemsViewProps> = ({ initialModuleFilter }) => {
  const { problemAttempts, recordProblemAttempt } = useCloudSync();

  const initialBranch = useMemo(() => {
    if (!initialModuleFilter) return 'Todos';
    const match = PHYSICS_PROBLEMS.find((p) => p.moduleId === initialModuleFilter);
    return match ? match.branch : 'Todos';
  }, [initialModuleFilter]);

  const [branchFilter, setBranchFilter] = useState<string>(initialBranch);
  const [selectedId, setSelectedId] = useState<string>(() => {
    if (initialModuleFilter) {
      const match = PHYSICS_PROBLEMS.find((p) => p.moduleId === initialModuleFilter);
      if (match) return match.id;
    }
    return PHYSICS_PROBLEMS[0].id;
  });

  useEffect(() => {
    if (!initialModuleFilter) return;
    const match = PHYSICS_PROBLEMS.find((p) => p.moduleId === initialModuleFilter);
    if (match) {
      setBranchFilter(match.branch);
      setSelectedId(match.id);
    }
  }, [initialModuleFilter]);

  const [variantSeeds, setVariantSeeds] = useState<Record<string, number>>({});
  const [numericInput, setNumericInput] = useState('');
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<EvaluationResult | null>(null);
  const [hintLevel, setHintLevel] = useState<number>(0);
  const [showDerivation, setShowDerivation] = useState(false);

  // Spaced review pool: failed attempts or problems that needed >1 attempt
  const reviewProblems = useMemo(() => {
    return PHYSICS_PROBLEMS.filter((p) => {
      const att = problemAttempts[p.id];
      if (!att) return false;
      return !att.solved || att.attempts >= 2;
    });
  }, [problemAttempts]);

  const filteredProblems = useMemo(() => {
    if (branchFilter === 'Todos') return PHYSICS_PROBLEMS;
    if (branchFilter === 'Repaso') return reviewProblems;
    return PHYSICS_PROBLEMS.filter((p) => p.branch === branchFilter);
  }, [branchFilter, reviewProblems]);

  const baseProblem: PhysicsProblem | null =
    filteredProblems.find((p) => p.id === selectedId) ?? filteredProblems[0] ?? null;

  const activeSeed = baseProblem ? (variantSeeds[baseProblem.id] ?? 0) : 0;
  const activeProblem = useMemo(
    () => (baseProblem ? generateProblemVariant(baseProblem, activeSeed) : null),
    [baseProblem, activeSeed]
  );

  const solvedCount = useMemo(
    () => PHYSICS_PROBLEMS.filter((p) => problemAttempts[p.id]?.solved).length,
    [problemAttempts]
  );

  const branchStats = useMemo(() => {
    const branches = BRANCH_FILTERS.filter((b) => b !== 'Todos' && b !== 'Repaso');
    return branches.map((branch) => {
      const list = PHYSICS_PROBLEMS.filter((p) => p.branch === branch);
      const solved = list.filter((p) => problemAttempts[p.id]?.solved).length;
      return { branch, solved, total: list.length };
    });
  }, [problemAttempts]);

  const activeAttempt = baseProblem ? problemAttempts[baseProblem.id] : undefined;

  const handleSelectProblem = (problemId: string) => {
    setSelectedId(problemId);
    setNumericInput('');
    setSelectedChoice(null);
    setFeedback(null);
    setHintLevel(0);
    setShowDerivation(false);
  };

  const handleNewVariant = () => {
    if (!baseProblem) return;
    setVariantSeeds((prev) => ({
      ...prev,
      [baseProblem.id]: (prev[baseProblem.id] ?? 0) + 1,
    }));
    setNumericInput('');
    setSelectedChoice(null);
    setFeedback(null);
    setHintLevel(0);
    setShowDerivation(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProblem || !baseProblem) return;

    const raw =
      activeProblem.kind === 'choice'
        ? selectedChoice !== null
          ? selectedChoice
          : -1
        : numericInput;

    if (activeProblem.kind === 'choice' && selectedChoice === null) {
      setFeedback({
        correct: false,
        normalizedAnswer: '',
        message: 'Selecciona una opción.',
      });
      return;
    }

    if (activeProblem.kind === 'numeric' && numericInput.trim() === '') {
      setFeedback({
        correct: false,
        normalizedAnswer: '',
        message: 'Introduce un valor.',
      });
      return;
    }

    const result = evaluateProblemAnswer(activeProblem, raw);
    setFeedback(result);
    if (result.correct) {
      setShowDerivation(true);
    }
    await recordProblemAttempt(baseProblem.id, result.correct, result.normalizedAnswer);
  };

  const totalHints = activeProblem?.hints.length ?? 0;

  return (
    <section
      aria-label="Problemas"
      className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-24 md:pb-14"
    >
      {/* Depured Header & Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
            Problemas
          </h1>
          <div className="mt-1.5 text-xs font-mono-tabular text-[#6E6E73] dark:text-[#A1A1A6]">
            {solvedCount}/{PHYSICS_PROBLEMS.length} resueltos
          </div>
        </div>

        {/* Interactive Branch & Review Filter */}
        <div
          role="tablist"
          aria-label="Filtrar problemas"
          className="flex items-center gap-0.5 p-1 rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] overflow-x-auto max-w-full shrink-0"
        >
          {BRANCH_FILTERS.map((branch) => {
            const active = branchFilter === branch;
            const isReview = branch === 'Repaso';
            return (
              <button
                key={branch}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setBranchFilter(branch);
                  const nextList =
                    branch === 'Todos'
                      ? PHYSICS_PROBLEMS
                      : branch === 'Repaso'
                        ? reviewProblems
                        : PHYSICS_PROBLEMS.filter((p) => p.branch === branch);
                  if (nextList[0]) handleSelectProblem(nextList[0].id);
                }}
                className={`relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-[var(--accent-fg)]'
                    : 'text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="problemBranchTab"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute inset-0 rounded-lg bg-[var(--accent)]"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1">
                  {isReview && <RotateCcw className="w-3 h-3" />}
                  {branch}
                  {isReview && reviewProblems.length > 0 && (
                    <span className="font-mono-tabular opacity-85">({reviewProblems.length})</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Per-Branch Mastery Summary */}
      <div className="mt-5 grid grid-cols-2 sm:grid-cols-5 gap-3">
        {branchStats.map((st) => {
          const pct = st.total > 0 ? st.solved / st.total : 0;
          return (
            <div
              key={st.branch}
              className="px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-[#141416]/80 border border-[#E5E5EA]/80 dark:border-[#2C2C2E]"
            >
              <div className="flex items-baseline justify-between gap-2 text-[11px]">
                <span className="text-[#6E6E73] dark:text-[#A1A1A6] truncate">{st.branch}</span>
                <span className="font-mono-tabular font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] shrink-0">
                  {st.solved}/{st.total}
                </span>
              </div>
              <div className="mt-2 h-1 w-full rounded-full bg-[#E5E5EA] dark:bg-[#2C2C2E] overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-[var(--accent)] origin-left"
                  initial={false}
                  animate={{ scaleX: pct }}
                  transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Empty Review Queue State */}
      {filteredProblems.length === 0 || !activeProblem || !baseProblem ? (
        <div className="mt-8 p-8 rounded-2xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] text-center space-y-3">
          <p className="text-sm text-[#6E6E73] dark:text-[#A1A1A6]">
            Sin ejercicios pendientes de repaso.
          </p>
          <button
            type="button"
            onClick={() => {
              setBranchFilter('Todos');
              handleSelectProblem(PHYSICS_PROBLEMS[0].id);
            }}
            className="px-4 py-2 rounded-xl text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
          >
            Ver todos
          </button>
        </div>
      ) : (
        <div className="mt-7 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Problem Selector Rail */}
          <div className="lg:col-span-4 space-y-1.5 lg:max-h-[calc(100vh-14rem)] lg:overflow-y-auto lg:pr-1">
            {filteredProblems.map((prob) => {
              const active = prob.id === baseProblem.id;
              const solved = Boolean(problemAttempts[prob.id]?.solved);
              return (
                <button
                  key={prob.id}
                  type="button"
                  onClick={() => handleSelectProblem(prob.id)}
                  className={`w-full text-left px-4 py-3 rounded-2xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#141416] border-[var(--accent)] shadow-xs'
                      : 'bg-transparent border-transparent hover:bg-white/70 dark:hover:bg-[#141416]/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#6E6E73] dark:text-[#A1A1A6]">
                    <span>
                      {prob.branch} · {prob.difficulty}
                    </span>
                    {solved && (
                      <CheckCircle2
                        className="w-3.5 h-3.5 text-[var(--accent)] shrink-0"
                        aria-label="Resuelto"
                      />
                    )}
                  </div>
                  <div className="mt-1 text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {prob.title}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Problem Workbench */}
          <div className="lg:col-span-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${baseProblem.id}-${activeSeed}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-2xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-6 sm:p-8"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
                  <span>
                    {activeProblem.branch} · {activeProblem.difficulty}
                    {activeSeed > 0 ? ` · #${activeSeed + 1}` : ''}
                  </span>
                  <div className="flex items-center gap-3">
                    {activeAttempt && (
                      <span className="font-mono-tabular">
                        {activeAttempt.solved ? 'Resuelto' : `${activeAttempt.attempts} intento(s)`}
                      </span>
                    )}
                    {baseProblem.parameterizable && (
                      <button
                        type="button"
                        onClick={handleNewVariant}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium bg-[#F5F5F7] dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-[#F5F5F7] border border-[#E5E5EA] dark:border-[#2C2C2E] hover:border-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Shuffle className="w-3.5 h-3.5 text-[var(--accent)]" />
                        Nueva variante
                      </button>
                    )}
                  </div>
                </div>

                <h2 className="mt-2.5 text-xl sm:text-2xl font-semibold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
                  {activeProblem.title}
                </h2>
                <p className="mt-3 text-sm sm:text-[15px] text-[#1D1D1F]/85 dark:text-[#F5F5F7]/85 leading-relaxed max-w-[68ch]">
                  {activeProblem.prompt}
                </p>

                {/* Answer Submission Form */}
                <form onSubmit={handleSubmit} className="mt-7 space-y-4">
                  {activeProblem.kind === 'numeric' ? (
                    <div>
                      <label
                        htmlFor="problem-answer-input"
                        className="block text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]"
                      >
                        Respuesta ({activeProblem.unit})
                      </label>
                      <div className="mt-2 flex flex-col sm:flex-row gap-3">
                        <div className="relative flex-1">
                          <input
                            id="problem-answer-input"
                            type="text"
                            value={numericInput}
                            onChange={(e) => setNumericInput(e.target.value)}
                            placeholder={
                              activeProblem.unit === 'm'
                                ? 'Ej. 40.77 o 4077 cm'
                                : `Ej. 0.00 ${activeProblem.unit ?? ''}`.trim()
                            }
                            className="w-full px-4 py-2.5 pr-16 rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] text-sm font-mono-tabular text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[var(--accent)]"
                          />
                          {activeProblem.unit && (
                            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-mono-tabular text-[#6E6E73] dark:text-[#A1A1A6]">
                              {activeProblem.unit}
                            </span>
                          )}
                        </div>
                        <button
                          type="submit"
                          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Send className="w-4 h-4" />
                          Comprobar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <fieldset className="space-y-2.5">
                      <legend className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6] mb-2">
                        Selecciona una opción
                      </legend>
                      {activeProblem.choices?.map((choice, idx) => {
                        const selected = selectedChoice === idx;
                        return (
                          <button
                            key={choice}
                            type="button"
                            onClick={() => setSelectedChoice(idx)}
                            className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                                : 'bg-[#F5F5F7] dark:bg-[#1C1C1E] border-[#E5E5EA] dark:border-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] hover:border-[var(--accent)]'
                            }`}
                          >
                            <span className="font-mono-tabular mr-2.5 opacity-60">
                              {String.fromCharCode(65 + idx)}.
                            </span>
                            {choice}
                          </button>
                        );
                      })}
                      <div className="pt-2">
                        <button
                          type="submit"
                          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Send className="w-4 h-4" />
                          Comprobar
                        </button>
                      </div>
                    </fieldset>
                  )}
                </form>

                {/* Instant Feedback */}
                {feedback && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    role="status"
                    className={`mt-5 px-4 py-3 rounded-xl text-xs font-medium border ${
                      feedback.correct
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    {feedback.message}
                  </motion.div>
                )}

                {/* Progressive Disclosure: 3-Step Hints & Analytical Derivation */}
                <div className="mt-7 pt-5 border-t border-[#E5E5EA] dark:border-[#2C2C2E] flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() =>
                      setHintLevel((lvl) => (lvl < totalHints ? lvl + 1 : 0))
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition-colors cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    {hintLevel === 0
                      ? `Pista (1/${totalHints})`
                      : hintLevel < totalHints
                        ? `Siguiente pista (${hintLevel + 1}/${totalHints})`
                        : 'Ocultar pistas'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDerivation((v) => !v)}
                    aria-expanded={showDerivation}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:opacity-80 transition-opacity cursor-pointer"
                  >
                    {showDerivation ? (
                      <>
                        <ChevronUp className="w-3.5 h-3.5" />
                        Ocultar desarrollo
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3.5 h-3.5" />
                        Desarrollo
                      </>
                    )}
                  </button>
                </div>

                {/* 3 Progressive Hints Stack */}
                {hintLevel > 0 && (
                  <div className="mt-4 space-y-2">
                    {activeProblem.hints.slice(0, hintLevel).map((h, idx) => (
                      <motion.div
                        key={`${idx}-${h}`}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="px-4 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1E] text-xs text-[#1D1D1F] dark:text-[#F5F5F7]/90 leading-relaxed flex gap-2.5"
                      >
                        <span className="font-mono-tabular text-[var(--accent)] shrink-0">
                          {idx + 1}/{totalHints}
                        </span>
                        <span>{h}</span>
                      </motion.div>
                    ))}
                  </div>
                )}

                {showDerivation && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-4 px-4 py-4 rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1E] space-y-2.5 overflow-x-auto"
                  >
                    {activeProblem.derivationLatex.map((step, idx) => (
                      <div
                        key={`${idx}-${step}`}
                        className="flex items-center gap-2.5 text-sm text-[#1D1D1F] dark:text-[#F5F5F7]"
                      >
                        <span className="font-mono-tabular text-xs text-[var(--accent)] shrink-0">
                          {idx + 1}.
                        </span>
                        <MathTex tex={step} display />
                      </div>
                    ))}
                  </motion.div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      )}
    </section>
  );
};
