import type { RichChapterContent } from '../chapterContent';

export const PART3_CHAPTERS: Record<string, RichChapterContent> = {
  /* ==========================================================================
   * CAPÍTULO 10: GASES IDEALES Y PRIMERA LEY
   * ========================================================================== */
  'thermo-temperature-first-law': {
    chapterId: 'thermo-temperature-first-law',
    readingMinutes: 17,
    lead: 'La termodinámica describe sistemas de del orden de $10^{23}$ partículas mediante pocas variables macroscópicas de estado ($P, V, T, U$). La teoría cinética conecta esas magnitudes con la mecánica estadística de colisiones moleculares, mientras la Primera Ley extiende la conservación de energía al intercambio térmico.',
    sections: [
      {
        id: 'sec-10-1',
        number: '10.1',
        title: 'Ley cero, escalas térmicas y ecuación del gas ideal',
        paragraphs: [
          'Dos sistemas en equilibrio térmico con un tercero se encuentran en equilibrio térmico entre sí. Esta propiedad transitiva, llamada Ley Cero de la termodinámica, fundamenta el uso de termómetros y define una variable escalar común: la temperatura $T$.',
          'En el Sistema Internacional vigente desde 2019, el kelvin (K) se define fijando el valor exacto de la constante de Boltzmann $k_B = 1.380649 \\times 10^{-23}\\ \\text{J/K}$ (BIPM, 2019). La escala Celsius se relaciona mediante un desplazamiento exacto: $T_C = T - 273.15$.',
          'Un gas a baja densidad (lejos de su condensación) satisface la ecuación de estado del gas ideal $P V = n R T = N k_B T$, donde $n$ es la cantidad de sustancia en moles y $R = N_A k_B = 8.31446\\ \\text{J/(mol}\\cdot\\text{K)}$. Esta ecuación restringe el espacio de equilibrio a una superficie bidimensional: fijados dos parámetros (por ejemplo $P$ y $V$), el tercero queda determinado.',
        ],
        equations: [
          {
            label: 'Ecuación de estado del gas ideal',
            latex: 'P V = n R T = N k_B T',
            note: 'El volumen molar de un gas ideal a $0\\ ^\\circ\\text{C}$ y $1\\ \\text{atm}$ ($101.325\\ \\text{kPa}$) es $22.414\\ \\text{L/mol}$.',
          },
        ],
      },
      {
        id: 'sec-10-2',
        number: '10.2',
        title: 'Teoría cinética y equipartición de la energía',
        paragraphs: [
          'Modelando un gas monoatómico como $N$ esferas puntuales en colisión elástica con las paredes de un recipiente cúbico, la presión resulta de la transferencia media de momento por unidad de tiempo y área: $P V = \\frac{1}{3}N m \\overline{v^2}$. Comparando con $P V = N k_B T$ se obtiene la interpretación microscópica directa de la temperatura absoluta: $\\overline{K}_{\\text{tras}} = \\frac{3}{2}k_B T$ (Zemansky y Dittman, 1997).',
          'A partir de este resultado, la rapidez cuadrática media de las moléculas es $v_{\\text{rms}} = \\sqrt{3 R T / M}$. A temperatura ambiente ($300\\ \\text{K}$), las moléculas de nitrógeno ($\\text{N}_2$) se mueven a cerca de $517\\ \\text{m/s}$, un orden de magnitud similar al de la rapidez del sonido en el aire.',
          'El teorema de equipartición asigna $\\frac{1}{2}k_B T$ de energía promedio a cada grado de libertad cuadrático activo $f$. Un gas monoatómico ($f = 3$) tiene $U = \\frac{3}{2}n R T$ y $C_V = \\frac{3}{2}R$; un gas diatómico a temperatura ambiente activa además dos rotaciones ($f = 5$), dando $U = \\frac{5}{2}n R T$ y $C_V = \\frac{5}{2}R$.',
        ],
        equations: [
          {
            label: 'Energía interna y rapidez rms',
            latex: 'U = \\frac{f}{2}n R T = n C_V T,\\qquad v_{\\text{rms}} = \\sqrt{\\frac{3 R T}{M}}',
            note: 'Para cualquier gas ideal vale la relación de Mayer: $C_P - C_V = R$ y el índice adiabático es $\\gamma = C_P / C_V$.',
          },
        ],
        historicalNote: {
          year: '1860',
          title: 'La distribución de velocidades de James Clerk Maxwell',
          body: 'En lugar de asignar a todas las moléculas una rapidez única, Maxwell dedujo en 1860 la función de densidad de probabilidad de las rapideces moleculares asumiendo isotropía e independencia estadística entre las tres componentes cartesianas de la velocidad, inaugurando la física estadística moderna.',
          citation: 'Maxwell, J. C. (1860). Phil. Mag., Series 4, 19(124), 19–32.',
        },
      },
      {
        id: 'sec-10-3',
        number: '10.3',
        title: 'Trabajo $P\\text{-}V$ y Primera Ley de la termodinámica',
        paragraphs: [
          'Cuando un gas confinado en un cilindro con émbolo se expande cuasiestáticamente desde un volumen $V_1$ hasta $V_2$, efectúa sobre el entorno un trabajo $W = \\int_{V_1}^{V_2} P\\,dV$, geométricamente igual al área bajo la curva en el diagrama $P\\text{-}V$. Porque dos trayectorias distintas entre los mismos puntos extremos encierran áreas diferentes, $W$ depende del camino.',
          'La Primera Ley establece que el cambio de energía interna $\\Delta U$ entre dos estados de equilibrio depende únicamente de los estados inicial y final, y es igual al calor neto $Q$ absorbido por el sistema menos el trabajo $W$ realizado por el sistema: $\\Delta U = Q - W$. Calor y trabajo son transferencias dependientes de la trayectoria; solo su diferencia $Q - W$ es una función de estado (Callen, 1985).',
        ],
        equations: [
          {
            label: 'Primera Ley y trabajo cuasiestático',
            latex: '\\Delta U = Q - W,\\qquad W = \\int_{V_1}^{V_2} P\\,dV',
            note: 'Convención utilizada en ingeniería y textos de física clásica: $Q > 0$ entra al gas y $W > 0$ es trabajo de expansión realizado por el gas.',
          },
        ],
        figure: {
          number: 'Figura 10.1',
          src: '/src/assets/images/ch10_stirling_thermo_1797515880578.jpg',
          alt: 'Motor Stirling de laboratorio con cilindros de vidrio borosilicato, pistones de latón y volante metálico',
          caption:
            'Motor Stirling de demostración en banco térmico: una masa fija de gas recorre un ciclo cerrado de compresión y expansión convirtiendo una diferencia de temperaturas en trabajo mecánico neto.',
        },
      },
      {
        id: 'sec-10-4',
        number: '10.4',
        title: 'Procesos cuasiestáticos en el diagrama $P\\text{-}V$',
        paragraphs: [
          'Cuatro procesos ideales sirven como bloques constructivos para analizar cualquier ciclo térmico: isocórico ($V$ constante, $W = 0$), isobárico ($P$ constante, $W = P\\Delta V$), isotérmico ($T$ constante, $\\Delta U = 0$ y $W = n R T\\ln(V_2/V_1)$) y adiabático reversible ($Q = 0$, $\\Delta U = -W$).',
          'En una expansión adiabática cuasiestática, sustituir $dQ = n C_V dT + P dV = 0$ junto con $P = n R T / V$ integra directamente a la ley de Poisson $P V^\\gamma = \\text{constante}$ (o $T V^{\\gamma-1} = \\text{constante}$). Como $\\gamma > 1$, la curva adiabática cae con pendiente más pronunciada que la isoterma en el plano $P\\text{-}V$: al expandirse sin recibir calor, el gas realiza trabajo a costa de enfriar su energía interna.',
        ],
        table: {
          caption: 'Tabla 10.1 · Balance de la Primera Ley para $n$ moles de gas ideal',
          headers: ['Proceso', 'Restricción', 'Trabajo $W$', 'Cambio $\\Delta U$', 'Calor $Q$'],
          latexColumns: [1, 2, 3, 4],
          rows: [
            ['Isocórico', 'V = \\text{cte.}', '0', 'n C_V \\Delta T', 'n C_V \\Delta T'],
            ['Isobárico', 'P = \\text{cte.}', 'P\\Delta V = n R\\Delta T', 'n C_V \\Delta T', 'n C_P \\Delta T'],
            ['Isotérmico', 'T = \\text{cte.}', 'n R T\\ln(V_2/V_1)', '0', 'W'],
            ['Adiabático rev.', 'Q = 0,\\ P V^\\gamma = \\text{cte.}', '-n C_V \\Delta T', 'n C_V \\Delta T', '0'],
          ],
        },
        widget: 'ch10-pv-process',
        example: {
          id: 'ex-10-1',
          number: 'Ejemplo 10.1',
          title: 'Expansión isotérmica frente a adiabática',
          statement:
            'Un mol de gas ideal monoatómico ($\\gamma = 5/3$, $C_V = \\frac{3}{2}R$) a $T_1 = 300\\ \\text{K}$ duplica su volumen ($V_2 = 2 V_1$). Compara el trabajo realizado si el proceso es isotérmico o adiabático reversible.',
          steps: [
            {
              title: 'Calcular el trabajo isotérmico',
              explanation: 'A temperatura fija $T_1 = 300\\ \\text{K}$, $W_{\\text{iso}} = n R T_1 \\ln 2$.',
              latex: 'W_{\\text{iso}} = (1.0)(8.314)(300)\\ln 2 \\approx 1729\\ \\text{J}',
            },
            {
              title: 'Calcular la temperatura final y el trabajo adiabático',
              explanation: 'Usando $T_2 = T_1 (V_1/V_2)^{\\gamma - 1} = 300 \\cdot (0.5)^{2/3} \\approx 189.0\\ \\text{K}$, se obtiene $W_{\\text{ad}} = -\\Delta U$.',
              latex: 'W_{\\text{ad}} = -n\\left(\\tfrac{3}{2}R\\right)(T_2 - T_1) = -1.5(8.314)(189.0 - 300) \\approx 1384\\ \\text{J}',
            },
          ],
          finalAnswerLatex: 'W_{\\text{iso}} \\approx 1.73\\ \\text{kJ} > W_{\\text{ad}} \\approx 1.38\\ \\text{kJ}',
        },
        conceptCheck: {
          id: 'cc-10-4',
          question:
            'Un gas ideal se comprime adiabáticamente a la mitad de su volumen original. ¿Qué ocurre con su temperatura y su energía interna?',
          options: [
            'Ambas permanecen constantes porque $Q = 0$.',
            'Ambas disminuyen porque el gas no recibe calor.',
            'Ambas aumentan porque el trabajo de compresión entra al gas ($W < 0$, $\\Delta U = -W > 0$).',
            'La presión sube pero $T$ no cambia.',
          ],
          correctIndex: 2,
          explanations: [
            'Que no entre calor ($Q = 0$) no implica que $T$ sea constante si hay trabajo mecánico.',
            'En una compresión el entorno realiza trabajo sobre el gas, inyectando energía.',
            'Correcto. Con $Q = 0$ y $W < 0$, $\\Delta U = -W > 0$, elevando la temperatura (principio del encendido en motores diésel).',
            'En compresión adiabática la presión crece más rápido que $1/V$ precisamente porque $T$ aumenta.',
          ],
        },
      },
    ],
    commonErrors: [
      {
        wrong: 'Sustituir temperaturas en grados Celsius en $P V = n R T$ o en $T_2 = T_1(V_1/V_2)^{\\gamma-1}$.',
        why: 'Las relaciones de gases ideales exigen temperatura absoluta en kelvin ($0\\ \\text{K}$ en el cero absoluto).',
        fix: 'Convierte siempre $T(\\text{K}) = T(^\\circ\\text{C}) + 273.15$ antes de operar; solo las diferencias $\\Delta T$ coinciden en ambas escalas.',
      },
      {
        wrong: 'Confundir proceso isotérmico ($\\Delta T = 0$) con proceso adiabático ($Q = 0$).',
        why: 'Para mantener $T$ constante durante una expansión, el gas debe absorber calor ($Q = W > 0$); si está aislado ($Q = 0$), se enfría.',
        fix: 'Recuerda: isotérmico fija $\\Delta U = 0$; adiabático fija $Q = 0$.',
      },
      {
        wrong: 'Mezclar litros y kilopascales con $R = 8.314\\ \\text{J/(mol}\\cdot\\text{K)}$ sin verificar unidades.',
        why: 'Un litro por kilopascal equivale exactamente a un joule ($10^{-3}\\ \\text{m}^3 \\times 10^3\\ \\text{Pa} = 1\\ \\text{J}$), pero litros por pascal o atmósferas introducen factores de $10^3$ o $101.3$.',
        fix: 'Pasa todo al SI ($\\text{Pa}$ y $\\text{m}^3$) o verifica explícitamente que $\\text{kPa}\\cdot\\text{L} = \\text{J}$.',
      },
      {
        wrong: 'Usar $C_V = \\frac{3}{2}R$ para aire o gases diatómicos como $\\text{N}_2$ y $\\text{O}_2$.',
        why: 'Las moléculas diatómicas tienen dos grados rotacionales activos a temperatura ambiente ($C_V = \\frac{5}{2}R$, $\\gamma = 1.40$).',
        fix: 'Identifica la atomicidad del gas antes de asignar $C_V$, $C_P$ y $\\gamma$.',
      },
    ],
    references: [
      { id: 'ref-10-1', citation: 'Zemansky, M. W., & Dittman, R. H. (1997). Heat and Thermodynamics (7.ª ed.). McGraw-Hill.' },
      { id: 'ref-10-2', citation: 'Callen, H. B. (1985). Thermodynamics and an Introduction to Thermostatistics (2.ª ed.). Wiley.' },
      { id: 'ref-10-3', citation: 'BIPM (2019). The International System of Units (SI), 9.ª edición. Bureau International des Poids et Mesures.' },
      { id: 'ref-10-4', citation: 'Maxwell, J. C. (1860). Illustrations of the Dynamical Theory of Gases. Phil. Mag., 19, 19–32.' },
      { id: 'ref-10-5', citation: 'Serway, R. A., & Jewett, J. W. (2018). Physics for Scientists and Engineers (10.ª ed.). Cengage Learning.' },
      { id: 'ref-10-6', citation: 'Schroeder, D. V. (2000). An Introduction to Thermal Physics. Addison-Wesley.' },
    ],
  },

  /* ==========================================================================
   * CAPÍTULO 11: CICLO DE CARNOT Y ENTROPÍA
   * ========================================================================== */
  'thermo-entropy-second-law': {
    chapterId: 'thermo-entropy-second-law',
    readingMinutes: 17,
    lead: 'La Primera Ley permite procesos que jamás se observan en la naturaleza, como una taza de café absorbiendo calor del aire frío para hervir sola. La Segunda Ley introduce la irreversibilidad, fija el rendimiento máximo de toda máquina térmica y define la entropía.',
    sections: [
      {
        id: 'sec-11-1',
        number: '11.1',
        title: 'Máquinas térmicas y enunciados de la Segunda Ley',
        paragraphs: [
          'Una máquina térmica cíclica absorbe calor $Q_H$ de un reservorio caliente a temperatura $T_H$, entrega un trabajo mecánico neto $W = Q_H - |Q_C|$ y cede necesariamente una porción $|Q_C|$ a un reservorio frío a temperatura $T_C$. Como el fluido de trabajo regresa a su estado inicial al cierre de cada ciclo, $\\Delta U_{\\text{ciclo}} = 0$.',
          'La Segunda Ley se formula de dos maneras lógicamente equivalentes: el enunciado de Kelvin-Planck prohíbe cualquier máquina cíclica cuyo único efecto sea extraer calor de un solo foco y convertirlo íntegramente en trabajo ($\\eta < 1$ siempre); el enunciado de Clausius prohíbe un refrigerador cuyo único efecto sea transferir calor de un cuerpo frío a uno caliente sin aporte de trabajo externo (Zemansky y Dittman, 1997).',
        ],
        equations: [
          {
            label: 'Rendimiento térmico y coeficiente de operación',
            latex: '\\eta = \\frac{W}{Q_H} = 1 - \\frac{|Q_C|}{Q_H},\\qquad \\text{COP}_{\\text{ref}} = \\frac{|Q_C|}{W}',
            note: 'En refrigeradores y bombas de calor el COP suele superar $1$ sin violar ninguna ley de conservación.',
          },
        ],
      },
      {
        id: 'sec-11-2',
        number: '11.2',
        title: 'Ciclo reversible de Carnot y rendimiento límite',
        paragraphs: [
          'En 1824, Sadi Carnot demostró que todas las máquinas reversibles que operan entre los mismos dos reservorios $T_H$ y $T_C$ poseen exactamente el mismo rendimiento, independientemente de que el fluido sea vapor de agua, helio o un material magnético, y que ninguna máquina irreversible puede superar ese valor.',
          'El ciclo ideal de Carnot consta de dos procesos isotérmicos (absorción de $Q_H$ a $T_H$ y cesión de $|Q_C|$ a $T_C$) conectados por dos procesos adiabáticos reversibles. Evaluando el cociente de calores para un gas ideal se encuentra $|Q_C|/Q_H = T_C / T_H$, lo que permite definir la escala absoluta de temperatura de Kelvin y fija la cota superior $\\eta_C = 1 - T_C / T_H$.',
          'Aumentar el rendimiento de una central térmica real exige elevar la temperatura de entrada $T_H$ (limitada por la resistencia metalúrgica de las turbinas) o reducir la temperatura de rechazo ambiental $T_C$ (Callen, 1985).',
        ],
        equations: [
          {
            label: 'Rendimiento de Carnot',
            latex: '\\eta_C = 1 - \\frac{T_C}{T_H}',
            note: 'Exige temperaturas absolutas en kelvin; $\\eta_C = 1$ requeriría un reservorio frío en el cero absoluto $T_C = 0\\ \\text{K}$, inalcanzable según la Tercera Ley.',
          },
        ],
        table: {
          caption: 'Tabla 11.1 · Comparación entre el límite de Carnot y plantas reales',
          headers: ['Sistema térmico', '$T_H$ típica (K)', '$T_C$ típica (K)', '$\\eta_C$ máxima', '$\\eta$ práctica'],
          latexColumns: [3, 4],
          rows: [
            ['Central de vapor (carbón/nuclear)', '820', '310', '62\\%', '33\\text{–}40\\%'],
            ['Ciclo combinado gas-vapor', '1500', '310', '79\\%', '58\\text{–}62\\%'],
            ['Motor de combustión interna', '1900', '350', '82\\%', '25\\text{–}38\\%'],
            ['Motor Stirling solar de laboratorio', '900', '320', '64\\%', '28\\text{–}35\\%'],
          ],
        },
        figure: {
          number: 'Figura 11.1',
          src: '/src/assets/images/ch10_stirling_thermo_1797515880578.jpg',
          alt: 'Motor térmico Stirling de laboratorio con fuente de calor inferior y aletas de disipación superiores',
          caption:
            'Motor Stirling de ciclo cerrado: mediante un regenerador térmico interno, su rendimiento ideal se aproxima al límite de Carnot $\\eta_C = 1 - T_C/T_H$ entre sus placas caliente y fría.',
        },
        widget: 'ch11-carnot-entropy',
      },
      {
        id: 'sec-11-3',
        number: '11.3',
        title: 'Entropía de Clausius y producción entrópica',
        paragraphs: [
          'En 1865 Rudolf Clausius tradujo la desigualdad de Carnot a una función de estado llamada entropía $S$. Para cualquier transición entre dos estados de equilibrio $i$ y $f$, el cambio de entropía se calcula integrando $dQ_{\\text{rev}} / T$ a lo largo de cualquier camino reversible que conecte $i$ con $f$, incluso si el proceso real haya sido brusco e irreversible.',
          'Al sumar el cambio de entropía del sistema y el de su entorno se obtiene el cambio total del universo, $\\Delta S_{\\text{univ}} = \\Delta S_{\\text{sis}} + \\Delta S_{\\text{ent}} \\ge 0$. La igualdad vale únicamente para transformaciones ideales reversibles; todo proceso natural con fricción, difusión o flujo de calor a través de un salto finito de temperatura genera entropía positiva.',
        ],
        equations: [
          {
            label: 'Entropía de Clausius y Segunda Ley',
            latex: '\\Delta S = \\int_i^f \\frac{dQ_{\\text{rev}}}{T},\\qquad \\Delta S_{\\text{univ}} \\ge 0',
            note: 'Para un gas ideal: $\\Delta S = n C_V\\ln(T_f/T_i) + n R\\ln(V_f/V_i)$.',
          },
        ],
        example: {
          id: 'ex-11-1',
          number: 'Ejemplo 11.1',
          title: 'Entropía generada por conducción de calor entre dos focos',
          statement:
            'Un flujo de calor $Q = 1200\\ \\text{J}$ pasa espontáneamente por una barra metálica desde un reservorio a $T_H = 600\\ \\text{K}$ hacia otro a $T_C = 300\\ \\text{K}$ en régimen estacionario. Calcula $\\Delta S_{\\text{univ}}$.',
          steps: [
            {
              title: 'Evaluar el cambio de entropía de cada reservorio',
              explanation: 'Cada foco permanece a temperatura constante; el foco caliente pierde $Q$ y el frío recibe $Q$. La barra no cambia de estado ($\\Delta S_{\\text{barra}} = 0$).',
              latex: '\\Delta S_H = -\\frac{1200\\ \\text{J}}{600\\ \\text{K}} = -2.0\\ \\text{J/K},\\qquad \\Delta S_C = +\\frac{1200\\ \\text{J}}{300\\ \\text{K}} = +4.0\\ \\text{J/K}',
            },
            {
              title: 'Sumar las contribuciones para el universo',
              explanation: 'El resultado estrictamente positivo confirma la irreversibilidad del flujo térmico directo.',
              latex: '\\Delta S_{\\text{univ}} = -2.0 + 4.0 = +2.0\\ \\text{J/K}',
            },
          ],
          finalAnswerLatex: '\\Delta S_{\\text{univ}} = +2.0\\ \\text{J/K}',
        },
      },
      {
        id: 'sec-11-4',
        number: '11.4',
        title: 'Interpretación estadística de Boltzmann',
        paragraphs: [
          'Mientras Clausius definió la entropía desde mediciones macroscópicas de calor y temperatura, Ludwig Boltzmann descubrió en 1877 su origen microscópico contando el número de microestados cuánticos o configuraciones moleculares $\\Omega$ compatibles con un mismo estado macroscópico $(U, V, N)$.',
          'La relación $S = k_B\\ln\\Omega$ explica por qué la entropía es aditiva para sistemas independientes ($\\Omega_{12} = \\Omega_1\\Omega_2 \\implies S_{12} = S_1 + S_2$) y por qué un gas liberado en el vacío se expande ocupando todo el recipiente: el macroestado uniforme posee un número abrumadoramente mayor de configuraciones accesibles que el gas confinado en una esquina (Schroeder, 2000).',
        ],
        equations: [
          {
            label: 'Fórmula de Boltzmann',
            latex: 'S = k_B \\ln \\Omega',
            note: 'En expansión libre isotérmica de $N$ moléculas al doble de volumen, $\\Omega_f / \\Omega_i = 2^N$, dando $\\Delta S = N k_B \\ln 2 = n R\\ln 2$, en concordancia exacta con Clausius.',
          },
        ],
        historicalNote: {
          year: '1824',
          title: 'Las *Réflexions* de Sadi Carnot',
          body: 'A los 28 años, el ingeniero francés Sadi Carnot publicó su único libro analizando las máquinas de vapor británicas. Aunque todavía utilizaba la teoría del calórico —previa a la conservación de la energía—, su razonamiento geométrico sobre ciclos reversibles demostró con total validez que el rendimiento límite depende exclusivamente de las temperaturas extremas.',
          citation: 'Carnot, S. (1824). Réflexions sur la puissance motrice du feu. París: Bachelier.',
        },
        conceptCheck: {
          id: 'cc-11-4',
          question:
            'Un congelador doméstico enfría $1\\ \\text{kg}$ de agua líquida hasta convertirla en hielo, disminuyendo la entropía del agua. ¿Contradice esto la Segunda Ley de la termodinámica?',
          options: [
            'Sí, la Segunda Ley solo vale para gases ideales.',
            'No, porque la Segunda Ley exige $\\Delta S_{\\text{univ}} \\ge 0$; el calor cedido a la cocina aumenta la entropía del ambiente más de lo que baja en el hielo.',
            'No, porque la entropía del hielo es mayor que la del agua líquida.',
            'Sí, excepto si el congelador opera de manera adiabática.',
          ],
          correctIndex: 1,
          explanations: [
            'La Segunda Ley es universal para cualquier sustancia macroscópica.',
            'Correcto. Un sistema abierto puede reducir su propia entropía siempre que exporte suficiente entropía al entorno para que la suma total sea positiva.',
            'La fase sólida ordenada tiene menor entropía que el líquido.',
            'Un congelador necesita expulsar calor hacia la habitación mediante trabajo eléctrico.',
          ],
        },
      },
    ],
    commonErrors: [
      {
        wrong: 'Calcular $\\eta_C = 1 - T_C / T_H$ usando temperaturas en grados Celsius.',
        why: 'Con $T_C = 0\\ ^\\circ\\text{C}$ resultaría erróneamente $\\eta_C = 100\\%$ y con temperaturas negativas saldría mayor que $100\\%$.',
        fix: 'Convierte $T_C$ y $T_H$ a kelvin en todo cálculo de rendimiento o entropía.',
      },
      {
        wrong: 'Suponer que $\\Delta S = 0$ en una expansión libre adiabática al vacío solo porque $Q = 0$.',
        why: 'La fórmula $dS = dQ_{\\text{rev}}/T$ exige integrar a lo largo de un camino reversible; la expansión libre es irreversible y produce $\\Delta S = n R\\ln(V_f/V_i) > 0$.',
        fix: 'Reemplaza cualquier proceso irreversible por una trayectoria reversible equivalente entre los mismos estados inicial y final para calcular $\\Delta S$.',
      },
      {
        wrong: 'Afirmar que la entropía de ningún sistema puede disminuir jamás.',
        why: 'La restricción $\\Delta S \\ge 0$ aplica al sistema aislado completo (sistema más entorno), no a una parte que cede calor al exterior.',
        fix: 'Evalúa siempre el balance conjunto $\\Delta S_{\\text{sis}} + \\Delta S_{\\text{ent}}$.',
      },
      {
        wrong: 'Confundir el rendimiento de una máquina térmica ($\\eta < 1$) con el COP de una bomba de calor (que puede ser $3$ o $4$).',
        why: 'Una bomba de calor no crea energía; mueve calor existente desde el exterior frío usando una cantidad menor de trabajo eléctrico.',
        fix: 'Usa $\\eta = W/Q_H$ para motores y $\\text{COP} = Q_H/W$ (calefacción) o $|Q_C|/W$ (refrigeración).',
      },
    ],
    references: [
      { id: 'ref-11-1', citation: 'Carnot, S. (1824). Réflexions sur la puissance motrice du feu. Bachelier, París.' },
      { id: 'ref-11-2', citation: 'Clausius, R. (1865). Über verschiedene für die Anwendung bequeme Formen der Hauptgleichungen der mechanischen Wärmetheorie. Ann. Phys., 201, 353–400.' },
      { id: 'ref-11-3', citation: 'Zemansky, M. W., & Dittman, R. H. (1997). Heat and Thermodynamics (7.ª ed.). McGraw-Hill.' },
      { id: 'ref-11-4', citation: 'Callen, H. B. (1985). Thermodynamics and an Introduction to Thermostatistics (2.ª ed.). Wiley.' },
      { id: 'ref-11-5', citation: 'Schroeder, D. V. (2000). An Introduction to Thermal Physics. Addison-Wesley.' },
      { id: 'ref-11-6', citation: 'Fermi, E. (1956). Thermodynamics. Dover Publications.' },
    ],
  },
};
