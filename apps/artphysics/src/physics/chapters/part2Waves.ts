import type { RichChapterContent } from '../chapterContent';

export const PART2_CHAPTERS: Record<string, RichChapterContent> = {
  /* ==========================================================================
   * CAPÍTULO 07: OSCILACIONES Y PÉNDULO NO LINEAL
   * ========================================================================== */
  'oscillations-energy': {
    chapterId: 'oscillations-energy',
    readingMinutes: 16,
    lead: 'Cerca de cualquier mínimo estable de energía potencial, la fuerza restauradora es proporcional al desplazamiento y genera movimiento armónico simple. Al ampliar la amplitud o añadir fricción viscosa aparecen efectos no lineales y regímenes de amortiguamiento visibles en el espacio de fases.',
    sections: [
      {
        id: 'sec-7-1',
        number: '7.1',
        title: 'Oscilador armónico simple y aproximación cuadrática',
        paragraphs: [
          'Si un sistema posee una energía potencial $U(x)$ con un mínimo local en $x_0$, su expansión de Taylor alrededor del equilibrio comienza en el término cuadrático: $U(x) \\approx U(x_0) + \\frac{1}{2}U\'\'(x_0)(x - x_0)^2$. Definiendo la rigidez efectiva $k_{\\text{eff}} = U\'\'(x_0) > 0$, la fuerza restauradora obedece $F_x = -k_{\\text{eff}}(x - x_0)$ para pequeñas oscilaciones.',
          'Al aplicar la Segunda Ley de Newton resulta la ecuación diferencial lineal $\\ddot{x} + \\omega_0^2 x = 0$, con frecuencia angular natural $\\omega_0 = \\sqrt{k/m}$. Su solución general es sinusoidal: $x(t) = A\\cos(\\omega_0 t + \\phi)$, donde la amplitud $A$ y la fase inicial $\\phi$ quedan fijadas por la posición y velocidad iniciales, pero el periodo $T = 2\\pi/\\omega_0$ es independiente de $A$ (isocronismo).',
          'En un oscilador sin pérdidas, la energía mecánica total $E = \\frac{1}{2}k A^2$ oscila continuamente entre energía cinética (máxima en $x = 0$) y potencial (máxima en $x = \\pm A$). El promedio temporal de ambas a lo largo de un ciclo coincide exactamente con $E/2$ (French, 1971).',
        ],
        equations: [
          {
            label: 'Ecuación armónica y solución general',
            latex: '\\ddot{x} + \\omega_0^2 x = 0,\\qquad x(t) = A\\cos(\\omega_0 t + \\phi)',
            note: 'La velocidad máxima vale $v_{\\max} = \\omega_0 A$ y la aceleración máxima $a_{\\max} = \\omega_0^2 A$.',
          },
          {
            label: 'Energía total del oscilador',
            latex: 'E = \\frac{1}{2}m v^2 + \\frac{1}{2}k x^2 = \\frac{1}{2}k A^2',
            note: 'De aquí se despeja la rapidez en cualquier posición: $v = \\pm \\omega_0\\sqrt{A^2 - x^2}$.',
          },
        ],
      },
      {
        id: 'sec-7-2',
        number: '7.2',
        title: 'El péndulo simple y la corrección no lineal',
        paragraphs: [
          'En un péndulo simple de longitud $L$, la componente tangencial del peso produce el torque restaurador $\\tau = -m g L\\sin\\theta$, conduciendo a la ecuación exacta $\\ddot{\\theta} + (g/L)\\sin\\theta = 0$. Esta ecuación es no lineal porque contiene $\\sin\\theta$ en lugar de $\\theta$.',
          'Para amplitudes pequeñas ($\\theta_0 < 15^\\circ$), la aproximación $\\sin\\theta \\approx \\theta$ reproduce el movimiento armónico simple con periodo $T_0 = 2\\pi\\sqrt{L/g}$, independiente de la masa y de la amplitud. A ángulos grandes la fuerza restauradora crece más lentamente que una recta, por lo que el periodo real $T(\\theta_0)$ es mayor que $T_0$ y se expresa mediante una integral elíptica completa de primera especie.',
          'Para un péndulo físico rígido de momento de inercia $I$ suspendido a distancia $d$ de su centro de masa, la misma linealización produce $T_0 = 2\\pi\\sqrt{I / (m g d)}$ (Halliday, Resnick y Krane, 2002).',
        ],
        equations: [
          {
            label: 'Serie de potencias del periodo no lineal',
            latex: 'T(\\theta_0) = T_0\\left(1 + \\frac{1}{16}\\theta_0^2 + \\frac{11}{3072}\\theta_0^4 + \\cdots\\right)',
            note: 'Con $\\theta_0$ en radianes: a $30^\\circ$ el error de $T_0$ es de $1.7\\%$; a $90^\\circ$ alcanza $18\\%$.',
          },
        ],
        historicalNote: {
          year: '1673',
          title: 'El péndulo cicloide de Christiaan Huygens',
          body: 'En *Horologium Oscillatorium*, Huygens descubrió que el péndulo circular no es estrictamente isócrono al variar la amplitud y demostró geométricamente que una masa guiada entre mordazas con forma de cicloide posee un periodo idéntico para cualquier amplitud, resolviendo el problema de precisión de los primeros relojes de péndulo.',
          citation: 'Huygens, C. (1673). Horologium Oscillatorium. París: F. Muguet.',
        },
        example: {
          id: 'ex-7-1',
          number: 'Ejemplo 7.1',
          title: 'Periodo de una varilla rígida oscilando desde un extremo',
          statement:
            'Una varilla delgada uniforme de longitud $L = 1.20\\ \\text{m}$ se articula sin fricción por uno de sus extremos y oscila con pequeña amplitud ($g = 9.81\\ \\text{m/s}^2$). Determina su periodo $T$.',
          steps: [
            {
              title: 'Identificar $I$ y la distancia $d$ al centro de masa',
              explanation: 'Respecto a un extremo, por el teorema de Steiner $I = \\frac{1}{12}M L^2 + M(L/2)^2 = \\frac{1}{3}M L^2$, y el centro de masa dista $d = L/2$ del pivote.',
              latex: 'I = \\frac{1}{3}M L^2,\\qquad d = \\frac{L}{2}',
            },
            {
              title: 'Sustituir en la fórmula del péndulo físico',
              explanation: 'La masa $M$ se cancela y resulta la longitud equivalente $L_{\\text{eq}} = \\frac{2}{3}L = 0.80\\ \\text{m}$.',
              latex: 'T = 2\\pi\\sqrt{\\frac{\\frac{1}{3}M L^2}{M g (L/2)}} = 2\\pi\\sqrt{\\frac{2 L}{3 g}} = 2\\pi\\sqrt{\\frac{0.80}{9.81}}',
            },
          ],
          finalAnswerLatex: 'T \\approx 1.79\\ \\text{s}',
        },
      },
      {
        id: 'sec-7-3',
        number: '7.3',
        title: 'Amortiguamiento viscoso y espacio de fases',
        paragraphs: [
          'En un sistema real, el rozamiento con un fluido introduce una fuerza resistiva proporcional a la velocidad, $F_b = -c v$. La ecuación de movimiento se escribe $\\ddot{x} + 2\\zeta\\omega_0\\dot{x} + \\omega_0^2 x = 0$, donde $\\zeta = c / (2 m \\omega_0)$ es la razón de amortiguamiento adimensional.',
          'El valor de $\\zeta$ clasifica cualitativamente la evolución temporal en tres regímenes: subamortiguado ($\\zeta < 1$), con oscilaciones cuya envolvente decae como $e^{-\\zeta\\omega_0 t}$ y frecuencia reducida $\\omega_d = \\omega_0\\sqrt{1 - \\zeta^2}$; críticamente amortiguado ($\\zeta = 1$), que retorna al equilibrio en el menor tiempo posible sin sobreimpulso; y sobreamortiguado ($\\zeta > 1$), con retorno lento puramente exponencial.',
          'Representar el estado instantáneo en el plano de fases $(x, v)$ revela esta estructura de un vistazo: el oscilador armónico sin pérdidas describe una elipse cerrada, mientras que un oscilador subamortiguado traza una espiral que converge al foco $(0, 0)$ (Taylor, 2005).',
        ],
        equations: [
          {
            label: 'Oscilador amortiguado',
            latex: '\\ddot{x} + 2\\zeta\\omega_0\\dot{x} + \\omega_0^2 x = 0,\\qquad \\omega_d = \\omega_0\\sqrt{1 - \\zeta^2}',
            note: 'El factor de calidad $Q = 1/(2\\zeta)$ mide cuántas oscilaciones ocurren antes de que la energía decaiga en un factor $e^{-2\\pi}$.',
          },
        ],
        table: {
          caption: 'Tabla 7.1 · Regímenes dinámicos del oscilador lineal amortiguado',
          headers: ['Régimen', 'Condición en $\\zeta$', 'Comportamiento', 'Aplicación típica'],
          latexColumns: [1],
          rows: [
            ['Armónico ideal', '\\zeta = 0', 'Elipse cerrada en $(x, v)$', 'Reloj atómico / cavidad superconductora'],
            ['Subamortiguado', '0 < \\zeta < 1', 'Oscilación decreciente, espiral', 'Cuerda musical, péndulo en aire'],
            ['Crítico', '\\zeta = 1', 'Retorno mínimo sin oscilar', 'Amortiguadores de precisión, galvanómetros'],
            ['Sobreamortiguado', '\\zeta > 1', 'Decaimiento lento sin cruce', 'Cierrapuertas hidráulicos'],
          ],
        },
        widget: 'ch7-shm-phase',
      },
      {
        id: 'sec-7-4',
        number: '7.4',
        title: 'Oscilaciones forzadas y resonancia',
        paragraphs: [
          'Cuando un agente externo aplica una fuerza periódica $F_0\\cos(\\omega t)$ sobre un oscilador amortiguado, el régimen transitorio desaparece con el tiempo y el sistema oscila en estado estacionario exactamente a la frecuencia impulsora $\\omega$, con amplitud $A(\\omega)$ dependiente de cuán cerca se encuentre $\\omega$ de $\\omega_0$.',
          'Si el amortiguamiento es pequeño ($\\zeta \\ll 1$), la amplitud alcanza un máximo pronunciado cerca de $\\omega \\approx \\omega_0$, fenómeno denominado resonancia. En la resonancia exacta de velocidad ($\\omega = \\omega_0$), la fuerza impulsora está en fase con la velocidad y la potencia media transferida al oscilador es máxima, limitada únicamente por la disipación viscosa (French, 1971).',
        ],
        equations: [
          {
            label: 'Amplitud en estado estacionario',
            latex: 'A(\\omega) = \\frac{F_0 / m}{\\sqrt{(\\omega_0^2 - \\omega^2)^2 + (2\\zeta\\omega_0\\omega)^2}}',
            note: 'Para $\\zeta \\to 0$ y $\\omega = \\omega_0$, la amplitud divergiría linealmente con el tiempo hasta que aparezcan no linealidades o rotura.',
          },
        ],
        conceptCheck: {
          id: 'cc-7-4',
          question:
            'Se desea diseñar el sistema de suspensión de una balanza analítica para que se estabilice lo más rápido posible sin rebotar alrededor de la lectura final. ¿Qué valor de $\\zeta$ conviene elegir?',
          options: [
            '$\\zeta = 0$, para no perder energía.',
            '$\\zeta \\approx 0.1$, para que oscile suavemente.',
            '$\\zeta = 1$ (amortiguamiento crítico).',
            '$\\zeta = 10$ (muy sobreamortiguado).',
          ],
          correctIndex: 2,
          explanations: [
            'Con $\\zeta = 0$ la balanza oscilaría indefinidamente sin detenerse nunca.',
            'Un valor de $0.1$ produce decenas de rebotes antes de estabilizarse.',
            'Correcto. El régimen crítico $\\zeta = 1$ elimina las oscilaciones y alcanza el equilibrio en el tiempo mínimo.',
            'Un amortiguamiento excesivo evita el rebote, pero vuelve extremadamente lenta la aproximación al equilibrio.',
          ],
        },
      },
    ],
    commonErrors: [
      {
        wrong: 'Creer que la velocidad y la aceleración son máximas en el mismo punto del ciclo.',
        why: 'La rapidez es máxima al pasar por el equilibrio ($x = 0$), donde la fuerza restauradora y la aceleración son cero.',
        fix: 'Recuerda el desfase de $90^\\circ$: en los extremos $v = 0$ y $|a| = a_{\\max}$; en el centro $|v| = v_{\\max}$ y $a = 0$.',
      },
      {
        wrong: 'Confundir la frecuencia ordinaria $f$ (en Hz) con la frecuencia angular $\\omega = 2\\pi f$ (en rad/s).',
        why: 'Omitir el factor $2\\pi$ introduce un error de más de seis veces en $v_{\\max} = \\omega A$ y casi cuarenta veces en $a_{\\max} = \\omega^2 A$.',
        fix: 'Convierte siempre $\\omega = 2\\pi f = 2\\pi / T$ antes de sustituir en ecuaciones trigonométricas o energéticas.',
      },
      {
        wrong: 'Aplicar $T = 2\\pi\\sqrt{L/g}$ a un péndulo liberado desde la horizontal ($90^\\circ$).',
        why: 'A $90^\\circ$ la aproximación $\\sin\\theta \\approx \\theta$ tiene un error de $57\\%$ en la fuerza y subestima el periodo en $18\\%$.',
        fix: 'Emplea la serie elíptica o integración numérica siempre que $\\theta_0 > 15^\\circ$.',
      },
      {
        wrong: 'Suponer que el amortiguamiento reduce la amplitud sin cambiar la frecuencia de oscilación.',
        why: 'El amortiguamiento desplaza la frecuencia a $\\omega_d = \\omega_0\\sqrt{1 - \\zeta^2}$, alargando el periodo.',
        fix: 'Incluye el factor $\\sqrt{1 - \\zeta^2}$ cuando $\\zeta > 0.1$.',
      },
    ],
    references: [
      { id: 'ref-7-1', citation: 'French, A. P. (1971). Vibrations and Waves. MIT Introductory Physics Series, W. W. Norton.' },
      { id: 'ref-7-2', citation: 'Halliday, D., Resnick, R., & Krane, K. S. (2002). Physics, Vol. 1 (5.ª ed.). Wiley.' },
      { id: 'ref-7-3', citation: 'Taylor, J. R. (2005). Classical Mechanics. University Science Books.' },
      { id: 'ref-7-4', citation: 'Huygens, C. (1673). Horologium Oscillatorium sive de Motu Pendulorum. París.' },
      { id: 'ref-7-5', citation: 'Serway, R. A., & Jewett, J. W. (2018). Physics for Scientists and Engineers (10.ª ed.). Cengage Learning.' },
      { id: 'ref-7-6', citation: 'Strogatz, S. H. (2015). Nonlinear Dynamics and Chaos (2.ª ed.). Westview Press.' },
    ],
  },

  /* ==========================================================================
   * CAPÍTULO 08: ONDAS MECÁNICAS E INTERFERENCIA
   * ========================================================================== */
  'waves-interference': {
    chapterId: 'waves-interference',
    readingMinutes: 17,
    lead: 'Una onda mecánica propaga energía y momento a través de un medio elástico acoplado sin transporte neto de materia. La linealidad de la ecuación de onda permite sumar perturbaciones y explica tanto los modos estacionarios como los patrones de interferencia.',
    sections: [
      {
        id: 'sec-8-1',
        number: '8.1',
        title: 'Ecuación de onda y descripción viajera',
        paragraphs: [
          'Consideremos una cuerda flexible de densidad lineal $\\mu$ bajo tensión constante $T$. Al aplicar la Segunda Ley de Newton en dirección transversal a un segmento infinitesimal $dx$ con pendiente pequeña ($|\\partial y/\\partial x| \\ll 1$), la fuerza neta proporcional a la curvatura $\\partial^2 y/\\partial x^2$ iguala a $\\mu\\,dx\\,\\partial^2 y/\\partial t^2$.',
          'Dividiendo por $\\mu\\,dx$ emerge la ecuación de onda unidimensional de d’Alembert, cuyas soluciones generales son superposiciones de perfiles arbitrarios $f(x - v t)$ y $g(x + v t)$ que se desplazan hacia derecha e izquierda con rapidez de fase $v = \\sqrt{T/\\mu}$ (French, 1971).',
          'Para una onda armónica viajera $y(x, t) = A\\cos(k x - \\omega t + \\phi_0)$, el número de onda $k = 2\\pi/\\lambda$ describe la periodicidad espacial y la frecuencia angular $\\omega = 2\\pi f$ describe la periodicidad temporal. Ambas quedan ligadas por la relación de dispersión $v = \\omega / k = \\lambda f$.',
        ],
        equations: [
          {
            label: 'Ecuación de onda 1D',
            latex: '\\frac{\\partial^2 y}{\\partial t^2} = v^2 \\frac{\\partial^2 y}{\\partial x^2},\\qquad v = \\sqrt{\\frac{T}{\\mu}}',
            note: 'En dos dimensiones el operador espacial es el laplaciano $\\nabla^2 z = \\partial^2 z/\\partial x^2 + \\partial^2 z/\\partial y^2$.',
          },
          {
            label: 'Potencia media transmitida en una cuerda',
            latex: '\\bar{P} = \\frac{1}{2}\\mu v \\omega^2 A^2',
            note: 'La potencia escala con el cuadrado de la amplitud y el cuadrado de la frecuencia.',
          },
        ],
        table: {
          caption: 'Tabla 8.1 · Rapidez de propagación en medios mecánicos continuos',
          headers: ['Medio físico', 'Tipo de onda', 'Expresión de rapidez', 'Orden de magnitud'],
          latexColumns: [2],
          rows: [
            ['Cuerda tensa', 'Transversal', 'v = \\sqrt{T / \\mu}', '$50\\text{–}400\\ \\text{m/s}$'],
            ['Varilla sólida elástica', 'Longitudinal', 'v = \\sqrt{Y / \\rho}', '$3000\\text{–}6000\\ \\text{m/s}$'],
            ['Fluido compresible', 'Longitudinal', 'v = \\sqrt{B / \\rho}', '$343\\ \\text{m/s}$ (aire), $1480\\ \\text{m/s}$ (agua)'],
            ['Agua somera ($h \\ll \\lambda$)', 'Superficial gravitatoria', 'v = \\sqrt{g h}', '$1\\text{–}200\\ \\text{m/s}$'],
          ],
        },
      },
      {
        id: 'sec-8-2',
        number: '8.2',
        title: 'Principio de superposición e interferencia coherente',
        paragraphs: [
          'Porque la ecuación de onda es lineal y homogénea, si $y_1(x, t)$ y $y_2(x, t)$ son soluciones válidas, su suma $y_1 + y_2$ también es solución. Dos pulsos que se cruzan en sentido opuesto suman instantáneamente sus desplazamientos y luego continúan con su forma y rapidez originales sin alterarse.',
          'Cuando dos ondas armónicas coherentes de igual amplitud $A$ y frecuencia se superponen en un punto con una diferencia de fase $\\Delta\\phi = k\\,\\Delta r$, la identidad trigonométrica $\\cos\\alpha + \\cos\\beta$ produce una onda resultante de amplitud $2 A|\\cos(\\Delta\\phi/2)|$. Si la diferencia de camino cumple $\\Delta r = m\\lambda$ ($m \\in \\mathbb{Z}$), las crestas coinciden (interferencia constructiva, amplitud $2 A$); si $\\Delta r = (m + \\frac{1}{2})\\lambda$, se anulan mutuamente (interferencia destructiva).',
        ],
        equations: [
          {
            label: 'Condiciones de interferencia de dos fuentes en fase',
            latex: '|r_1 - r_2| = m\\lambda\\ \\text{(constructiva)},\\qquad |r_1 - r_2| = \\left(m + \\tfrac{1}{2}\\right)\\lambda\\ \\text{(destructiva)}',
            note: 'En el punto de interferencia constructiva la intensidad es cuatro veces la de una sola fuente ($I \\propto A^2$).',
          },
        ],
      },
      {
        id: 'sec-8-3',
        number: '8.3',
        title: 'Ondas estacionarias y modos normales',
        paragraphs: [
          'Al superponer dos ondas armónicas idénticas que viajan en sentidos opuestos, $y(x, t) = A\\sin(k x - \\omega t) + A\\sin(k x + \\omega t) = 2 A\\sin(k x)\\cos(\\omega t)$, las dependencias espacial y temporal se factorizan. En los puntos donde $\\sin(k x) = 0$ (nodos) la cuerda permanece quieta todo el tiempo; entre dos nodos consecutivos (separados por $\\lambda/2$) todos los puntos oscilan en fase formando un antinodo.',
          'Si la cuerda tiene longitud $L$ y extremos fijos en $x = 0$ y $x = L$, la condición de contorno $y(L, t) = 0$ restringe los números de onda permitidos a valores discretos $k_n = n\\pi / L$ ($n = 1, 2, 3, \\dots$). Solo sobreviven las frecuencias armónicas $f_n = n v / (2 L)$.',
          'En dos dimensiones, como una placa metálica vibrante o el parche de un tambor, las condiciones de borde generan patrones geométricos de líneas nodales descritos por pares de enteros $(n, m)$. Al espolvorear arena fina sobre la placa, los granos rebotan fuera de los antinodos y se acumulan trazando con nitidez los nodos (figuras de Chladni).',
        ],
        equations: [
          {
            label: 'Frecuencias normales de cuerda fija',
            latex: '\\lambda_n = \\frac{2 L}{n},\\qquad f_n = \\frac{n}{2 L}\\sqrt{\\frac{T}{\\mu}}\\quad (n = 1, 2, 3, \\dots)',
            note: 'El teorema de Fourier garantiza que cualquier vibración libre de la cuerda es suma ponderada de estos modos normales.',
          },
        ],
        figure: {
          number: 'Figura 8.1',
          src: '/src/assets/images/ch8_chladni_waves_tuning_1797515879306.jpg',
          alt: 'Placa de Chladni negra con líneas nodales geométricas formadas por arena blanca junto a un diapasón metálico',
          caption:
            'Placa resonante de Chladni excitada a frecuencia fija: los granos de arena se acumulan exclusivamente a lo largo de las curvas nodales donde la amplitud vertical es nula.',
        },
        widget: 'ch8-standing-wave',
        historicalNote: {
          year: '1787',
          title: 'Las figuras acústicas de Ernst Chladni',
          body: 'Al frotar con un arco de violín el borde de placas metálicas cubiertas de arena fina, Ernst Chladni visualizó por primera vez los modos propios bidimensionales de vibración. Su demostración en París en 1808 llevó a Napoleón a instituir un premio de la Academia de Ciencias, que impulsó la teoría matemática de placas elásticas desarrollada por Sophie Germain.',
          citation: 'Chladni, E. F. F. (1787). Entdeckungen über die Theorie des Klanges. Leipzig.',
        },
      },
      {
        id: 'sec-8-4',
        number: '8.4',
        title: 'Velocidad de grupo y paquetes de ondas',
        paragraphs: [
          'En un medio no dispersivo como una cuerda ideal, todas las longitudes de onda viajan a la misma rapidez $v = \\omega/k$. En medios dispersivos (como ondas gravitatorias en agua profunda donde $\\omega = \\sqrt{g k}$, o pulsos luminosos en fibra óptica), cada componente sinusoidal avanza con una rapidez de fase distinta $v_p = \\omega/k$.',
          'Un pulso localizado (paquete de ondas) se compone de un espectro continuo de números de onda alrededor de $k_0$. La envolvente del paquete —y con ella la energía y la información— se desplaza con la velocidad de grupo $v_g = d\\omega/dk$ evaluada en $k_0$. Para ondas en agua profunda, $v_g = \\frac{1}{2}v_p$: las crestas individuales nacen detrás del grupo, lo atraviesan y mueren al frente (Crawford, 1968).',
        ],
        equations: [
          {
            label: 'Velocidad de fase y de grupo',
            latex: 'v_p = \\frac{\\omega}{k},\\qquad v_g = \\frac{d\\omega}{dk}',
            note: 'En medios no dispersivos ($\\omega = c k$), ambas velocidades coinciden exactamente.',
          },
        ],
        example: {
          id: 'ex-8-1',
          number: 'Ejemplo 8.1',
          title: 'Tensión requerida en una cuerda de guitarra',
          statement:
            'Una cuerda de longitud $L = 0.65\\ \\text{m}$ y masa total $m = 3.25\\ \\text{g}$ debe emitir una nota fundamental de $f_1 = 110\\ \\text{Hz}$ (La 2). Calcula la densidad lineal $\\mu$ y la tensión $T$ necesaria.',
          steps: [
            {
              title: 'Calcular la densidad lineal y la rapidez de onda',
              explanation: 'Para el primer armónico ($n = 1$), $\\lambda_1 = 2 L = 1.30\\ \\text{m}$.',
              latex: '\\mu = \\frac{3.25\\times 10^{-3}\\ \\text{kg}}{0.65\\ \\text{m}} = 5.0\\times 10^{-3}\\ \\text{kg/m},\\qquad v = \\lambda_1 f_1 = 143\\ \\text{m/s}',
            },
            {
              title: 'Despejar la tensión desde $v = \\sqrt{T/\\mu}$',
              explanation: 'Elevando al cuadrado se obtiene $T = \\mu v^2$.',
              latex: 'T = (5.0\\times 10^{-3}\\ \\text{kg/m})(143\\ \\text{m/s})^2 \\approx 102.2\\ \\text{N}',
            },
          ],
          finalAnswerLatex: 'T \\approx 102\\ \\text{N}',
        },
        conceptCheck: {
          id: 'cc-8-4',
          question:
            'Si cuadruplicas la tensión $T$ de una cuerda fija manteniendo constantes su longitud y masa, ¿cómo cambia la frecuencia fundamental $f_1$?',
          options: [
            'Se cuadruplica.',
            'Se duplica.',
            'Permanece constante porque $L$ no cambió.',
            'Se reduce a la mitad.',
          ],
          correctIndex: 1,
          explanations: [
            'La rapidez depende de la raíz cuadrada de $T$, no de $T$ linealmente.',
            'Correcto. Como $f_1 = \\frac{1}{2L}\\sqrt{T/\\mu}$, multiplicar $T$ por $4$ multiplica $f_1$ por $\\sqrt{4} = 2$.',
            'La longitud fija $\\lambda_1 = 2L$, pero la frecuencia cambia al variar $v$.',
            'Aumentar la tensión rigidiza la cuerda y eleva la frecuencia, nunca la reduce.',
          ],
        },
      },
    ],
    commonErrors: [
      {
        wrong: 'Confundir la rapidez transversal de un punto de la cuerda ($v_y = \\partial y/\\partial t$) con la rapidez de propagación de la onda ($v = \\omega/k$).',
        why: 'La onda avanza a rapidez constante $v$, mientras cada elemento de la cuerda oscila verticalmente con rapidez variable hasta $\\omega A$.',
        fix: 'Usa $v = \\sqrt{T/\\mu}$ para el avance del perfil y $v_y(x, t) = \\partial y / \\partial t$ para el movimiento local de la materia.',
      },
      {
        wrong: 'Medir la distancia entre dos nodos consecutivos como una longitud de onda completa $\\lambda$.',
        why: 'Una onda estacionaria completa media longitud de onda entre un nodo y el siguiente.',
        fix: 'Recuerda siempre: distancia nodo-nodo $= \\lambda / 2$; distancia nodo-antinodo $= \\lambda / 4$.',
      },
      {
        wrong: 'Asumir que cambiar la frecuencia del generador cambia la rapidez de la onda en la cuerda.',
        why: 'En un medio no dispersivo la rapidez depende solo de las propiedades mecánicas ($T$ y $\\mu$); aumentar $f$ acorta $\\lambda$ manteniendo $v = \\lambda f$ constante.',
        fix: 'Fija primero $v$ a partir del medio y luego calcula $\\lambda = v / f$.',
      },
      {
        wrong: 'Pensar que en una interferencia destructiva la energía desaparece del universo.',
        why: 'La energía se redistribuye espacialmente: lo que falta en los mínimos destructivos aparece reforzado en los máximos constructivos ($I_{\\max} = 4 I_0$).',
        fix: 'Verifica que el promedio espacial de la intensidad total siempre iguala la suma $I_1 + I_2$.',
      },
    ],
    references: [
      { id: 'ref-8-1', citation: 'French, A. P. (1971). Vibrations and Waves. W. W. Norton.' },
      { id: 'ref-8-2', citation: 'Crawford, F. S. (1968). Waves: Berkeley Physics Course, Vol. 3. McGraw-Hill.' },
      { id: 'ref-8-3', citation: 'Halliday, D., Resnick, R., & Krane, K. S. (2002). Physics, Vol. 1 (5.ª ed.). Wiley.' },
      { id: 'ref-8-4', citation: 'Chladni, E. F. F. (1787). Entdeckungen über die Theorie des Klanges. Weidmanns Erben und Reich, Leipzig.' },
      { id: 'ref-8-5', citation: 'Serway, R. A., & Jewett, J. W. (2018). Physics for Scientists and Engineers (10.ª ed.). Cengage Learning.' },
      { id: 'ref-8-6', citation: 'Pain, H. J. (2005). The Physics of Vibrations and Waves (6.ª ed.). Wiley.' },
    ],
  },

  /* ==========================================================================
   * CAPÍTULO 09: ACÚSTICA Y EFECTO DOPPLER
   * ========================================================================== */
  'waves-sound-doppler': {
    chapterId: 'waves-sound-doppler',
    readingMinutes: 16,
    lead: 'El sonido es una onda longitudinal de compresiones y rarefacciones adiabáticas que se propaga a través de gases, líquidos y sólidos. Su energía abarca doce órdenes de magnitud en la audición humana y su frecuencia percibida cambia cuando existe movimiento relativo respecto al medio.',
    sections: [
      {
        id: 'sec-9-1',
        number: '9.1',
        title: 'Ondas longitudinales de presión y rapidez del sonido',
        paragraphs: [
          'En una onda sonora plana que viaja a lo largo del eje $x$, las capas de fluido oscilan paralelamente a la propagación con desplazamiento $s(x, t) = s_{\\max}\\cos(k x - \\omega t)$. Donde el desplazamiento es cero con pendiente negativa las capas se apiñan generando una sobrepresión máxima; por ello la variación de presión $\\Delta p = -B\\,(\\partial s / \\partial x)$ está desfasada $90^\\circ$ respecto a $s(x, t)$.',
          'Newton calculó originalmente la rapidez del sonido en el aire suponiendo compresiones isotérmicas ($B_T = P$) y obtuvo $280\\ \\text{m/s}$, un $18\\%$ por debajo del valor experimental. Pierre-Simon Laplace resolvió la discrepancia en 1816 al advertir que las oscilaciones acústicas son demasiado rápidas para intercambiar calor con el entorno: el proceso es adiabático ($B_S = \\gamma P$), resultando $v = \\sqrt{\\gamma R T / M} \\approx 343\\ \\text{m/s}$ en aire seco a $20\\ ^\\circ\\text{C}$ (Kinsler et al., 2000).',
        ],
        equations: [
          {
            label: 'Rapidez del sonido en un gas ideal',
            latex: 'v = \\sqrt{\\frac{B_S}{\\rho}} = \\sqrt{\\frac{\\gamma R T}{M}}',
            note: 'Para aire seco ($\\gamma = 1.40$, $M = 28.97\\ \\text{g/mol}$), $v \\approx 331.3\\sqrt{1 + T_C/273.15}\\ \\text{m/s}$.',
          },
          {
            label: 'Amplitud de sobrepresión',
            latex: '\\Delta p_{\\max} = \\rho v \\omega s_{\\max}',
            note: 'El producto $Z = \\rho v$ es la impedancia acústica específica del medio.',
          },
        ],
      },
      {
        id: 'sec-9-2',
        number: '9.2',
        title: 'Intensidad acústica y escala logarítmica en decibeles',
        paragraphs: [
          'La intensidad sonora $I$ mide la potencia acústica media transmitida por unidad de área perpendicular a la propagación ($\\text{W/m}^2$). Para una onda armónica plana, $I = \\Delta p_{\\max}^2 / (2\\rho v)$. Para una fuente puntual isotrópica de potencia $P$ en espacio libre sin absorción, la energía se reparte sobre esferas de área $4\\pi r^2$, obedeciendo la ley del inverso del cuadrado $I(r) = P / (4\\pi r^2)$.',
          'El oído humano responde de manera aproximadamente logarítmica a intensidades comprendidas entre el umbral auditivo de referencia $I_0 = 10^{-12}\\ \\text{W/m}^2$ (a $1\\ \\text{kHz}$) y el umbral de dolor cerca de $1\\ \\text{W/m}^2$. Por conveniencia se define el nivel de intensidad sonora en decibeles: $\\beta = 10\\log_{10}(I / I_0)$. Duplicar la intensidad suma $10\\log_{10}(2) \\approx 3.0\\ \\text{dB}$; multiplicarla por $10$ suma exactamente $10\\ \\text{dB}$.',
        ],
        equations: [
          {
            label: 'Nivel de intensidad sonora',
            latex: '\\beta = 10\\log_{10}\\!\\left(\\frac{I}{I_0}\\right),\\qquad I_0 = 10^{-12}\\ \\text{W/m}^2',
            note: 'Dos fuentes incoherentes idénticas de $70\\ \\text{dB}$ juntas producen $73\\ \\text{dB}$, nunca $140\\ \\text{dB}$.',
          },
        ],
        table: {
          caption: 'Tabla 9.1 · Niveles típicos de intensidad acústica y sobrepresión en aire',
          headers: ['Entorno acústico', 'Intensidad $I$ ($\\text{W/m}^2$)', 'Nivel $\\beta$ (dB)', 'Sobrepresión $\\Delta p_{\\max}$ (Pa)'],
          latexColumns: [1],
          rows: [
            ['Umbral auditivo (1 kHz)', '10^{-12}', '0', '$2.9 \\times 10^{-5}$'],
            ['Biblioteca silenciosa', '10^{-8}', '40', '$2.9 \\times 10^{-3}$'],
            ['Conversación a 1 m', '10^{-6}', '60', '$2.9 \\times 10^{-2}$'],
            ['Tráfico urbano denso', '10^{-4}', '80', '$0.29$'],
            ['Umbral de dolor', '1', '120', '$29$'],
          ],
        },
      },
      {
        id: 'sec-9-3',
        number: '9.3',
        title: 'Resonancia en columnas de aire y pulsaciones',
        paragraphs: [
          'En un tubo cilíndrico lleno de aire, las ondas sonoras se reflejan en los extremos formando ondas estacionarias. En un extremo cerrado rígido las moléculas no pueden desplazarse (nodo de desplazamiento y antinodo de presión); en un extremo abierto a la atmósfera la presión se iguala con la ambiental (nodo de presión y antinodo de desplazamiento).',
          'Por ello un tubo abierto en ambos extremos admite todos los armónicos enteros $f_n = n v / (2 L)$, mientras que un tubo cerrado en un extremo y abierto en el otro exige un nodo en un lado y un antinodo en el opuesto, admitiendo únicamente armónicos impares $f_n = n v / (4 L)$ con $n = 1, 3, 5, \\dots$ (Halliday, Resnick y Krane, 2002).',
          'Cuando se superponen dos tonos cercanos de frecuencias $f_1$ y $f_2$, la amplitud resultante modula periódicamente produciendo pulsaciones (batidos) cuya frecuencia de modulación vale $f_{\\text{bat}} = |f_1 - f_2|$, principio empleado para afinar instrumentos acústicos.',
        ],
        equations: [
          {
            label: 'Frecuencias resonantes de tubos',
            latex: 'f_n^{\\text{abierto}} = n\\frac{v}{2 L}\\ (n=1,2,3,\\dots),\\qquad f_n^{\\text{cerrado}} = n\\frac{v}{4 L}\\ (n=1,3,5,\\dots)',
            note: 'En tubos reales de diámetro $D$, el antinodo sobresale ligeramente del extremo abierto (corrección de borde $\\approx 0.3 D$).',
          },
        ],
        example: {
          id: 'ex-9-1',
          number: 'Ejemplo 9.1',
          title: 'Resonancia en un tubo con nivel de agua regulable',
          statement:
            'Un diapasón de $f = 512\\ \\text{Hz}$ se sostiene sobre un tubo vertical parcialmente lleno de agua ($v = 343\\ \\text{m/s}$). Calcula las dos primeras longitudes de columna de aire $L_1$ y $L_3$ que producen resonancia fuerte.',
          steps: [
            {
              title: 'Determinar la longitud de onda del sonido',
              explanation: 'La superficie del agua actúa como extremo cerrado y la boca superior como extremo abierto.',
              latex: '\\lambda = \\frac{v}{f} = \\frac{343\\ \\text{m/s}}{512\\ \\text{Hz}} \\approx 0.670\\ \\text{m}',
            },
            {
              title: 'Evaluar las longitudes para $n = 1$ y $n = 3$',
              explanation: 'La primera resonancia ocurre en $\\lambda/4$ y la segunda en $3\\lambda/4$.',
              latex: 'L_1 = \\frac{\\lambda}{4} \\approx 0.167\\ \\text{m},\\qquad L_3 = \\frac{3\\lambda}{4} \\approx 0.502\\ \\text{m}',
            },
          ],
          finalAnswerLatex: 'L_1 = 16.7\\ \\text{cm},\\quad L_3 = 50.2\\ \\text{cm}',
        },
      },
      {
        id: 'sec-9-4',
        number: '9.4',
        title: 'Efecto Doppler y ondas de choque',
        paragraphs: [
          'Cuando una fuente sonora se desplaza respecto al aire con rapidez $v_S < v$, emite cada nuevo frente de onda desde una posición adelantada, acortando la longitud de onda por delante a $\\lambda\' = (v - v_S)/f_0$ y alargándola por detrás a $(v + v_S)/f_0$. Por su parte, un observador en movimiento con rapidez $v_O$ intercepta los frentes a una tasa distinta.',
          'Combinando ambos efectos respecto al medio en reposo se obtiene la fórmula general del corrimiento Doppler acústico. A diferencia del efecto Doppler relativista de la luz, aquí importa cuál cuerpo se mueve respecto al aire: acercar la fuente a $v/2$ duplica la frecuencia, mientras que acercar el observador a $v/2$ solo la multiplica por $1.5$.',
          'Si la fuente supera la rapidez del sonido ($M = v_S / v > 1$), los frentes esféricos se superponen constructivamente sobre una superficie cónica envolvente llamada cono de Mach, cuyo semiángulo satisface $\\sin\\theta_M = v / v_S = 1 / M$ (Kinsler et al., 2000).',
        ],
        equations: [
          {
            label: 'Efecto Doppler acústico y cono de Mach',
            latex: 'f\' = f_0\\left(\\frac{v \\pm v_O}{v \\mp v_S}\\right),\\qquad \\sin\\theta_M = \\frac{v}{v_S} = \\frac{1}{M}',
            note: 'Usa los signos superiores cuando el movimiento correspondiente tiende a acercar fuente y observador.',
          },
        ],
        widget: 'ch9-doppler-decibel',
        historicalNote: {
          year: '1845',
          title: 'Los trompetistas de Utrecht de Christoph Buys Ballot',
          body: 'Tres años después de que Christian Doppler propusiera su principio en Praga, el meteorólogo holandés Buys Ballot montó un grupo de trompetistas en un vagón descubierto del ferrocarril entre Utrecht y Maarsen manteniendo una nota sostenida mientras músicos con oído absoluto en la estación registraban el cambio de tono al acercarse y alejarse el tren.',
          citation: 'Buys Ballot, C. H. D. (1845). Annalen der Physik und Chemie, 66, 321–351.',
        },
        conceptCheck: {
          id: 'cc-9-4',
          question:
            'Una sirena de $400\\ \\text{Hz}$ está fija y un automóvil se acerca hacia ella a $34\\ \\text{m/s}$ ($v = 340\\ \\text{m/s}$). En un segundo caso, el auto está fijo y la sirena se acerca al auto a $34\\ \\text{m/s}$. ¿En cuál caso se percibe una frecuencia mayor?',
          options: [
            'En ambos casos es idéntica porque solo cuenta la velocidad relativa.',
            'Cuando el automóvil se acerca a la sirena fija.',
            'Cuando la sirena se acerca al automóvil fijo.',
            'En ambos casos la frecuencia disminuye.',
          ],
          correctIndex: 2,
          explanations: [
            'En ondas mecánicas existe un medio material (aire) que rompe la simetría entre fuente móvil y observador móvil.',
            'Con observador móvil $f\' = 400(1 + 0.1) = 440\\ \\text{Hz}$.',
            'Correcto. Con fuente móvil $f\' = 400 / (1 - 0.1) = 444.4\\ \\text{Hz} > 440\\ \\text{Hz}$.',
            'El acercamiento siempre eleva la frecuencia percibida.',
          ],
        },
      },
    ],
    commonErrors: [
      {
        wrong: 'Sumar decibeles aritméticamente: afirmar que dos máquinas de $80\\ \\text{dB}$ producen $160\\ \\text{dB}$.',
        why: 'Los decibeles son logarítmicos; lo que se suma físicamente para fuentes incoherentes son las intensidades $I$ en $\\text{W/m}^2$.',
        fix: 'Convierte a intensidad ($I = I_0 10^{\\beta/10}$), suma las intensidades y vuelve a aplicar $10\\log_{10}(I_{\\text{tot}}/I_0)$.',
      },
      {
        wrong: 'Invertir los signos en el denominador del efecto Doppler acústico.',
        why: 'Cuando la fuente se acerca, las crestas se comprimen y $f\'$ debe subir, lo que exige restar $v_S$ en el denominador.',
        fix: 'Verifica siempre el sentido físico: acercamiento sube la frecuencia ($+v_O$ arriba, $-v_S$ abajo); alejamiento la baja.',
      },
      {
        wrong: 'Usar la temperatura en grados Celsius dentro de $v = \\sqrt{\\gamma R T / M}$.',
        why: 'La relación termodinámica requiere temperatura absoluta en kelvin; a $0\\ ^\\circ\\text{C}$ la rapidez no es cero.',
        fix: 'Suma $273.15$ a la temperatura en $^\\circ\\text{C}$ antes de evaluar la raíz cuadrada.',
      },
      {
        wrong: 'Incluir armónicos pares ($n = 2, 4, \\dots$) en un tubo cerrado por un extremo.',
        why: 'En un extremo cerrado hay nodo de desplazamiento y en el abierto hay antinodo, lo que solo admite múltiplos impares de $\\lambda/4$.',
        fix: 'Comprueba las condiciones de contorno en ambos extremos antes de escribir $f_n$.',
      },
    ],
    references: [
      { id: 'ref-9-1', citation: 'Kinsler, L. E., Frey, A. R., Coppens, A. B., & Sanders, J. V. (2000). Fundamentals of Acoustics (4.ª ed.). Wiley.' },
      { id: 'ref-9-2', citation: 'Halliday, D., Resnick, R., & Krane, K. S. (2002). Physics, Vol. 1 (5.ª ed.). Wiley.' },
      { id: 'ref-9-3', citation: 'Serway, R. A., & Jewett, J. W. (2018). Physics for Scientists and Engineers (10.ª ed.). Cengage Learning.' },
      { id: 'ref-9-4', citation: 'Buys Ballot, C. H. D. (1845). Akustische Versuche auf der Niederländischen Eisenbahn. Ann. Phys. Chem., 66, 321–351.' },
      { id: 'ref-9-5', citation: 'Rossing, T. D. (2007). Springer Handbook of Acoustics. Springer.' },
      { id: 'ref-9-6', citation: 'French, A. P. (1971). Vibrations and Waves. W. W. Norton.' },
    ],
  },
};
