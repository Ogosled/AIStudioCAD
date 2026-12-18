/**
 * Structured, textbook-grade theory content for ArtPhysics chapters.
 * Designed as an extensible schema so Chapters 1..18 can each plug into
 * the same interactive reader without duplicating layout components.
 */

import type { ChapterDiagramId } from '../components/theory/ChapterDiagrams';
import { PART1_CHAPTERS } from './chapters/part1Mechanics';
import { PART2_CHAPTERS } from './chapters/part2Waves';
import { PART3_CHAPTERS } from './chapters/part3Thermo';
import { PART4_CHAPTERS } from './chapters/part4EM';
import { PART5_CHAPTERS } from './chapters/part5Optics';
import { PART6_CHAPTERS } from './chapters/part6Modern';
import { applyChapterExpansion, type ChapterPatch } from './chapters/expandChapter';
import { PART1_EXPANSIONS } from './chapters/expansionsPart1';
import { PART23_EXPANSIONS } from './chapters/expansionsPart23';
import { PART456_EXPANSIONS } from './chapters/expansionsPart456';

export type InteractiveWidgetId =
  | 'ch1-uncertainty-budget'
  | 'ch1-dimensional-checker'
  | 'ch1-vector-bench-sum'
  | 'ch1-vector-bench-products'
  | 'ch2-kinematics-calculus'
  | 'ch2-projectile-drag'
  | 'ch2-terminal-velocity'
  | 'ch3-atwood-lab'
  | 'ch3-inclined-fbd'
  | 'ch3-banked-curve'
  | 'ch4-energy-roller'
  | 'ch5-collision-lab'
  | 'ch6-orbit-kepler'
  | 'ch7-shm-phase'
  | 'ch8-standing-wave'
  | 'ch9-doppler-decibel'
  | 'ch10-pv-process'
  | 'ch11-carnot-entropy'
  | 'ch12-gauss-shell'
  | 'ch13-lorentz-cyclotron'
  | 'ch14-faraday-induction'
  | 'ch15-snell-lens'
  | 'ch16-young-diffraction'
  | 'ch17-relativity-photo'
  | 'ch18-residuals-fit';

export interface ChapterFigure {
  number: string;
  src?: string;
  diagram?: ChapterDiagramId;
  alt: string;
  caption: string;
}

export interface ChapterTable {
  caption: string;
  headers: string[];
  rows: string[][];
  latexColumns?: number[];
}

export interface ChapterEquationBlock {
  label: string;
  latex: string;
  note?: string;
}

export interface ChapterHistoricalNote {
  year: string;
  title: string;
  body: string;
  citation: string;
}

export interface WorkedExampleStep {
  title: string;
  explanation: string;
  latex?: string;
}

export interface ChapterWorkedExample {
  id: string;
  number: string;
  title: string;
  statement: string;
  steps: WorkedExampleStep[];
  finalAnswerLatex: string;
}

export interface ChapterConceptCheck {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanations: string[];
}

export interface ChapterCommonError {
  wrong: string;
  why: string;
  fix: string;
}

export interface ChapterReference {
  id: string;
  citation: string;
}

export interface ChapterSection {
  id: string;
  number: string;
  title: string;
  paragraphs: string[];
  equations?: ChapterEquationBlock[];
  table?: ChapterTable;
  figure?: ChapterFigure;
  figures?: ChapterFigure[];
  widget?: InteractiveWidgetId;
  historicalNote?: ChapterHistoricalNote;
  example?: ChapterWorkedExample;
  examples?: ChapterWorkedExample[];
  conceptCheck?: ChapterConceptCheck;
}

export interface RichChapterContent {
  chapterId: string;
  readingMinutes: number;
  lead: string;
  sections: ChapterSection[];
  commonErrors: ChapterCommonError[];
  references: ChapterReference[];
}

const BASE_CHAPTER_CONTENT_MAP: Record<string, RichChapterContent> = {
  'mech-measurement-vectors': {
    chapterId: 'mech-measurement-vectors',
    readingMinutes: 18,
    lead: 'Una ley física solo puede contrastarse en el laboratorio cuando sus magnitudes tienen patrones definidos, cotas de incertidumbre explícitas y reglas de transformación independientes del observador.',
    sections: [
      {
        id: 'sec-1-1',
        number: '1.1',
        title: 'Patrones de medida y el Sistema Internacional',
        paragraphs: [
          'Medir una magnitud física consiste en compararla con una unidad de referencia y expresar el resultado como un número real acompañado de esa unidad. Sin el símbolo de unidad, un número carece de significado físico: 9.81 m/s² describe la aceleración gravitacional terrestre a nivel del mar, mientras que 9.81 cm/s² corresponde a un centésimo de ese valor.',
          'Hasta mayo de 2019, el kilogramo era la única unidad básica del Sistema Internacional (SI) ligada a un objeto material: un cilindro de aleación platino-iridio guardado en el Bureau International des Poids et Mesures (BIPM) en Sèvres desde 1889. Las comparaciones periódicas contra sus copias oficiales mostraron derivas del orden de 50 µg a lo largo de un siglo, un problema insostenible para la metrología de precisión (BIPM, 2019).',
          'En la 26.ª Conferencia General de Pesas y Medidas entró en vigor la reforma del SI vigente desde el 20 de mayo de 2019. A partir de esa fecha, las siete unidades básicas se definen fijando el valor numérico exacto de siete constantes físicas universales. La constante de Planck h, por ejemplo, fija ahora la escala de masa mediante dispositivos electromecánicos como la balanza de Kibble, donde el peso mg de una masa de prueba se equilibra contra una fuerza electromagnética calibrada con estándares cuánticos de tensión y resistencia (BIPM, 2019; Halliday, Resnick y Krane, 2002).',
          'En mecánica y electromagnetismo todavía aparecen textos en el sistema CGS (centímetro, gramo, segundo), donde la fuerza se mide en dinas (1 dyn = 10⁻⁵ N) y la energía en ergios (1 erg = 10⁻⁷ J). La conversión entre sistemas se reduce a multiplicar por factores de unidad iguales a 1 y cancelar símbolos algebraicamente.',
        ],
        figure: {
          number: 'Figura 1.1',
          src: '/src/assets/images/ch1_si_metrology_1797512403109.jpg',
          alt: 'Banco óptico de metrología moderna con bobina electromagnética, cilindro metálico e interferómetro láser',
          caption:
            'Esquema fotográfico inspirado en una balanza de Kibble con interferometría láser: la relación entre potencia mecánica y eléctrica fija el kilogramo a partir del valor exacto de h (BIPM, 2019).',
        },
        table: {
          caption: 'Tabla 1.1 · Las siete constantes definitorias exactas del SI (BIPM, 9.ª ed., 2019)',
          headers: ['Constante', 'Símbolo', 'Valor exacto asignado', 'Unidad vinculada'],
          latexColumns: [1, 2],
          rows: [
            ['Transición hiperfina de $^{133}\\text{Cs}$', '\\Delta\\nu_{\\text{Cs}}', '9\\,192\\,631\\,770\\ \\text{Hz}', 'Segundo ($\\text{s}$)'],
            ['Rapidez de la luz en el vacío', 'c', '299\\,792\\,458\\ \\text{m/s}', 'Metro ($\\text{m}$)'],
            ['Constante de Planck', 'h', '6.626\\,070\\,15\\times 10^{-34}\\ \\text{J}\\cdot\\text{s}', 'Kilogramo ($\\text{kg}$)'],
            ['Carga elemental', 'e', '1.602\\,176\\,634\\times 10^{-19}\\ \\text{C}', 'Amperio ($\\text{A}$)'],
            ['Constante de Boltzmann', 'k', '1.380\\,649\\times 10^{-23}\\ \\text{J/K}', 'Kelvin ($\\text{K}$)'],
            ['Constante de Avogadro', 'N_A', '6.022\\,140\\,76\\times 10^{23}\\ \\text{mol}^{-1}', 'Mol ($\\text{mol}$)'],
            ['Eficacia luminosa ($540\\ \\text{THz}$)', 'K_{\\text{cd}}', '683\\ \\text{lm/W}', 'Candela ($\\text{cd}$)'],
          ],
        },
        historicalNote: {
          year: '1999',
          title: 'Mars Climate Orbiter: el costo de mezclar sistemas de unidades',
          body: 'El 23 de septiembre de 1999 la sonda Mars Climate Orbiter de la NASA se desintegró al entrar en la atmósfera marciana a 57 km de altitud en lugar de los 226 km previstos. La junta investigadora determinó que un módulo de software en tierra entregaba el impulso de los propulsores en libras-fuerza por segundo (lbf·s), mientras el programa de navegación esperaba newton por segundo (N·s). La diferencia de un factor 4.448 se acumuló durante nueve meses de crucero interplanetario.',
          citation: 'NASA Mars Climate Orbiter Mishap Investigation Board, Phase I Report (1999).',
        },
        conceptCheck: {
          id: 'chk-1-1',
          question:
            'Si un láser se desplaza en el vacío durante exactamente 10.0 ns (10⁻⁸ s), ¿cuál es la distancia recorrida según la definición exacta de c en el SI?',
          options: ['0.300 m', '2.998 m', '29.98 m', '299.8 m'],
          correctIndex: 1,
          explanations: [
            '0.300 m corresponde a 1.0 ns, un factor 10 menor.',
            'Correcto: d = c·Δt = (2.99792458 × 10⁸ m/s)(1.00 × 10⁻⁸ s) = 2.9979 m ≈ 2.998 m.',
            '29.98 m corresponde a 100 ns.',
            '299.8 m corresponde a 1.0 µs.',
          ],
        },
      },
      {
        id: 'sec-1-2',
        number: '1.2',
        title: 'Cifras significativas e incertidumbre experimental',
        paragraphs: [
          'Ninguna medición directa produce un número real con infinitos decimales. Todo resultado experimental se informa como x ± δx, donde x es la mejor estimación y δx cuantifica el intervalo en el que se espera hallar el valor verdadero (Taylor, 1997; JCGM 100:2008). En la práctica de laboratorio conviene distinguir dos fuentes de error: los errores aleatorios fluctúan en signo y magnitud entre repeticiones y disminuyen promediando N lecturas como σ/√N; los errores sistemáticos desplazan todas las lecturas en un mismo sentido, como un calibrador mal puesto a cero, y no desaparecen al repetir la medida.',
          'La exactitud indica qué tan cerca está el promedio medido del valor real; la precisión describe qué tan agrupadas resultan las repeticiones entre sí. Un instrumento puede ser muy preciso y poco exacto si tiene un sesgo de calibración.',
          'Al escribir un resultado final, la incertidumbre δx se redondea habitualmente a una cifra significativa (o a dos si la primera cifra es 1 o 2), y la mejor estimación x se corta en el mismo orden decimal que δx. Por ejemplo, escribir 9.8143 ± 0.14 m/s² es inconsistente; la forma correcta es 9.81 ± 0.14 m/s² (Taylor, 1997).',
          'Cuando una magnitud $f(x_1, x_2, \\dots, x_n)$ se calcula a partir de variables medidas independientes con incertidumbres pequeñas $\\delta x_i$, la aproximación de primer orden de Taylor junto con la suma en cuadratura conduce a la regla general de propagación usada en la Guía para la Expresión de la Incertidumbre de Medida (JCGM 100:2008). Para productos y potencias del tipo $f = C\\,x^a y^b$, esa fórmula adopta una forma compacta en términos de incertidumbres relativas.',
        ],
        equations: [
          {
            label: 'Propagación general en cuadratura',
            latex: '\\delta f = \\sqrt{\\sum_{i=1}^{n} \\left(\\frac{\\partial f}{\\partial x_i}\\,\\delta x_i\\right)^2}',
            note: 'Válida para errores aleatorios independientes y pequeños respecto a xᵢ (Taylor, 1997).',
          },
          {
            label: 'Regla para productos y potencias',
            latex: 'f = C\\,x^{a}\\,y^{b} \\implies \\frac{\\delta f}{|f|} = \\sqrt{\\left(a\\frac{\\delta x}{x}\\right)^2 + \\left(b\\frac{\\delta y}{y}\\right)^2}',
            note: 'El exponente multiplica el error relativo antes de elevar al cuadrado.',
          },
        ],
        figure: {
          number: 'Figura 1.2',
          src: '/src/assets/images/ch1_vernier_uncertainty_1797512404220.jpg',
          alt: 'Calibrador vernier de acero inoxidable midiendo una esfera metálica junto a un micrómetro sobre pizarra',
          caption:
            'Calibrador vernier (resolución 0.05 mm) y micrómetro (0.01 mm). En el Laboratorio de ArtPhysics, el parámetro σ px cumple el mismo papel que la resolución del instrumento al calcular las barras de error de cada punto.',
        },
        widget: 'ch1-uncertainty-budget',
        example: {
          id: 'ex-1-1',
          number: 'Ejemplo 1.1',
          title: 'Densidad de una esfera metálica medida con vernier y balanza',
          statement:
            'Una esfera de acero tiene masa m = 29.40 ± 0.05 g y diámetro D = 19.20 ± 0.05 mm. Calcula su densidad ρ = 6m / (π D³) con su incertidumbre absoluta en kg/m³.',
          steps: [
            {
              title: 'Convertir los datos al Sistema Internacional',
              explanation:
                'Pasamos masa a kilogramos y diámetro a metros antes de evaluar el cociente.',
              latex: 'm = 2.940\\times 10^{-2}\\ \\text{kg},\\quad D = 1.920\\times 10^{-2}\\ \\text{m}',
            },
            {
              title: 'Calcular el valor central de la densidad',
              explanation:
                'Sustituimos en la expresión de volumen esférico V = πD³/6.',
              latex: '\\rho = \\frac{6(2.940\\times 10^{-2})}{\\pi (1.920\\times 10^{-2})^3} = 7933\\ \\text{kg/m}^3',
            },
            {
              title: 'Propagar las incertidumbres relativas en cuadratura',
              explanation:
                'El diámetro entra al cubo, por lo que su error relativo se multiplica por 3.',
              latex: '\\frac{\\delta \\rho}{\\rho} = \\sqrt{\\left(\\frac{0.05}{29.40}\\right)^2 + \\left(3\\cdot\\frac{0.05}{19.20}\\right)^2} = \\sqrt{(0.0017)^2 + (0.0078)^2} = 0.0080',
            },
            {
              title: 'Redondear al orden decimal de δρ',
              explanation:
                'Obtenemos δρ = 0.0080 × 7933 ≈ 63 kg/m³. Redondeando δρ a una cifra significativa (60) o a 6 × 10¹ kg/m³, ajustamos ρ a las decenas.',
              latex: '\\rho = (7.93 \\pm 0.06)\\times 10^{3}\\ \\text{kg/m}^3',
            },
          ],
          finalAnswerLatex: '\\rho = (7.93 \\pm 0.06)\\times 10^{3}\\ \\text{kg/m}^3',
        },
        conceptCheck: {
          id: 'chk-1-2',
          question:
            'Al medir el volumen V = (4/3)πr³ de una esfera, el radio tiene un error relativo del 2%. ¿Cuál es el error relativo aproximado del volumen?',
          options: ['2%', '4%', '6%', '8%'],
          correctIndex: 2,
          explanations: [
            'Solo sería 2% si V dependiera linealmente de r.',
            '4% correspondería a una superficie proporcional a r².',
            'Correcto: como V ∝ r³, el factor de exponente es 3, luego δV/V = 3(δr/r) = 6%.',
            '8% sobreestima la propagación de primer orden (sería 2³ en vez de 3 × 2%).',
          ],
        },
      },
      {
        id: 'sec-1-3',
        number: '1.3',
        title: 'Análisis dimensional y semejanza física',
        paragraphs: [
          'En mecánica clásica toda magnitud puede expresarse como un producto de potencias de tres dimensiones independientes: longitud [L], masa [M] y tiempo [T]. Por ejemplo, la velocidad tiene dimensión [L T⁻¹], la fuerza [M L T⁻²] y la energía [M L² T⁻²].',
          'El principio de homogeneidad dimensional establece que solo pueden sumarse o igualarse términos que posean exactamente las mismas dimensiones. Además, el argumento de funciones trascendentes como sen(x), cos(x), exp(x) o ln(x) debe ser adimensional: en un oscilador armónico x(t) = A cos(ωt + φ), la frecuencia angular ω tiene dimensión [T⁻¹] precisamente para que ωt sea un número puro en radianes.',
          'Edgar Buckingham (1914) formalizó esta propiedad en su teorema Π: si un fenómeno físico relaciona n variables construidas con k dimensiones fundamentales independientes, la ley completa puede reescribirse en función de n − k grupos adimensionales independientes. Cuando n − k = 1, el análisis dimensional determina la forma funcional de la ley salvo una constante numérica adimensional.',
          'Esta técnica sirve tanto para detectar errores algebraicos en medio de una deducción como para estimar leyes de escala cuando las ecuaciones diferenciales completas no tienen solución cerrada.',
        ],
        equations: [
          {
            label: 'Condición de homogeneidad',
            latex: '[X] = [L]^{\\alpha}[M]^{\\beta}[T]^{\\gamma} \\implies \\alpha_{\\text{izq}} = \\alpha_{\\text{der}},\\ \\beta_{\\text{izq}} = \\beta_{\\text{der}},\\ \\gamma_{\\text{izq}} = \\gamma_{\\text{der}}',
            note: 'Tres ecuaciones lineales para determinar hasta tres exponentes desconocidos.',
          },
          {
            label: 'Teorema Π de Buckingham (1914)',
            latex: 'f(q_1, q_2, \\dots, q_n) = 0 \\iff \\Phi(\\Pi_1, \\Pi_2, \\dots, \\Pi_{n-k}) = 0',
            note: 'Cada grupo Πⱼ es adimensional: [Πⱼ] = [L⁰ M⁰ T⁰].',
          },
        ],
        widget: 'ch1-dimensional-checker',
        historicalNote: {
          year: '1950',
          title: 'G. I. Taylor y la energía de la prueba Trinity',
          body: 'En 1950 la revista Life publicó fotografías desclasificadas con escala temporal y espacial de la explosión nuclear Trinity (1945), pero mantuvo secreta la energía liberada E. El físico británico Geoffrey Ingram Taylor asumió que el radio R(t) de la onda de choque solo dependía de E ([M L² T⁻²]), el tiempo t ([T]) y la densidad del aire ρ₀ ([M L⁻³]). Por análisis dimensional obtuvo R(t) = S · (E t² / ρ₀)^(1/5). Al graficar log R frente a log t midió una recta exacta de pendiente 2/5 y estimó E ≈ 7.1 × 10¹³ J (17 kilotones de TNT), a pocos puntos porcentuales del valor clasificado.',
          citation: 'G. I. Taylor, Proc. R. Soc. Lond. A 201, 175–186 (1950).',
        },
        example: {
          id: 'ex-1-2',
          number: 'Ejemplo 1.2',
          title: 'Escala del periodo orbital a partir de la ley de gravitación',
          statement:
            'Supón que el periodo T de un satélite en órbita circular depende del radio orbital r, la masa del planeta M y la constante gravitacional G ([G] = [L³ M⁻¹ T⁻²]). Encuentra la relación entre T y r.',
          steps: [
            {
              title: 'Plantear el producto de potencias',
              explanation:
                'Proponemos T = k · r^a M^b G^c con k adimensional.',
              latex: '[T] = [L]^a [M]^b ([L]^3 [M]^{-1} [T]^{-2})^c = [L]^{a+3c}[M]^{b-c}[T]^{-2c}',
            },
            {
              title: 'Igualar exponentes de L, M y T',
              explanation:
                'Resolvemos el sistema lineal comparando con [L⁰ M⁰ T¹].',
              latex: '-2c = 1 \\Rightarrow c = -\\frac{1}{2};\\quad b - c = 0 \\Rightarrow b = -\\frac{1}{2};\\quad a + 3c = 0 \\Rightarrow a = \\frac{3}{2}',
            },
            {
              title: 'Escribir la ley resultante',
              explanation:
                'Elevando al cuadrado recuperamos la tercera ley de Kepler; la mecánica newtoniana fijará k = 2π.',
              latex: 'T = k\\sqrt{\\frac{r^3}{GM}} \\implies T^2 \\propto r^3',
            },
          ],
          finalAnswerLatex: 'T = k\\,\\sqrt{\\frac{r^3}{GM}}',
        },
        conceptCheck: {
          id: 'chk-1-3',
          question:
            'En la ecuación de arrastre aerodinámico $F_d = \\frac{1}{2}\\rho C_d A v^2$, donde $\\rho$ es densidad ($[M L^{-3}]$), $A$ es área ($[L^2]$) y $v$ es rapidez ($[L T^{-1}]$), ¿qué dimensiones tiene el coeficiente de arrastre $C_d$?',
          options: ['$[M\\,L^{-1}]$', '$[L\\,T^{-1}]$', 'Adimensional $[1]$', '$[M\\,T^{-2}]$'],
          correctIndex: 2,
          explanations: [
            'Verifica $[\\rho A v^2]$: $[M L^{-3}][L^2][L^2 T^{-2}] = [M L T^{-2}]$, que ya es fuerza.',
            'Velocidad sobraría en el miembro derecho.',
            'Correcto: $[\\rho A v^2] = [M L T^{-2}] = [F]$, por lo que $C_d$ es un número puro.',
            'Esa dimensión corresponde a una constante elástica, no a $C_d$.',
          ],
        },
      },
      {
        id: 'sec-1-4',
        number: '1.4',
        title: 'Escalares, vectores y sistemas de coordenadas',
        paragraphs: [
          'Algunas cantidades físicas quedan especificadas por un solo número con su unidad, como la masa, la temperatura o la energía cinética; se denominan escalares y no cambian si rotamos los ejes de referencia. Otras, como el desplazamiento, la velocidad o la fuerza, requieren además una dirección y un sentido en el espacio y se suman mediante la regla del paralelogramo: son vectores (Feynman, Leighton y Sands, 1963).',
          'En un sistema cartesiano ortonormal con base fija $(\\hat{i}, \\hat{j}, \\hat{k})$, cualquier vector $\\vec{A}$ en $\\mathbb{R}^3$ se descompone de manera única como $\\vec{A} = A_x\\hat{i} + A_y\\hat{j} + A_z\\hat{k}$. Su magnitud $|\\vec{A}|$ permanece invariante ante rotaciones de los ejes: aunque las componentes individuales $A_x, A_y, A_z$ cambien al girar el sistema de referencia, la suma de cuadrados $A_x^2 + A_y^2 + A_z^2$ conserva el mismo valor (Kleppner y Kolenkow, 2014).',
          'Esta descomposición simplifica la suma y el cálculo diferencial vectorial. Para sumar $\\vec{A} + \\vec{B}$ basta sumar componente a componente. De igual forma, cuando un vector de posición $\\vec{r}(t)$ varía con el tiempo respecto a una base cartesiana fija (donde $d\\hat{i}/dt = d\\hat{j}/dt = d\\hat{k}/dt = 0$), su derivada temporal se obtiene derivando cada componente escalar por separado.',
        ],
        equations: [
          {
            label: 'Descomposición y magnitud en ℝ³',
            latex: '\\vec{A} = A_x\\hat{i} + A_y\\hat{j} + A_z\\hat{k},\\qquad |\\vec{A}| = \\sqrt{A_x^2 + A_y^2 + A_z^2}',
            note: 'El vector unitario en la dirección de A es û_A = A / |A|.',
          },
          {
            label: 'Derivada temporal en base fija',
            latex: '\\frac{d\\vec{r}}{dt} = \\frac{dx}{dt}\\hat{i} + \\frac{dy}{dt}\\hat{j} + \\frac{dz}{dt}\\hat{k}',
            note: 'Puente directo con la cinemática tridimensional del Capítulo 2 (Kleppner y Kolenkow, 2014).',
          },
        ],
        widget: 'ch1-vector-bench-sum',
        example: {
          id: 'ex-1-3',
          number: 'Ejemplo 1.3',
          title: 'Vector unitario y velocidad instantánea a partir de r(t)',
          statement:
            'Un dron de prueba sigue la trayectoria r(t) = (2.0 t² î + 3.0 t ĵ + 4.0 k̂) m. Determina su vector velocidad v(t) = dr/dt, su rapidez en t = 1.0 s y el vector unitario tangente a la trayectoria en ese instante.',
          steps: [
            {
              title: 'Derivar cada componente respecto al tiempo',
              explanation:
                'Como î, ĵ y k̂ son constantes, derivamos cada coordenada escalar.',
              latex: '\\vec{v}(t) = \\frac{d\\vec{r}}{dt} = (4.0\\,t\\,\\hat{i} + 3.0\\,\\hat{j})\\ \\text{m/s}',
            },
            {
              title: 'Evaluar en t = 1.0 s y hallar la rapidez',
              explanation:
                'Sustituimos t = 1.0 s y calculamos la norma euclidiana.',
              latex: '\\vec{v}(1.0) = (4.0\\,\\hat{i} + 3.0\\,\\hat{j})\\ \\text{m/s},\\quad |\\vec{v}| = \\sqrt{4.0^2 + 3.0^2} = 5.0\\ \\text{m/s}',
            },
            {
              title: 'Normalizar para obtener el vector unitario tangente',
              explanation:
                'Dividimos el vector velocidad entre su magnitud; el resultado es adimensional y tiene norma 1.',
              latex: '\\hat{u}_v = \\frac{\\vec{v}}{|\\vec{v}|} = 0.80\\,\\hat{i} + 0.60\\,\\hat{j}',
            },
          ],
          finalAnswerLatex: '\\hat{u}_v = 0.80\\,\\hat{i} + 0.60\\,\\hat{j}',
        },
        conceptCheck: {
          id: 'chk-1-4',
          question:
            'Si un vector $\\vec{A}$ en el plano $xy$ se gira $30^\\circ$ en sentido antihorario sin cambiar su longitud, ¿cuál de estas cantidades permanece estrictamente constante?',
          options: ['Su componente $A_x$', 'Su componente $A_y$', 'La suma $A_x + A_y$', 'La suma $A_x^2 + A_y^2$'],
          correctIndex: 3,
          explanations: [
            '$A_x = A\\cos\\theta$ cambia al variar $\\theta$.',
            '$A_y = A\\sin\\theta$ también varía al rotar.',
            '$A_x + A_y$ depende de la orientación respecto a los ejes.',
            'Correcto: $A_x^2 + A_y^2 = |\\vec{A}|^2$ es un invariante bajo rotaciones.',
          ],
        },
      },
      {
        id: 'sec-1-5',
        number: '1.5',
        title: 'Producto escalar, producto vectorial y geometría física',
        paragraphs: [
          'Dos vectores pueden multiplicarse de dos maneras con distinto significado geométrico y físico. El producto escalar (o producto punto) A · B devuelve un escalar igual a |A||B| cos φ, donde φ ∈ [0, π] es el ángulo menor entre ambos. Geométricamente mide cuánto se proyecta un vector sobre la dirección del otro; si A y B son perpendiculares, A · B = 0. En dinámica, el trabajo elemental realizado por una fuerza F sobre un desplazamiento dr es precisamente dW = F · dr.',
          'El producto vectorial (o producto cruz) A × B devuelve un nuevo vector perpendicular al plano formado por A y B, con magnitud |A × B| = |A||B| sen φ igual al área del paralelogramo que ambos definen. Su sentido sigue la regla de la mano derecha: al curvar los dedos desde A hacia B por el ángulo menor φ, el pulgar señala la dirección de A × B. A diferencia del producto escalar, el producto vectorial es anticonmutativo: B × A = −(A × B), y se anula cuando los vectores son paralelos o antiparalelos.',
          'En la mecánica de cuerpos rígidos, el momento de torsión o torque respecto a un pivote se define como τ = r × F, donde r apunta desde el eje de giro hasta el punto de aplicación de la fuerza F. Solo la componente de F perpendicular al brazo r produce giro; la componente radial apunta hacia el pivote y tiene producto cruz nulo (Halliday, Resnick y Krane, 2002).',
        ],
        equations: [
          {
            label: 'Producto escalar (proyección y ángulo)',
            latex: '\\vec{A}\\cdot\\vec{B} = |\\vec{A}||\\vec{B}|\\cos\\phi = A_x B_x + A_y B_y + A_z B_z',
            note: 'Conmutativo: A · B = B · A.',
          },
          {
            label: 'Producto vectorial (determinante en base derecha)',
            latex: '\\vec{A}\\times\\vec{B} = \\begin{vmatrix} \\hat{i} & \\hat{j} & \\hat{k} \\\\ A_x & A_y & A_z \\\\ B_x & B_y & B_z \\end{vmatrix} = (A_y B_z - A_z B_y)\\hat{i} + (A_z B_x - A_x B_z)\\hat{j} + (A_x B_y - A_y B_x)\\hat{k}',
            note: 'Anticonmutativo: B × A = −(A × B).',
          },
        ],
        figure: {
          number: 'Figura 1.3',
          src: '/src/assets/images/ch1_vector_torque_1797512404873.jpg',
          alt: 'Brazo de palanca de aluminio anodizado sobre rodamiento con una masa de latón suspendida en su extremo',
          caption:
            'Palanca sobre pivote horizontal con masa de calibración suspendida: el vector posición r va del eje al gancho y el peso F apunta hacia abajo, generando un torque τ = r × F dirigido a lo largo del eje del rodamiento.',
        },
        widget: 'ch1-vector-bench-products',
        example: {
          id: 'ex-1-4',
          number: 'Ejemplo 1.4',
          title: 'Torque sobre una palanca inclinada en 3D',
          statement:
            'En la palanca de la Figura 1.3, el punto de sujeción respecto al pivote está en r = (0.24 î + 0.05 ĵ) m y el peso suspendido es F = −0.196 ĵ N (masa de 20 g). Calcula el vector torque τ = r × F.',
          steps: [
            {
              title: 'Plantear el determinante con $r_z = 0$ y $F_z = 0$',
              explanation:
                'Como ambos vectores yacen en el plano $xy$, las componentes $\\hat{i}$ y $\\hat{j}$ del producto cruz se anulan.',
              latex: '\\vec{\\tau} = \\vec{r}\\times\\vec{F} = (r_x F_y - r_y F_x)\\,\\hat{k}',
            },
            {
              title: 'Sustituir los valores numéricos',
              explanation:
                'La componente vertical $r_y$ no contribuye porque $F_x = 0$; solo cuenta el brazo horizontal $r_x$.',
              latex: '\\vec{\\tau} = [(0.24\\ \\text{m})(-0.196\\ \\text{N}) - (0.05\\ \\text{m})(0)]\\,\\hat{k} = -0.047\\,\\hat{k}\\ \\text{N}\\cdot\\text{m}',
            },
            {
              title: 'Interpretar el signo negativo',
              explanation:
                'El signo −k̂ indica un vector entrante en la página, que por la regla de la mano derecha corresponde a una tendencia de giro en sentido horario.',
            },
          ],
          finalAnswerLatex: '\\vec{\\tau} = -4.7\\times 10^{-2}\\,\\hat{k}\\ \\text{N}\\cdot\\text{m}',
        },
        conceptCheck: {
          id: 'chk-1-5',
          question:
            'Dos vectores no nulos A y B satisfacen |A · B| = |A × B|. ¿Qué ángulo φ forman entre sí?',
          options: ['0°', '30°', '45° o 135°', '90°'],
          correctIndex: 2,
          explanations: [
            'En 0° el producto cruz vale 0 mientras el escalar es máximo.',
            'En 30° se cumple cos 30° ≈ 0.866 ≠ sen 30° = 0.5.',
            'Correcto: |cos φ| = sen φ implica |tan φ| = 1, cuyas soluciones en [0°, 180°] son 45° y 135°.',
            'En 90° el producto escalar vale 0 mientras el cruz es máximo.',
          ],
        },
      },
    ],
    commonErrors: [
      {
        wrong: 'Sumar incertidumbres linealmente (δL/L + 2δT/T) como norma única en mediciones independientes.',
        why: 'La suma lineal asume que ambos errores alcanzan simultáneamente su extremo en el mismo sentido, sobreestimando el margen real.',
        fix: 'Para variables aleatorias independientes, combina los términos en cuadratura: √((δL/L)² + (2δT/T)²).',
      },
      {
        wrong: 'Informar seis decimales de calculadora (por ejemplo, g = 9.81247 ± 0.18 m/s²).',
        why: 'Los dígitos más allá del orden de δg carecen de respaldo experimental y ocultan la precisión real del montaje.',
        fix: 'Redondea δg a 1 o 2 cifras significativas y corta el valor central en esa misma posición decimal: 9.81 ± 0.18 m/s².',
      },
      {
        wrong: 'Aplicar A × B = B × A al calcular torques o fuerzas magnéticas.',
        why: 'Intercambiar el orden invierte el signo del vector resultante y predice giros o deflexiones en sentido opuesto.',
        fix: 'Verifica siempre el orden de la definición física (r × F, nunca F × r) y comprueba el sentido con la mano derecha.',
      },
      {
        wrong: 'Evaluar componentes trigonométricas con la calculadora en radianes cuando el dato está en grados (o viceversa).',
        why: 'Produce valores numéricamente plausibles a simple vista pero con signo y magnitud incorrectos.',
        fix: 'Antes de multiplicar, comprueba un caso testigo rápido (sen 30° = 0.5) o convierte explícitamente multiplicando por π/180.',
      },
    ],
    references: [
      {
        id: 'ref-bipm',
        citation:
          'BIPM (2019). The International System of Units (SI), 9th edition. Bureau International des Poids et Mesures, Sèvres.',
      },
      {
        id: 'ref-gum',
        citation:
          'JCGM 100:2008. Evaluation of measurement data — Guide to the expression of uncertainty in measurement (GUM).',
      },
      {
        id: 'ref-taylor-err',
        citation:
          'Taylor, J. R. (1997). An Introduction to Error Analysis: The Study of Uncertainties in Physical Measurements, 2nd ed. University Science Books.',
      },
      {
        id: 'ref-buckingham',
        citation:
          'Buckingham, E. (1914). On Physically Similar Systems; Illustrations of the Use of Dimensional Equations. Physical Review, 4(4), 345–376.',
      },
      {
        id: 'ref-gitaylor',
        citation:
          'Taylor, G. I. (1950). The Formation of a Blast Wave by a Very Intense Explosion. II. The Atomic Explosion of 1945. Proc. R. Soc. Lond. A, 201(1065), 175–186.',
      },
      {
        id: 'ref-kk',
        citation:
          'Kleppner, D. & Kolenkow, R. (2014). An Introduction to Mechanics, 2nd ed., Cap. 1. Cambridge University Press.',
      },
      {
        id: 'ref-hrk',
        citation:
          'Halliday, D., Resnick, R. & Krane, K. S. (2002). Physics, Vol. 1, 5th ed., Cap. 1 y 3. Wiley.',
      },
      {
        id: 'ref-feynman',
        citation:
          'Feynman, R. P., Leighton, R. B. & Sands, M. (1963). The Feynman Lectures on Physics, Vol. I, Cap. 11 (Vectors). Addison-Wesley.',
      },
    ],
  },
  'kinematics-2d': {
    chapterId: 'kinematics-2d',
    readingMinutes: 22,
    lead: 'La cinemática describe la evolución geométrica de una partícula en el espacio y el tiempo mediante derivadas e integrales vectoriales, desde el movimiento rectilíneo con aceleración variable hasta el vuelo de proyectiles en aire con arrastre cuadrático.',
    sections: [
      {
        id: 'sec-2-1',
        number: '2.1',
        title: 'Posición, velocidad y aceleración en $\\mathbb{R}^3$',
        paragraphs: [
          'La trayectoria de una partícula queda especificada por su vector de posición $\\vec{r}(t) = x(t)\\hat{i} + y(t)\\hat{j} + z(t)\\hat{k}$ respecto a un origen fijo. Entre dos instantes $t_1$ y $t_2$, el desplazamiento es el vector $\\Delta\\vec{r} = \\vec{r}(t_2) - \\vec{r}(t_1)$, que depende solo de los extremos y no de la longitud del camino recorrido.',
          'Al dividir $\\Delta\\vec{r}$ por $\\Delta t$ y tomar el límite $\\Delta t \\to 0$ se define la velocidad instantánea $\\vec{v}(t) = d\\vec{r}/dt$. Este vector es siempre tangente a la trayectoria en el punto ocupado por la partícula, y su módulo $v = |\\vec{v}|$ es la rapidez instantánea. La aceleración instantánea $\\vec{a}(t) = d\\vec{v}/dt = d^2\\vec{r}/dt^2$ mide tanto los cambios de rapidez como los cambios de dirección del vector velocidad (Kleppner y Kolenkow, 2014).',
          'El proceso inverso se realiza por integración definida. Si se conoce $\\vec{a}(t)$ junto con la velocidad inicial $\\vec{v}_0$ y la posición inicial $\\vec{r}_0$ en $t = t_0$, la velocidad en cualquier instante es el área neta bajo la curva aceleración-tiempo sumada a $\\vec{v}_0$, y el desplazamiento equivale al área neta bajo la curva velocidad-tiempo (Halliday, Resnick y Krane, 2002). En una dimensión, un punto de retorno ocurre exactamente cuando $v(t) = 0$ y cambia de signo.',
        ],
        equations: [
          {
            label: 'Definiciones diferenciales en base cartesiana fija',
            latex: '\\vec{v}(t) = \\frac{d\\vec{r}}{dt} = \\dot{x}\\hat{i} + \\dot{y}\\hat{j} + \\dot{z}\\hat{k},\\qquad \\vec{a}(t) = \\frac{d\\vec{v}}{dt} = \\frac{d^2\\vec{r}}{dt^2}',
            note: 'El punto superior ($\\dot{x}$) denota derivada temporal $dx/dt$, notación introducida por Newton.',
          },
          {
            label: 'Reconstrucción integral de velocidad y posición',
            latex: '\\vec{v}(t) = \\vec{v}_0 + \\int_{t_0}^{t} \\vec{a}(t\')\\,dt\',\\qquad \\vec{r}(t) = \\vec{r}_0 + \\int_{t_0}^{t} \\vec{v}(t\')\\,dt\'',
            note: 'Válidas para cualquier aceleración dependiente del tiempo, constante o no.',
          },
        ],
        widget: 'ch2-kinematics-calculus',
        example: {
          id: 'ex-2-1',
          number: 'Ejemplo 2.1',
          title: 'Integración de una aceleración variable en 1D',
          statement:
            'Un carro sobre un riel neumático parte desde $x_0 = 1.0\\ \\text{m}$ con velocidad inicial $v_0 = -4.0\\ \\text{m/s}$ en $t = 0$. Su aceleración varía con el tiempo según $a_x(t) = (6.0\\,t - 2.0)\\ \\text{m/s}^2$. Determina $v_x(t)$, el instante en que el carro se detiene momentáneamente y su posición en $t = 3.0\\ \\text{s}$.',
          steps: [
            {
              title: 'Integrar $a_x(t)$ para hallar $v_x(t)$',
              explanation:
                'Aplicamos la integral definida desde $t\' = 0$ hasta $t$ sumando la condición inicial $v_0 = -4.0\\ \\text{m/s}$.',
              latex: 'v_x(t) = -4.0 + \\int_{0}^{t} (6.0\\,t\' - 2.0)\\,dt\' = 3.0\\,t^2 - 2.0\\,t - 4.0\\ \\text{m/s}',
            },
            {
              title: 'Hallar el instante de reposo instantáneo ($v_x = 0$)',
              explanation:
                'Resolvemos la ecuación cuadrática $3.0\\,t^2 - 2.0\\,t - 4.0 = 0$ y conservamos la raíz positiva $t > 0$.',
              latex: 't = \\frac{2.0 + \\sqrt{(-2.0)^2 - 4(3.0)(-4.0)}}{6.0} = \\frac{2.0 + \\sqrt{52}}{6.0} \\approx 1.54\\ \\text{s}',
            },
            {
              title: 'Integrar $v_x(t)$ para obtener $x(t)$ y evaluar en $t = 3.0\\ \\text{s}$',
              explanation:
                'Integramos término a término desde $x_0 = 1.0\\ \\text{m}$. El desplazamiento neto entre $0$ y $3\\ \\text{s}$ incluye el retroceso inicial y el avance posterior.',
              latex: 'x(t) = 1.0 + t^3 - t^2 - 4.0\\,t \\implies x(3.0) = 1.0 + 27.0 - 9.0 - 12.0 = 7.0\\ \\text{m}',
            },
          ],
          finalAnswerLatex: 't_{\\text{reposo}} = 1.54\\ \\text{s},\\quad x(3.0\\ \\text{s}) = 7.0\\ \\text{m}',
        },
        conceptCheck: {
          id: 'chk-2-1',
          question:
            'Una partícula se mueve a lo largo del eje $x$ con velocidad negativa ($v_x < 0$) y aceleración negativa ($a_x < 0$). ¿Qué sucede con su rapidez $|v_x|$?',
          options: [
            'Disminuye hasta detenerse',
            'Aumenta con el tiempo',
            'Permanece constante',
            'Es cero en todo instante',
          ],
          correctIndex: 1,
          explanations: [
            'Solo disminuiría si $v_x$ y $a_x$ tuvieran signos opuestos.',
            'Correcto: como $v_x$ y $a_x$ apuntan en el mismo sentido ($-\\hat{i}$), la partícula acelera hacia valores cada vez más negativos y su rapidez $|v_x|$ crece.',
            'La rapidez solo sería constante si $a_x = 0$.',
            'Una velocidad negativa no implica rapidez nula: $|v_x| > 0$.',
          ],
        },
      },
      {
        id: 'sec-2-2',
        number: '2.2',
        title: 'Movimiento rectilíneo uniformemente acelerado y caída libre',
        paragraphs: [
          'Cuando la aceleración $a_x$ permanece constante en un intervalo de tiempo, las integrales de la sección anterior se evalúan en forma cerrada. La velocidad crece linealmente con $t$ y la posición resulta una función cuadrática del tiempo. Al eliminar explícitamente el parámetro $t$ entre ambas expresiones se obtiene la relación independiente del tiempo $v_x^2 = v_{0x}^2 + 2 a_x (x - x_0)$, útil cuando se conocen distancias y velocidades pero no la duración del tramo.',
          'La caída libre cerca de la superficie terrestre constituye el ejemplo más directo de aceleración casi constante cuando la resistencia del aire es despreciable. Si el eje $y$ apunta hacia arriba, todos los cuerpos en el vacío caen con la misma aceleración vertical $a_y = -g$, independientemente de su masa o composición. El valor convencional estándar adoptado por la metrología es $g_0 = 9.806\\,65\\ \\text{m/s}^2$, aunque el valor local varía alrededor de $9.78\\ \\text{m/s}^2$ en el ecuador hasta $9.83\\ \\text{m/s}^2$ en los polos debido a la rotación y el achatamiento terrestre (Halliday, Resnick y Krane, 2002).',
          'En un lanzamiento vertical hacia arriba con velocidad inicial $v_{0y} > 0$, el cuerpo alcanza su altura máxima cuando $v_y = 0$, pero su aceleración sigue valiendo $-g$ en la cúspide. Si la aceleración se anulara en ese punto, la velocidad dejaría de cambiar y el objeto quedaría suspendido en el aire.',
        ],
        equations: [
          {
            label: 'Ecuaciones cinemáticas con aceleración constante $a_x$',
            latex: 'v_x(t) = v_{0x} + a_x t,\\qquad x(t) = x_0 + v_{0x} t + \\frac{1}{2} a_x t^2',
            note: 'Solo aplicables cuando $da_x/dt = 0$ en todo el intervalo.',
          },
          {
            label: 'Relación independiente del tiempo (Torricelli)',
            latex: 'v_x^2 = v_{0x}^2 + 2\\,a_x\\,(x - x_0)',
            note: 'Se obtiene sustituyendo $t = (v_x - v_{0x})/a_x$ en $x(t)$, o integrando $a_x\\,dx = v_x\\,dv_x$.',
          },
        ],
        figure: {
          number: 'Figura 2.1',
          src: '/src/assets/images/ch2_galileo_inclined_plane_1797513659945.jpg',
          alt: 'Riel inclinado de aluminio cepillado con marcadores progresivos de latón y esfera de acero sobre mesa oscura',
          caption:
            'Plano inclinado de laboratorio inspirado en el montaje de Galileo: al reducir la componente gravitacional a $a = g\\sin\\alpha$, las distancias recorridas en intervalos iguales de tiempo siguen la serie de números impares $1, 3, 5, 7, \\dots$, confirmando $s \\propto t^2$.',
        },
        historicalNote: {
          year: '1638 / 1971',
          title: 'Del plano inclinado de Galileo a la superficie lunar en Apolo 15',
          body: 'En los Discorsi e dimostrazioni matematiche (1638), Galileo Galilei describió cómo diluyó la caída libre haciendo rodar bolas de bronce por un canal de madera pulido e inclinado, midiendo el tiempo con un reloj de agua pesando el flujo en una balanza de precisión. Con ello verificó que la distancia crece como $t^2$ y concluyó que en el vacío todos los cuerpos caerían con igual aceleración. Tres siglos después, el 2 de agosto de 1971, el comandante del Apolo 15 David Scott soltó simultáneamente un martillo geológico de aluminio ($1.32\\ \\text{kg}$) y una pluma de halcón ($0.03\\ \\text{kg}$) en el vacío lunar ($g_{\\text{Luna}} \\approx 1.62\\ \\text{m/s}^2$); ambos tocaron el regolito en el mismo cuadro de televisión.',
          citation: 'Galilei, G. (1638), Discorsi, Tercera Jornada; NASA Apollo 15 Lunar Surface Journal (1971).',
        },
        example: {
          id: 'ex-2-2',
          number: 'Ejemplo 2.2',
          title: 'Lanzamiento vertical desde una azotea',
          statement:
            'Se lanza una esfera metálica verticalmente hacia arriba desde el borde de una terraza a $y_0 = 24.0\\ \\text{m}$ sobre la calle con $v_{0y} = 14.0\\ \\text{m/s}$ ($g = 9.81\\ \\text{m/s}^2$, aire despreciable). Calcula la altura máxima respecto a la calle y la velocidad al llegar al suelo.',
          steps: [
            {
              title: 'Calcular la altura máxima usando $v_y = 0$',
              explanation:
                'Aplicamos la ecuación independiente del tiempo con $a_y = -g$ entre el lanzamiento y la cúspide.',
              latex: '0 = v_{0y}^2 - 2g(y_{\\max} - y_0) \\implies y_{\\max} = 24.0 + \\frac{14.0^2}{2(9.81)} = 34.0\\ \\text{m}',
            },
            {
              title: 'Calcular la velocidad de impacto en $y = 0$',
              explanation:
                'Aplicamos de nuevo Torricelli directamente entre $y_0 = 24.0\\ \\text{m}$ y $y = 0$, eligiendo la raíz negativa porque la esfera desciende.',
              latex: 'v_y^2 = 14.0^2 + 2(-9.81)(0 - 24.0) = 196.0 + 470.9 = 666.9\\ \\text{m}^2/\\text{s}^2',
            },
            {
              title: 'Tomar el signo físico correcto',
              explanation:
                'El vector velocidad en el impacto apunta en la dirección $-\\hat{j}$.',
              latex: 'v_y = -\\sqrt{666.9} = -25.8\\ \\text{m/s}',
            },
          ],
          finalAnswerLatex: 'y_{\\max} = 34.0\\ \\text{m},\\quad v_y = -25.8\\ \\text{m/s}',
        },
        conceptCheck: {
          id: 'chk-2-2',
          question:
            'Desde un puente se lanza una piedra A hacia arriba a $10\\ \\text{m/s}$ y una piedra B hacia abajo a $10\\ \\text{m/s}$. Sin resistencia del aire, ¿cómo se comparan sus rapideces al golpear el agua?',
          options: [
            'B llega con mayor rapidez que A',
            'A llega con mayor rapidez que B',
            'Ambas llegan con exactamente la misma rapidez',
            'Depende de la altura exacta del puente',
          ],
          correctIndex: 2,
          explanations: [
            'B llega antes en el tiempo, pero no con mayor rapidez.',
            'La subida adicional de A no le aporta rapidez extra al volver a pasar por el nivel inicial.',
            'Correcto: en $v_y^2 = v_{0y}^2 - 2g\\Delta y$, el término $v_{0y}^2$ es idéntico para $+10$ y $-10\\ \\text{m/s}$. Cuando A vuelve al puente, cruza hacia abajo a $-10\\ \\text{m/s}$, idéntica a B.',
            'La igualdad de rapideces finales se cumple para cualquier altura del puente.',
          ],
        },
      },
      {
        id: 'sec-2-3',
        number: '2.3',
        title: 'Movimiento de proyectiles en dos dimensiones',
        paragraphs: [
          'En ausencia de resistencia del aire y sobre distancias cortas frente al radio terrestre, la aceleración de un proyectil es puramente vertical: $\\vec{a} = -g\\hat{j}$. Como las componentes cartesianas no están acopladas en esta ecuación diferencial, el movimiento horizontal a velocidad constante $v_x = v_0\\cos\\theta$ y la caída libre vertical $y(t) = y_0 + (v_0\\sin\\theta)t - \\frac{1}{2}gt^2$ evolucionan de manera independiente (Feynman, Leighton y Sands, 1963).',
          'Eliminando $t = x / (v_0\\cos\\theta)$ en $y(t)$ se obtiene la ecuación geométrica de la trayectoria $y(x)$, que es una parábola cóncava hacia abajo. En el caso simétrico en que el proyectil parte y aterriza al mismo nivel ($y_0 = 0$), el tiempo total de vuelo es $T = 2v_0\\sin\\theta / g$ y el alcance horizontal vale $R = v_0^2\\sin(2\\theta)/g$.',
          'De esta expresión se deducen dos propiedades geométricas del tiro en vacío a nivel: el alcance máximo se logra en $\\theta = 45^\\circ$ (donde $\\sin 2\\theta = 1$), y cualquier par de ángulos complementarios $\\theta$ y $90^\\circ - \\theta$ produce el mismo alcance $R$ con distintos tiempos de vuelo y alturas máximas. Si $y_0 > 0$, la simetría se rompe y el ángulo que maximiza el alcance resulta estrictamente menor que $45^\\circ$.',
        ],
        equations: [
          {
            label: 'Ecuación cartesiana de la trayectoria parabólica ($x_0 = 0$)',
            latex: 'y(x) = y_0 + x\\tan\\theta - \\frac{g}{2 v_0^2 \\cos^2\\theta}\\,x^2',
            note: 'El término cuadrático depende de $1/\\cos^2\\theta = 1 + \\tan^2\\theta$, útil para despejar $\\theta$ dado un blanco $(x, y)$.',
          },
          {
            label: 'Alcance y altura máxima en terreno horizontal ($y_0 = 0$, sin aire)',
            latex: 'R = \\frac{v_0^2 \\sin(2\\theta)}{g},\\qquad h_{\\max} = \\frac{v_0^2 \\sin^2\\theta}{2g}',
            note: 'En el punto más alto, $v_y = 0$ pero la rapidez no es nula: $|\\vec{v}| = v_0\\cos\\theta$.',
          },
        ],
        figure: {
          number: 'Figura 2.2',
          src: '/src/assets/images/ch2_stroboscopic_projectile_1797513660573.jpg',
          alt: 'Fotografía estroboscópica de una esfera metálica describiendo una parábola sobre una grilla métrica oscura',
          caption:
            'Captura estroboscópica a intervalos constantes $\\Delta t$: el espaciado horizontal $\\Delta x$ permanece uniforme ($a_x = 0$), mientras que las diferencias verticales $\\Delta y$ varían linealmente bajo gravedad.',
        },
        widget: 'ch2-projectile-drag',
        example: {
          id: 'ex-2-3',
          number: 'Ejemplo 2.3',
          title: 'Lanzamiento desde un acantilado hacia un blanco inferior',
          statement:
            'Un proyectil sale desde una plataforma a $y_0 = 15.0\\ \\text{m}$ con $v_0 = 20.0\\ \\text{m/s}$ y ángulo $\\theta = 30^\\circ$ sobre la horizontal ($g = 9.81\\ \\text{m/s}^2$, vacío). Calcula el tiempo de vuelo hasta $y = 0$, la distancia horizontal de impacto y el ángulo con que llega al suelo.',
          steps: [
            {
              title: 'Descomponer la velocidad inicial',
              explanation:
                'Calculamos las componentes ortogonales $v_{0x}$ y $v_{0y}$.',
              latex: 'v_{0x} = 20.0\\cos 30^\\circ = 17.32\\ \\text{m/s},\\quad v_{0y} = 20.0\\sin 30^\\circ = 10.00\\ \\text{m/s}',
            },
            {
              title: 'Resolver la cuadrática para $y(T) = 0$',
              explanation:
                'Sustituimos en $0 = 15.0 + 10.00\\,T - 4.905\\,T^2$ y tomamos la raíz positiva.',
              latex: 'T = \\frac{10.00 + \\sqrt{10.00^2 + 4(4.905)(15.0)}}{2(4.905)} = \\frac{10.00 + 19.86}{9.81} = 3.04\\ \\text{s}',
            },
            {
              title: 'Calcular el alcance horizontal y las componentes finales',
              explanation:
                'Multiplicamos $v_{0x}$ por $T$ para el alcance; la componente vertical final es $v_y(T) = v_{0y} - gT$.',
              latex: 'x_f = 17.32(3.04) = 52.7\\ \\text{m},\\quad v_y(T) = 10.00 - 9.81(3.04) = -19.86\\ \\text{m/s}',
            },
            {
              title: 'Hallar el ángulo de impacto bajo la horizontal',
              explanation:
                'Evaluamos $\\varphi = \\arctan(v_y / v_x)$ en el instante de llegada.',
              latex: '\\varphi = \\arctan\\!\\left(\\frac{-19.86}{17.32}\\right) = -48.9^\\circ',
            },
          ],
          finalAnswerLatex: 'T = 3.04\\ \\text{s},\\quad x_f = 52.7\\ \\text{m},\\quad \\varphi = -48.9^\\circ',
        },
        conceptCheck: {
          id: 'chk-2-3',
          question:
            'Un proyectil en vacío es lanzado a $60^\\circ$ y otro idéntico a $30^\\circ$ con igual rapidez inicial $v_0$ desde suelo plano. ¿Qué afirmación es correcta?',
          options: [
            'El de $60^\\circ$ logra mayor alcance horizontal',
            'Ambos tienen el mismo alcance y el mismo tiempo de vuelo',
            'Ambos tienen el mismo alcance, pero el de $60^\\circ$ vuela más tiempo',
            'El de $30^\\circ$ alcanza mayor altura máxima',
          ],
          correctIndex: 2,
          explanations: [
            '$\\sin(120^\\circ) = \\sin(60^\\circ) = \\sqrt{3}/2$, así que los alcances son iguales.',
            'El tiempo de vuelo es proporcional a $\\sin\\theta$, que es mayor para $60^\\circ$ que para $30^\\circ$.',
            'Correcto: por ser ángulos complementarios ($30^\\circ + 60^\\circ = 90^\\circ$) igualan $R$, pero $T_{60}/T_{30} = \\sin 60^\\circ / \\sin 30^\\circ = \\sqrt{3} \\approx 1.73$.',
            'La altura máxima escala con $\\sin^2\\theta$, por lo que el lanzamiento a $60^\\circ$ sube tres veces más alto.',
          ],
        },
      },
      {
        id: 'sec-2-4',
        number: '2.4',
        title: 'Movimiento circular y aceleración intrínseca',
        paragraphs: [
          'En una trayectoria curva conviene descomponer la aceleración en una base móvil que acompañe a la partícula: el vector unitario tangente $\\hat{T} = \\vec{v}/v$ y el vector unitario normal $\\hat{N}$ dirigido hacia el centro instantáneo de curvatura. Al derivar $\\vec{v} = v\\hat{T}$ aplicando la regla del producto se obtiene $\\vec{a} = (dv/dt)\\hat{T} + v(d\\hat{T}/dt)$.',
          'Aunque $|\\hat{T}| = 1$ no cambia de longitud, su orientación gira cuando la trayectoria se curva. Un análisis geométrico directo demuestra que $d\\hat{T}/dt = (v/r)\\hat{N}$, donde $r$ es el radio de curvatura local (Kleppner y Kolenkow, 2014). En consecuencia, toda aceleración admite dos componentes ortogonales: la aceleración tangencial $a_t = dv/dt$, responsable de alterar la rapidez, y la aceleración normal o centrípeta $a_n = v^2/r$, responsable de doblar la trayectoria.',
          'En el movimiento circular de radio $r$ constante, la posición angular $\\theta(t)$ (en radianes) se relaciona con la longitud de arco $s = r\\theta$. Derivando respecto al tiempo se vinculan las magnitudes lineales y angulares: $v = \\omega r$, $a_t = \\alpha r$ y $a_n = \\omega^2 r$, donde $\\omega = d\\theta/dt$ es la velocidad angular y $\\alpha = d\\omega/dt$ es la aceleración angular. Incluso en un movimiento circular uniforme ($\\omega$ constante, $a_t = 0$), el vector aceleración no es nulo porque apunta continuamente hacia el centro.',
        ],
        equations: [
          {
            label: 'Descomposición intrínseca de la aceleración',
            latex: '\\vec{a} = a_t\\,\\hat{T} + a_n\\,\\hat{N} = \\frac{dv}{dt}\\,\\hat{T} + \\frac{v^2}{r}\\,\\hat{N},\\qquad |\\vec{a}| = \\sqrt{a_t^2 + a_n^2}',
            note: 'Válida para cualquier curva suave en el plano o el espacio con radio de curvatura $r$.',
          },
          {
            label: 'Relaciones cinemáticas en circunferencia de radio $r$',
            latex: 'v = \\omega r,\\qquad a_t = \\alpha r,\\qquad a_n = \\frac{v^2}{r} = \\omega^2 r',
            note: 'Exige medir $\\theta$ en radianes, $\\omega$ en $\\text{rad/s}$ y $\\alpha$ en $\\text{rad/s}^2$.',
          },
        ],
        example: {
          id: 'ex-2-4',
          number: 'Ejemplo 2.4',
          title: 'Aceleración total de un vehículo en una pista circular',
          statement:
            'Un automóvil de pruebas ingresa en una pista circular de radio $r = 80\\ \\text{m}$ desde el reposo con aceleración tangencial constante $a_t = 1.50\\ \\text{m/s}^2$. Calcula la magnitud de su aceleración total y el ángulo que forma con el vector velocidad al cabo de $t = 8.0\\ \\text{s}$.',
          steps: [
            {
              title: 'Determinar la rapidez instantánea a los $8.0\\ \\text{s}$',
              explanation:
                'Como $a_t$ es constante y parte del reposo, $v(t) = a_t\\,t$.',
              latex: 'v(8.0) = (1.50\\ \\text{m/s}^2)(8.0\\ \\text{s}) = 12.0\\ \\text{m/s}',
            },
            {
              title: 'Calcular la aceleración normal (centrípeta)',
              explanation:
                'Evaluamos $a_n = v^2 / r$ dirigida hacia el centro de la pista.',
              latex: 'a_n = \\frac{(12.0\\ \\text{m/s})^2}{80\\ \\text{m}} = \\frac{144}{80} = 1.80\\ \\text{m/s}^2',
            },
            {
              title: 'Combinar $a_t$ y $a_n$ por Pitágoras y hallar el ángulo $\\beta$',
              explanation:
                'Al ser $\\hat{T} \\perp \\hat{N}$, las componentes suman en cuadratura y $\\tan\\beta = a_n / a_t$.',
              latex: '|\\vec{a}| = \\sqrt{1.50^2 + 1.80^2} = 2.34\\ \\text{m/s}^2,\\qquad \\beta = \\arctan\\!\\left(\\frac{1.80}{1.50}\\right) = 50.2^\\circ',
            },
          ],
          finalAnswerLatex: '|\\vec{a}| = 2.34\\ \\text{m/s}^2,\\quad \\beta = 50.2^\\circ\\ \\text{hacia el interior}',
        },
        conceptCheck: {
          id: 'chk-2-4',
          question:
            'Un péndulo oscila y pasa por el punto más bajo de su trayectoria circular con rapidez máxima. En ese instante preciso, ¿hacia dónde apunta su vector aceleración $\\vec{a}$?',
          options: [
            'Es cero porque la rapidez alcanzó un máximo',
            'Horizontalmente, en el sentido del movimiento',
            'Verticalmente hacia arriba, hacia el pivote',
            'Verticalmente hacia abajo, como la gravedad',
          ],
          correctIndex: 2,
          explanations: [
            'En un máximo de rapidez se anula $a_t = dv/dt = 0$, pero $v \\neq 0$, así que $a_n = v^2/L > 0$.',
            'No hay componente horizontal porque $a_t = 0$ en el punto inferior.',
            'Correcto: en el punto más bajo $a_t = 0$ y solo sobrevive la aceleración centrípeta $a_n = v^2/L$, dirigida hacia el centro de la circunferencia (arriba).',
            'La tensión de la cuerda supera al peso en ese punto, produciendo aceleración neta hacia arriba.',
          ],
        },
      },
      {
        id: 'sec-2-5',
        number: '2.5',
        title: 'Arrastre aerodinámico y velocidad terminal',
        paragraphs: [
          'Cuando un cuerpo se mueve dentro de un fluido como el aire o el agua, el medio ejerce una fuerza de resistencia $\\vec{F}_d$ opuesta al vector velocidad $\\vec{v}$. El régimen físico que domina depende del número de Reynolds $\\mathrm{Re} = \\rho v D / \\eta$, donde $\\rho$ es la densidad del fluido, $\\eta$ su viscosidad dinámica y $D$ el tamaño característico del objeto (Batchelor, 1967; Taylor, 2005).',
          'Para partículas muy pequeñas o fluidos muy viscosos ($\\mathrm{Re} \\ll 1$, como gotas de niebla o esporas), el flujo es laminar y el arrastre es lineal en la velocidad: $\\vec{F}_d = -b\\vec{v}$ (ley de Stokes, con $b = 6\\pi\\eta R$ para una esfera). Para objetos macroscópicos a velocidades cotidianas en aire ($10^3 \\lesssim \\mathrm{Re} \\lesssim 2\\times 10^5$, como pelotas, proyectiles o paracaidistas), el fluido se separa detrás del cuerpo formando una estela turbulenta y la resistencia escala con el cuadrado de la rapidez: $\\vec{F}_d = -\\frac{1}{2}\\rho C_d A\\,|\\vec{v}|\\vec{v}$ (Taylor, 2005).',
          'En caída vertical bajo arrastre cuadrático con $c = \\frac{1}{2}\\rho C_d A$, la ecuación diferencial $m\\,dv/dt = mg - c v^2$ (con eje positivo hacia abajo) indica que la aceleración decrece a medida que aumenta $v$. Cuando el arrastre equilibra al peso ($c v_T^2 = mg$), el objeto tiende asintóticamente a la velocidad terminal $v_T = \\sqrt{mg/c}$. La integración exacta desde el reposo produce la función tangente hiperbólica $v(t) = v_T\\tanh(t/\\tau)$, donde $\\tau = v_T/g$ fija la escala temporal del transitorio: a $t = 1.83\\,\\tau$ el cuerpo ya alcanza el $95\\%$ de $v_T$.',
          'En dos dimensiones, la presencia del módulo $|\\vec{v}| = \\sqrt{v_x^2 + v_y^2}$ en $\\vec{a} = -g\\hat{j} - (c/m)|\\vec{v}|\\vec{v}$ acopla las ecuaciones de $x$ e $y$. Por esa razón no existe una solución elemental cerrada en términos de funciones estándar y se recurre a integración numérica paso a paso como Runge-Kutta de cuarto orden (RK4), el mismo integrador que utiliza el simulador de Proyectiles 3D de ArtPhysics. El arrastre rompe la simetría parabólica: la rama descendente se vuelve más vertical, el alcance se reduce y el ángulo óptimo de lanzamiento cae por debajo de $45^\\circ$.',
        ],
        equations: [
          {
            label: 'Arrastre cuadrático y aceleración vectorial en 2D/3D',
            latex: '\\vec{F}_d = -\\frac{1}{2}\\rho C_d A\\,|\\vec{v}|\\,\\vec{v},\\qquad \\vec{a} = -g\\,\\hat{j} - \\frac{c}{m}|\\vec{v}|\\,\\vec{v}',
            note: 'El factor $|\\vec{v}|\\vec{v}$ garantiza que la fuerza apunte siempre en sentido opuesto a $\\vec{v}$ y tenga magnitud $c v^2$.',
          },
          {
            label: 'Velocidad terminal y solución analítica en caída vertical ($v_0 = 0$)',
            latex: 'v_T = \\sqrt{\\frac{2 m g}{\\rho C_d A}},\\qquad v(t) = v_T\\tanh\\!\\left(\\frac{g\\,t}{v_T}\\right),\\qquad y(t) = \\frac{v_T^2}{g}\\ln\\!\\left[\\cosh\\!\\left(\\frac{g\\,t}{v_T}\\right)\\right]',
            note: 'Para $t \\ll \\tau = v_T/g$, $\\tanh(t/\\tau) \\approx t/\\tau$ y se recupera la caída libre $v \\approx g t$ (Taylor, 2005).',
          },
        ],
        figure: {
          number: 'Figura 2.3',
          src: '/src/assets/images/ch2_wind_tunnel_sphere_1797513661189.jpg',
          alt: 'Esfera metálica montada en un túnel de viento de vidrio con líneas de corriente laminares y estela turbulenta trasera',
          caption:
            'Visualización de flujo alrededor de una esfera en túnel de viento: la separación de la capa límite en la cara posterior genera una zona de baja presión que origina el arrastre de forma proporcional a $\\rho C_d A v^2$.',
        },
        table: {
          caption:
            'Tabla 2.1 · Valores representativos de coeficiente de arrastre y velocidad terminal en aire ($\\rho = 1.225\\ \\text{kg/m}^3$, $g = 9.81\\ \\text{m/s}^2$)',
          headers: ['Objeto', '$C_d$', '$v_T$ aproximada', 'Escala $\\tau = v_T/g$'],
          latexColumns: [1, 2, 3],
          rows: [
            ['Gota de lluvia ($D \\approx 2\\ \\text{mm}$)', '0.50', '6.5\\ \\text{m/s}', '0.66\\ \\text{s}'],
            ['Pelota de tenis ($m = 58\\ \\text{g}$, $D = 6.7\\ \\text{cm}$)', '0.55', '22\\ \\text{m/s}', '2.2\\ \\text{s}'],
            ['Bola de béisbol ($m = 145\\ \\text{g}$, $D = 7.3\\ \\text{cm}$)', '0.40', '41\\ \\text{m/s}', '4.2\\ \\text{s}'],
            ['Paracaidista en caída estable ($m = 75\\ \\text{kg}$)', '1.0', '53\\ \\text{m/s}', '5.4\\ \\text{s}'],
            ['Esfera de acero ($m = 0.50\\ \\text{kg}$, $D = 5.0\\ \\text{cm}$)', '0.47', '93\\ \\text{m/s}', '9.5\\ \\text{s}'],
          ],
        },
        widget: 'ch2-terminal-velocity',
        historicalNote: {
          year: '1904 / 1914',
          title: 'Ludwig Prandtl y la crisis de arrastre en esferas',
          body: 'En el Tercer Congreso Internacional de Matemáticos en Heidelberg (1904), Ludwig Prandtl presentó un artículo de ocho páginas introduciendo el concepto de capa límite: la delgada película junto a la superficie donde la viscosidad frena el fluido hasta adherirlo a la pared. Diez años después, en Gotinga (1914), demostró que al colocar un fino alambre alrededor de una esfera lisa para inducir turbulencia temprana en la capa límite, el flujo se mantiene adherido más atrás, la estela se estrecha y el coeficiente $C_d$ cae abruptamente de $0.47$ a cerca de $0.10$ alrededor de $\\mathrm{Re} \\approx 3\\times 10^5$. Los hoyuelos de las pelotas de golf aprovechan exactamente este fenómeno para duplicar su alcance.',
          citation: 'Prandtl, L. (1904), Über Flüssigkeitsbewegung bei sehr kleiner Reibung; Batchelor, G. K. (1967), An Introduction to Fluid Dynamics.',
        },
        example: {
          id: 'ex-2-5',
          number: 'Ejemplo 2.5',
          title: 'Velocidad terminal y tiempo característico de una esfera de vidrio',
          statement:
            'Una canica de vidrio de masa $m = 20.0\\ \\text{g}$ y radio $R = 1.25\\ \\text{cm}$ se deja caer desde gran altura en aire de densidad $\\rho = 1.225\\ \\text{kg/m}^3$ con $C_d = 0.47$. Determina su velocidad terminal $v_T$, su tiempo característico $\\tau$ y su rapidez a los $t = 2.0\\ \\text{s}$.',
          steps: [
            {
              title: 'Calcular el área frontal $A$ y el parámetro $c$',
              explanation:
                'Convertimos $R = 0.0125\\ \\text{m}$ y $m = 0.0200\\ \\text{kg}$, y evaluamos $A = \\pi R^2$.',
              latex: 'A = \\pi (0.0125\\ \\text{m})^2 = 4.91\\times 10^{-4}\\ \\text{m}^2,\\quad c = \\frac{1}{2}(1.225)(0.47)(4.91\\times 10^{-4}) = 1.41\\times 10^{-4}\\ \\text{kg/m}',
            },
            {
              title: 'Evaluar la velocidad terminal $v_T$ y el tiempo $\\tau$',
              explanation:
                'Igualamos peso y fuerza de arrastre: $v_T = \\sqrt{mg/c}$.',
              latex: 'v_T = \\sqrt{\\frac{(0.0200)(9.81)}{1.41\\times 10^{-4}}} = 37.3\\ \\text{m/s},\\qquad \\tau = \\frac{v_T}{g} = \\frac{37.3}{9.81} = 3.80\\ \\text{s}',
            },
            {
              title: 'Calcular la rapidez a los $t = 2.0\\ \\text{s}$',
              explanation:
                'Sustituimos en $v(t) = v_T\\tanh(t/\\tau)$ y comparamos con el valor sin aire ($g t = 19.6\\ \\text{m/s}$).',
              latex: 'v(2.0\\ \\text{s}) = 37.3\\tanh\\!\\left(\\frac{2.0}{3.80}\\right) = 37.3\\tanh(0.526) = 18.0\\ \\text{m/s}',
            },
          ],
          finalAnswerLatex: 'v_T = 37.3\\ \\text{m/s},\\quad \\tau = 3.80\\ \\text{s},\\quad v(2.0\\ \\text{s}) = 18.0\\ \\text{m/s}',
        },
        conceptCheck: {
          id: 'chk-2-5',
          question:
            'Dos esferas del mismo tamaño exterior (mismo $A$ y mismo $C_d$) se dejan caer desde un helicóptero, pero la esfera 2 tiene el cuádruple de masa que la esfera 1 ($m_2 = 4 m_1$). ¿Cómo se relacionan sus velocidades terminales?',
          options: [
            '$v_{T2} = v_{T1}$',
            '$v_{T2} = 2\\,v_{T1}$',
            '$v_{T2} = 4\\,v_{T1}$',
            '$v_{T2} = \\frac{1}{2}\\,v_{T1}$',
          ],
          correctIndex: 1,
          explanations: [
            'La igualdad solo rige en el vacío; en presencia de aire la masa sí modifica la velocidad terminal.',
            'Correcto: como $v_T = \\sqrt{2mg / (\\rho C_d A)} \\propto \\sqrt{m}$, cuadruplicar la masa multiplica $v_T$ por $\\sqrt{4} = 2$.',
            'El factor $4$ aparece bajo la raíz cuadrada porque el arrastre es cuadrático en $v$.',
            'Mayor peso requiere mayor arrastre para equilibrarse, lo que exige mayor rapidez terminal.',
          ],
        },
      },
    ],
    commonErrors: [
      {
        wrong: 'Aplicar $x = x_0 + v_0 t + \\frac{1}{2} a t^2$ cuando la aceleración depende del tiempo o de la velocidad.',
        why: 'Esas ecuaciones provienen de integrar una aceleración estrictamente constante; fallan con $a(t)$ variable o con arrastre aerodinámico.',
        fix: 'Si $a$ varía, integra directamente $v = v_0 + \\int a\\,dt$ o resuelve la ecuación diferencial correspondiente.',
      },
      {
        wrong: 'Usar $R = v_0^2 \\sin(2\\theta)/g$ cuando el punto de lanzamiento está a distinta altura que el punto de impacto ($y_0 \\neq y_f$).',
        why: 'La fórmula cerrada del alcance presupone un vuelo simétrico con $y_f = y_0$ y aire despreciable.',
        fix: 'Plantea primero $y(T) = y_f$ para hallar el tiempo real de vuelo $T$ y calcula después $x_f = v_0\\cos\\theta\\cdot T$.',
      },
      {
        wrong: 'Suponer que la aceleración es cero en el punto más alto de un lanzamiento vertical o parabólico.',
        why: 'Se confunde velocidad vertical instantánea nula ($v_y = 0$) con ausencia de cambio de velocidad.',
        fix: 'Recuerda que la gravedad actúa continuamente: en la cúspide $v_y = 0$, pero $a_y = -g$ en todo instante.',
      },
      {
        wrong: 'Tratar la caída con arrastre cuadrático como dos ejes desacoplados $a_x = -k v_x^2$ y $a_y = -g - k v_y^2$.',
        why: 'En 2D la resistencia es proporcional a $|\\vec{v}|\\vec{v}$, donde $|\\vec{v}| = \\sqrt{v_x^2 + v_y^2}$ acopla ambas componentes.',
        fix: 'Escribe $a_x = -(c/m)v\\,v_x$ y $a_y = -g - (c/m)v\\,v_y$ e integra el sistema acoplado (por ejemplo con RK4).',
      },
    ],
    references: [
      {
        id: 'ref-galileo',
        citation:
          'Galilei, G. (1638). Discorsi e dimostrazioni matematiche intorno a due nuove scienze, Tercera y Cuarta Jornada. Leiden: Elzevir.',
      },
      {
        id: 'ref-kk-ch2',
        citation:
          'Kleppner, D. & Kolenkow, R. (2014). An Introduction to Mechanics, 2nd ed., Cap. 1 (Vectores y cinemática). Cambridge University Press.',
      },
      {
        id: 'ref-hrk-ch2',
        citation:
          'Halliday, D., Resnick, R. & Krane, K. S. (2002). Physics, Vol. 1, 5th ed., Cap. 2 y 4 (Cinemática en 1D y 2D). Wiley.',
      },
      {
        id: 'ref-taylor-cm',
        citation:
          'Taylor, J. R. (2005). Classical Mechanics, Cap. 2 (Projectiles and Charged Particles — Linear and Quadratic Air Resistance). University Science Books.',
      },
      {
        id: 'ref-feynman-ch2',
        citation:
          'Feynman, R. P., Leighton, R. B. & Sands, M. (1963). The Feynman Lectures on Physics, Vol. I, Cap. 8 y 9 (Motion y Newton’s Laws of Dynamics). Addison-Wesley.',
      },
      {
        id: 'ref-prandtl',
        citation:
          'Prandtl, L. (1904). Über Flüssigkeitsbewegung bei sehr kleiner Reibung. Verhandlungen des III. Internationalen Mathematiker-Kongresses, Heidelberg, 484–491.',
      },
      {
        id: 'ref-batchelor',
        citation:
          'Batchelor, G. K. (1967). An Introduction to Fluid Dynamics, Cap. 5 (Flow at Large Reynolds Number). Cambridge University Press.',
      },
      {
        id: 'ref-apollo15',
        citation:
          'NASA (1971). Apollo 15 Lunar Surface Journal — The Hammer-Feather Drop (EVA-3, 167:22:06 GET).',
      },
    ],
  },
  'mech-newton-laws': {
    chapterId: 'mech-newton-laws',
    readingMinutes: 24,
    lead: 'La dinámica vincula las aceleraciones observadas con las interacciones físicas entre cuerpos. Las tres leyes de Newton definen los sistemas de referencia donde ese vínculo se cumple, establecen cómo sumar fuerzas mediante diagramas de cuerpo libre y permiten predecir el equilibrio, el deslizamiento con fricción y las trayectorias curvas.',
    sections: [
      {
        id: 'sec-3-1',
        number: '3.1',
        title: 'Primera Ley, marcos inerciales y masa inercial',
        paragraphs: [
          'La Primera Ley de Newton suele leerse erróneamente como el caso particular $\\vec{F} = 0$ de la Segunda Ley. Su contenido físico es más preciso: postula la existencia de sistemas de referencia especiales, llamados marcos inerciales, en los cuales toda partícula aislada (libre de interacciones externas) mantiene constante su vector velocidad $\\vec{v}$ (Newton, 1687; Kleppner y Kolenkow, 2014). Si un observador suelta una esfera en el espacio profundo y esta permanece en reposo o avanza en línea recta con rapidez constante, ese observador trabaja en un marco inercial.',
          'Cualquier otro marco que se desplace con velocidad constante respecto a uno inercial también es inercial. En cambio, un automóvil que frena bruscamente o un carrusel que gira aceleran respecto a las estrellas fijas y no son inerciales: en ellos un objeto suelto parece acelerar sin que ningún agente físico lo empuje. Para la mayoría de los experimentos de laboratorio terrestres, la superficie de la Tierra es una aproximación válida a un marco inercial, pues la aceleración centrípeta por rotación terrestre en el ecuador es de apenas $0.034\\ \\text{m/s}^2$, alrededor de $0.35\\%$ de $g$.',
          'La masa inercial $m_i$ cuantifica la resistencia de un cuerpo a cambiar su velocidad bajo una fuerza dada. Si un mismo resorte estirado una distancia fija produce aceleraciones $a_1$ y $a_2$ sobre dos bloques distintos, la razón de sus masas inerciales se define operativamente como $m_1 / m_2 = a_2 / a_1$ (Taylor, 2005). Por otra parte, la masa gravitacional $m_g$ determina la intensidad con que un cuerpo responde a un campo gravitatorio. Que el cociente $m_g / m_i$ sea idéntico para todos los materiales es un hecho empírico verificado con precisión extrema y constituye la base del principio de equivalencia.',
        ],
        equations: [
          {
            label: 'Condición de equilibrio traslacional en un marco inercial',
            latex: '\\sum \\vec{F} = \\vec{0} \\iff \\frac{d\\vec{v}}{dt} = \\vec{0}\\quad (\\vec{v} = \\text{cte.})',
            note: 'Incluye tanto el reposo ($\\vec{v} = \\vec{0}$) como el movimiento rectilíneo uniforme ($\\vec{v} \\neq \\vec{0}$).',
          },
          {
            label: 'Definición operativa de la razón de masas inerciales',
            latex: '\\frac{m_2}{m_1} = \\frac{|\\vec{a}_1|}{|\\vec{a}_2|}',
            note: 'Evaluada bajo la misma fuerza neta $\\vec{F}$. La masa inercial es un escalar aditivo y estrictamente positivo.',
          },
        ],
        historicalNote: {
          year: '1889 / 2022',
          title: 'De la balanza de torsión de Eötvös al satélite MICROSCOPE',
          body: 'En 1889 y en una serie posterior publicada en 1922, Loránd Eötvös, Dezső Pekár y Jenő Fekete compararon la razón entre masa gravitacional y masa inercial de materiales tan distintos como platino, cobre, agua y madera. Usando una balanza de torsión suspendida de un hilo fino en Budapest, midieron el balance entre la atracción gravitacional terrestre y la fuerza centrífuga debida a la rotación del planeta: si $m_g/m_i$ difiriera entre dos muestras, el brazo habría girado. No detectaron diferencia hasta una parte en $10^9$. En 2022 la misión espacial MICROSCOPE del CNES repitió la prueba en caída libre orbital con cilindros concéntricos de platino y titanio, acotando cualquier discrepancia por debajo de $10^{-15}$.',
          citation: 'Eötvös, R., Pekár, D. & Fekete, E. (1922), Ann. Phys. 68, 11–66; Touboul et al. (2022), Phys. Rev. Lett. 129, 121102.',
        },
        example: {
          id: 'ex-3-1',
          number: 'Ejemplo 3.1',
          title: 'Equilibrio estático de una carga suspendida por cables asimétricos',
          statement:
            'Un bloque óptico de masa $m = 12.0\\ \\text{kg}$ cuelga en reposo de un nudo unido a dos cables ideales fijados al techo: el cable 1 forma $30^\\circ$ con la horizontal hacia la izquierda y el cable 2 forma $60^\\circ$ hacia la derecha ($g = 9.81\\ \\text{m/s}^2$). Calcula las tensiones $T_1$ y $T_2$.',
          steps: [
            {
              title: 'Aislar el nudo y escribir $\\sum F_x = 0$',
              explanation:
                'El peso vertical del bloque transmite una tensión vertical $T_3 = mg = 117.7\\ \\text{N}$ hacia abajo sobre el nudo. El balance horizontal relaciona $T_1$ y $T_2$.',
              latex: '-T_1\\cos 30^\\circ + T_2\\cos 60^\\circ = 0 \\implies T_2 = T_1\\frac{\\cos 30^\\circ}{\\cos 60^\\circ} = \\sqrt{3}\\,T_1',
            },
            {
              title: 'Plantear el equilibrio vertical $\\sum F_y = 0$',
              explanation:
                'Sustituimos $T_2 = \\sqrt{3}\\,T_1$ en la suma de componentes verticales.',
              latex: 'T_1\\sin 30^\\circ + (\\sqrt{3}\\,T_1)\\sin 60^\\circ = mg \\implies T_1\\left(\\frac{1}{2} + \\frac{3}{2}\\right) = 2 T_1 = mg',
            },
            {
              title: 'Evaluar numéricamente $T_1$ y $T_2$',
              explanation:
                'El cable más empinado ($60^\\circ$) soporta la mayor fracción del peso.',
              latex: 'T_1 = \\frac{117.7\\ \\text{N}}{2} = 58.9\\ \\text{N},\\qquad T_2 = \\sqrt{3}(58.9\\ \\text{N}) = 102\\ \\text{N}',
            },
          ],
          finalAnswerLatex: 'T_1 = 58.9\\ \\text{N},\\quad T_2 = 102\\ \\text{N}',
        },
        conceptCheck: {
          id: 'chk-3-1',
          question:
            'Un disco de hockey desliza en línea recta sobre hielo prácticamente sin fricción a rapidez constante de $8.0\\ \\text{m/s}$. ¿Cuál es la fuerza horizontal neta que actúa sobre el disco mientras avanza?',
          options: [
            'Una fuerza constante hacia adelante proporcional a $8.0\\ \\text{m/s}$',
            'Cero',
            'Igual a su peso $mg$',
            'Una fuerza decreciente hasta detenerse',
          ],
          correctIndex: 1,
          explanations: [
            'No se requiere fuerza para mantener una velocidad constante en un marco inercial; la fuerza solo produce aceleración.',
            'Correcto: como $\\vec{v}$ es constante, $\\vec{a} = \\vec{0}$ y por la Primera Ley $\\sum \\vec{F} = \\vec{0}$.',
            'El peso actúa verticalmente y se equilibra con la normal del hielo.',
            'Sin fricción ni arrastre apreciable, la rapidez no decae.',
          ],
        },
      },
      {
        id: 'sec-3-2',
        number: '3.2',
        title: 'Segunda y Tercera Ley: diagramas de cuerpo libre y sistemas acoplados',
        paragraphs: [
          'En un marco inercial, la Segunda Ley de Newton establece que la fuerza neta externa que actúa sobre un cuerpo es igual a la tasa de variación temporal de su momento lineal $\\vec{p} = m\\vec{v}$. Cuando la masa del sistema permanece constante durante el movimiento, la derivada se reduce a $\\sum\\vec{F} = m\\vec{a}$. Esta ecuación es vectorial: equivale a tres ecuaciones escalares independientes proyectadas sobre cualquier base ortonormal elegida a conveniencia (Halliday, Resnick y Krane, 2002).',
          'La Tercera Ley expresa que las fuerzas siempre surgen en pares de interacción entre dos cuerpos $A$ y $B$: si $A$ ejerce una fuerza $\\vec{F}_{AB}$ sobre $B$, entonces $B$ ejerce simultáneamente una fuerza igual y opuesta $\\vec{F}_{BA} = -\\vec{F}_{AB}$ sobre $A$. Estas dos fuerzas jamás se cancelan entre sí porque actúan sobre cuerpos distintos. Por ejemplo, el peso de un libro apoyado en una mesa es la atracción gravitacional de la Tierra sobre el libro; su par de acción-reacción es la atracción gravitacional que el libro ejerce hacia arriba sobre el planeta Tierra, no la fuerza normal de la mesa.',
          'Para resolver problemas de varios cuerpos acoplados por cuerdas o contactos conviene seguir un protocolo sistemático: aislar cada cuerpo por separado en un diagrama de cuerpo libre (DCL), dibujar únicamente las fuerzas reales ejercidas sobre él por agentes externos, fijar ejes coordenados coherentes con la dirección de aceleración esperada y escribir $\\sum F_x = m a_x$ y $\\sum F_y = m a_y$ para cada cuerpo (Kleppner y Kolenkow, 2014). En una cuerda ideal (masa despreciable e inextensible) que pasa por una polea sin fricción ni inercia, la tensión $T$ tiene la misma magnitud en ambos tramos y las aceleraciones de los bloques acoplados tienen igual módulo.',
        ],
        equations: [
          {
            label: 'Segunda Ley (forma general y masa constante) y Tercera Ley',
            latex: '\\sum \\vec{F}_{\\text{ext}} = \\frac{d\\vec{p}}{dt} = m\\,\\vec{a},\\qquad \\vec{F}_{AB} = -\\vec{F}_{BA}',
            note: 'En sistemas de masa variable (como un cohete que expulsa combustible) debe aplicarse la forma con momento lineal $d\\vec{p}/dt$.',
          },
          {
            label: 'Máquina de Atwood ideal (cuerda y polea sin masa)',
            latex: 'a = \\frac{m_2 - m_1}{m_1 + m_2}\\,g,\\qquad T = \\frac{2\\,m_1 m_2}{m_1 + m_2}\\,g',
            note: 'Cuando $m_2 > m_1$, se cumple siempre $m_1 g < T < m_2 g$: la tensión no iguala al peso de ninguno de los dos bloques.',
          },
        ],
        figure: {
          number: 'Figura 3.1',
          src: '/src/assets/images/ch3_atwood_pulley_1797514444442.jpg',
          alt: 'Máquina de Atwood de laboratorio con polea radial de aluminio y dos masas cilíndricas de latón de distinto tamaño suspendidas por una cuerda',
          caption:
            'Máquina de Atwood de laboratorio: al elegir masas cercanas $m_2 \\gtrsim m_1$, la aceleración $a = g(m_2 - m_1)/(m_1 + m_2)$ se reduce a una fracción pequeña de $g$, facilitando el cronometraje directo en el laboratorio.',
        },
        widget: 'ch3-atwood-lab',
        example: {
          id: 'ex-3-2',
          number: 'Ejemplo 3.2',
          title: 'Dos bloques acoplados en una máquina de Atwood',
          statement:
            'En una máquina de Atwood ideal se cuelgan dos masas $m_1 = 2.00\\ \\text{kg}$ y $m_2 = 3.00\\ \\text{kg}$ ($g = 9.81\\ \\text{m/s}^2$). Aísla cada bloque para determinar la aceleración del sistema, la tensión en la cuerda y la fuerza que ejerce el soporte superior sobre el eje de la polea.',
          steps: [
            {
              title: 'Escribir la Segunda Ley para cada bloque por separado',
              explanation:
                'Tomamos el sentido positivo hacia arriba para $m_1$ y hacia abajo para $m_2$, de modo que ambos compartan el mismo escalar $a > 0$.',
              latex: 'T - m_1 g = m_1 a,\\qquad m_2 g - T = m_2 a',
            },
            {
              title: 'Sumar ambas ecuaciones para eliminar $T$ y despejar $a$',
              explanation:
                'La tensión es una fuerza interna del sistema completo y se cancela al sumar las dos ecuaciones escalares.',
              latex: '(m_2 - m_1)g = (m_1 + m_2)a \\implies a = \\frac{3.00 - 2.00}{5.00}(9.81) = 1.96\\ \\text{m/s}^2',
            },
            {
              title: 'Calcular la tensión $T$ y la reacción del soporte $F_{\\text{sop}}$',
              explanation:
                'Sustituimos $a$ en la primera ecuación. Como la polea no acelera verticalmente, el soporte equilibra las dos ramas de la cuerda ($2T$).',
              latex: 'T = m_1(g + a) = 2.00(9.81 + 1.96) = 23.5\\ \\text{N},\\qquad F_{\\text{sop}} = 2T = 47.1\\ \\text{N}',
            },
          ],
          finalAnswerLatex: 'a = 1.96\\ \\text{m/s}^2,\\quad T = 23.5\\ \\text{N},\\quad F_{\\text{sop}} = 47.1\\ \\text{N}',
        },
        conceptCheck: {
          id: 'chk-3-2',
          question:
            'En el Ejemplo 3.2, el peso total de ambos bloques es $(m_1 + m_2)g = 49.1\\ \\text{N}$, pero el soporte de la polea solo sostiene $F_{\\text{sop}} = 2T = 47.1\\ \\text{N}$. ¿Por qué soporta menos que el peso total?',
          options: [
            'Porque se despreció la masa de la cuerda',
            'Porque el centro de masa del sistema de dos bloques está acelerando hacia abajo',
            'Porque la Tercera Ley no se cumple cuando hay aceleración',
            'Porque la polea absorbe $2.0\\ \\text{N}$ de fricción',
          ],
          correctIndex: 1,
          explanations: [
            'Incluso con una cuerda estrictamente sin masa aparece exactamente esa diferencia de $2.0\\ \\text{N}$.',
            'Correcto: el bloque más pesado ($m_2$) desciende mientras $m_1$ sube, por lo que el centro de masa acelera hacia abajo y $(m_1+m_2)g - 2T = (m_2 - m_1)a > 0$.',
            'La Tercera Ley rige tanto en reposo como en sistemas acelerados.',
            'El modelo supone polea sin fricción; la diferencia es puramente dinámica.',
          ],
        },
      },
      {
        id: 'sec-3-3',
        number: '3.3',
        title: 'Fricción seca de Amontons-Coulomb y planos inclinados',
        paragraphs: [
          'Cuando dos superficies sólidas se presionan una contra otra con fuerza normal $N$, aparece una fuerza de contacto paralela a la interfaz llamada fricción seca. Si las superficies permanecen en reposo relativo, actúa la fricción estática $f_s$, cuyo valor no es fijo: se ajusta automáticamente a la fuerza externa paralela aplicada hasta alcanzar un umbral máximo $f_{s,\\max} = \\mu_s N$. Solo si la componente impulsora supera ese umbral comienza el deslizamiento.',
          'Una vez iniciado el movimiento relativo, la resistencia cae a la fricción cinética $f_k = \\mu_k N$, dirigida siempre en sentido contrario a la velocidad relativa entre las superficies, con $\\mu_k < \\mu_s$ en la gran mayoría de los pares de materiales. Estas relaciones empíricas, formuladas por Guillaume Amontons (1699) y Charles-Augustin de Coulomb (1785), indican que la fuerza de fricción es casi independiente del área aparente de contacto.',
          'La explicación microscópica fue establecida por F. P. Bowden y D. Tabor (1950): incluso superficies pulidas son rugosas a escala micrométrica, de modo que los sólidos solo se tocan en las crestas de sus asperezas. El área real de contacto $A_{\\text{real}}$ es una fracción diminuta del área geométrica y crece de forma casi proporcional a la carga normal $N$ al deformarse plásticamente las asperezas. Como la fuerza necesaria para cizallar esas microuniones escala con $A_{\\text{real}}$, resulta proporcional a $N$ e independiente del tamaño aparente del bloque.',
          'En un plano inclinado de ángulo $\\alpha$, descomponer el peso en ejes paralelo y perpendicular al plano da $N = mg\\cos\\alpha$ y $F_{\\parallel} = mg\\sin\\alpha$. El bloque permanece quieto mientras $mg\\sin\\alpha \\le \\mu_s mg\\cos\\alpha$, lo que fija un ángulo crítico independiente de la masa: $\\tan\\alpha_c = \\mu_s$. Para $\\alpha > \\alpha_c$, el bloque desliza con aceleración $a = g(\\sin\\alpha - \\mu_k\\cos\\alpha)$.',
        ],
        equations: [
          {
            label: 'Leyes empíricas de fricción seca (Amontons-Coulomb)',
            latex: '0 \\le f_s \\le \\mu_s N,\\qquad f_k = \\mu_k N\\quad (\\mu_k < \\mu_s)',
            note: 'El signo de desigualdad en $f_s$ es obligatorio: escribir $f_s = \\mu_s N$ antes de comprobar el umbral conduce a errores graves.',
          },
          {
            label: 'Ángulo crítico de reposo y aceleración en plano inclinado',
            latex: '\\tan\\alpha_c = \\mu_s,\\qquad a_{\\parallel} = g(\\sin\\alpha - \\mu_k\\cos\\alpha)\\quad (\\alpha > \\alpha_c)',
            note: 'Medir el ángulo exacto $\\alpha_c$ al que inicia el deslizamiento permite determinar $\\mu_s$ directamente sin dinamómetro.',
          },
        ],
        figure: {
          number: 'Figura 3.2',
          src: '/src/assets/images/ch3_inclined_plane_friction_1797514445474.jpg',
          alt: 'Plano inclinado de aluminio cepillado con un bloque de latón conectado a un dinamómetro de resorte paralelo a la pendiente',
          caption:
            'Bloque de latón sobre plano inclinado de aluminio con dinamómetro paralelo a la rampa: la lectura en el instante previo al deslizamiento mide directamente $mg\\sin\\alpha \\pm f_{s,\\max}$.',
        },
        table: {
          caption:
            'Tabla 3.1 · Coeficientes aproximados de fricción seca para pares comunes (Bowden y Tabor, 1950; Halliday, Resnick y Krane, 2002)',
          headers: ['Superficies en contacto', '$\\mu_s$ (estático)', '$\\mu_k$ (cinético)', 'Ángulo crítico $\\alpha_c$'],
          latexColumns: [1, 2, 3],
          rows: [
            ['Acero sobre acero (seco)', '0.74', '0.57', '36.5^\\circ'],
            ['Caucho sobre asfalto seco', '1.0', '0.80', '45.0^\\circ'],
            ['Caucho sobre asfalto mojado', '0.30', '0.25', '16.7^\\circ'],
            ['Latón sobre aluminio', '0.45', '0.32', '24.2^\\circ'],
            ['Madera sobre madera', '0.40', '0.25', '21.8^\\circ'],
            ['Hielo sobre hielo ($0\\ ^\\circ\\text{C}$)', '0.10', '0.03', '5.7^\\circ'],
            ['Teflón sobre acero', '0.04', '0.04', '2.3^\\circ'],
          ],
        },
        widget: 'ch3-inclined-fbd',
        example: {
          id: 'ex-3-3',
          number: 'Ejemplo 3.3',
          title: 'Verificación de equilibrio y deslizamiento en una rampa',
          statement:
            'Un bloque de masa $m = 4.00\\ \\text{kg}$ se coloca sobre una rampa inclinada $\\alpha = 32^\\circ$ con $\\mu_s = 0.50$ y $\\mu_k = 0.35$ ($g = 9.81\\ \\text{m/s}^2$). Determina si el bloque permanece en reposo o desliza, y halla su aceleración y la fuerza de fricción que actúa sobre él.',
          steps: [
            {
              title: 'Calcular las componentes del peso y la normal $N$',
              explanation:
                'Como no hay aceleración perpendicular al plano, $N = mg\\cos\\alpha$.',
              latex: 'N = 4.00(9.81)\\cos 32^\\circ = 33.3\\ \\text{N},\\qquad F_{\\parallel} = 4.00(9.81)\\sin 32^\\circ = 20.8\\ \\text{N}',
            },
            {
              title: 'Comparar $F_{\\parallel}$ con el umbral estático $f_{s,\\max}$',
              explanation:
                'Evaluamos $f_{s,\\max} = \\mu_s N$ antes de elegir qué coeficiente usar.',
              latex: 'f_{s,\\max} = (0.50)(33.3\\ \\text{N}) = 16.6\\ \\text{N} < F_{\\parallel} = 20.8\\ \\text{N}',
            },
            {
              title: 'Evaluar la fricción cinética y la aceleración resultante',
              explanation:
                'Al superarse $f_{s,\\max}$, el bloque desliza hacia abajo y actúa $f_k = \\mu_k N$.',
              latex: 'f_k = (0.35)(33.3) = 11.6\\ \\text{N},\\qquad a = \\frac{20.8 - 11.6}{4.00} = 2.29\\ \\text{m/s}^2',
            },
          ],
          finalAnswerLatex: '\\text{Desliza: } f_k = 11.6\\ \\text{N},\\quad a = 2.29\\ \\text{m/s}^2',
        },
        conceptCheck: {
          id: 'chk-3-3',
          question:
            'Un cajón de $10\\ \\text{kg}$ reposa sobre un suelo horizontal con $\\mu_s = 0.50$ y $\\mu_k = 0.30$ ($g = 9.81\\ \\text{m/s}^2$). Si aplicas un empujón horizontal de $30\\ \\text{N}$, ¿cuánto vale la fuerza de fricción que ejerce el suelo?',
          options: ['$49.1\\ \\text{N}$', '$30.0\\ \\text{N}$', '$29.4\\ \\text{N}$', '$0\\ \\text{N}$'],
          correctIndex: 1,
          explanations: [
            '$49.1\\ \\text{N}$ es el valor máximo $f_{s,\\max} = \\mu_s N$, no la fricción actual; si valiera $49.1\\ \\text{N}$ el cajón aceleraría hacia atrás.',
            'Correcto: como $30\\ \\text{N} < f_{s,\\max} = 49.1\\ \\text{N}$, el cajón no se mueve y la fricción estática iguala exactamente el empuje ($f_s = 30.0\\ \\text{N}$).',
            '$29.4\\ \\text{N}$ corresponde a $f_k = \\mu_k N$, que solo actúa cuando el cajón ya está deslizando.',
            'Si la fricción fuera nula, el cajón aceleraría a $3.0\\ \\text{m/s}^2$.',
          ],
        },
      },
      {
        id: 'sec-3-4',
        number: '3.4',
        title: 'Dinámica del movimiento circular y curvas peraltadas',
        paragraphs: [
          'En la Sección 2.4 demostramos que toda partícula que recorre una trayectoria curva de radio $r$ con rapidez $v$ posee una aceleración normal $a_n = v^2 / r$ dirigida hacia el centro de curvatura. Al aplicar la Segunda Ley de Newton a lo largo del eje radial entrante, la suma de las componentes radiales de las fuerzas reales debe igualar $m v^2 / r$. Conviene recordar que la llamada fuerza centrípeta no es una interacción física adicional: es simplemente el nombre dado a la resultante radial de fuerzas concretas como la tensión de una cuerda, la normal de una pista, la fricción lateral o la gravedad (Feynman, Leighton y Sands, 1963).',
          'En un péndulo cónico de longitud $L$ que describe una circunferencia horizontal de radio $r = L\\sin\\theta$, las dos fuerzas reales sobre la esfera son la tensión $T$ y el peso $mg$. La componente vertical equilibra el peso ($T\\cos\\theta = mg$), mientras la componente horizontal provee la aceleración centrípeta ($T\\sin\\theta = m v^2 / r$). Al dividir ambas ecuaciones se elimina la masa y la tensión, obteniendo $\\tan\\theta = v^2 / (rg)$.',
          'El mismo principio rige el diseño de curvas peraltadas en autopistas y velódromos. Cuando la calzada se inclina un ángulo $\\theta$ hacia el interior de la curva, la componente horizontal de la normal $N\\sin\\theta$ apunta hacia el centro. A la rapidez de diseño $v_{\\text{ideal}} = \\sqrt{r g \\tan\\theta}$, un vehículo toma la curva sin necesidad de fricción lateral alguna ($f_s = 0$). Si circula más rápido que $v_{\\text{ideal}}$, la fricción estática apunta hacia abajo a lo largo de la pendiente (hacia el centro) para impedir que derrape hacia el exterior; si circula más lento, la fricción invierte su sentido y apunta hacia arriba por la pendiente para evitar que resbale hacia el interior.',
        ],
        equations: [
          {
            label: 'Segunda Ley en coordenadas intrínsecas y péndulo cónico',
            latex: '\\sum F_r = m\\frac{v^2}{r} = m\\omega^2 r,\\qquad \\sum F_t = m\\frac{dv}{dt},\\qquad \\tan\\theta = \\frac{v^2}{rg}',
            note: 'En el péndulo cónico, el periodo $T = 2\\pi\\sqrt{L\\cos\\theta / g}$ depende de la altura vertical $h = L\\cos\\theta$.',
          },
          {
            label: 'Curva peraltada: rapidez ideal y cotas con fricción estática $\\mu_s$',
            latex: 'v_{\\text{ideal}} = \\sqrt{r g \\tan\\theta},\\qquad v_{\\max} = \\sqrt{r g\\,\\frac{\\sin\\theta + \\mu_s\\cos\\theta}{\\cos\\theta - \\mu_s\\sin\\theta}}',
            note: 'Para $v_{\\min}$ basta reemplazar $+\\mu_s$ por $-\\mu_s$; si $\\tan\\theta \\le \\mu_s$, el auto puede incluso detenerse ($v_{\\min} = 0$).',
          },
        ],
        figure: {
          number: 'Figura 3.3',
          src: '/src/assets/images/ch3_conical_pendulum_1797514445979.jpg',
          alt: 'Péndulo cónico de laboratorio con esfera de acero cromado girando en trayectoria circular horizontal sobre una placa de pizarra oscura',
          caption:
            'Péndulo cónico en régimen estacionario: el ángulo $\\theta$ respecto a la vertical aumenta con la velocidad angular según $\\cos\\theta = g / (\\omega^2 L)$, exigiendo $\\omega > \\sqrt{g/L}$ para despegar de la vertical.',
        },
        widget: 'ch3-banked-curve',
        example: {
          id: 'ex-3-4',
          number: 'Ejemplo 3.4',
          title: 'Velocidad máxima en una curva peraltada con fricción',
          statement:
            'Una curva de autopista tiene radio $r = 120\\ \\text{m}$ y peralte $\\theta = 12^\\circ$. Calcula: (a) la rapidez ideal sin fricción $v_{\\text{ideal}}$, y (b) la rapidez máxima $v_{\\max}$ antes de derrapar en un día seco con $\\mu_s = 0.65$ ($g = 9.81\\ \\text{m/s}^2$).',
          steps: [
            {
              title: 'Calcular la rapidez ideal con $f_s = 0$',
              explanation:
                'Sustituimos $r = 120\\ \\text{m}$ y $\\theta = 12^\\circ$ en $v_{\\text{ideal}} = \\sqrt{rg\\tan\\theta}$.',
              latex: 'v_{\\text{ideal}} = \\sqrt{(120)(9.81)\\tan 12^\\circ} = \\sqrt{250.2} = 15.8\\ \\text{m/s}\\ (57\\ \\text{km/h})',
            },
            {
              title: 'Evaluar el factor geométrico con fricción hacia el interior',
              explanation:
                'Calculamos numerador y denominador con $\\sin 12^\\circ = 0.2079$ y $\\cos 12^\\circ = 0.9781$.',
              latex: '\\frac{\\sin 12^\\circ + 0.65\\cos 12^\\circ}{\\cos 12^\\circ - 0.65\\sin 12^\\circ} = \\frac{0.2079 + 0.6358}{0.9781 - 0.1351} = \\frac{0.8437}{0.8430} = 1.001',
            },
            {
              title: 'Hallar la rapidez máxima $v_{\\max}$',
              explanation:
                'Multiplicamos por $rg = 1177.2\\ \\text{m}^2/\\text{s}^2$ y tomamos la raíz cuadrada.',
              latex: 'v_{\\max} = \\sqrt{1177.2 \\times 1.001} = 34.3\\ \\text{m/s}\\ (124\\ \\text{km/h})',
            },
          ],
          finalAnswerLatex: 'v_{\\text{ideal}} = 15.8\\ \\text{m/s},\\quad v_{\\max} = 34.3\\ \\text{m/s}',
        },
        conceptCheck: {
          id: 'chk-3-4',
          question:
            'Una esfera gira en un círculo vertical atada a una cuerda y pasa por el punto más alto manteniendo la cuerda apenas tensa ($T \\to 0$). ¿Cuál es la rapidez mínima en la cúspide para completar la vuelta sin que la cuerda pierda tensión?',
          options: ['$v = 0$', '$v = \\sqrt{gR}$', '$v = \\sqrt{2gR}$', '$v = \\sqrt{5gR}$'],
          correctIndex: 1,
          explanations: [
            'Con $v = 0$ la esfera caería verticalmente hacia el centro del círculo en vez de describir la trayectoria circular.',
            'Correcto: en el punto más alto $T + mg = m v^2 / R$; en el límite $T = 0$, la gravedad por sí sola provee toda la aceleración centrípeta: $v_{\\min} = \\sqrt{gR}$.',
            '$\\sqrt{2gR}$ es la rapidez alcanzada tras caer una altura $R$ desde el reposo, no la condición en la cúspide.',
            '$\\sqrt{5gR}$ corresponde a la rapidez mínima en el punto más bajo del rizo vertical, no en la cúspide.',
          ],
        },
      },
      {
        id: 'sec-3-5',
        number: '3.5',
        title: 'Marcos no inerciales y fuerzas ficticias',
        paragraphs: [
          'Aunque las leyes de Newton adoptan su forma más simple en marcos inerciales, con frecuencia conviene describir el movimiento desde un sistema que acelera o rota, como el interior de un ascensor, un tren que frena o la propia superficie terrestre. Si un marco $S\'$ se traslada sin rotar con aceleración lineal $\\vec{A}$ respecto a un marco inercial $S$, las aceleraciones de una partícula se relacionan por $\\vec{a} = \\vec{a}\' + \\vec{A}$. Sustituyendo en $\\sum\\vec{F} = m\\vec{a}$ resulta $\\sum\\vec{F} - m\\vec{A} = m\\vec{a}\'$ (Kleppner y Kolenkow, 2014).',
          'Para conservar formalmente la apariencia de la Segunda Ley dentro del marco acelerado, se introduce la fuerza ficticia o inercial $\\vec{F}_{\\text{fic}} = -m\\vec{A}$, opuesta a la aceleración del marco. A diferencia de las fuerzas reales, una fuerza ficticia no proviene de la interacción con ningún otro cuerpo y carece de par de acción-reacción en la Tercera Ley. Dentro de un vagón que acelera hacia adelante con $A$, un péndulo se inclina hacia atrás un ángulo $\\tan\\phi = A/g$, en equilibrio aparente bajo la suma del peso $m\\vec{g}$ y la fuerza inercial $-m\\vec{A}$.',
          'En un marco que gira con velocidad angular constante $\\vec{\\omega}$, aparecen dos fuerzas ficticias adicionales (Taylor, 2005): la fuerza centrífuga $-m\\vec{\\omega}\\times(\\vec{\\omega}\\times\\vec{r})$, dirigida radialmente hacia afuera del eje de giro, y la fuerza de Coriolis $-2m\\vec{\\omega}\\times\\vec{v}\'$, perpendicular tanto a $\\vec{\\omega}$ como a la velocidad $\\vec{v}\'$ medida dentro del marco rotatorio. En la Tierra, la aceleración de Coriolis desvía las masas de aire hacia la derecha en el hemisferio norte y hacia la izquierda en el hemisferio sur, organizando el giro opuesto de los ciclones en ambos hemisferios.',
        ],
        equations: [
          {
            label: 'Segunda Ley en un marco con aceleración traslacional $\\vec{A}$',
            latex: 'm\\,\\vec{a}\' = \\sum \\vec{F}_{\\text{reales}} - m\\,\\vec{A},\\qquad N_{\\text{ascensor}} = m(g + A_y)',
            note: 'El peso aparente que marca una balanza en un ascensor coincide con la fuerza normal $N$, no con $mg$.',
          },
          {
            label: 'Fuerzas de Coriolis y centrífuga en un marco en rotación uniforme $\\vec{\\omega}$',
            latex: '\\vec{F}_{\\text{Cor}} = -2m\\,(\\vec{\\omega}\\times\\vec{v}\'),\\qquad \\vec{F}_{\\text{cf}} = -m\\,\\vec{\\omega}\\times(\\vec{\\omega}\\times\\vec{r})',
            note: 'La fuerza de Coriolis solo actúa sobre cuerpos en movimiento relativo ($\\vec{v}\' \\neq \\vec{0}$) dentro del marco rotatorio.',
          },
        ],
        historicalNote: {
          year: '1851',
          title: 'El péndulo de Léon Foucault en el Panteón de París',
          body: 'En marzo de 1851, Jean Bernard Léon Foucault suspendió una esfera de latón de $28\\ \\text{kg}$ de un cable de acero de $67\\ \\text{m}$ desde la cúpula del Panteón de París. Una aguja fijada bajo la esfera trazaba surcos sucesivos sobre un lecho de arena húmeda. Aunque el péndulo oscilaba sin torque externo horizontal, el plano de oscilación giraba lentamente en sentido horario a razón de $\\Omega_z = \\omega_{\\oplus}\\sin\\lambda \\approx 11.3^\\circ/\\text{h}$ para la latitud de París ($\\lambda = 48.85^\\circ\\,\\text{N}$). Fue la primera demostración mecánica directa, en un recinto cerrado y sin mirar las estrellas, de que la Tierra rota y no constituye un marco estrictamente inercial.',
          citation: 'Foucault, L. (1851), Comptes Rendus de l’Académie des Sciences, 32, 135–138.',
        },
        example: {
          id: 'ex-3-5',
          number: 'Ejemplo 3.5',
          title: 'Peso aparente de una pasajera en un ascensor',
          statement:
            'Una persona de masa $m = 65.0\\ \\text{kg}$ se para sobre una báscula calibrada en newtons dentro de un ascensor ($g = 9.81\\ \\text{m/s}^2$). Determina la lectura de la báscula cuando el ascensor: (a) sube acelerando a $A_y = +1.80\\ \\text{m/s}^2$, (b) sube a rapidez constante de $4.0\\ \\text{m/s}$, y (c) frena al llegar al piso superior con $A_y = -2.20\\ \\text{m/s}^2$.',
          steps: [
            {
              title: 'Relacionar la lectura de la báscula con la fuerza normal $N$',
              explanation:
                'La báscula mide la normal que ejerce hacia arriba sobre la persona. Desde el marco inercial del edificio, $N - mg = m A_y$.',
              latex: 'N = m(g + A_y),\\qquad mg = (65.0)(9.81) = 638\\ \\text{N}',
            },
            {
              title: 'Evaluar la fase de arranque (a) y la fase de crucero (b)',
              explanation:
                'Al acelerar hacia arriba la normal supera al peso real; a velocidad constante $A_y = 0$ y la lectura coincide con $mg$.',
              latex: 'N_a = 65.0(9.81 + 1.80) = 755\\ \\text{N},\\qquad N_b = 65.0(9.81 + 0) = 638\\ \\text{N}',
            },
            {
              title: 'Evaluar la fase de frenado superior (c)',
              explanation:
                'Al desacelerar mientras sube, el vector aceleración apunta hacia abajo ($A_y = -2.20\\ \\text{m/s}^2$) y el peso aparente disminuye.',
              latex: 'N_c = 65.0(9.81 - 2.20) = 495\\ \\text{N}',
            },
          ],
          finalAnswerLatex: 'N_a = 755\\ \\text{N},\\quad N_b = 638\\ \\text{N},\\quad N_c = 495\\ \\text{N}',
        },
        conceptCheck: {
          id: 'chk-3-5',
          question:
            'Un cable se rompe accidentalmente y el ascensor cae libremente sin fricción ($A_y = -g$). ¿Qué marca la báscula bajo los pies de la pasajera durante la caída?',
          options: ['$2mg$', '$mg$', '$\\frac{1}{2}mg$', '$0\\ \\text{N}$'],
          correctIndex: 3,
          explanations: [
            '$2mg$ ocurriría si el ascensor acelerara hacia arriba con $A_y = +g$.',
            '$mg$ corresponde a velocidad constante o reposo ($A_y = 0$).',
            '$\\frac{1}{2}mg$ corresponde a una aceleración descendente $A_y = -g/2$.',
            'Correcto: sustituyendo $A_y = -g$ en $N = m(g + A_y)$ se obtiene $N = 0\\ \\text{N}$ (estado de ingravidez aparente, idéntico al de una estación espacial en órbita).',
          ],
        },
      },
    ],
    commonErrors: [
      {
        wrong: 'Dibujar $m\\vec{a}$ o una «fuerza centrípeta» extra dentro del diagrama de cuerpo libre junto con las fuerzas reales.',
        why: '$m\\vec{a}$ es el resultado de sumar las fuerzas reales, no una fuerza adicional ejercida por un agente externo; incluirla duplica términos en la ecuación.',
        fix: 'Dibuja en el DCL solo fuerzas reales de contacto o de campo ($mg, N, T, f$) y coloca $m\\vec{a}$ únicamente al lado derecho de $\\sum\\vec{F} = m\\vec{a}$.',
      },
      {
        wrong: 'Asumir automáticamente que $N = mg$ en cualquier superficie o que $T = mg$ en toda masa colgante.',
        why: 'En un plano inclinado $N = mg\\cos\\alpha$; en un ascensor acelerado $N = m(g + A_y)$; en una Atwood en movimiento $T = m(g \\pm a) \\neq mg$.',
        fix: 'Despeja siempre $N$ y $T$ a partir de las ecuaciones de Newton de cada cuerpo en lugar de memorizar igualdades válidas solo en reposo horizontal.',
      },
      {
        wrong: 'Sustituir $f_s = \\mu_s N$ directamente sin verificar si el cuerpo está en el límite del deslizamiento.',
        why: 'La fricción estática puede tomar cualquier valor entre $0$ y $\\mu_s N$; usar el máximo en equilibrio holgado viola $\\sum F = 0$.',
        fix: 'Calcula primero la fuerza necesaria para mantener el reposo y comprueba después que sea menor o igual que $\\mu_s N$.',
      },
      {
        wrong: 'Identificar la fuerza normal $N$ y el peso $mg$ de un bloque sobre una mesa como un par de acción-reacción de la Tercera Ley.',
        why: 'Ambas fuerzas actúan sobre el mismo bloque; los pares de la Tercera Ley actúan siempre sobre dos cuerpos distintos y son de la misma naturaleza física.',
        fix: 'El par del peso (Tierra sobre bloque) es la atracción gravitacional del bloque sobre la Tierra; el par de la normal (mesa sobre bloque) es el empuje del bloque sobre la mesa.',
      },
    ],
    references: [
      {
        id: 'ref-newton',
        citation:
          'Newton, I. (1687). Philosophiæ Naturalis Principia Mathematica (Axiomata, sive Leges Motus). Londres: Royal Society.',
      },
      {
        id: 'ref-kk-ch3',
        citation:
          'Kleppner, D. & Kolenkow, R. (2014). An Introduction to Mechanics, 2nd ed., Cap. 2 (Leyes de Newton y dinámica). Cambridge University Press.',
      },
      {
        id: 'ref-hrk-ch3',
        citation:
          'Halliday, D., Resnick, R. & Krane, K. S. (2002). Physics, Vol. 1, 5th ed., Cap. 3 y 5 (Dinámica de partículas y fricción). Wiley.',
      },
      {
        id: 'ref-taylor-ch3',
        citation:
          'Taylor, J. R. (2005). Classical Mechanics, Cap. 1 (Newton’s Laws) y Cap. 9 (Mechanics in Noninertial Frames). University Science Books.',
      },
      {
        id: 'ref-feynman-ch3',
        citation:
          'Feynman, R. P., Leighton, R. B. & Sands, M. (1963). The Feynman Lectures on Physics, Vol. I, Cap. 9 y 12 (Characteristics of Force). Addison-Wesley.',
      },
      {
        id: 'ref-bowden-tabor',
        citation:
          'Bowden, F. P. & Tabor, D. (1950). The Friction and Lubrication of Solids, Vol. I. Oxford University Press.',
      },
      {
        id: 'ref-eotvos-microscope',
        citation:
          'Eötvös, R., Pekár, D. & Fekete, E. (1922), Ann. Phys. 68, 11–66; Touboul, P. et al. (MICROSCOPE Collaboration, 2022), Phys. Rev. Lett. 129, 121102.',
      },
      {
        id: 'ref-foucault',
        citation:
          'Foucault, L. (1851). Démonstration physique du mouvement de rotation de la Terre au moyen du pendule. Comptes Rendus Acad. Sci. Paris, 32, 135–138.',
      },
    ],
  },
  ...PART1_CHAPTERS,
  ...PART2_CHAPTERS,
  ...PART3_CHAPTERS,
  ...PART4_CHAPTERS,
  ...PART5_CHAPTERS,
  ...PART6_CHAPTERS,
};

const ALL_CHAPTER_EXPANSIONS: Record<string, ChapterPatch> = {
  ...PART1_EXPANSIONS,
  ...PART23_EXPANSIONS,
  ...PART456_EXPANSIONS,
};

export const CHAPTER_CONTENT_MAP: Record<string, RichChapterContent> = Object.fromEntries(
  Object.entries(BASE_CHAPTER_CONTENT_MAP).map(([id, content]) => {
    const patch = ALL_CHAPTER_EXPANSIONS[id];
    return [id, patch ? applyChapterExpansion(content, patch) : content];
  })
);

export function getRichChapterContent(chapterId: string): RichChapterContent | null {
  return CHAPTER_CONTENT_MAP[chapterId] ?? null;
}
