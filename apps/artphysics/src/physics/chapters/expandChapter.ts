import type {
  ChapterCommonError,
  ChapterEquationBlock,
  ChapterFigure,
  ChapterHistoricalNote,
  ChapterReference,
  ChapterSection,
  ChapterTable,
  ChapterWorkedExample,
  RichChapterContent,
} from '../chapterContent';

export interface SectionPatch {
  extraParagraphs?: string[];
  extraEquations?: ChapterEquationBlock[];
  extraFigures?: ChapterFigure[];
  extraExamples?: ChapterWorkedExample[];
  table?: ChapterTable;
  historicalNote?: ChapterHistoricalNote;
}

export interface ChapterPatch {
  readingMinutes: number;
  sectionPatches?: Record<string, SectionPatch>;
  extraSections?: ChapterSection[];
  extraCommonErrors?: ChapterCommonError[];
  extraReferences?: ChapterReference[];
}

export function applyChapterExpansion(
  base: RichChapterContent,
  patch: ChapterPatch
): RichChapterContent {
  const updatedSections = base.sections.map((sec) => {
    const sp = patch.sectionPatches?.[sec.id];
    if (!sp) return sec;
    return {
      ...sec,
      paragraphs: sp.extraParagraphs ? [...sec.paragraphs, ...sp.extraParagraphs] : sec.paragraphs,
      equations: sp.extraEquations
        ? [...(sec.equations ?? []), ...sp.extraEquations]
        : sec.equations,
      figures: sp.extraFigures ? [...(sec.figures ?? []), ...sp.extraFigures] : sec.figures,
      examples: sp.extraExamples ? [...(sec.examples ?? []), ...sp.extraExamples] : sec.examples,
      table: sec.table ?? sp.table,
      historicalNote: sec.historicalNote ?? sp.historicalNote,
    };
  });

  return {
    ...base,
    readingMinutes: patch.readingMinutes,
    sections: patch.extraSections ? [...updatedSections, ...patch.extraSections] : updatedSections,
    commonErrors: patch.extraCommonErrors
      ? [...base.commonErrors, ...patch.extraCommonErrors]
      : base.commonErrors,
    references: patch.extraReferences
      ? [...base.references, ...patch.extraReferences]
      : base.references,
  };
}
