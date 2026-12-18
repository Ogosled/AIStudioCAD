import { parseDimensionalAnswer } from './constants';

export type SimulatorId =
  | 'projectile'
  | 'pendulum'
  | 'orbit'
  | 'lorentz'
  | 'waves'
  | 'thermo'
  | 'optics';

export type TheoryPartId =
  | 'part-1-mechanics'
  | 'part-2-waves'
  | 'part-3-thermo'
  | 'part-4-em'
  | 'part-5-optics'
  | 'part-6-modern';

export interface TheoryPart {
  id: TheoryPartId;
  roman: string;
  shortLabel: string;
  title: string;
  volume: 'Vol. I' | 'Vol. II';
  referenceRange: string;
  summary: string;
}

export interface TheoryFormula {
  label: string;
  latex: string;
  units: string;
}

export interface TheoryModule {
  id: string;
  partId: TheoryPartId;
  index: string;
  chapterNumber: number;
  branch: string;
  title: string;
  summary: string;
  subtopics: string[];
  prerequisites: string[];
  principles: string[];
  formulas: TheoryFormula[];
  variables: { symbolLatex: string; meaning: string }[];
  linkedSimulator: SimulatorId | null;
  linkedLab?: boolean;
}

export type ProblemArea =
  | 'Mecánica'
  | 'Ondas y Óptica'
  | 'Termodinámica'
  | 'Electromagnetismo'
  | 'Moderna y Lab';

export interface PhysicsProblem {
  id: string;
  moduleId: string;
  branch: ProblemArea;
  difficulty: 'Fundamental' | 'Intermedio' | 'Avanzado';
  title: string;
  prompt: string;
  kind: 'numeric' | 'choice';
  unit?: string;
  expectedValue?: number;
  tolerancePercent?: number;
  choices?: string[];
  correctChoiceIndex?: number;
  hint: string;
  hints: [string, string, string];
  derivationLatex: string[];
  parameterizable?: boolean;
}

export const THEORY_PARTS: TheoryPart[] = [
  {
    id: 'part-1-mechanics',
    roman: 'Parte I',
    shortLabel: 'I. Mecánica',
    title: 'Mecánica Clásica',
    volume: 'Vol. I',
    referenceRange: 'Cap. 1–6',
    summary: 'Vectores, cinemática, leyes de Newton, energía, momento y gravitación.',
  },
  {
    id: 'part-2-waves',
    roman: 'Parte II',
    shortLabel: 'II. Ondas',
    title: 'Oscilaciones y Ondas',
    volume: 'Vol. I',
    referenceRange: 'Cap. 7–9',
    summary: 'Movimiento armónico, péndulo, ondas mecánicas y acústica.',
  },
  {
    id: 'part-3-thermo',
    roman: 'Parte III',
    shortLabel: 'III. Termodinámica',
    title: 'Termodinámica',
    volume: 'Vol. I',
    referenceRange: 'Cap. 10–11',
    summary: 'Gases ideales, Primera y Segunda Ley, ciclos térmicos y entropía.',
  },
  {
    id: 'part-4-em',
    roman: 'Parte IV',
    shortLabel: 'IV. Electromagnetismo',
    title: 'Electricidad y Magnetismo',
    volume: 'Vol. II',
    referenceRange: 'Cap. 12–14',
    summary: 'Electrostática, Gauss, fuerza de Lorentz, Faraday y Maxwell.',
  },
  {
    id: 'part-5-optics',
    roman: 'Parte V',
    shortLabel: 'V. Óptica',
    title: 'Luz y Óptica',
    volume: 'Vol. II',
    referenceRange: 'Cap. 15–16',
    summary: 'Reflexión, refracción, lentes delgadas, interferencia y difracción.',
  },
  {
    id: 'part-6-modern',
    roman: 'Parte VI',
    shortLabel: 'VI. Moderna',
    title: 'Física Moderna y Metrología',
    volume: 'Vol. II',
    referenceRange: 'Cap. 17–18',
    summary: 'Relatividad especial, física cuántica y análisis experimental.',
  },
];

export const THEORY_MODULES: TheoryModule[] = [
  // ======================== PARTE I: MECÁNICA ========================
  {
    id: 'mech-measurement-vectors',
    partId: 'part-1-mechanics',
    index: 'Cap. 01',
    chapterNumber: 1,
    branch: 'Mecánica',
    title: 'Medición, Unidades y Vectores',
    summary:
      'Patrones del Sistema Internacional, incertidumbre experimental, análisis dimensional y álgebra vectorial en dos y tres dimensiones.',
    subtopics: [
      '1.1 Patrones SI y CGS',
      '1.2 Incertidumbre y cifras',
      '1.3 Análisis dimensional',
      '1.4 Vectores en ℝ³',
      '1.5 Producto escalar y vectorial',
    ],
    prerequisites: [],
    principles: [
      'Toda ecuación física válida es dimensionalmente homogénea en [L], [M] y [T].',
      'Descomponer un vector en ejes ortogonales reduce problemas 3D a ecuaciones escalares independientes.',
      'El producto escalar A · B proyecta una magnitud sobre otra; A × B produce un vector perpendicular con magnitud de área.',
    ],
    formulas: [
      { label: 'Magnitud 3D', latex: '|\\vec{A}| = \\sqrt{A_x^2 + A_y^2 + A_z^2}', units: 'u' },
      { label: 'Producto escalar', latex: '\\vec{A}\\cdot\\vec{B} = A B \\cos\\phi = A_x B_x + A_y B_y + A_z B_z', units: 'u²' },
      { label: 'Producto vectorial', latex: '|\\vec{A}\\times\\vec{B}| = A B \\sin\\phi', units: 'u²' },
      { label: 'Vector unitario', latex: '\\hat{u}_A = \\frac{\\vec{A}}{|\\vec{A}|}', units: 'adim.' },
    ],
    variables: [
      { symbolLatex: 'A_x, A_y, A_z', meaning: 'Componentes cartesianas ortogonales' },
      { symbolLatex: '\\phi', meaning: 'Ángulo menor entre A y B' },
      { symbolLatex: '\\hat{i},\\hat{j},\\hat{k}', meaning: 'Base ortonormal en ℝ³' },
    ],
    linkedSimulator: null,
    linkedLab: true,
  },
  {
    id: 'kinematics-2d',
    partId: 'part-1-mechanics',
    index: 'Cap. 02',
    chapterNumber: 2,
    branch: 'Mecánica',
    title: 'Cinemática y Arrastre Aerodinámico',
    summary:
      'Cálculo diferencial e integral de trayectorias en ℝ³, caída libre, proyectiles 2D, movimiento circular y arrastre aerodinámico.',
    subtopics: [
      '2.1 Cálculo cinemático',
      '2.2 Caída libre',
      '2.3 Proyectiles 2D',
      '2.4 Movimiento circular',
      '2.5 Arrastre y velocidad terminal',
      '2.6 Movimiento relativo y gráficas',
      '2.7 Integración numérica y cilíndricas',
    ],
    prerequisites: ['mech-measurement-vectors'],
    principles: [
      'Sin resistencia del aire (k = 0), vₓ es constante y el alcance máximo horizontal ocurre a θ = 45°.',
      'Con arrastre Fd = −½ ρ Cd A |v| v, la trayectoria se vuelve asimétrica y el ángulo óptimo baja de 45°.',
      'La integración RK4 permite comparar simultáneamente la curva ideal y el vuelo real en aire.',
    ],
    formulas: [
      { label: 'Posición vertical', latex: 'y(t) = y_0 + v_0\\sin(\\theta)\\,t - \\tfrac{1}{2}g t^2', units: 'm' },
      { label: 'Alcance ideal', latex: 'R = \\frac{v_0^2 \\sin(2\\theta)}{g}', units: 'm' },
      { label: 'Aceleración con arrastre', latex: '\\vec{a} = -g\\,\\hat{j} - k\\,|\\vec{v}|\\,\\vec{v}', units: 'm/s²' },
      { label: 'Altura máxima', latex: 'h_{\\max} = y_0 + \\frac{v_0^2 \\sin^2(\\theta)}{2g}', units: 'm' },
    ],
    variables: [
      { symbolLatex: 'v_0,\\, \\theta', meaning: 'Rapidez inicial (m/s) y ángulo de lanzamiento' },
      { symbolLatex: 'k = \\tfrac{\\rho C_d A}{2m}', meaning: 'Coeficiente efectivo de arrastre (1/m)' },
      { symbolLatex: 'g', meaning: 'Aceleración gravitacional (9.81 m/s²)' },
    ],
    linkedSimulator: 'projectile',
  },
  {
    id: 'mech-newton-laws',
    partId: 'part-1-mechanics',
    index: 'Cap. 03',
    chapterNumber: 3,
    branch: 'Mecánica',
    title: 'Leyes de Newton y Dinámica',
    summary:
      'Marcos inerciales, diagramas de cuerpo libre, sistemas acoplados, fricción de Amontons-Coulomb, dinámica circular y marcos no inerciales.',
    subtopics: [
      '3.1 Marcos inerciales',
      '3.2 Segunda y Tercera Ley',
      '3.3 Fricción y planos',
      '3.4 Dinámica circular',
      '3.5 Marcos no inerciales',
      '3.6 Equilibrio y bloques apilados',
      '3.7 Cadenas y chorros de fluido',
    ],
    prerequisites: ['kinematics-2d'],
    principles: [
      'La aceleración depende de la suma vectorial de fuerzas externas: ΣF = m a.',
      'La fricción estática crece hasta fs,máx = μs N; al deslizar actúa fk = μk N.',
      'En una trayectoria curva de radio r, la fuerza radial neta satisface Fc = m v² / r.',
    ],
    formulas: [
      { label: 'Segunda Ley', latex: '\\sum \\vec{F} = m\\,\\vec{a} = \\frac{d\\vec{p}}{dt}', units: 'N' },
      { label: 'Fricción estática máx.', latex: 'f_{s,\\max} = \\mu_s\\,N', units: 'N' },
      { label: 'Plano inclinado', latex: 'a_{\\parallel} = g(\\sin\\alpha - \\mu_k\\cos\\alpha)', units: 'm/s²' },
      { label: 'Fuerza centrípeta', latex: 'F_c = \\frac{m v^2}{r} = m\\omega^2 r', units: 'N' },
    ],
    variables: [
      { symbolLatex: '\\mu_s,\\, \\mu_k', meaning: 'Coeficientes de fricción estático y cinético' },
      { symbolLatex: 'N', meaning: 'Fuerza normal de contacto (N)' },
      { symbolLatex: '\\alpha', meaning: 'Ángulo de inclinación del plano' },
    ],
    linkedSimulator: 'projectile',
  },
  {
    id: 'mech-work-energy',
    partId: 'part-1-mechanics',
    index: 'Cap. 04',
    chapterNumber: 4,
    branch: 'Mecánica',
    title: 'Trabajo y Conservación de Energía',
    summary:
      'Integral de trabajo, teorema trabajo-energía, fuerzas conservativas, potencial y potencia.',
    subtopics: ['4.1 Integral de trabajo', '4.2 Energía cinética', '4.3 Potencial y disipación', '4.4 Potencia mecánica', '4.5 Potenciales moleculares y eficiencia'],
    prerequisites: ['mech-newton-laws'],
    principles: [
      'El trabajo neto iguala exactamente el cambio de energía cinética: W_neto = ΔK.',
      'En fuerzas conservativas el trabajo es independiente de la trayectoria y F = −∇U.',
      'Con disipación, la variación de energía mecánica cumple ΔE = ΔK + ΔU = W_nc.',
    ],
    formulas: [
      { label: 'Trabajo mecánico', latex: 'W = \\int_{\\vec{r}_1}^{\\vec{r}_2} \\vec{F}\\cdot d\\vec{r}', units: 'J' },
      { label: 'Teorema trabajo-energía', latex: 'W_{\\text{neto}} = \\Delta K = \\tfrac{1}{2}m v_f^2 - \\tfrac{1}{2}m v_i^2', units: 'J' },
      { label: 'Potencial elástico', latex: 'U_e = \\tfrac{1}{2}k x^2,\\qquad F_x = -\\frac{dU}{dx}', units: 'J' },
      { label: 'Potencia instantánea', latex: 'P = \\frac{dW}{dt} = \\vec{F}\\cdot\\vec{v}', units: 'W' },
    ],
    variables: [
      { symbolLatex: 'K,\\, U', meaning: 'Energía cinética y potencial (J)' },
      { symbolLatex: 'W_{\\text{nc}}', meaning: 'Trabajo de fuerzas no conservativas (J)' },
      { symbolLatex: 'P', meaning: 'Potencia mecánica (W)' },
    ],
    linkedSimulator: 'pendulum',
  },
  {
    id: 'mech-momentum-rotation',
    partId: 'part-1-mechanics',
    index: 'Cap. 05',
    chapterNumber: 5,
    branch: 'Mecánica',
    title: 'Momento Lineal, Choques y Rotación',
    summary:
      'Impulso, colisiones elásticas e inelásticas, centro de masa, torque, inercia y momento angular.',
    subtopics: ['5.1 Impulso y choques', '5.2 Centro de masa', '5.3 Torque y rodadura', '5.4 Momento angular', '5.5 Estática rígida y estabilidad'],
    prerequisites: ['mech-work-energy'],
    principles: [
      'En sistemas aislados (ΣF_ext = 0), el momento lineal total se conserva en toda colisión.',
      'La rotación de un cuerpo rígido obedece Στ = I α.',
      'Si el torque externo neto es nulo, el momento angular L = I ω permanece constante.',
    ],
    formulas: [
      { label: 'Impulso', latex: '\\vec{J} = \\int \\vec{F}\\,dt = \\Delta\\vec{p}', units: 'N·s' },
      { label: 'Dinámica rotacional', latex: '\\sum \\vec{\\tau} = \\vec{r}\\times\\vec{F} = I\\,\\vec{\\alpha}', units: 'N·m' },
      { label: 'Teorema de Steiner', latex: 'I = I_{\\text{cm}} + M d^2', units: 'kg·m²' },
      { label: 'Energía de rodadura', latex: 'K = \\tfrac{1}{2}M v_{\\text{cm}}^2 + \\tfrac{1}{2}I_{\\text{cm}}\\omega^2', units: 'J' },
    ],
    variables: [
      { symbolLatex: '\\vec{p} = m\\vec{v}', meaning: 'Momento lineal (kg·m/s)' },
      { symbolLatex: 'I', meaning: 'Momento de inercia (kg·m²)' },
      { symbolLatex: '\\vec{L} = \\vec{r}\\times\\vec{p}', meaning: 'Momento angular (kg·m²/s)' },
    ],
    linkedSimulator: null,
  },
  {
    id: 'gravitation-orbits',
    partId: 'part-1-mechanics',
    index: 'Cap. 06',
    chapterNumber: 6,
    branch: 'Mecánica',
    title: 'Gravitación Universal y Órbitas',
    summary:
      'Ley de gravitación de Newton, leyes de Kepler, velocidad de escape y secciones cónicas.',
    subtopics: ['6.1 Ley de Newton', '6.2 Leyes de Kepler', '6.3 Energía y cónicas', '6.4 Órbitas y transferencia', '6.5 Límite de Roche y galaxias'],
    prerequisites: ['mech-momentum-rotation'],
    principles: [
      'El momento angular específico h = r × v confina toda órbita a un plano fijo.',
      'La energía específica ε = v²/2 − μ/r clasifica la trayectoria: elipse (ε < 0), parábola (ε = 0) o hipérbola (ε > 0).',
      'La tercera ley de Kepler relaciona periodo y semieje mayor: T² = (4π² / μ) a³.',
    ],
    formulas: [
      { label: 'Aceleración central', latex: '\\vec{a} = -\\frac{\\mu}{r^3}\\,\\vec{r},\\qquad \\mu = G M', units: 'm/s²' },
      { label: 'Velocidad circular', latex: 'v_c = \\sqrt{\\frac{\\mu}{r}}', units: 'm/s' },
      { label: 'Velocidad de escape', latex: 'v_e = \\sqrt{\\frac{2\\mu}{r}} = \\sqrt{2}\\,v_c', units: 'm/s' },
      { label: 'Excentricidad', latex: 'e = \\sqrt{1 + \\frac{2\\varepsilon h^2}{\\mu^2}}', units: 'adim.' },
    ],
    variables: [
      { symbolLatex: '\\mu = G M', meaning: 'Parámetro gravitacional del cuerpo central' },
      { symbolLatex: '\\varepsilon', meaning: 'Energía mecánica por unidad de masa' },
      { symbolLatex: 'e', meaning: 'Excentricidad orbital' },
    ],
    linkedSimulator: 'orbit',
  },

  // ======================== PARTE II: OSCILACIONES Y ONDAS ========================
  {
    id: 'oscillations-energy',
    partId: 'part-2-waves',
    index: 'Cap. 07',
    chapterNumber: 7,
    branch: 'Ondas y Óptica',
    title: 'Oscilaciones y Péndulo No Lineal',
    summary:
      'Oscilador armónico simple, péndulo no lineal, espacio de fases (θ, ω) y amortiguamiento.',
    subtopics: ['7.1 Oscilador armónico', '7.2 Péndulo no lineal', '7.3 Amortiguamiento y fases', '7.4 Resonancia forzada', '7.5 Osciladores acoplados'],
    prerequisites: ['mech-work-energy'],
    principles: [
      'Para amplitudes pequeñas (θ < 15°), el periodo T = 2π√(L/g) es independiente de la masa.',
      'Sin disipación (b = 0), E = K + U se conserva y la órbita en (θ, ω) es cerrada.',
      'Con amortiguamiento (b > 0), la energía decae exponencialmente hacia el equilibrio.',
    ],
    formulas: [
      { label: 'Ecuación del péndulo', latex: '\\ddot{\\theta} + b\\,\\dot{\\theta} + \\frac{g}{L}\\sin\\theta = 0', units: 'rad/s²' },
      { label: 'Periodo armónico', latex: 'T_0 = 2\\pi\\sqrt{\\frac{L}{g}}', units: 's' },
      { label: 'Energía cinética', latex: 'K = \\frac{1}{2} m (L\\omega)^2', units: 'J' },
      { label: 'Energía potencial', latex: 'U = m g L (1 - \\cos\\theta)', units: 'J' },
    ],
    variables: [
      { symbolLatex: 'L', meaning: 'Longitud del brazo (m)' },
      { symbolLatex: '\\omega = \\dot{\\theta}', meaning: 'Velocidad angular (rad/s)' },
      { symbolLatex: 'b', meaning: 'Amortiguamiento lineal (1/s)' },
    ],
    linkedSimulator: 'pendulum',
  },
  {
    id: 'waves-interference',
    partId: 'part-2-waves',
    index: 'Cap. 08',
    chapterNumber: 8,
    branch: 'Ondas y Óptica',
    title: 'Ondas Mecánicas e Interferencia',
    summary:
      'Ecuación de onda, velocidad de fase, modos estacionarios 2D y superposición coherente.',
    subtopics: ['8.1 Ecuación de onda', '8.2 Superposición e interferencia', '8.3 Ondas estacionarias', '8.4 Velocidad de grupo', '8.5 Polarización y ondas elásticas'],
    prerequisites: ['oscillations-energy'],
    principles: [
      'Los modos estacionarios (n, m) en una membrana forman líneas nodales de amplitud nula.',
      'Dos fuentes coherentes interfieren constructivamente cuando Δr = kλ y destructivamente en (k + ½)λ.',
      'La potencia ondulatoria escala con A² y ω².',
    ],
    formulas: [
      { label: 'Ecuación de onda 2D', latex: '\\frac{\\partial^2 z}{\\partial t^2} = c^2 \\left(\\frac{\\partial^2 z}{\\partial x^2} + \\frac{\\partial^2 z}{\\partial y^2}\\right)', units: 'm/s²' },
      { label: 'Modo estacionario', latex: 'z(x,y,t) = A\\sin\\!\\left(\\frac{n\\pi x}{L}\\right)\\sin\\!\\left(\\frac{m\\pi y}{L}\\right)\\cos(\\omega t)', units: 'm' },
      { label: 'Relación de dispersión', latex: 'v = \\lambda f = \\frac{\\omega}{k} = \\sqrt{\\frac{T}{\\mu_L}}', units: 'm/s' },
      { label: 'Interferencia constructiva', latex: '|r_1 - r_2| = k\\,\\lambda,\\quad k \\in \\mathbb{Z}', units: 'm' },
    ],
    variables: [
      { symbolLatex: 'n,\\, m', meaning: 'Índices de modos armónicos' },
      { symbolLatex: 'k = 2\\pi / \\lambda', meaning: 'Número de onda angular (rad/m)' },
      { symbolLatex: '\\mu_L', meaning: 'Densidad lineal de masa (kg/m)' },
    ],
    linkedSimulator: 'waves',
  },
  {
    id: 'waves-sound-doppler',
    partId: 'part-2-waves',
    index: 'Cap. 09',
    chapterNumber: 9,
    branch: 'Ondas y Óptica',
    title: 'Acústica y Efecto Doppler',
    summary:
      'Ondas longitudinales de presión, intensidad en decibeles, tubos resonantes y corrimiento Doppler.',
    subtopics: ['9.1 Ondas de presión', '9.2 Escala en decibeles', '9.3 Columnas de aire', '9.4 Efecto Doppler', '9.5 Acústica de recintos'],
    prerequisites: ['waves-interference'],
    principles: [
      'La rapidez del sonido en un fluido depende de su módulo volumétrico B y densidad ρ.',
      'Multiplicar la intensidad sonora por 10 incrementa el nivel β en exactamente +10 dB.',
      'El movimiento relativo entre fuente y observador desplaza la frecuencia percibida.',
    ],
    formulas: [
      { label: 'Rapidez en fluido', latex: 'v = \\sqrt{\\frac{B}{\\rho}} = \\sqrt{\\frac{\\gamma R T}{M}}', units: 'm/s' },
      { label: 'Nivel sonoro', latex: '\\beta = 10\\log_{10}\\!\\left(\\frac{I}{I_0}\\right)', units: 'dB' },
      { label: 'Efecto Doppler', latex: 'f\' = f\\left(\\frac{v \\pm v_O}{v \\mp v_S}\\right)', units: 'Hz' },
      { label: 'Armónicos tubo abierto', latex: 'f_n = n\\frac{v}{2L},\\quad n = 1, 2, 3, \\dots', units: 'Hz' },
    ],
    variables: [
      { symbolLatex: 'I_0 = 10^{-12}', meaning: 'Intensidad de referencia (W/m²)' },
      { symbolLatex: 'v_O,\\, v_S', meaning: 'Rapidez del observador y la fuente' },
      { symbolLatex: '\\gamma', meaning: 'Índice adiabático del gas' },
    ],
    linkedSimulator: 'waves',
  },

  // ======================== PARTE III: TERMODINÁMICA ========================
  {
    id: 'thermo-temperature-first-law',
    partId: 'part-3-thermo',
    index: 'Cap. 10',
    chapterNumber: 10,
    branch: 'Termodinámica',
    title: 'Gases Ideales y Primera Ley',
    summary:
      'Temperatura absoluta, ecuación de estado del gas ideal, teoría cinética y conservación de energía térmica.',
    subtopics: ['10.1 Ley cero y gas ideal', '10.2 Teoría cinética', '10.3 Trabajo P-V y Primera Ley', '10.4 Procesos cuasiestáticos', '10.5 Transferencia de calor'],
    prerequisites: ['mech-work-energy'],
    principles: [
      'La temperatura absoluta T mide la energía cinética traslacional media por molécula: K_med = (3/2) kB T.',
      'La energía interna U es función de estado; calor Q y trabajo W dependen de la trayectoria P-V.',
      'En expansión adiabática reversible (Q = 0), el gas sigue P V^γ = constante y disminuye su temperatura.',
    ],
    formulas: [
      { label: 'Gas ideal', latex: 'P V = n R T = N k_B T', units: 'J' },
      { label: 'Primera Ley', latex: '\\Delta U = Q - W,\\qquad W = \\int_{V_i}^{V_f} P\\,dV', units: 'J' },
      { label: 'Rapidez rms', latex: 'v_{\\text{rms}} = \\sqrt{\\frac{3 R T}{M}}', units: 'm/s' },
      { label: 'Trabajo isotérmico', latex: 'W = n R T \\ln\\!\\left(\\frac{V_f}{V_i}\\right)', units: 'J' },
    ],
    variables: [
      { symbolLatex: 'R = 8.314', meaning: 'Constante de gases (J/mol·K)' },
      { symbolLatex: 'k_B', meaning: 'Constante de Boltzmann (J/K)' },
      { symbolLatex: 'U', meaning: 'Energía interna (J)' },
    ],
    linkedSimulator: 'thermo',
  },
  {
    id: 'thermo-entropy-second-law',
    partId: 'part-3-thermo',
    index: 'Cap. 11',
    chapterNumber: 11,
    branch: 'Termodinámica',
    title: 'Ciclo de Carnot y Entropía',
    summary:
      'Irreversibilidad, rendimiento límite de Carnot, entropía de Clausius y definición estadística de Boltzmann.',
    subtopics: ['11.1 Segunda Ley', '11.2 Ciclo de Carnot', '11.3 Entropía de Clausius', '11.4 Entropía de Boltzmann', '11.5 Tercera Ley'],
    prerequisites: ['thermo-temperature-first-law'],
    principles: [
      'Ninguna máquina térmica entre TH y TC supera el rendimiento ideal de Carnot ηC = 1 − TC / TH.',
      'En todo proceso aislado real la entropía total crece (ΔS_univ ≥ 0).',
      'La entropía estadística vincula el macroestado con su multiplicidad Ω mediante S = kB ln Ω.',
    ],
    formulas: [
      { label: 'Rendimiento', latex: '\\eta = \\frac{W_{\\text{neto}}}{Q_H} = 1 - \\frac{|Q_C|}{Q_H}', units: '0..1' },
      { label: 'Límite de Carnot', latex: '\\eta_C = 1 - \\frac{T_C}{T_H}', units: '0..1' },
      { label: 'Entropía', latex: '\\Delta S = \\int_i^f \\frac{dQ_{\\text{rev}}}{T}', units: 'J/K' },
      { label: 'Boltzmann', latex: 'S = k_B \\ln \\Omega', units: 'J/K' },
    ],
    variables: [
      { symbolLatex: 'T_H,\\, T_C', meaning: 'Temperaturas absolutas en kelvin (K)' },
      { symbolLatex: '\\eta_C', meaning: 'Eficiencia reversible máxima' },
      { symbolLatex: '\\Omega', meaning: 'Multiplicidad de microestados' },
    ],
    linkedSimulator: 'thermo',
  },

  // ======================== PARTE IV: ELECTRICIDAD Y MAGNETISMO ========================
  {
    id: 'em-electrostatics-gauss',
    partId: 'part-4-em',
    index: 'Cap. 12',
    chapterNumber: 12,
    branch: 'Electromagnetismo',
    title: 'Electrostática, Gauss y Potencial',
    summary:
      'Ley de Coulomb, campo eléctrico, flujo y Ley de Gauss, potencial escalar y capacitancia.',
    subtopics: ['12.1 Ley de Coulomb', '12.2 Ley de Gauss', '12.3 Potencial eléctrico', '12.4 Capacitores', '12.5 Corriente y circuitos RC'],
    prerequisites: ['mech-measurement-vectors', 'mech-work-energy'],
    principles: [
      'El flujo eléctrico cerrado depende solo de la carga encerrada: ΦE = Q_enc / ε₀.',
      'El campo electrostático es conservativo y satisface E = −∇V.',
      'En equilibrio electrostático, el campo interior de un conductor es cero.',
    ],
    formulas: [
      { label: 'Ley de Coulomb', latex: '\\vec{F} = \\frac{1}{4\\pi\\varepsilon_0}\\frac{q_1 q_2}{r^2}\\,\\hat{r}', units: 'N' },
      { label: 'Ley de Gauss', latex: '\\oint \\vec{E}\\cdot d\\vec{A} = \\frac{Q_{\\text{enc}}}{\\varepsilon_0}', units: 'N·m²/C' },
      { label: 'Potencial', latex: '\\vec{E} = -\\nabla V,\\qquad \\Delta V = -\\int \\vec{E}\\cdot d\\vec{s}', units: 'V/m' },
      { label: 'Energía capacitiva', latex: 'U_E = \\frac{1}{2} C V^2 = \\frac{Q^2}{2C}', units: 'J' },
    ],
    variables: [
      { symbolLatex: '\\varepsilon_0', meaning: 'Permitividad del vacío (F/m)' },
      { symbolLatex: 'V', meaning: 'Potencial eléctrico (V)' },
      { symbolLatex: 'C = Q/V', meaning: 'Capacitancia (F)' },
    ],
    linkedSimulator: 'lorentz',
  },
  {
    id: 'electromagnetism-lorentz',
    partId: 'part-4-em',
    index: 'Cap. 13',
    chapterNumber: 13,
    branch: 'Electromagnetismo',
    title: 'Magnetismo y Fuerza de Lorentz',
    summary:
      'Trayectorias de cargas en campos cruzados E y B, radio de Larmor, deriva E×B y Ley de Ampère.',
    subtopics: ['13.1 Fuerza de Lorentz', '13.2 Movimiento ciclotrónico', '13.3 Deriva E×B', '13.4 Biot-Savart y Ampère', '13.5 Relatividad del magnetismo'],
    prerequisites: ['em-electrostatics-gauss'],
    principles: [
      'La fuerza magnética q(v × B) es perpendicular a v: curva la trayectoria sin hacer trabajo.',
      'En B uniforme, una carga describe una hélice con radio rL = m v⊥ / (|q| B) y frecuencia ωc = |q| B / m.',
      'Un campo E perpendicular produce una deriva del centro guía vd = (E × B) / B².',
    ],
    formulas: [
      { label: 'Fuerza de Lorentz', latex: '\\vec{F} = q\\left(\\vec{E} + \\vec{v} \\times \\vec{B}\\right)', units: 'N' },
      { label: 'Frecuencia ciclotrónica', latex: '\\omega_c = \\frac{|q|\\,B}{m}', units: 'rad/s' },
      { label: 'Radio de Larmor', latex: 'r_L = \\frac{m\\,v_{\\perp}}{|q|\\,B}', units: 'm' },
      { label: 'Deriva E×B', latex: '\\vec{v}_d = \\frac{\\vec{E} \\times \\vec{B}}{B^2}', units: 'm/s' },
    ],
    variables: [
      { symbolLatex: 'q/m', meaning: 'Relación carga-masa (C/kg)' },
      { symbolLatex: '\\vec{B},\\, \\vec{E}', meaning: 'Campo magnético (T) y eléctrico (V/m)' },
      { symbolLatex: 'r_L', meaning: 'Radio helicoidal perpendicular a B (m)' },
    ],
    linkedSimulator: 'lorentz',
  },
  {
    id: 'em-faraday-maxwell',
    partId: 'part-4-em',
    index: 'Cap. 14',
    chapterNumber: 14,
    branch: 'Electromagnetismo',
    title: 'Inducción y Ecuaciones de Maxwell',
    summary:
      'Ley de Faraday-Lenz, corriente de desplazamiento y propagación de ondas electromagnéticas.',
    subtopics: ['14.1 Faraday-Lenz', '14.2 Inductancia', '14.3 Corriente de desplazamiento', '14.4 Ondas EM', '14.5 Radiación y polarización'],
    prerequisites: ['electromagnetism-lorentz'],
    principles: [
      'Un flujo magnético variable induce una fem cuya corriente se opone al cambio de flujo (Lenz).',
      'La corriente de desplazamiento μ₀ε₀ dΦE/dt acopla los campos E y B en ondas viajeras.',
      'Las ecuaciones de Maxwell fijan la rapidez en el vacío c = 1 / √(μ₀ ε₀).',
    ],
    formulas: [
      { label: 'Faraday-Lenz', latex: '\\mathcal{E} = \\oint \\vec{E}\\cdot d\\vec{s} = -\\frac{d\\Phi_B}{dt}', units: 'V' },
      { label: 'Ampère-Maxwell', latex: '\\oint \\vec{B}\\cdot d\\vec{s} = \\mu_0 I + \\mu_0\\varepsilon_0\\frac{d\\Phi_E}{dt}', units: 'T·m' },
      { label: 'Velocidad de la luz', latex: 'c = \\frac{1}{\\sqrt{\\mu_0\\varepsilon_0}} \\approx 2.998\\times 10^8', units: 'm/s' },
      { label: 'Vector de Poynting', latex: '\\vec{S} = \\frac{1}{\\mu_0}\\,\\vec{E}\\times\\vec{B}', units: 'W/m²' },
    ],
    variables: [
      { symbolLatex: '\\Phi_B', meaning: 'Flujo magnético (Wb)' },
      { symbolLatex: '\\mu_0', meaning: 'Permeabilidad magnética del vacío' },
      { symbolLatex: '\\vec{S}', meaning: 'Flujo de potencia EM (W/m²)' },
    ],
    linkedSimulator: 'lorentz',
  },

  // ======================== PARTE V: LUZ Y ÓPTICA ========================
  {
    id: 'optics-geometric',
    partId: 'part-5-optics',
    index: 'Cap. 15',
    chapterNumber: 15,
    branch: 'Ondas y Óptica',
    title: 'Óptica Geométrica y Lentes',
    summary:
      'Ley de Snell, reflexión interna total, trazado de rayos principales y ecuación de lentes delgadas.',
    subtopics: ['15.1 Principio de Fermat', '15.2 Snell y reflexión total', '15.3 Lentes delgadas', '15.4 Instrumentos ópticos', '15.5 Fotometría y profundidad'],
    prerequisites: ['waves-interference'],
    principles: [
      'El principio de Fermat implica directamente las leyes de reflexión y refracción de Snell.',
      'Al pasar a un medio de menor índice superando θc = arcsen(n₂/n₁), ocurre reflexión interna total.',
      'Para lentes delgadas en aproximación paraxial: 1/s + 1/s′ = 1/f y aumento m = −s′/s.',
    ],
    formulas: [
      { label: 'Ley de Snell', latex: 'n_1\\sin\\theta_1 = n_2\\sin\\theta_2', units: 'adim.' },
      { label: 'Ángulo crítico', latex: '\\sin\\theta_c = \\frac{n_2}{n_1}\\quad (n_1 > n_2)', units: 'adim.' },
      { label: 'Lentes delgadas', latex: '\\frac{1}{s} + \\frac{1}{s\'} = \\frac{1}{f}', units: '1/cm' },
      { label: 'Aumento lateral', latex: 'm = -\\frac{s\'}{s}', units: 'adim.' },
    ],
    variables: [
      { symbolLatex: 'n = c / v', meaning: 'Índice de refracción del medio' },
      { symbolLatex: 'f', meaning: 'Distancia focal (+ convergente, − divergente)' },
      { symbolLatex: 's,\\, s\'', meaning: 'Distancias de objeto e imagen' },
    ],
    linkedSimulator: 'optics',
  },
  {
    id: 'optics-diffraction',
    partId: 'part-5-optics',
    index: 'Cap. 16',
    chapterNumber: 16,
    branch: 'Ondas y Óptica',
    title: 'Óptica Ondulatoria y Difracción',
    summary:
      'Doble rendija de Young, películas delgadas, difracción de Fraunhofer y criterio de Rayleigh.',
    subtopics: ['16.1 Doble rendija', '16.2 Películas delgadas', '16.3 Difracción', '16.4 Resolución de Rayleigh', '16.5 Babinet, rayos X y holografía'],
    prerequisites: ['optics-geometric'],
    principles: [
      'La doble rendija produce máximos constructivos donde d sen θ = m λ.',
      'Toda abertura finita difracta la luz, limitando la resolución angular de los instrumentos ópticos.',
      'Según Rayleigh, el límite de resolución circular es θ_mín ≈ 1.22 λ / D.',
    ],
    formulas: [
      { label: 'Máximos de Young', latex: 'd\\sin\\theta = m\\,\\lambda,\\quad m = 0, \\pm 1, \\pm 2, \\dots', units: 'm' },
      { label: 'Mínimos de difracción', latex: 'a\\sin\\theta = m\\,\\lambda,\\quad m = \\pm 1, \\pm 2, \\dots', units: 'm' },
      { label: 'Criterio de Rayleigh', latex: '\\theta_{\\min} \\approx 1.22\\,\\frac{\\lambda}{D}', units: 'rad' },
      { label: 'Intensidad Young', latex: 'I = I_{\\max}\\cos^2\\!\\left(\\frac{\\pi d \\sin\\theta}{\\lambda}\\right)', units: 'W/m²' },
    ],
    variables: [
      { symbolLatex: 'd,\\, a', meaning: 'Separación entre rendijas y ancho de abertura' },
      { symbolLatex: '\\lambda', meaning: 'Longitud de onda (m)' },
      { symbolLatex: 'D', meaning: 'Diámetro de abertura circular (m)' },
    ],
    linkedSimulator: 'waves',
  },

  // ======================== PARTE VI: FÍSICA MODERNA Y METROLOGÍA ========================
  {
    id: 'modern-relativity-quantum',
    partId: 'part-6-modern',
    index: 'Cap. 17',
    chapterNumber: 17,
    branch: 'Moderna y Lab',
    title: 'Relatividad Especial y Cuántica',
    summary:
      'Factor de Lorentz, dilatación temporal, energía relativista, efecto fotoeléctrico y dualidad onda-partícula.',
    subtopics: ['17.1 Postulados y Lorentz', '17.2 Energía relativista', '17.3 Efecto fotoeléctrico', '17.4 De Broglie y Heisenberg', '17.5 Túnel, espín y Pauli'],
    prerequisites: ['em-faraday-maxwell', 'optics-diffraction'],
    principles: [
      'La invariancia de c induce dilatación temporal Δt = γ Δt₀ y contracción L = L₀ / γ.',
      'La luz transfiere energía en cuantos discretos E = h f (efecto fotoeléctrico).',
      'Toda partícula posee longitud de onda λ = h / p y obedece Δx Δp ≥ ħ / 2.',
    ],
    formulas: [
      { label: 'Factor de Lorentz', latex: '\\gamma = \\frac{1}{\\sqrt{1 - v^2/c^2}}', units: 'adim.' },
      { label: 'Energía-momento', latex: 'E^2 = (p c)^2 + (m_0 c^2)^2', units: 'J²' },
      { label: 'Efecto fotoeléctrico', latex: 'K_{\\max} = h f - \\phi_0', units: 'eV' },
      { label: 'De Broglie y Heisenberg', latex: '\\lambda = \\frac{h}{p},\\qquad \\Delta x\\,\\Delta p_x \\ge \\frac{\\hbar}{2}', units: 'm' },
    ],
    variables: [
      { symbolLatex: 'h', meaning: 'Constante de Planck (J·s)' },
      { symbolLatex: '\\phi_0', meaning: 'Función de trabajo del metal (eV)' },
      { symbolLatex: '\\gamma', meaning: 'Factor relativista de Lorentz' },
    ],
    linkedSimulator: null,
  },
  {
    id: 'experimental-analysis',
    partId: 'part-6-modern',
    index: 'Cap. 18',
    chapterNumber: 18,
    branch: 'Moderna y Lab',
    title: 'Metrología, Homografía e Incertidumbres',
    summary:
      'Calibración óptica, corrección proyectiva de perspectiva, propagación de errores y mínimos cuadrados.',
    subtopics: ['18.1 Calibración métrica', '18.2 Homografía H', '18.3 Propagación de errores', '18.4 Ajustes y residuales', '18.5 Derivación y diseño'],
    prerequisites: ['mech-measurement-vectors'],
    principles: [
      'Una homografía planar H de 4 puntos corrige la perspectiva cuando la cámara graba en ángulo.',
      'Propagar σpx y σt permite reportar cada medición con barras de error e intervalo real.',
      'Los residuales (yᵢ − ŷᵢ) distinguen ruido aleatorio de efectos físicos sistemáticos.',
    ],
    formulas: [
      { label: 'Homografía planar', latex: '\\tilde{\\mathbf{x}}\' = \\mathbf{H}\\,\\tilde{\\mathbf{x}}', units: 'm' },
      { label: 'Incertidumbre velocidad', latex: '\\frac{\\sigma_v}{v} = \\sqrt{\\left(\\frac{\\sqrt{2}\\,\\sigma_r}{\\Delta r}\\right)^2 + \\left(\\frac{\\sqrt{2}\\,\\sigma_t}{\\Delta t}\\right)^2}', units: 'adim.' },
      { label: 'Gravedad ajustada', latex: 'g_{\\text{exp}} = -2c_2 \\pm 2\\sigma_{c_2}', units: 'm/s²' },
      { label: 'Determinación', latex: 'R^2 = 1 - \\frac{\\sum (y_i - \\hat{y}_i)^2}{\\sum (y_i - \\bar{y})^2}', units: '0..1' },
    ],
    variables: [
      { symbolLatex: '\\mathbf{H}', meaning: 'Matriz proyectiva 3×3' },
      { symbolLatex: '\\sigma_x,\\, \\sigma_t', meaning: 'Incertidumbres espacial y temporal' },
      { symbolLatex: 'R^2', meaning: 'Bondad de ajuste' },
    ],
    linkedSimulator: null,
    linkedLab: true,
  },
];

// 18 problems — 1-to-1 coverage across all 18 chapters with 3-step progressive hints
export const PHYSICS_PROBLEMS: PhysicsProblem[] = [
  {
    id: 'prob-vec-mag',
    moduleId: 'mech-measurement-vectors',
    branch: 'Mecánica',
    difficulty: 'Fundamental',
    title: 'Magnitud de un desplazamiento 3D',
    prompt:
      'Un sensor registra un desplazamiento Δr = (3.0 î + 4.0 ĵ + 12.0 k̂) m. Calcula la magnitud |Δr|.',
    kind: 'numeric',
    unit: 'm',
    expectedValue: 13.0,
    tolerancePercent: 2.0,
    hint: 'Aplica la norma euclidiana en tres dimensiones √(x² + y² + z²).',
    hints: [
      'Fórmula clave: |Δr| = √(Δx² + Δy² + Δz²).',
      'Eleva cada componente al cuadrado: 3² + 4² + 12² = 9 + 16 + 144.',
      'Toma la raíz cuadrada de 169 para obtener la magnitud en metros.',
    ],
    derivationLatex: [
      '|\\Delta\\vec{r}| = \\sqrt{3.0^2 + 4.0^2 + 12.0^2} = \\sqrt{169} = 13.0\\ \\text{m}',
    ],
    parameterizable: true,
  },
  {
    id: 'prob-proj-range',
    moduleId: 'kinematics-2d',
    branch: 'Mecánica',
    difficulty: 'Fundamental',
    title: 'Alcance horizontal a 45°',
    prompt:
      'Un proyectil se lanza desde el suelo (y₀ = 0) con v₀ = 20 m/s y θ = 45° (g = 9.81 m/s²). Calcula el alcance horizontal R.',
    kind: 'numeric',
    unit: 'm',
    expectedValue: 40.77,
    tolerancePercent: 2.5,
    hint: 'Aplica R = (v₀² · sen(2θ)) / g.',
    hints: [
      'Fórmula clave: R = v₀² sen(2θ) / g.',
      'Como θ = 45°, sen(2θ) = sen(90°) = 1.',
      'Sustituye: R = 20² / 9.81 = 400 / 9.81.',
    ],
    derivationLatex: [
      'v_0 = 20\\ \\text{m/s},\\quad \\theta = 45^\\circ,\\quad g = 9.81\\ \\text{m/s}^2',
      'R = \\frac{v_0^2 \\sin(2\\theta)}{g} = \\frac{400}{9.81} \\approx 40.77\\ \\text{m}',
    ],
    parameterizable: true,
  },
  {
    id: 'prob-newton-incline',
    moduleId: 'mech-newton-laws',
    branch: 'Mecánica',
    difficulty: 'Fundamental',
    title: 'Plano inclinado con fricción',
    prompt:
      'Un bloque desciende por un plano inclinado de α = 30° con fricción cinética μk = 0.20 (g = 9.81 m/s²). Calcula su aceleración paralela al plano.',
    kind: 'numeric',
    unit: 'm/s²',
    expectedValue: 3.21,
    tolerancePercent: 2.5,
    hint: 'Usa a = g (sen α − μk cos α).',
    hints: [
      'Fórmula clave: m a = m g sen α − μk m g cos α.',
      'Cancela la masa: a = g (sen α − μk cos α).',
      'Evalúa: 9.81 × (0.500 − 0.20 × 0.866).',
    ],
    derivationLatex: [
      'a = g(\\sin\\alpha - \\mu_k\\cos\\alpha)',
      'a = 9.81(\\sin 30^\\circ - 0.20\\cos 30^\\circ) \\approx 3.21\\ \\text{m/s}^2',
    ],
    parameterizable: true,
  },
  {
    id: 'prob-work-spring',
    moduleId: 'mech-work-energy',
    branch: 'Mecánica',
    difficulty: 'Intermedio',
    title: 'Lanzamiento con resorte ideal',
    prompt:
      'Un bloque de masa m = 0.50 kg comprime x = 0.20 m un resorte de constante k = 200 N/m sobre una superficie sin roce. ¿Con qué rapidez sale despedido?',
    kind: 'numeric',
    unit: 'm/s',
    expectedValue: 4.0,
    tolerancePercent: 2.5,
    hint: 'Iguala la energía elástica ½ k x² con la energía cinética ½ m v².',
    hints: [
      'Fórmula clave: ½ k x² = ½ m v².',
      'Despeja la rapidez: v = x √(k / m).',
      'Sustituye: v = 0.20 × √(200 / 0.50) = 0.20 × 20.',
    ],
    derivationLatex: [
      '\\tfrac{1}{2} k x^2 = \\tfrac{1}{2} m v^2 \\implies v = x\\sqrt{\\frac{k}{m}}',
      'v = 0.20\\sqrt{\\frac{200}{0.50}} = 4.0\\ \\text{m/s}',
    ],
    parameterizable: true,
  },
  {
    id: 'prob-rot-torque',
    moduleId: 'mech-momentum-rotation',
    branch: 'Mecánica',
    difficulty: 'Intermedio',
    title: 'Colisión completamente inelástica',
    prompt:
      'Un carro de m₁ = 2.0 kg a v₁ = 6.0 m/s choca y queda unido a otro carro en reposo de m₂ = 4.0 kg. Calcula la rapidez común tras el impacto.',
    kind: 'numeric',
    unit: 'm/s',
    expectedValue: 2.0,
    tolerancePercent: 2.0,
    hint: 'Conserva el momento lineal total: m₁ v₁ = (m₁ + m₂) vf.',
    hints: [
      'Fórmula clave: p_inicial = p_final ⇒ m₁ v₁ = (m₁ + m₂) vf.',
      'Despeja vf = (m₁ v₁) / (m₁ + m₂).',
      'Sustituye: vf = (2.0 × 6.0) / (2.0 + 4.0) = 12 / 6.',
    ],
    derivationLatex: [
      'v_f = \\frac{m_1 v_1}{m_1 + m_2} = \\frac{2.0 \\cdot 6.0}{6.0} = 2.0\\ \\text{m/s}',
    ],
    parameterizable: true,
  },
  {
    id: 'prob-orbit-kepler',
    moduleId: 'gravitation-orbits',
    branch: 'Mecánica',
    difficulty: 'Avanzado',
    title: 'Velocidad orbital circular',
    prompt:
      'En un sistema con parámetro gravitacional μ = 400 (unidades escaladas), un satélite orbita circularmente a radio r = 16. Calcula su rapidez orbital vc.',
    kind: 'numeric',
    unit: 'u/s',
    expectedValue: 5.0,
    tolerancePercent: 2.0,
    hint: 'En órbita circular v²/r = μ/r².',
    hints: [
      'Fórmula clave: vc = √(μ / r).',
      'Divide el parámetro gravitacional entre el radio orbital: 400 / 16 = 25.',
      'Calcula la raíz cuadrada: √25 = 5.0 u/s.',
    ],
    derivationLatex: [
      'v_c = \\sqrt{\\frac{\\mu}{r}} = \\sqrt{\\frac{400}{16}} = 5.0\\ \\text{u/s}',
    ],
    parameterizable: true,
  },
  {
    id: 'prob-pend-period',
    moduleId: 'oscillations-energy',
    branch: 'Ondas y Óptica',
    difficulty: 'Fundamental',
    title: 'Periodo de un péndulo simple',
    prompt:
      'Un péndulo simple de longitud L = 1.60 m oscila con pequeña amplitud donde g = 9.81 m/s². ¿Cuál es su periodo T?',
    kind: 'numeric',
    unit: 's',
    expectedValue: 2.54,
    tolerancePercent: 2.5,
    hint: 'Usa T = 2π √(L / g).',
    hints: [
      'Fórmula clave: T = 2π √(L / g).',
      'Evalúa el cociente L / g = 1.60 / 9.81 ≈ 0.1631 s².',
      'Saca raíz (0.4039 s) y multiplica por 2π.',
    ],
    derivationLatex: [
      'T = 2\\pi\\sqrt{\\frac{1.60}{9.81}} \\approx 2.54\\ \\text{s}',
    ],
    parameterizable: true,
  },
  {
    id: 'prob-wave-speed',
    moduleId: 'waves-interference',
    branch: 'Ondas y Óptica',
    difficulty: 'Fundamental',
    title: 'Rapidez de onda en una cuerda tensa',
    prompt:
      'Una cuerda de densidad lineal μ = 0.010 kg/m se mantiene bajo una tensión T = 90 N. Calcula la rapidez de propagación de una onda transversal.',
    kind: 'numeric',
    unit: 'm/s',
    expectedValue: 94.87,
    tolerancePercent: 2.5,
    hint: 'Aplica v = √(T / μ).',
    hints: [
      'Fórmula clave: v = √(T / μ).',
      'Divide tensión entre densidad lineal: 90 / 0.010 = 9000 m²/s².',
      'Toma la raíz cuadrada: √9000 ≈ 94.87 m/s.',
    ],
    derivationLatex: [
      'v = \\sqrt{\\frac{T}{\\mu}} = \\sqrt{\\frac{90}{0.010}} \\approx 94.87\\ \\text{m/s}',
    ],
    parameterizable: true,
  },
  {
    id: 'prob-sound-doppler',
    moduleId: 'waves-sound-doppler',
    branch: 'Ondas y Óptica',
    difficulty: 'Intermedio',
    title: 'Corrimiento Doppler en acercamiento',
    prompt:
      'Una sirena emite a f = 500 Hz acercándose a vS = 34 m/s hacia un observador en reposo (velocidad del sonido v = 340 m/s). Calcula la frecuencia percibida f′.',
    kind: 'numeric',
    unit: 'Hz',
    expectedValue: 555.56,
    tolerancePercent: 2.0,
    hint: 'Con la fuente acercándose usa f′ = f · v / (v − vS).',
    hints: [
      'Fórmula clave: f′ = f · v / (v − vS).',
      'El denominador se reduce: 340 − 34 = 306 m/s.',
      'Evalúa: 500 × (340 / 306) ≈ 555.6 Hz.',
    ],
    derivationLatex: [
      'f\' = 500\\left(\\frac{340}{340 - 34}\\right) \\approx 555.56\\ \\text{Hz}',
    ],
    parameterizable: true,
  },
  {
    id: 'prob-thermo-gas',
    moduleId: 'thermo-temperature-first-law',
    branch: 'Termodinámica',
    difficulty: 'Fundamental',
    title: 'Presión de un gas ideal en cilindro',
    prompt:
      'Un cilindro rígido de V = 4.0 L (0.004 m³) contiene n = 1.0 mol de gas ideal a T = 300 K (R = 8.314 J/mol·K). Calcula la presión P en kPa.',
    kind: 'numeric',
    unit: 'kPa',
    expectedValue: 623.55,
    tolerancePercent: 2.5,
    hint: 'Usa P = n R T / V y convierte Pa a kPa dividiendo entre 1000.',
    hints: [
      'Fórmula clave: P = n R T / V.',
      'Convierte V a m³: 4.0 L = 4.0 × 10⁻³ m³.',
      'Evalúa: (1.0 × 8.314 × 300) / 0.004 = 623 550 Pa = 623.55 kPa.',
    ],
    derivationLatex: [
      'P = \\frac{n R T}{V} = \\frac{1.0 \\cdot 8.314 \\cdot 300}{0.004} = 623.55\\ \\text{kPa}',
    ],
    parameterizable: true,
  },
  {
    id: 'prob-thermo-carnot',
    moduleId: 'thermo-entropy-second-law',
    branch: 'Termodinámica',
    difficulty: 'Fundamental',
    title: 'Rendimiento ideal de Carnot',
    prompt:
      'Una máquina térmica reversible opera entre TH = 600 K y TC = 300 K. ¿Cuál es su eficiencia máxima ηC en porcentaje (%)?',
    kind: 'numeric',
    unit: '%',
    expectedValue: 50.0,
    tolerancePercent: 1.5,
    hint: 'Aplica ηC = (1 − TC / TH) × 100%.',
    hints: [
      'Fórmula clave: ηC = 1 − TC / TH.',
      'Calcula el cociente TC / TH = 300 / 600 = 0.50.',
      'Resta de 1 y multiplica por 100 para expresar en %.',
    ],
    derivationLatex: [
      '\\eta_C = \\left(1 - \\frac{300}{600}\\right) \\times 100\\% = 50.0\\%',
    ],
    parameterizable: true,
  },
  {
    id: 'prob-em-cap-energy',
    moduleId: 'em-electrostatics-gauss',
    branch: 'Electromagnetismo',
    difficulty: 'Fundamental',
    title: 'Energía almacenada en un capacitor',
    prompt:
      'Un capacitor de C = 200 μF (2.0 × 10⁻⁴ F) se carga hasta ΔV = 100 V. Calcula la energía electrostática almacenada U en joules.',
    kind: 'numeric',
    unit: 'J',
    expectedValue: 1.0,
    tolerancePercent: 2.0,
    hint: 'Aplica U = ½ C V² convirtiendo μF a F.',
    hints: [
      'Fórmula clave: U = ½ C V².',
      'Convierte C = 200 × 10⁻⁶ F = 2.0 × 10⁻⁴ F.',
      'Sustituye: U = 0.5 × 2.0 × 10⁻⁴ × 100² = 1.0 J.',
    ],
    derivationLatex: [
      'U = \\tfrac{1}{2} C V^2 = 0.5 \\cdot (2.0\\times 10^{-4}) \\cdot 100^2 = 1.0\\ \\text{J}',
    ],
    parameterizable: true,
  },
  {
    id: 'prob-lorentz-larmor',
    moduleId: 'electromagnetism-lorentz',
    branch: 'Electromagnetismo',
    difficulty: 'Intermedio',
    title: 'Radio de Larmor en campo magnético',
    prompt:
      'Una partícula con q/m = 2.0 C/kg ingresa perpendicularmente con v⊥ = 12 m/s en B = 1.5 T (E = 0). Calcula el radio de Larmor rL.',
    kind: 'numeric',
    unit: 'm',
    expectedValue: 4.0,
    tolerancePercent: 2.5,
    hint: 'Aplica rL = v⊥ / ((q/m) · B).',
    hints: [
      'Fórmula clave: ωc = (|q|/m) B y rL = v⊥ / ωc.',
      'Calcula ωc = 2.0 × 1.5 = 3.0 rad/s.',
      'Divide v⊥ / ωc = 12 / 3.0 = 4.0 m.',
    ],
    derivationLatex: [
      '\\omega_c = 2.0 \\cdot 1.5 = 3.0\\ \\text{rad/s},\\qquad r_L = \\frac{12}{3.0} = 4.0\\ \\text{m}',
    ],
    parameterizable: true,
  },
  {
    id: 'prob-em-faraday',
    moduleId: 'em-faraday-maxwell',
    branch: 'Electromagnetismo',
    difficulty: 'Intermedio',
    title: 'Fuerza electromotriz inducida (Faraday)',
    prompt:
      'Una bobina de N = 50 espiras experimenta un cambio uniforme de flujo magnético ΔΦB = 0.040 Wb en Δt = 0.20 s. Calcula la magnitud de la fem inducida |ε|.',
    kind: 'numeric',
    unit: 'V',
    expectedValue: 10.0,
    tolerancePercent: 2.0,
    hint: 'Aplica |ε| = N · |ΔΦB / Δt|.',
    hints: [
      'Fórmula clave: |ε| = N · |ΔΦB / Δt|.',
      'Tasa de cambio de flujo: 0.040 / 0.20 = 0.20 Wb/s.',
      'Multiplica por N = 50 espiras: 50 × 0.20 = 10.0 V.',
    ],
    derivationLatex: [
      '|\\mathcal{E}| = N\\left|\\frac{\\Delta\\Phi_B}{\\Delta t}\\right| = 50 \\cdot \\frac{0.040}{0.20} = 10.0\\ \\text{V}',
    ],
    parameterizable: true,
  },
  {
    id: 'prob-optics-lens',
    moduleId: 'optics-geometric',
    branch: 'Ondas y Óptica',
    difficulty: 'Intermedio',
    title: 'Imagen en lente convergente',
    prompt:
      'Un objeto se coloca a s = 30 cm frente a una lente convergente de distancia focal f = 12 cm. Calcula la distancia imagen s′.',
    kind: 'numeric',
    unit: 'cm',
    expectedValue: 20.0,
    tolerancePercent: 2.0,
    hint: 'Despeja 1/s′ = 1/f − 1/s.',
    hints: [
      'Fórmula clave: 1/s + 1/s′ = 1/f.',
      'Resta fracciones: 1/12 − 1/30 = (5 − 2) / 60 = 3 / 60.',
      'Invierte el resultado: s′ = 60 / 3 = 20 cm.',
    ],
    derivationLatex: [
      '\\frac{1}{s\'} = \\frac{1}{12} - \\frac{1}{30} = \\frac{1}{20} \\implies s\' = 20.0\\ \\text{cm}',
    ],
    parameterizable: true,
  },
  {
    id: 'prob-optics-young',
    moduleId: 'optics-diffraction',
    branch: 'Ondas y Óptica',
    difficulty: 'Avanzado',
    title: 'Condición de interferencia de Young',
    prompt:
      'En el experimento de doble rendija de Young con separación d y longitud de onda λ, ¿cuál relación determina la posición angular del primer máximo brillante (m = 1)?',
    kind: 'choice',
    choices: ['d sen θ = λ / 2', 'd sen θ = λ', 'd cos θ = λ', 'd tan θ = 2λ'],
    correctChoiceIndex: 1,
    hint: 'Un máximo constructivo exige una diferencia de camino igual a un número entero de longitudes de onda.',
    hints: [
      'La diferencia de camino geométrica entre ambas rendijas es Δr = d sen θ.',
      'Para interferencia constructiva se requiere Δr = m λ (m ∈ ℤ).',
      'Para el primer máximo lateral (m = 1), d sen θ = λ.',
    ],
    derivationLatex: [
      '\\Delta r = d\\sin\\theta = m\\lambda \\xrightarrow{m=1} d\\sin\\theta = \\lambda',
    ],
  },
  {
    id: 'prob-modern-lorentz-gamma',
    moduleId: 'modern-relativity-quantum',
    branch: 'Moderna y Lab',
    difficulty: 'Intermedio',
    title: 'Factor relativista de Lorentz',
    prompt:
      'Un muón cósmico viaja a v = 0.80 c respecto al laboratorio. Calcula su factor de Lorentz γ.',
    kind: 'numeric',
    unit: 'adim.',
    expectedValue: 1.67,
    tolerancePercent: 2.0,
    hint: 'Calcula γ = 1 / √(1 − β²).',
    hints: [
      'Fórmula clave: γ = 1 / √(1 − (v/c)²).',
      'Eleva β = 0.80 al cuadrado: 1 − 0.64 = 0.36.',
      'Raíz cuadrada de 0.36 es 0.60; invierte 1 / 0.60 ≈ 1.67.',
    ],
    derivationLatex: [
      '\\gamma = \\frac{1}{\\sqrt{1 - 0.80^2}} = \\frac{1}{0.60} \\approx 1.67',
    ],
    parameterizable: true,
  },
  {
    id: 'prob-lab-quad',
    moduleId: 'experimental-analysis',
    branch: 'Moderna y Lab',
    difficulty: 'Avanzado',
    title: 'Extracción de g desde regresión cuadrática',
    prompt:
      'El ajuste de un video de caída libre arroja y(t) = 1.82 − 0.14t − 4.89t² (SI). ¿Qué gravedad experimental g_exp implica?',
    kind: 'numeric',
    unit: 'm/s²',
    expectedValue: 9.78,
    tolerancePercent: 1.5,
    hint: 'Compara el coeficiente cuadrático c₂ con −½ g.',
    hints: [
      'Modelo cinemático: y(t) = y₀ + v₀y t − ½ g t².',
      'Identifica c₂ = −½ g = −4.89 m/s².',
      'Despeja g_exp = −2 c₂ = 9.78 m/s².',
    ],
    derivationLatex: [
      'c_2 = -\\tfrac{1}{2}g = -4.89\\ \\text{m/s}^2 \\implies g_{\\text{exp}} = -2 c_2 = 9.78\\ \\text{m/s}^2',
    ],
    parameterizable: true,
  },
];

function seededUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function generateProblemVariant(problem: PhysicsProblem, variantSeed: number): PhysicsProblem {
  if (!problem.parameterizable || variantSeed <= 0) return problem;

  const u1 = seededUnit(variantSeed * 7 + 1);
  const u2 = seededUnit(variantSeed * 13 + 3);
  const g = 9.81;

  switch (problem.id) {
    case 'prob-vec-mag': {
      const triples: [number, number, number][] = [
        [2, 3, 6],
        [4, 4, 7],
        [6, 8, 24],
        [1, 4, 8],
        [2, 6, 9],
      ];
      const [x, y, z] = triples[Math.floor(u1 * triples.length)];
      const mag = Math.hypot(x, y, z);
      return {
        ...problem,
        prompt: `Un sensor registra un desplazamiento Δr = (${x}.0 î + ${y}.0 ĵ + ${z}.0 k̂) m. Calcula la magnitud |Δr|.`,
        expectedValue: Number(mag.toFixed(2)),
        derivationLatex: [
          `|\\Delta\\vec{r}| = \\sqrt{${x}^2 + ${y}^2 + ${z}^2} = ${mag.toFixed(2)}\\ \\text{m}`,
        ],
      };
    }
    case 'prob-proj-range': {
      const v0 = Math.round(14 + u1 * 22);
      const angle = [30, 35, 45, 55, 60][Math.floor(u2 * 5)];
      const range = (v0 * v0 * Math.sin((2 * angle * Math.PI) / 180)) / g;
      return {
        ...problem,
        prompt: `Un proyectil se lanza desde el suelo (y₀ = 0) con v₀ = ${v0} m/s y θ = ${angle}° (g = 9.81 m/s²). Calcula el alcance horizontal R.`,
        expectedValue: Number(range.toFixed(2)),
        derivationLatex: [
          `R = \\frac{${v0}^2 \\cdot \\sin(${2 * angle}^\\circ)}{9.81} \\approx ${range.toFixed(2)}\\ \\text{m}`,
        ],
      };
    }
    case 'prob-newton-incline': {
      const alpha = [25, 30, 35, 40, 45][Math.floor(u1 * 5)];
      const muK = Number((0.12 + u2 * 0.2).toFixed(2));
      const rad = (alpha * Math.PI) / 180;
      const a = g * (Math.sin(rad) - muK * Math.cos(rad));
      return {
        ...problem,
        prompt: `Un bloque desciende por un plano inclinado de α = ${alpha}° con fricción cinética μk = ${muK.toFixed(2)} (g = 9.81 m/s²). Calcula su aceleración paralela al plano.`,
        expectedValue: Number(a.toFixed(2)),
        derivationLatex: [
          `a = 9.81(\\sin ${alpha}^\\circ - ${muK.toFixed(2)}\\cos ${alpha}^\\circ) \\approx ${a.toFixed(2)}\\ \\text{m/s}^2`,
        ],
      };
    }
    case 'prob-work-spring': {
      const m = [0.4, 0.5, 0.8, 1.0][Math.floor(u1 * 4)];
      const k = [160, 200, 320, 400][Math.floor(u2 * 4)];
      const x = Number((0.15 + u1 * 0.2).toFixed(2));
      const v = x * Math.sqrt(k / m);
      return {
        ...problem,
        prompt: `Un bloque de masa m = ${m.toFixed(1)} kg comprime x = ${x.toFixed(2)} m un resorte de constante k = ${k} N/m sin roce. ¿Con qué rapidez sale despedido?`,
        expectedValue: Number(v.toFixed(2)),
        derivationLatex: [
          `v = ${x.toFixed(2)}\\sqrt{\\frac{${k}}{${m.toFixed(1)}}} \\approx ${v.toFixed(2)}\\ \\text{m/s}`,
        ],
      };
    }
    case 'prob-rot-torque': {
      const m1 = [1.5, 2.0, 2.5, 3.0][Math.floor(u1 * 4)];
      const m2 = [3.0, 4.0, 5.0, 6.0][Math.floor(u2 * 4)];
      const v1 = Math.round(4 + u1 * 8);
      const vf = (m1 * v1) / (m1 + m2);
      return {
        ...problem,
        prompt: `Un carro de m₁ = ${m1.toFixed(1)} kg a v₁ = ${v1} m/s choca y queda unido a otro en reposo de m₂ = ${m2.toFixed(1)} kg. Calcula la rapidez común tras el impacto.`,
        expectedValue: Number(vf.toFixed(2)),
        derivationLatex: [
          `v_f = \\frac{${m1.toFixed(1)} \\cdot ${v1}}{${(m1 + m2).toFixed(1)}} \\approx ${vf.toFixed(2)}\\ \\text{m/s}`,
        ],
      };
    }
    case 'prob-orbit-kepler': {
      const mu = [250, 360, 480, 625, 720][Math.floor(u1 * 5)];
      const r = [9, 10, 12, 16, 20][Math.floor(u2 * 5)];
      const vc = Math.sqrt(mu / r);
      return {
        ...problem,
        prompt: `En un sistema con μ = ${mu} (unidades escaladas), un satélite orbita circularmente a radio r = ${r}. Calcula su rapidez orbital vc.`,
        expectedValue: Number(vc.toFixed(2)),
        derivationLatex: [`v_c = \\sqrt{\\frac{${mu}}{${r}}} \\approx ${vc.toFixed(2)}\\ \\text{u/s}`],
      };
    }
    case 'prob-pend-period': {
      const L = Number((0.8 + u1 * 2.4).toFixed(2));
      const T = 2 * Math.PI * Math.sqrt(L / g);
      return {
        ...problem,
        prompt: `Un péndulo simple de longitud L = ${L.toFixed(2)} m oscila con pequeña amplitud donde g = 9.81 m/s². ¿Cuál es su periodo T?`,
        expectedValue: Number(T.toFixed(2)),
        derivationLatex: [`T = 2\\pi\\sqrt{\\frac{${L.toFixed(2)}}{9.81}} \\approx ${T.toFixed(2)}\\ \\text{s}`],
      };
    }
    case 'prob-wave-speed': {
      const T = [64, 80, 100, 144][Math.floor(u1 * 4)];
      const mu = [0.008, 0.01, 0.016, 0.02][Math.floor(u2 * 4)];
      const v = Math.sqrt(T / mu);
      return {
        ...problem,
        prompt: `Una cuerda de densidad lineal μ = ${mu} kg/m está bajo una tensión T = ${T} N. Calcula la rapidez de propagación de una onda transversal.`,
        expectedValue: Number(v.toFixed(2)),
        derivationLatex: [`v = \\sqrt{\\frac{${T}}{${mu}}} \\approx ${v.toFixed(2)}\\ \\text{m/s}`],
      };
    }
    case 'prob-sound-doppler': {
      const f = [440, 500, 600, 720][Math.floor(u1 * 4)];
      const vs = [20, 28, 34, 42][Math.floor(u2 * 4)];
      const fp = (f * 340) / (340 - vs);
      return {
        ...problem,
        prompt: `Una sirena emite a f = ${f} Hz acercándose a vS = ${vs} m/s hacia un observador en reposo (v = 340 m/s). Calcula la frecuencia percibida f′.`,
        expectedValue: Number(fp.toFixed(2)),
        derivationLatex: [`f' = ${f}\\left(\\frac{340}{340 - ${vs}}\\right) \\approx ${fp.toFixed(2)}\\ \\text{Hz}`],
      };
    }
    case 'prob-thermo-gas': {
      const vL = [2.0, 3.0, 5.0, 6.0][Math.floor(u1 * 4)];
      const tempK = [280, 320, 360, 420][Math.floor(u2 * 4)];
      const n = 1.5;
      const pKPa = (n * 8.314 * tempK) / vL;
      return {
        ...problem,
        prompt: `Un cilindro rígido de V = ${vL.toFixed(1)} L contiene n = ${n} mol de gas ideal a T = ${tempK} K (R = 8.314 J/mol·K). Calcula la presión P en kPa.`,
        expectedValue: Number(pKPa.toFixed(2)),
        derivationLatex: [`P = \\frac{${n} \\cdot 8.314 \\cdot ${tempK}}{${(vL / 1000).toFixed(3)}} \\approx ${pKPa.toFixed(2)}\\ \\text{kPa}`],
      };
    }
    case 'prob-thermo-carnot': {
      const tC = [260, 280, 300, 320, 350][Math.floor(u1 * 5)];
      const tH = tC + [200, 250, 300, 400, 500][Math.floor(u2 * 5)];
      const eff = (1 - tC / tH) * 100;
      return {
        ...problem,
        prompt: `Una máquina térmica reversible opera entre TH = ${tH} K y TC = ${tC} K. ¿Cuál es su eficiencia máxima ηC en porcentaje (%)?`,
        expectedValue: Number(eff.toFixed(1)),
        derivationLatex: [`\\eta_C = \\left(1 - \\frac{${tC}}{${tH}}\\right)\\times 100\\% \\approx ${eff.toFixed(1)}\\%`],
      };
    }
    case 'prob-em-cap-energy': {
      const cUf = [100, 150, 250, 400][Math.floor(u1 * 4)];
      const volts = [80, 100, 120, 150][Math.floor(u2 * 4)];
      const U = 0.5 * (cUf * 1e-6) * volts * volts;
      return {
        ...problem,
        prompt: `Un capacitor de C = ${cUf} μF se carga hasta ΔV = ${volts} V. Calcula la energía almacenada U en joules.`,
        expectedValue: Number(U.toFixed(2)),
        derivationLatex: [`U = \\tfrac{1}{2}(${cUf}\\times 10^{-6})(${volts}^2) \\approx ${U.toFixed(2)}\\ \\text{J}`],
      };
    }
    case 'prob-lorentz-larmor': {
      const qm = Number((1.0 + u1 * 3.0).toFixed(1));
      const B = Number((0.8 + u2 * 2.2).toFixed(1));
      const vPerp = Math.round(8 + u1 * 12);
      const rL = vPerp / (qm * B);
      return {
        ...problem,
        prompt: `Una partícula con q/m = ${qm.toFixed(1)} C/kg ingresa perpendicularmente con v⊥ = ${vPerp} m/s en B = ${B.toFixed(1)} T (E = 0). Calcula rL.`,
        expectedValue: Number(rL.toFixed(2)),
        derivationLatex: [`r_L = \\frac{${vPerp}}{${qm.toFixed(1)} \\cdot ${B.toFixed(1)}} \\approx ${rL.toFixed(2)}\\ \\text{m}`],
      };
    }
    case 'prob-em-faraday': {
      const N = [40, 60, 80, 100][Math.floor(u1 * 4)];
      const dPhi = Number((0.02 + u2 * 0.06).toFixed(3));
      const dt = [0.1, 0.2, 0.25][Math.floor(u1 * 3)];
      const emf = (N * dPhi) / dt;
      return {
        ...problem,
        prompt: `Una bobina de N = ${N} espiras experimenta un cambio de flujo ΔΦB = ${dPhi} Wb en Δt = ${dt} s. Calcula la magnitud de la fem inducida |ε|.`,
        expectedValue: Number(emf.toFixed(2)),
        derivationLatex: [`|\\mathcal{E}| = ${N}\\cdot\\frac{${dPhi}}{${dt}} \\approx ${emf.toFixed(2)}\\ \\text{V}`],
      };
    }
    case 'prob-optics-lens': {
      const f = [10, 12, 15, 18][Math.floor(u1 * 4)];
      const s = f * 2 + Math.round(6 + u2 * 18);
      const sPrime = 1 / (1 / f - 1 / s);
      return {
        ...problem,
        prompt: `Un objeto se coloca a s = ${s} cm frente a una lente convergente de distancia focal f = ${f} cm. Calcula la distancia imagen s′.`,
        expectedValue: Number(sPrime.toFixed(2)),
        derivationLatex: [`\\frac{1}{s'} = \\frac{1}{${f}} - \\frac{1}{${s}} \\implies s' \\approx ${sPrime.toFixed(2)}\\ \\text{cm}`],
      };
    }
    case 'prob-modern-lorentz-gamma': {
      const beta = [0.6, 0.7, 0.75, 0.85, 0.9][Math.floor(u1 * 5)];
      const gamma = 1 / Math.sqrt(1 - beta * beta);
      return {
        ...problem,
        prompt: `Un muón cósmico viaja a v = ${beta.toFixed(2)} c respecto al laboratorio. Calcula su factor de Lorentz γ.`,
        expectedValue: Number(gamma.toFixed(2)),
        derivationLatex: [`\\gamma = \\frac{1}{\\sqrt{1 - ${beta.toFixed(2)}^2}} \\approx ${gamma.toFixed(2)}`],
      };
    }
    case 'prob-lab-quad': {
      const c2 = -Number((4.72 + u1 * 0.35).toFixed(2));
      const gExp = -2 * c2;
      return {
        ...problem,
        prompt: `El ajuste de un video de caída libre arroja y(t) = 1.90 − 0.12t − ${Math.abs(c2).toFixed(2)}t² (SI). ¿Qué gravedad experimental g_exp implica?`,
        expectedValue: Number(gExp.toFixed(2)),
        derivationLatex: [`g_{\\text{exp}} = -2(${c2.toFixed(2)}) = ${gExp.toFixed(2)}\\ \\text{m/s}^2`],
      };
    }
    default:
      return problem;
  }
}

export interface EvaluationResult {
  correct: boolean;
  normalizedAnswer: string;
  message: string;
}

export function evaluateProblemAnswer(
  problem: PhysicsProblem,
  rawAnswer: string | number
): EvaluationResult {
  if (problem.kind === 'choice') {
    const selectedIndex = typeof rawAnswer === 'number' ? rawAnswer : Number.parseInt(rawAnswer, 10);
    const correct = selectedIndex === problem.correctChoiceIndex;
    return {
      correct,
      normalizedAnswer: Number.isFinite(selectedIndex) ? String(selectedIndex) : '',
      message: correct ? 'Correcto.' : 'Revisa el principio físico o despliega una pista.',
    };
  }

  const parsed = parseDimensionalAnswer(String(rawAnswer), problem.unit);
  if (!parsed) {
    return {
      correct: false,
      normalizedAnswer: String(rawAnswer).slice(0, 64),
      message: 'Introduce un número válido (puedes incluir unidad, ej. 40.8 m o 4080 cm).',
    };
  }

  if (parsed.dimensionMismatch || parsed.convertedValue === null) {
    return {
      correct: false,
      normalizedAnswer: String(rawAnswer).slice(0, 64),
      message: `Dimensión incompatible (${parsed.unit}). Se esperaba una unidad equivalente a ${problem.unit}.`,
    };
  }

  const numeric = parsed.convertedValue;
  const expected = problem.expectedValue ?? 0;
  const tolPct = problem.tolerancePercent ?? 2.5;
  const absTol = Math.max(0.02, Math.abs(expected) * (tolPct / 100));
  const diff = Math.abs(numeric - expected);
  const correct = diff <= absTol;

  const unitConversionNote =
    parsed.unit && problem.unit && parsed.unit.toLowerCase() !== problem.unit.toLowerCase()
      ? ` = ${numeric.toFixed(2)} ${problem.unit}`
      : '';

  return {
    correct,
    normalizedAnswer: numeric.toFixed(3),
    message: correct
      ? `Correcto (${parsed.value}${parsed.unit ? ` ${parsed.unit}` : ` ${problem.unit ?? ''}`}${unitConversionNote}).`
      : `Diferencia de ${diff.toFixed(2)} ${problem.unit ?? ''}. Revisa unidades o despliega una pista.`,
  };
}
