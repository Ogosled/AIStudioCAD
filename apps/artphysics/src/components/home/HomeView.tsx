import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calculator,
  Compass,
  FlaskConical,
} from 'lucide-react';
import { useCloudSync } from '../../context/CloudSyncContext';
import { PHYSICS_PROBLEMS, THEORY_MODULES } from '../../physics/curriculum';
import { resolveAssetUrl } from '../../utils/assetUrl';
import type { AppSection } from '../TopNav';

interface HomeViewProps {
  onNavigate: (section: AppSection) => void;
  onContinueChapter: (chapterId: string) => void;
}

interface PillarCardDef {
  id: Exclude<AppSection, 'home'>;
  index: string;
  title: string;
  subtitle: string;
  imageSrc: string;
  imageAlt: string;
  progressLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PillarImage: React.FC<{
  src: string;
  alt: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = ({ src, alt, Icon }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#ECEEF2] to-[#DFE3EA] dark:from-[#1C1C1E] dark:to-[#121214]">
        <Icon className="w-10 h-10 text-[#6E6E73] dark:text-[#A1A1A6]" />
      </div>
    );
  }

  return (
    <img
      src={resolveAssetUrl(src)}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.045]"
    />
  );
};

export const HomeView: React.FC<HomeViewProps> = ({ onNavigate, onContinueChapter }) => {
  const { completedTopics, exploredSimulators, problemAttempts, experiments } = useCloudSync();

  const solvedCount = PHYSICS_PROBLEMS.filter((p) => problemAttempts[p.id]?.solved).length;
  const nextChapter =
    THEORY_MODULES.find((m) => !completedTopics.includes(m.id)) ?? THEORY_MODULES[0];

  const pillars: PillarCardDef[] = [
    {
      id: 'simulators',
      index: '01',
      title: 'Simuladores',
      subtitle: 'Cinemática, péndulo, órbitas, campos E/B, ondas, gases y óptica en 3D.',
      imageSrc: '/src/assets/images/home_simulators_1797507801184.jpg',
      imageAlt: 'Instrumentos de física en estudio',
      progressLabel: `${exploredSimulators.length}/7`,
      icon: Compass,
    },
    {
      id: 'theory',
      index: '02',
      title: 'Teoría',
      subtitle: 'Mecánica, ondas, termodinámica, electromagnetismo, óptica y física moderna.',
      imageSrc: '/src/assets/images/home_theory_1797507799103.jpg',
      imageAlt: 'Prisma óptico y compás de acero',
      progressLabel: `${completedTopics.length}/${THEORY_MODULES.length}`,
      icon: BookOpen,
    },
    {
      id: 'problems',
      index: '03',
      title: 'Problemas',
      subtitle: 'Ejercicios parametrizados con pistas graduales, unidades y desarrollo.',
      imageSrc: '/src/assets/images/home_problems_1797507801263.jpg',
      imageAlt: 'Calibrador vernier y esfera metálica',
      progressLabel: `${solvedCount}/${PHYSICS_PROBLEMS.length}`,
      icon: Calculator,
    },
    {
      id: 'lab',
      index: '04',
      title: 'Laboratorio',
      subtitle: 'Medición en foto o video, ajuste de curvas y contraste con el modelo.',
      imageSrc: '/src/assets/images/home_lab_1797507802459.jpg',
      imageAlt: 'Trayectoria estroboscópica sobre regla de calibración',
      progressLabel: experiments.length === 1 ? '1 análisis' : `${experiments.length} análisis`,
      icon: FlaskConical,
    },
  ];

  return (
    <section
      aria-label="Inicio"
      className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-11 pb-24 md:pb-16"
    >
      {/* Minimal Editorial Lead + Subtle Continue Shortcut */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pb-8 border-b border-[#E5E5EA] dark:border-[#2C2C2E]"
      >
        <div className="space-y-2 max-w-2xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#6E6E73] dark:text-[#A1A1A6]">
            ArtemiStudio · ArtPhysics
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-semibold tracking-tight leading-[1.08] text-[#1D1D1F] dark:text-[#F5F5F7] text-balance">
            Física, del modelo al experimento.
          </h1>
        </div>

        <motion.button
          type="button"
          whileHover={{ x: 2 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => onContinueChapter(nextChapter.id)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
        >
          <span>Continuar · {nextChapter.index}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </motion.button>
      </motion.div>

      {/* 4 Core Sections Grid (No bottom syllabus index on Home) */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        {pillars.map((item, idx) => (
          <motion.button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.99 }}
            transition={{
              type: 'spring',
              stiffness: 320,
              damping: 26,
              delay: idx * 0.055,
            }}
            className="group text-left rounded-2xl overflow-hidden bg-white dark:bg-[#141416] border border-[#E5E5EA] dark:border-[#2C2C2E] hover:border-[var(--accent)] hover:shadow-lg transition-[border-color,box-shadow] duration-200 flex flex-col cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            {/* 16:9 Studio Visual */}
            <div className="aspect-[16/9] w-full overflow-hidden bg-[#ECEEF2] dark:bg-[#1C1C1E]">
              <PillarImage src={item.imageSrc} alt={item.imageAlt} Icon={item.icon} />
            </div>

            {/* Ultra-clean Typography Body */}
            <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-3 text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
                  <span className="font-mono-tabular">
                    {item.index} · {item.progressLabel}
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-[#6E6E73] dark:text-[#A1A1A6] group-hover:text-[var(--accent)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-200 shrink-0" />
                </div>

                <h2 className="mt-2 text-xl sm:text-2xl font-semibold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] group-hover:text-[var(--accent)] transition-colors">
                  {item.title}
                </h2>
                <p className="mt-1.5 text-sm text-[#6E6E73] dark:text-[#A1A1A6] leading-relaxed">
                  {item.subtitle}
                </p>
              </div>
            </div>
          </motion.button>
        ))}
      </div>
    </section>
  );
};
