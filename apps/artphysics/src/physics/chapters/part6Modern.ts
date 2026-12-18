import type { RichChapterContent } from '../chapterContent';

export const PART6_CHAPTERS: Record<string, RichChapterContent> = {
  /* ==========================================================================
   * CAPÍTULO 17: RELATIVIDAD ESPECIAL Y CUÁNTICA
   * ========================================================================== */
  'modern-relativity-quantum': {
    chapterId: 'modern-relativity-quantum',
    readingMinutes: 19,
    lead: 'A rapideces comparables a $c$ la cinemática de Galileo deja de ajustarse a las ecuaciones de Maxwell, mientras que a escala atómica la energía y el momento se intercambian en cuantos discretos. La relatividad especial y la mecánica cuántica fijan los límites de validez de la física clásica.',
    sections: [
      {
        id: 'sec-17-1',
        number: '17.1',
        title: 'Postulados de Einstein y transformaciones de Lorentz',
        paragraphs: [
          'En 1887 Albert Michelson y Edward Morley buscaron detectar el movimiento de la Tierra respecto a un supuesto éter luminífero mediante un interferómetro óptico de alta precisión y obtuvieron un resultado nulo: la rapidez de la luz en el vacío resultaba idéntica en todas las direcciones. En 1905 Albert Einstein elevó ese hecho a principio general mediante dos postulados: las leyes de la física tienen la misma forma en todos los marcos inerciales, y la rapidez de la luz en el vacío $c$ es idéntica para todo observador inercial, sin importar el movimiento de la fuente.',
          'Mantener invariante $c$ obliga a reemplazar las transformaciones de Galileo por las transformaciones de Lorentz, donde espacio y tiempo se mezclan mediante el factor $\\gamma = 1/\\sqrt{1 - v^2/c^2}$. Dos consecuencias directas y comprobadas experimentalmente en muones atmosféricos y en los relojes atómicos del sistema GPS son la dilatación temporal ($\\Delta t = \\gamma\\,\\Delta t_0$) y la contracción de longitudes paralelas al movimiento ($L = L_0 / \\gamma$) (Taylor y Wheeler, 1992).',
        ],
        equations: [
          {
            label: 'Factor de Lorentz, dilatación y contracción',
            latex: '\\gamma = \\frac{1}{\\sqrt{1 - v^2/c^2}},\\qquad \\Delta t = \\gamma\\,\\Delta t_0,\\qquad L = \\frac{L_0}{\\gamma}',
            note: 'El tiempo propio $\\Delta t_0$ se mide en el marco donde ambos sucesos ocurren en el mismo lugar espacial.',
          },
        ],
      },
      {
        id: 'sec-17-2',
        number: '17.2',
        title: 'Momento y energía relativistas',
        paragraphs: [
          'Para que la conservación del momento lineal siga siendo válida en todos los marcos inerciales bajo transformaciones de Lorentz, el momento de una partícula de masa en reposo $m$ debe definirse como $\\vec{p} = \\gamma m \\vec{v}$. Integrando $\\vec{F}\\cdot d\\vec{r} = (d\\vec{p}/dt)\\cdot\\vec{v}\\,dt$ desde el reposo se obtiene la energía cinética relativista $K = (\\gamma - 1) m c^2$, que se reduce a $\\frac{1}{2}m v^2$ cuando $v \\ll c$.',
          'La energía total $E = \\gamma m c^2 = K + m c^2$ incluye la energía en reposo $m c^2$. Eliminando $\\gamma$ entre $E$ y $p$ se obtiene el invariante energía-momento $E^2 = (p c)^2 + (m c^2)^2$, válido también para partículas sin masa en reposo como los fotones ($m = 0 \\implies E = p c$).',
        ],
        equations: [
          {
            label: 'Relación energía-momento',
            latex: 'E = \\gamma m c^2,\\qquad K = (\\gamma - 1) m c^2,\\qquad E^2 = (p c)^2 + (m c^2)^2',
            note: 'En física de partículas la masa se expresa a menudo en $\\text{MeV}/c^2$; para el electrón, $m_e c^2 \\approx 0.511\\ \\text{MeV}$.',
          },
        ],
      },
      {
        id: 'sec-17-3',
        number: '17.3',
        title: 'Cuantización de la luz y efecto fotoeléctrico',
        paragraphs: [
          'A finales del siglo XIX la electrodinámica clásica predecía energía infinita a altas frecuencias en el espectro de cuerpo negro (catástrofe ultravioleta). En 1900 Max Planck ajustó los datos experimentales postulando que los osciladores de la cavidad intercambian energía en paquetes discretos $E = h f$, con $h = 6.62607015 \\times 10^{-34}\\ \\text{J}\\cdot\\text{s}$.',
          'En 1905 Einstein extendió esta cuantización al propio campo electromagnético para explicar el efecto fotoeléctrico: al iluminar una placa metálica, solo se arrancan electrones si la frecuencia de la luz supera un umbral $f_0 = \\phi_0 / h$, sin importar cuán intensa sea una luz de menor frecuencia. Cada fotón cede toda su energía $h f$ a un electrón, que escapa con energía cinética máxima $K_{\\max} = h f - \\phi_0 = e V_0$, donde $V_0$ es el potencial eléctrico de frenado (Krane, 2012).',
        ],
        equations: [
          {
            label: 'Ecuación fotoeléctrica de Einstein',
            latex: 'K_{\\max} = e V_0 = h f - \\phi_0 = \\frac{h c}{\\lambda} - \\phi_0',
            note: 'El producto práctico es $h c \\approx 1239.84\\ \\text{eV}\\cdot\\text{nm}$.',
          },
        ],
        table: {
          caption: 'Tabla 17.1 · Funciones de trabajo $\\phi_0$ y longitudes de onda umbral $\\lambda_0$',
          headers: ['Metal', 'Función de trabajo $\\phi_0$ (eV)', 'Umbral $\\lambda_0$ (nm)', 'Región espectral'],
          latexColumns: [1, 2],
          rows: [
            ['Cesio (Cs)', '2.14', '579', 'Visible (amarillo)'],
            ['Sodio (Na)', '2.28', '544', 'Visible (verde)'],
            ['Aluminio (Al)', '4.08', '304', 'Ultravioleta'],
            ['Cobre (Cu)', '4.70', '264', 'Ultravioleta'],
            ['Platino (Pt)', '6.35', '195', 'Ultravioleta lejano'],
          ],
        },
        widget: 'ch17-relativity-photo',
        historicalNote: {
          year: '1916',
          title: 'La verificación de precisión de Robert Millikan',
          body: 'Escéptico inicialmente respecto a la hipótesis de los cuantos de luz, Robert Millikan construyó un aparato de ultraalto vacío capaz de raspar superficies limpias de sodio, potasio y litio sin oxidación. Sus mediciones del potencial de frenado frente a la frecuencia formaron una recta exacta de pendiente $h/e$, confirmando cuantitativamente la ecuación de Einstein y midiendo $h$ con $0.5\\%$ de precisión.',
          citation: 'Millikan, R. A. (1916). A Direct Photoelectric Determination of Planck’s h. Phys. Rev., 7(3), 355–388.',
        },
      },
      {
        id: 'sec-17-4',
        number: '17.4',
        title: 'Ondas de materia de De Broglie e incertidumbre de Heisenberg',
        paragraphs: [
          'En 1924 Louis de Broglie propuso que la dualidad onda-partícula se extiende también a la materia: toda partícula de momento $p$ lleva asociada una longitud de onda $\\lambda = h / p$. Tres años después, Clinton Davisson y Lester Germer observaron picos de difracción al reflejar un haz de electrones contra un cristal de níquel, confirmando la predicción cuantitativamente.',
          'Al localizar una partícula cuántica en una región de anchura $\\Delta x$ mediante un paquete de ondas, el análisis de Fourier exige combinar un espectro de números de onda $\\Delta k \\gtrsim 1/(2\\Delta x)$. Traducido a momento mediante $p = \\hbar k$ ($\\hbar = h/(2\\pi)$), resulta la relación de indeterminación de Heisenberg: $\\Delta x\\,\\Delta p_x \\ge \\hbar / 2$. Esta cota no proviene de imperfecciones instrumentales sino de la estructura ondulatoria del estado cuántico (Krane, 2012).',
        ],
        equations: [
          {
            label: 'De Broglie y relación de Heisenberg',
            latex: '\\lambda = \\frac{h}{p},\\qquad \\Delta x\\,\\Delta p_x \\ge \\frac{\\hbar}{2}',
            note: 'Para un objeto macroscópico de $1\\ \\text{kg}$ a $1\\ \\text{m/s}$, $\\lambda \\approx 6.6\\times 10^{-34}\\ \\text{m}$, completamente inobservable.',
          },
        ],
        example: {
          id: 'ex-17-1',
          number: 'Ejemplo 17.1',
          title: 'Alcance atmosférico de muones cósmicos',
          statement:
            'Un muon producido en la atmósfera superior tiene vida media propia $\\tau_0 = 2.20\\ \\mu\\text{s}$ y viaja hacia el suelo a $v = 0.990\\,c$. Calcula la distancia que recorre en una vida media según la física clásica y según la relatividad especial.',
          steps: [
            {
              title: 'Evaluar la predicción newtoniana sin dilatación',
              explanation: 'A $0.990\\,c$, en $2.20\\ \\mu\\text{s}$ el muon apenas cubriría unos cientos de metros.',
              latex: 'd_{\\text{clás}} = v\\,\\tau_0 = (0.990)(2.998\\times 10^8)(2.20\\times 10^{-6}) \\approx 653\\ \\text{m}',
            },
            {
              title: 'Calcular el factor de Lorentz y la distancia relativista',
              explanation: 'Desde la Tierra, el reloj interno del muon corre $\\gamma$ veces más lento.',
              latex: '\\gamma = \\frac{1}{\\sqrt{1 - 0.990^2}} \\approx 7.089,\\qquad d_{\\text{rel}} = \\gamma\\,d_{\\text{clás}} \\approx 4.63\\ \\text{km}',
            },
          ],
          finalAnswerLatex: 'd_{\\text{clás}} = 0.65\\ \\text{km},\\quad d_{\\text{rel}} \\approx 4.63\\ \\text{km}',
        },
        conceptCheck: {
          id: 'cc-17-4',
          question:
            'En un experimento fotoeléctrico con luz azul por encima de la frecuencia umbral, se duplica la intensidad del haz manteniendo fija la longitud de onda. ¿Qué ocurre con los electrones emitidos?',
          options: [
            'Se duplica la energía cinética máxima $K_{\\max}$ de cada electrón.',
            'Se duplica el número de electrones emitidos por segundo (fotocorriente), pero $K_{\\max}$ no cambia.',
            'Aumentan tanto $K_{\\max}$ como la función de trabajo $\\phi_0$.',
            'No se produce ningún cambio en la fotocorriente.',
          ],
          correctIndex: 1,
          explanations: [
            '$K_{\\max} = h f - \\phi_0$ depende únicamente de la frecuencia del fotón y del metal, no de la intensidad.',
            'Correcto. Duplicar la intensidad a $\\lambda$ constante duplica el flujo de fotones incidentes, duplicando la corriente sin cambiar la energía por fotón.',
            'La función de trabajo es una propiedad fija del metal.',
            'Más fotones por segundo producen proporcionalmente más fotoelectrones.',
          ],
        },
      },
    ],
    commonErrors: [
      {
        wrong: 'Intercambiar tiempo propio $\\Delta t_0$ y tiempo dilatado $\\Delta t$ al resolver problemas relativistas.',
        why: 'Poner $\\gamma$ dividiendo en lugar de multiplicando invierte el efecto físico.',
        fix: 'Identifica primero en qué marco los dos eventos ocurren en la misma coordenada espacial: ese intervalo es siempre el más corto ($\\Delta t_0$).',
      },
      {
        wrong: 'Usar $K = \\frac{1}{2}m v^2$ cuando $v > 0.2\\,c$ o escribir $E = m c^2$ olvidando la energía cinética.',
        why: 'A $v = 0.8\\,c$, la fórmula newtoniana arroja $0.32\\,m c^2$ mientras la relativista da $0.67\\,m c^2$ (más del doble).',
        fix: 'Emplea siempre $K = (\\gamma - 1) m c^2$ cuando $v / c > 0.1$.',
      },
      {
        wrong: 'Mezclar joules y electronvolts dentro de $K_{\\max} = h f - \\phi_0$.',
        why: 'Si $h f$ está en joules y $\\phi_0$ en eV, la resta carece de sentido numérico ($1\\ \\text{eV} = 1.602 \\times 10^{-19}\\ \\text{J}$).',
        fix: 'Trabaja todo en eV usando $h c = 1239.84\\ \\text{eV}\\cdot\\text{nm}$, o todo en joules del SI.',
      },
      {
        wrong: 'Interpretar $\\Delta x\\,\\Delta p \\ge \\hbar/2$ como una limitación técnica de las reglas o sensores actuales.',
        why: 'Incluso con sensores perfectos, un estado cuántico no puede tener simultáneamente posición y momento definidos con precisión arbitraria.',
        fix: 'Trata la incertidumbre de Heisenberg como una propiedad intrínseca de las distribuciones de probabilidad cuánticas.',
      },
    ],
    references: [
      { id: 'ref-17-1', citation: 'Taylor, E. F., & Wheeler, J. A. (1992). Spacetime Physics (2.ª ed.). W. H. Freeman.' },
      { id: 'ref-17-2', citation: 'Krane, K. S. (2012). Modern Physics (3.ª ed.). Wiley.' },
      { id: 'ref-17-3', citation: 'Einstein, A. (1905). Zur Elektrodynamik bewegter Körper. Annalen der Physik, 17, 891–921.' },
      { id: 'ref-17-4', citation: 'Millikan, R. A. (1916). A Direct Photoelectric Determination of Planck’s h. Phys. Rev., 7(3), 355–388.' },
      { id: 'ref-17-5', citation: 'Tipler, P. A., & Llewellyn, R. A. (2012). Modern Physics (6.ª ed.). W. H. Freeman.' },
      { id: 'ref-17-6', citation: 'Griffiths, D. J., & Schroeter, D. F. (2018). Introduction to Quantum Mechanics (3.ª ed.). Cambridge University Press.' },
    ],
  },

  /* ==========================================================================
   * CAPÍTULO 18: METROLOGÍA, HOMOGRAFÍA E INCERTIDUMBRES
   * ========================================================================== */
  'experimental-analysis': {
    chapterId: 'experimental-analysis',
    readingMinutes: 17,
    lead: 'Una cámara digital convierte trayectorias físicas en series de píxeles distorsionadas por perspectiva y ruido de discretización. La metrología experimental, las homografías proyectivas y el análisis de residuales permiten extraer constantes físicas con intervalos de confianza auditables.',
    sections: [
      {
        id: 'sec-18-1',
        number: '18.1',
        title: 'Calibración métrica y captura fotogramétrica',
        paragraphs: [
          'Cuando se graba un movimiento en el laboratorio con una cámara a frecuencia de cuadros $f_{\\text{fps}}$ (por ejemplo $60\\ \\text{fps}$, $\\Delta t = 16.67\\ \\text{ms}$), las coordenadas iniciales están en píxeles $(u, v)$. Si el eje óptico de la cámara es estrictamente perpendicular al plano de movimiento y la lente presenta baja distorsión radial, basta un factor de escala $s = L_{\\text{ref}} / \\Delta p_{\\text{ref}}$ en metros por píxel calibrado con una regla situada en el mismo plano focal.',
          'Colocar la regla de referencia más cerca o más lejos de la cámara que el plano del proyectil introduce un error sistemático de paralaje que sesga todas las distancias y velocidades en el mismo porcentaje. En el Laboratorio de ArtPhysics conviene siempre marcar la referencia exactamente sobre el plano de la trayectoria.',
        ],
        figure: {
          number: 'Figura 18.1',
          src: '/src/assets/images/ch1_vernier_uncertainty_1797512404220.jpg',
          alt: 'Calibrador vernier de acero inoxidable midiendo un cilindro metálico de precisión',
          caption:
            'Metrología de laboratorio: toda magnitud medida con un instrumento de resolución finita o un sensor de píxeles debe reportarse junto con su incertidumbre estándar combinada.',
        },
      },
      {
        id: 'sec-18-2',
        number: '18.2',
        title: 'Homografía planar $\\mathbf{H}$ y corrección de perspectiva',
        paragraphs: [
          'En grabaciones reales suele ser imposible ubicar la cámara perfectamente frontal al plano de movimiento: un cuadrado dibujado en la pared se proyecta en la imagen como un cuadrilátero irregular y la escala deja de ser uniforme en toda la escena.',
          'La geometría proyectiva demuestra que cualquier proyección central entre un plano físico $(X, Y)$ y el plano del sensor $(u, v)$ se describe de manera exacta mediante una matriz invertible $3\\times 3$ llamada homografía planar $\\mathbf{H}$ en coordenadas homogéneas: $\\tilde{\\mathbf{x}}\' = \\mathbf{H}\\,\\tilde{\\mathbf{x}}$. Como $\\mathbf{H}$ se define salvo un factor de escala global, posee $8$ grados de libertad y queda unívocamente determinada identificando $4$ puntos coplanares de coordenadas reales conocidas (sin tres colineales) mediante el algoritmo de Transformación Lineal Directa (DLT) (Hartley y Zisserman, 2004).',
        ],
        equations: [
          {
            label: 'Transformación proyectiva planar',
            latex: '\\begin{pmatrix} w X \\\\ w Y \\\\ w \\end{pmatrix} = \\mathbf{H} \\begin{pmatrix} u \\\\ v \\\\ 1 \\end{pmatrix},\\qquad X = \\frac{h_{11}u + h_{12}v + h_{13}}{h_{31}u + h_{32}v + h_{33}}',
            note: 'El denominador proyectivo corrige el acortamiento por perspectiva a medida que los objetos se alejan de la cámara.',
          },
        ],
      },
      {
        id: 'sec-18-3',
        number: '18.3',
        title: 'Incertidumbre estándar (GUM) y propagación de errores',
        paragraphs: [
          'La *Guía para la Expresión de la Incertidumbre de Medida* (JCGM/GUM, 2008) clasifica las fuentes de incertidumbre según cómo se evalúan: Tipo A, obtenida mediante análisis estadístico de mediciones repetidas ($u_A = s / \\sqrt{N}$); y Tipo B, estimada a partir de la resolución del instrumento (para una escala digital de paso $\\Delta$, distribución uniforme con $u_B = \\Delta / \\sqrt{12}$) o especificaciones del fabricante.',
          'Cuando una magnitud indirecta $f(x_1, x_2, \\dots, x_k)$ se calcula a partir de variables independientes con incertidumbres estándar $u(x_i)$, la incertidumbre combinada se propaga en cuadratura mediante las derivadas parciales de primer orden. Por ejemplo, al estimar la velocidad entre dos cuadros $v = \\Delta r / \\Delta t$, los errores relativos de posición y de tiempo se combinan geométricamente (Taylor, 1997).',
        ],
        equations: [
          {
            label: 'Ley de propagación de incertidumbres (variables independientes)',
            latex: 'u_c(f) = \\sqrt{\\sum_{i=1}^{k} \\left(\\frac{\\partial f}{\\partial x_i}\\right)^2 u^2(x_i)}',
            note: 'Para cocientes o productos $f = x^a y^b$, las incertidumbres relativas satisfacen $(u_f/f)^2 = (a\\,u_x/x)^2 + (b\\,u_y/y)^2$.',
          },
        ],
        table: {
          caption: 'Tabla 18.1 · Reglas prácticas de propagación de incertidumbre (JCGM 100:2008)',
          headers: ['Relación funcional', 'Incertidumbre combinada', 'Aplicación en laboratorio'],
          latexColumns: [0, 1],
          rows: [
            ['f = x \\pm y', 'u_f = \\sqrt{u_x^2 + u_y^2}', 'Desplazamientos $\\Delta x = x_2 - x_1$'],
            ['f = c\\,x', 'u_f = |c|\\,u_x', 'Conversión píxel a metro ($s\\,\\Delta p$)'],
            ['f = x / y', '\\dfrac{u_f}{|f|} = \\sqrt{\\left(\\dfrac{u_x}{x}\\right)^2 + \\left(\\dfrac{u_y}{y}\\right)^2}', 'Rapidez media $v = \\Delta r / \\Delta t$'],
            ['f = x^n', '\\dfrac{u_f}{|f|} = |n|\\,\\dfrac{u_x}{|x|}', 'Cálculo de $g = 4\\pi^2 L / T^2$'],
          ],
        },
      },
      {
        id: 'sec-18-4',
        number: '18.4',
        title: 'Mínimos cuadrados y diagnóstico de residuales',
        paragraphs: [
          'Al ajustar un modelo teórico $\\hat{y}(t)$ a $N$ puntos experimentales $(t_i, y_i)$, el método de mínimos cuadrados ordinarios (OLS) minimiza la suma de los cuadrados de los residuales $S = \\sum_{i=1}^N (y_i - \\hat{y}_i)^2$ (o ponderados por $1/\\sigma_i^2$ cuando las incertidumbres varían punto a punto, definiendo $\\chi^2$).',
          'Un error habitual consiste en validar un ajuste fijándose únicamente en que el coeficiente de determinación $R^2$ sea cercano a $1$. Incluso cuando existe un efecto físico omitido —como una aceleración cuadrática en un ajuste lineal o arrastre aerodinámico en una parábola ideal—, $R^2$ puede superar $0.98$. Inspeccionar la gráfica de residuales $r_i = y_i - \\hat{y}_i$ revela de inmediato el problema: si el modelo es adecuado, los residuales oscilan aleatoriamente alrededor de cero; si forman un arco o una onda estructurada, existe un sesgo sistemático que exige mejorar el modelo (Bevington y Robinson, 2003).',
        ],
        equations: [
          {
            label: 'Gravedad desde ajuste parabólico y chi-cuadrado reducido',
            latex: 'y(t) = c_0 + c_1 t + c_2 t^2 \\implies g_{\\text{exp}} = -2 c_2 \\pm 2\\sigma_{c_2},\\qquad \\chi_\\nu^2 = \\frac{1}{N - p}\\sum_{i=1}^N \\left(\\frac{y_i - \\hat{y}_i}{\\sigma_i}\\right)^2',
            note: 'Un modelo correcto con incertidumbres bien estimadas produce $\\chi_\\nu^2 \\approx 1$.',
          },
        ],
        widget: 'ch18-residuals-fit',
        historicalNote: {
          year: '1801',
          title: 'Gauss y la recuperación del asteroide Ceres',
          body: 'Tras ser observado apenas 41 días en enero de 1801, el recién descubierto planeta enano Ceres se perdió detrás del Sol. Carl Friedrich Gauss, entonces de 24 años, aplicó su método de mínimos cuadrados a las escasas mediciones posicionales con error y predijo exactamente dónde reaparecería meses después, consolidando el método como estándar de análisis de datos científicos.',
          citation: 'Gauss, C. F. (1809). Theoria Motus Corporum Coelestium. Hamburgo: Perthes et Besser.',
        },
        example: {
          id: 'ex-18-1',
          number: 'Ejemplo 18.1',
          title: 'Estimación de $g$ y compatibilidad con el valor de referencia',
          statement:
            'Un ajuste cuadrático a la caída libre de una esfera registrada en video arroja $c_2 = (-4.86 \\pm 0.04)\\ \\text{m/s}^2$. Calcula $g_{\\text{exp}}$ con su incertidumbre y evalúa su discrepancia $z$ respecto a $g_{\\text{ref}} = 9.81\\ \\text{m/s}^2$.',
          steps: [
            {
              title: 'Propagar el factor $-2$ de $g = -2 c_2$',
              explanation: 'Tanto el valor central como la incertidumbre se multiplican por $2$.',
              latex: 'g_{\\text{exp}} = -2(-4.86) = 9.72\\ \\text{m/s}^2,\\qquad u(g_{\\text{exp}}) = 2(0.04) = 0.08\\ \\text{m/s}^2',
            },
            {
              title: 'Calcular el puntaje de discrepancia $z$',
              explanation: 'Se divide la diferencia respecto al valor de referencia entre la incertidumbre estándar.',
              latex: 'z = \\frac{|9.72 - 9.81|}{0.08} = \\frac{0.09}{0.08} \\approx 1.13',
            },
          ],
          finalAnswerLatex: 'g_{\\text{exp}} = (9.72 \\pm 0.08)\\ \\text{m/s}^2\\quad (z = 1.13 < 2,\\ \\text{compatible})',
        },
        conceptCheck: {
          id: 'cc-18-4',
          question:
            'Ajustas una recta a los datos de posición frente a tiempo de un carrito y obtienes $R^2 = 0.992$, pero la gráfica de residuales muestra valores positivos en los extremos y negativos en el centro (forma de U). ¿Qué debes concluir?',
          options: [
            'El ajuste lineal es excelente porque $R^2$ supera $0.99$.',
            'El carrito tiene una aceleración pequeña no nula: un modelo lineal introduce error sistemático y conviene probar un ajuste cuadrático.',
            'Debes descartar los puntos de los extremos para subir $R^2$.',
            'El cronómetro tenía ruido aleatorio excesivo.',
          ],
          correctIndex: 1,
          explanations: [
            'Un $R^2$ alto no garantiza que la forma funcional sea la correcta cuando la tendencia lineal domina el rango.',
            'Correcto. Un patrón en forma de U en los residuales es la firma característica de una curvatura cuadrática omitida.',
            'Eliminar datos sin justificación instrumental introduce sesgo grave en el experimento.',
            'El ruido aleatorio produce puntos dispersos sin patrón, nunca un arco coherente.',
          ],
        },
      },
    ],
    commonErrors: [
      {
        wrong: 'Reportar una medición con ocho decimales copiados de la calculadora, como $g = 9.7248193 \\pm 0.0831\\ \\text{m/s}^2$.',
        why: 'Los dígitos más allá de la posición de la incertidumbre carecen de respaldo experimental.',
        fix: 'Redondea la incertidumbre a 1 o 2 cifras significativas y corta el valor central en exactamente el mismo decimal: $(9.72 \\pm 0.08)\\ \\text{m/s}^2$.',
      },
      {
        wrong: 'Confiar únicamente en $R^2 > 0.99$ sin inspeccionar los residuales.',
        why: 'Una parábola suave sobre un intervalo corto produce $R^2$ altísimo con una recta, ocultando una aceleración real.',
        fix: 'Grafica siempre $r_i = y_i - \\hat{y}_i$ y verifica que no exhiba curvatura ni periodicidad.',
      },
      {
        wrong: 'Calibrar un video con un objeto situado en el fondo de la habitación en lugar del plano del proyectil.',
        why: 'La perspectiva proyectiva encoge los objetos más lejanos, sobrestimando sistemáticamente la escala en el plano de interés.',
        fix: 'Sitúa la referencia métrica (o los 4 puntos de la homografía $\\mathbf{H}$) exactamente en el plano del movimiento.',
      },
      {
        wrong: 'Sumar linealmente incertidumbres independientes ($u_f = u_x + u_y$) en vez de sumarlas en cuadratura.',
        why: 'La suma lineal asume el peor caso simultáneo de que todos los errores aleatorios apuntan en el mismo sentido, sobrestimando la incertidumbre real.',
        fix: 'Combina incertidumbres aleatorias independientes en cuadratura: $\\sqrt{u_x^2 + u_y^2}$.',
      },
    ],
    references: [
      { id: 'ref-18-1', citation: 'JCGM 100:2008 (GUM). Evaluation of measurement data — Guide to the expression of uncertainty in measurement. BIPM.' },
      { id: 'ref-18-2', citation: 'Taylor, J. R. (1997). An Introduction to Error Analysis (2.ª ed.). University Science Books.' },
      { id: 'ref-18-3', citation: 'Bevington, P. R., & Robinson, D. K. (2003). Data Reduction and Error Analysis for the Physical Sciences (3.ª ed.). McGraw-Hill.' },
      { id: 'ref-18-4', citation: 'Hartley, R., & Zisserman, A. (2004). Multiple View Geometry in Computer Vision (2.ª ed.). Cambridge University Press.' },
      { id: 'ref-18-5', citation: 'Gauss, C. F. (1809). Theoria Motus Corporum Coelestium in Sectionibus Conicis Solem Ambientium. Hamburgo.' },
      { id: 'ref-18-6', citation: 'Hughes, I. G., & Hase, T. P. A. (2010). Measurements and their Uncertainties. Oxford University Press.' },
    ],
  },
};
