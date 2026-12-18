import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  HelpCircle,
  History,
  XCircle,
} from 'lucide-react';
import type {
  ChapterConceptCheck,
  ChapterFigure,
  ChapterWorkedExample,
  InteractiveWidgetId,
  RichChapterContent,
} from '../../physics/chapterContent';
import { MathTex } from '../MathTex';
import { resolveAssetUrl } from '../../utils/assetUrl';
import {
  DimensionalCheckerLab,
  UncertaintyBudgetLab,
  VectorBenchLab,
} from './Chapter1Widgets';
import {
  KinematicsCalculusLab,
  ProjectileDragCompareLab,
  TerminalVelocityLab,
} from './Chapter2Widgets';
import {
  AtwoodMachineLab,
  BankedCurveLab,
  InclinedPlaneFbdLab,
} from './Chapter3Widgets';
import {
  CarnotEntropyLab,
  Collision1DLab,
  DopplerAcousticLab,
  EnergyRollerLab,
  KeplerOrbitLab,
  PvProcessLab,
  ShmPhaseLab,
  StandingWaveLab,
} from './CourseWidgetsA';
import {
  FaradayInductionLab,
  GaussSphereLab,
  LorentzCyclotronLab,
  RelativityPhotoLab,
  ResidualsFitLab,
  SnellRefractionLab,
  YoungDiffractionLab,
} from './CourseWidgetsB';
import { ChapterSchematicDiagram } from './ChapterDiagrams';

const renderInlineEmphasis = (segment: string, keyPrefix: number) => {
  if (!segment.includes('*')) return <React.Fragment key={keyPrefix}>{segment}</React.Fragment>;
  const sub = segment.split(/(\*[^*]+\*)/g);
  return (
    <React.Fragment key={keyPrefix}>
      {sub.map((s, j) =>
        s.length > 2 && s.startsWith('*') && s.endsWith('*') ? (
          <em key={j} className="italic">
            {s.slice(1, -1)}
          </em>
        ) : (
          <React.Fragment key={j}>{s}</React.Fragment>
        )
      )}
    </React.Fragment>
  );
};

const RichMathText: React.FC<{ text: string }> = ({ text }) => {
  if (!text.includes('$') && !text.includes('*')) return <>{text}</>;
  const parts = text.split(/(\$[^$]+\$)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.length > 2 && part.startsWith('$') && part.endsWith('$')) {
          return <MathTex key={idx} tex={part.slice(1, -1)} />;
        }
        return renderInlineEmphasis(part, idx);
      })}
    </>
  );
};

interface ChapterArticleViewProps {
  content: RichChapterContent;
}

const FigureCard: React.FC<{ figure: ChapterFigure }> = ({ figure }) => {
  const [failed, setFailed] = useState(false);

  return (
    <figure className="my-6">
      <div className="overflow-hidden rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] aspect-video">
        {figure.diagram ? (
          <ChapterSchematicDiagram id={figure.diagram} alt={figure.alt} />
        ) : failed || !figure.src ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
            <BookOpen className="w-6 h-6 mb-2 text-[var(--accent)]" />
            <span>{figure.number}</span>
          </div>
        ) : (
          <img
            src={resolveAssetUrl(figure.src)}
            alt={figure.alt}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-full object-cover"
          />
        )}
      </div>
      <figcaption className="mt-2.5 text-xs text-[#6E6E73] dark:text-[#A1A1A6] leading-relaxed">
        <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">{figure.number}.</span>{' '}
        <RichMathText text={figure.caption} />
      </figcaption>
    </figure>
  );
};

const WorkedExampleCard: React.FC<{ example: ChapterWorkedExample }> = ({ example }) => {
  const [revealedCount, setRevealedCount] = useState(0);
  const total = example.steps.length;
  const allShown = revealedCount >= total;

  return (
    <div className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="text-xs font-mono-tabular text-[var(--accent)] font-medium">
          {example.number}
        </div>
        <div className="text-xs text-[#6E6E73] dark:text-[#A1A1A6] font-mono-tabular">
          {revealedCount}/{total} pasos
        </div>
      </div>

      <h4 className="mt-1 text-sm sm:text-[15px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
        <RichMathText text={example.title} />
      </h4>
      <p className="mt-2 text-sm text-[#1D1D1F]/85 dark:text-[#F5F5F7]/85 leading-relaxed">
        <RichMathText text={example.statement} />
      </p>

      {/* Progressive step list */}
      {revealedCount > 0 && (
        <ol className="mt-4 space-y-3 pt-4 border-t border-[#E5E5EA] dark:border-[#2C2C2E]">
          {example.steps.slice(0, revealedCount).map((step, i) => (
            <li
              key={step.title}
              className="rounded-xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-4"
            >
              <div className="flex items-baseline gap-2.5 text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                <span className="font-mono-tabular text-[var(--accent)]">0{i + 1}.</span>
                <span>
                  <RichMathText text={step.title} />
                </span>
              </div>
              <p className="mt-1.5 text-xs sm:text-[13px] text-[#6E6E73] dark:text-[#A1A1A6] leading-relaxed">
                <RichMathText text={step.explanation} />
              </p>
              {step.latex && (
                <div className="mt-2.5 overflow-x-auto text-[#1D1D1F] dark:text-[#F5F5F7]">
                  <MathTex tex={step.latex} display />
                </div>
              )}
            </li>
          ))}
        </ol>
      )}

      {allShown && (
        <div className="mt-3 rounded-xl bg-white dark:bg-[#141416] border border-[var(--accent)]/40 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--accent)]">Resultado final</span>
          <div className="text-sm text-[#1D1D1F] dark:text-[#F5F5F7] overflow-x-auto">
            <MathTex tex={example.finalAnswerLatex} />
          </div>
        </div>
      )}

      {/* Step controls */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {!allShown && (
          <button
            type="button"
            onClick={() => setRevealedCount((c) => Math.min(total, c + 1))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ChevronDown className="w-3.5 h-3.5" />
            {revealedCount === 0 ? 'Ver paso 1' : `Siguiente paso (${revealedCount + 1}/${total})`}
          </button>
        )}

        {!allShown && (
          <button
            type="button"
            onClick={() => setRevealedCount(total)}
            className="px-3 py-2 rounded-xl text-xs font-medium bg-white dark:bg-[#141416] text-[#1D1D1F] dark:text-[#F5F5F7] border border-[#E5E5EA] dark:border-[#2C2C2E] hover:border-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Mostrar solución completa
          </button>
        )}

        {revealedCount > 0 && (
          <button
            type="button"
            onClick={() => setRevealedCount(0)}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ChevronUp className="w-3.5 h-3.5" />
            Ocultar
          </button>
        )}
      </div>
    </div>
  );
};

const ConceptCheckCard: React.FC<{ check: ChapterConceptCheck }> = ({ check }) => {
  const [selected, setSelected] = useState<number | null>(null);
  const isCorrect = selected === check.correctIndex;

  return (
    <div className="my-6 rounded-2xl bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5">
      <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent)]">
        <HelpCircle className="w-3.5 h-3.5 shrink-0" />
        <span>Comprobación rápida</span>
      </div>
      <p className="mt-2 text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] leading-relaxed">
        <RichMathText text={check.question} />
      </p>

      <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
        {check.options.map((opt, idx) => {
          const picked = selected === idx;
          const rightOption = idx === check.correctIndex;
          let stateClass =
            'bg-[#F5F5F7] dark:bg-[#1C1C1E] border-transparent text-[#1D1D1F] dark:text-[#F5F5F7] hover:border-[var(--accent)]';

          if (selected !== null) {
            if (picked && rightOption) {
              stateClass =
                'bg-emerald-500/10 border-emerald-500/50 text-emerald-800 dark:text-emerald-300';
            } else if (picked && !rightOption) {
              stateClass = 'bg-red-500/10 border-red-500/50 text-red-800 dark:text-red-300';
            } else if (rightOption) {
              stateClass =
                'bg-emerald-500/5 border-emerald-500/30 text-[#1D1D1F] dark:text-[#F5F5F7]';
            } else {
              stateClass =
                'bg-[#F5F5F7]/60 dark:bg-[#1C1C1E]/60 border-transparent text-[#6E6E73] dark:text-[#A1A1A6]';
            }
          }

          return (
            <button
              key={opt}
              type="button"
              onClick={() => setSelected(idx)}
              className={`text-left px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-colors flex items-center justify-between gap-2 cursor-pointer ${stateClass}`}
            >
              <span>
                <RichMathText text={opt} />
              </span>
              {selected !== null && picked && rightOption && (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              )}
              {selected !== null && picked && !rightOption && (
                <XCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
              )}
            </button>
          );
        })}
      </div>

      {selected !== null && (
        <div
          className={`mt-3.5 px-3.5 py-2.5 rounded-xl text-xs leading-relaxed ${
            isCorrect
              ? 'bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
              : 'bg-amber-500/10 text-amber-900 dark:text-amber-200'
          }`}
        >
          <RichMathText text={check.explanations[selected]} />
        </div>
      )}
    </div>
  );
};

const renderWidget = (id: InteractiveWidgetId) => {
  switch (id) {
    case 'ch1-uncertainty-budget':
      return <UncertaintyBudgetLab />;
    case 'ch1-dimensional-checker':
      return <DimensionalCheckerLab />;
    case 'ch1-vector-bench-sum':
      return <VectorBenchLab initialMode="sum" />;
    case 'ch1-vector-bench-products':
      return <VectorBenchLab initialMode="cross" />;
    case 'ch2-kinematics-calculus':
      return <KinematicsCalculusLab />;
    case 'ch2-projectile-drag':
      return <ProjectileDragCompareLab />;
    case 'ch2-terminal-velocity':
      return <TerminalVelocityLab />;
    case 'ch3-atwood-lab':
      return <AtwoodMachineLab />;
    case 'ch3-inclined-fbd':
      return <InclinedPlaneFbdLab />;
    case 'ch3-banked-curve':
      return <BankedCurveLab />;
    case 'ch4-energy-roller':
      return <EnergyRollerLab />;
    case 'ch5-collision-lab':
      return <Collision1DLab />;
    case 'ch6-orbit-kepler':
      return <KeplerOrbitLab />;
    case 'ch7-shm-phase':
      return <ShmPhaseLab />;
    case 'ch8-standing-wave':
      return <StandingWaveLab />;
    case 'ch9-doppler-decibel':
      return <DopplerAcousticLab />;
    case 'ch10-pv-process':
      return <PvProcessLab />;
    case 'ch11-carnot-entropy':
      return <CarnotEntropyLab />;
    case 'ch12-gauss-shell':
      return <GaussSphereLab />;
    case 'ch13-lorentz-cyclotron':
      return <LorentzCyclotronLab />;
    case 'ch14-faraday-induction':
      return <FaradayInductionLab />;
    case 'ch15-snell-lens':
      return <SnellRefractionLab />;
    case 'ch16-young-diffraction':
      return <YoungDiffractionLab />;
    case 'ch17-relativity-photo':
      return <RelativityPhotoLab />;
    case 'ch18-residuals-fit':
      return <ResidualsFitLab />;
    default:
      return null;
  }
};

export const ChapterArticleView: React.FC<ChapterArticleViewProps> = ({ content }) => {
  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="mt-5">
      {/* Chapter lead + quiet reading time + anchor strip */}
      <p className="text-sm sm:text-[15px] text-[#1D1D1F]/85 dark:text-[#F5F5F7]/85 leading-relaxed max-w-[68ch]">
        <RichMathText text={content.lead} />
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 pb-5 border-b border-[#E5E5EA] dark:border-[#2C2C2E] text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
        <span className="inline-flex items-center gap-1.5 font-mono-tabular">
          <Clock className="w-3.5 h-3.5" />
          {content.readingMinutes} min
        </span>
        <span aria-hidden="true" className="opacity-40">
          ·
        </span>
        {content.sections.map((sec) => (
          <button
            key={sec.id}
            type="button"
            onClick={() => scrollToSection(sec.id)}
            className="font-mono-tabular hover:text-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {sec.number}
          </button>
        ))}
        <span aria-hidden="true" className="opacity-40">
          ·
        </span>
        <button
          type="button"
          onClick={() => scrollToSection('ch-common-errors')}
          className="hover:text-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Errores frecuentes
        </button>
        <span aria-hidden="true" className="opacity-40">
          ·
        </span>
        <button
          type="button"
          onClick={() => scrollToSection('ch-references')}
          className="hover:text-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Referencias
        </button>
      </div>

      {/* Sections */}
      <div className="mt-8 space-y-12">
        {content.sections.map((sec) => (
          <section key={sec.id} id={sec.id} className="scroll-mt-20">
            <h3 className="text-lg sm:text-xl font-semibold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] text-balance">
              <span className="font-mono-tabular text-[var(--accent)] mr-2">{sec.number}</span>
              <RichMathText text={sec.title} />
            </h3>

            <div className="mt-3.5 space-y-3.5 max-w-[68ch]">
              {sec.paragraphs.map((p, idx) => (
                <p
                  key={idx}
                  className="text-sm sm:text-[15px] text-[#1D1D1F]/90 dark:text-[#F5F5F7]/85 leading-[1.72]"
                >
                  <RichMathText text={p} />
                </p>
              ))}
            </div>

            {sec.equations && sec.equations.length > 0 && (
              <div className="mt-5 space-y-3">
                {sec.equations.map((eq) => (
                  <div
                    key={eq.label}
                    className="rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] px-4 py-4"
                  >
                    <div className="text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                      <RichMathText text={eq.label} />
                    </div>
                    <div className="mt-2 overflow-x-auto text-[#1D1D1F] dark:text-[#F5F5F7]">
                      <MathTex tex={eq.latex} display />
                    </div>
                    {eq.note && (
                      <p className="mt-2 text-xs text-[#6E6E73] dark:text-[#A1A1A6] leading-relaxed">
                        <RichMathText text={eq.note} />
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {sec.figure && <FigureCard figure={sec.figure} />}
            {sec.figures && sec.figures.map((fig) => <FigureCard key={fig.number} figure={fig} />)}

            {sec.table && (
              <div className="my-6 rounded-2xl border border-[#E5E5EA] dark:border-[#2C2C2E] overflow-hidden">
                <div className="px-4 py-3 text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6] bg-[#F5F5F7] dark:bg-[#1C1C1E] border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
                  <RichMathText text={sec.table.caption} />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#E5E5EA] dark:border-[#2C2C2E] text-[#6E6E73] dark:text-[#A1A1A6]">
                        {sec.table.headers.map((h) => (
                          <th key={h} className="px-4 py-2.5 font-semibold whitespace-nowrap">
                            <RichMathText text={h} />
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E5EA] dark:divide-[#2C2C2E]">
                      {sec.table.rows.map((row) => (
                        <tr key={row[0]} className="text-[#1D1D1F] dark:text-[#F5F5F7]">
                          {row.map((cell, ci) => {
                            const isLatexCol = sec.table?.latexColumns?.includes(ci) ?? false;
                            return (
                              <td
                                key={ci}
                                className={`px-4 py-2.5 ${
                                  isLatexCol
                                    ? 'whitespace-nowrap text-[13px]'
                                    : ci === 1 || ci === 2
                                      ? 'font-mono-tabular whitespace-nowrap'
                                      : ''
                                }`}
                              >
                                {isLatexCol ? (
                                  <MathTex tex={cell} />
                                ) : (
                                  <RichMathText text={cell} />
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {sec.widget && renderWidget(sec.widget)}

            {sec.historicalNote && (
              <aside className="my-6 rounded-2xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
                  <History className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                  <span className="font-mono-tabular whitespace-nowrap shrink-0">
                    {sec.historicalNote.year}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                    <RichMathText text={sec.historicalNote.title} />
                  </span>
                </div>
                <p className="mt-2.5 text-xs sm:text-[13px] text-[#1D1D1F]/85 dark:text-[#F5F5F7]/85 leading-relaxed max-w-[68ch]">
                  <RichMathText text={sec.historicalNote.body} />
                </p>
                <div className="mt-2.5 text-[11px] text-[#6E6E73] dark:text-[#A1A1A6]">
                  Fuente: <RichMathText text={sec.historicalNote.citation} />
                </div>
              </aside>
            )}

            {sec.example && <WorkedExampleCard example={sec.example} />}
            {sec.examples && sec.examples.map((ex) => <WorkedExampleCard key={ex.id} example={ex} />)}

            {sec.conceptCheck && <ConceptCheckCard check={sec.conceptCheck} />}
          </section>
        ))}
      </div>

      {/* Common Errors Section */}
      <section
        id="ch-common-errors"
        className="mt-12 pt-8 border-t border-[#E5E5EA] dark:border-[#2C2C2E] scroll-mt-20"
      >
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <h3 className="text-base font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Errores frecuentes y cómo evitarlos
          </h3>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {content.commonErrors.map((err, i) => (
            <div
              key={i}
              className="rounded-xl bg-[#F5F5F7] dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] p-4 space-y-2 text-xs"
            >
              <div className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] leading-snug">
                <RichMathText text={err.wrong} />
              </div>
              <p className="text-[#6E6E73] dark:text-[#A1A1A6] leading-relaxed">
                <RichMathText text={err.why} />
              </p>
              <p className="pt-1.5 border-t border-[#E5E5EA] dark:border-[#2C2C2E] text-[var(--accent)] font-medium leading-relaxed">
                Corrección: <RichMathText text={err.fix} />
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* References Section */}
      <section
        id="ch-references"
        className="mt-10 pt-8 border-t border-[#E5E5EA] dark:border-[#2C2C2E] scroll-mt-20"
      >
        <h3 className="text-xs font-semibold text-[#6E6E73] dark:text-[#A1A1A6] tracking-wide">
          Referencias
        </h3>
        <ol className="mt-3 space-y-2 text-xs text-[#6E6E73] dark:text-[#A1A1A6] leading-relaxed">
          {content.references.map((ref, i) => (
            <li key={ref.id} className="flex items-baseline gap-2.5">
              <span className="font-mono-tabular text-[11px] text-[#6E6E73]/80 shrink-0">
                [{i + 1}]
              </span>
              <span>
                <RichMathText text={ref.citation} />
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
};
