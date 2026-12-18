import type { RichChapterContent } from '../chapterContent';

export const PART5_CHAPTERS: Record<string, RichChapterContent> = {
  /* ==========================================================================
   * CAPÍTULO 15: ÓPTICA GEOMÉTRICA Y LENTES
   * ========================================================================== */
  'optics-geometric': {
    chapterId: 'optics-geometric',
    readingMinutes: 16,
    lead: 'Cuando la longitud de onda de la luz es mucho menor que el tamaño de espejos, prismas y lentes ($\\lambda \\ll D$), las ondas electromagnéticas se propagan a lo largo de rayos cuya trayectoria minimiza el tiempo óptico y permite diseñar sistemas de formación de imágenes.',
    sections: [
      {
        id: 'sec-15-1',
        number: '15.1',
        title: 'Principio de Fermat e índice de refracción',
        paragraphs: [
          'En un medio dieléctrico transparente, la luz se propaga con rapidez de fase $v = c / n$, donde el índice de refracción $n \\ge 1$ depende del material y débilmente de la longitud de onda (dispersión cromática). En vidrio crown, $n \\approx 1.51$ para luz roja y $n \\approx 1.53$ para luz violeta, lo que separa los colores al atravesar un prisma.',
          'El principio variacional de Pierre de Fermat (1662) establece que el rayo luminoso que conecta dos puntos $A$ y $B$ sigue una trayectoria de camino óptico estacionario $\\delta \\int_A^B n(\\vec{r})\\,ds = 0$. En medios homogéneos esto implica propagación rectilínea; ante una superficie reflectante produce la ley de reflexión $\\theta_i = \\theta_r$, y al cruzar una interfaz entre dos medios deriva directamente la ley de refracción (Hecht, 2017).',
        ],
        equations: [
          {
            label: 'Camino óptico e índice de refracción',
            latex: '\\text{OPL} = \\int_A^B n(\\vec{r})\\,ds,\\qquad n = \\frac{c}{v} = \\frac{\\lambda_0}{\\lambda}',
            note: 'Al cambiar de medio la frecuencia $f$ permanece invariante, mientras la longitud de onda se acorta a $\\lambda = \\lambda_0 / n$.',
          },
        ],
      },
      {
        id: 'sec-15-2',
        number: '15.2',
        title: 'Ley de Snell, reflexión interna total y ángulo de Brewster',
        paragraphs: [
          'Al cruzar una frontera plana entre medios de índices $n_1$ y $n_2$, los ángulos medidos respecto a la recta normal satisfacen la Ley de Snell: $n_1\\sin\\theta_1 = n_2\\sin\\theta_2$. Si el rayo pasa a un medio más denso ópticamente ($n_2 > n_1$), se acerca a la normal; si pasa a uno menos denso ($n_2 < n_1$), se aleja de ella.',
          'En el segundo caso ($n_1 > n_2$), existe un ángulo crítico $\\theta_c = \\arcsin(n_2/n_1)$ para el cual el rayo refractado emerge rasante ($\\theta_2 = 90^\\circ$). Para todo ángulo de incidencia $\\theta_1 > \\theta_c$ no hay onda transmitida propagante y el $100\\%$ de la energía se refleja hacia el primer medio: este fenómeno de reflexión interna total guía señales luminosas a lo largo de kilómetros de fibra óptica con pérdidas mínimas.',
          'Por otra parte, cuando el ángulo entre el rayo reflejado y el refractado alcanza $90^\\circ$ (ángulo de Brewster $\\theta_B = \\arctan(n_2/n_1)$), la luz reflejada queda polarizada linealmente en dirección paralela a la superficie.',
        ],
        equations: [
          {
            label: 'Ley de Snell y ángulos crítico y de Brewster',
            latex: 'n_1\\sin\\theta_1 = n_2\\sin\\theta_2,\\qquad \\sin\\theta_c = \\frac{n_2}{n_1},\\qquad \\tan\\theta_B = \\frac{n_2}{n_1}',
            note: 'La condición de reflexión interna total exige estrictamente $n_1 > n_2$.',
          },
        ],
        figure: {
          number: 'Figura 15.1',
          src: '/src/assets/images/ch15_optics_prism_bench_1797515882036.jpg',
          alt: 'Banco óptico de laboratorio con lente biconvexa, prisma triangular de vidrio y haz láser colimado',
          caption:
            'Banco óptico con lente convergente y prisma triangular: la refracción en cada cara obedece la Ley de Snell y la diferencia de índice $n(\\lambda)$ separa las componentes espectrales.',
        },
        widget: 'ch15-snell-lens',
        historicalNote: {
          year: '1621',
          title: 'De Ibn Sahl a Snellius y Descartes',
          body: 'Aunque la ley de refracción lleva en Occidente el nombre de Willebrord Snellius (1621) y fue publicada en forma trigonométrica por René Descartes en *La Dioptrique* (1637), investigaciones históricas revelaron que el matemático árabe Ibn Sahl ya había formulado la relación geométrica exacta en Bagdad en el año 984 para diseñar lentes anaclásticas.',
          citation: 'Rashed, R. (1990). A Pioneer in Anaclastics: Ibn Sahl on Burning Mirrors and Lenses. Isis, 81(3), 464–491.',
        },
      },
      {
        id: 'sec-15-3',
        number: '15.3',
        title: 'Aproximación paraxial y ecuación de lentes delgadas',
        paragraphs: [
          'En una lente esférica cuyo espesor central es despreciable frente a sus radios de curvatura $R_1$ y $R_2$, los rayos cercanos al eje óptico ($\\sin\\theta \\approx \\theta$, aproximación paraxial) convergen o parecen divergir desde un único punto focal determinado por la ecuación del fabricante de lentes.',
          'La relación entre la distancia del objeto $s$, la distancia de la imagen $s\'$ y la distancia focal $f$ adopta la forma simétrica $1/s + 1/s\' = 1/f$, con aumento lateral $m = -s\'/s$. El signo de $s\'$ indica si la imagen es real (formada por rayos que convergen físicamente del lado de salida, $s\' > 0$) o virtual ($s\' < 0$, del mismo lado que el objeto); el signo de $m$ indica si la imagen es derecha ($m > 0$) o invertida ($m < 0$) (Hecht, 2017).',
        ],
        equations: [
          {
            label: 'Ecuación de lentes delgadas y del fabricante',
            latex: '\\frac{1}{s} + \\frac{1}{s\'} = \\frac{1}{f} = (n - 1)\\left(\\frac{1}{R_1} - \\frac{1}{R_2}\\right),\\qquad m = -\\frac{s\'}{s}',
            note: 'La potencia óptica se mide en dioptrías: $P = 1/f$ con $f$ en metros.',
          },
        ],
        table: {
          caption: 'Tabla 15.1 · Convención de signos para lentes delgadas en aire',
          headers: ['Magnitud', 'Positiva ($+$)', 'Negativa ($-$)', 'Observación'],
          rows: [
            ['Distancia focal $f$', 'Lente convergente', 'Lente divergente', 'Una lente divergente forma siempre imagen virtual para objeto real'],
            ['Distancia objeto $s$', 'Objeto real (lado incidente)', 'Objeto virtual', 'En lentes compuestas la imagen 1 puede ser objeto virtual de la lente 2'],
            ['Distancia imagen $s\'$', 'Imagen real (lado saliente)', 'Imagen virtual (lado incidente)', 'Solo una imagen real puede proyectarse en una pantalla'],
            ['Aumento lateral $m$', 'Imagen derecha', 'Imagen invertida', '$|m| > 1$ ampliada; $|m| < 1$ reducida'],
          ],
        },
      },
      {
        id: 'sec-15-4',
        number: '15.4',
        title: 'Instrumentos ópticos y aberraciones',
        paragraphs: [
          'Microscopios compuestos, telescopios refractores y cámaras combinan dos o más lentes aplicando secuencialmente la ecuación de lentes delgadas: la imagen formada por la primera lente sirve de objeto para la siguiente. En un telescopio astronómico enfocado al infinito, el aumento angular es $M = -f_{\\text{obj}} / f_{\\text{oc}}$.',
          'Fuera de la aproximación paraxial aparecen aberraciones geométricas (aberración esférica, coma, astigmatismo) y aberración cromática debida a que $n$ varía con $\\lambda$. Los objetivos fotográficos y astronómicos corrigen estos defectos combinando dobletes acromáticos de vidrio crown y flint con distintos poderes dispersivos (Pedrotti, Pedrotti y Pedrotti, 2017).',
        ],
        example: {
          id: 'ex-15-1',
          number: 'Ejemplo 15.1',
          title: 'Lupa simple con lente convergente',
          statement:
            'Se observa una muestra biológica colocada a $s = 8.0\\ \\text{cm}$ frente a una lente convergente de distancia focal $f = 12.0\\ \\text{cm}$. Determina la posición $s\'$, el aumento lateral $m$ y la naturaleza de la imagen.',
          steps: [
            {
              title: 'Despejar $s\'$ en la ecuación de lentes delgadas',
              explanation: 'Se sustituyen $s = +8.0\\ \\text{cm}$ y $f = +12.0\\ \\text{cm}$.',
              latex: '\\frac{1}{s\'} = \\frac{1}{12.0} - \\frac{1}{8.0} = \\frac{2 - 3}{24.0} = -\\frac{1}{24.0}\\ \\text{cm}^{-1} \\implies s\' = -24.0\\ \\text{cm}',
            },
            {
              title: 'Calcular el aumento lateral e interpretar signos',
              explanation: 'Como $s\' < 0$, la imagen es virtual del lado del objeto.',
              latex: 'm = -\\frac{s\'}{s} = -\\frac{-24.0}{8.0} = +3.0',
            },
          ],
          finalAnswerLatex: 's\' = -24.0\\ \\text{cm},\\quad m = +3.0\\ \\text{(virtual, derecha, ampliada)}',
        },
        conceptCheck: {
          id: 'cc-15-4',
          question:
            'Una lente convergente forma una imagen nítida de un objeto lejano sobre una pantalla. Si cubres la mitad superior de la lente con cartulina opaca, ¿qué le sucede a la imagen en la pantalla?',
          options: [
            'Desaparece la mitad superior de la imagen.',
            'Desaparece la mitad inferior de la imagen.',
            'La imagen permanece completa, pero su brillo se reduce a la mitad.',
            'La distancia focal se duplica.',
          ],
          correctIndex: 2,
          explanations: [
            'Cada punto del objeto envía rayos a través de toda la abertura de la lente, no solo de una mitad.',
            'Aunque la imagen esté invertida, la mitad inferior de la lente sigue enfocando rayos provenientes tanto de la parte superior como de la inferior del objeto.',
            'Correcto. Toda porción de la lente forma la imagen completa; tapar la mitad solo bloquea el $50\\%$ del flujo luminoso.',
            'La curvatura y el índice de refracción de la lente no cambian al obstruir parte de su apertura.',
          ],
        },
      },
    ],
    commonErrors: [
      {
        wrong: 'Medir los ángulos $\\theta_1$ y $\\theta_2$ de la Ley de Snell respecto a la superficie en lugar de la normal.',
        why: 'Usar el ángulo rasante reemplaza $\\sin\\theta$ por $\\cos\\theta$ e invierte el resultado de refracción.',
        fix: 'Traza siempre primero la recta normal perpendicular a la interfaz en el punto de incidencia.',
      },
      {
        wrong: 'Buscar un ángulo crítico cuando la luz pasa del aire ($n_1 = 1.0$) al vidrio ($n_2 = 1.5$).',
        why: 'En ese sentido $\\sin\\theta_2 = (n_1/n_2)\\sin\\theta_1$ es siempre menor que $1$, por lo que existe rayo refractado para todo ángulo de incidencia.',
        fix: 'Recuerda que la reflexión interna total solo ocurre al ir de mayor a menor índice ($n_1 > n_2$).',
      },
      {
        wrong: 'Olvidar invertir el resultado de $1/s + 1/s\' = 1/f$ y reportar $1/s\'$ como si fuera $s\'$.',
        why: 'Un descuido aritmético frecuente que produce unidades de $\\text{cm}^{-1}$ en lugar de $\\text{cm}$.',
        fix: 'Comprueba siempre las unidades finales y usa $s\' = (s f)/(s - f)$ como verificación rápida.',
      },
      {
        wrong: 'Usar $f > 0$ para una lente divergente.',
        why: 'Una lente bicóncava en aire diverge rayos paralelos hacia un foco virtual del lado incidente ($f < 0$).',
        fix: 'Asigna signo positivo a lentes convergentes y negativo a lentes divergentes desde el inicio del planteamiento.',
      },
    ],
    references: [
      { id: 'ref-15-1', citation: 'Hecht, E. (2017). Optics (5.ª ed.). Pearson Education.' },
      { id: 'ref-15-2', citation: 'Pedrotti, F. L., Pedrotti, L. M., & Pedrotti, L. S. (2017). Introduction to Optics (3.ª ed.). Cambridge University Press.' },
      { id: 'ref-15-3', citation: 'Halliday, D., Resnick, R., & Krane, K. S. (2002). Physics, Vol. 2 (5.ª ed.). Wiley.' },
      { id: 'ref-15-4', citation: 'Born, M., & Wolf, E. (1999). Principles of Optics (7.ª ed.). Cambridge University Press.' },
      { id: 'ref-15-5', citation: 'Serway, R. A., & Jewett, J. W. (2018). Physics for Scientists and Engineers (10.ª ed.). Cengage Learning.' },
      { id: 'ref-15-6', citation: 'Rashed, R. (1990). A Pioneer in Anaclastics: Ibn Sahl on Burning Mirrors and Lenses. Isis, 81(3), 464–491.' },
    ],
  },

  /* ==========================================================================
   * CAPÍTULO 16: ÓPTICA ONDULATORIA Y DIFRACCIÓN
   * ========================================================================== */
  'optics-diffraction': {
    chapterId: 'optics-diffraction',
    readingMinutes: 17,
    lead: 'Cuando la luz atraviesa rendijas estrechas, rejillas o películas delgadas de espesor comparable a $\\lambda$, la aproximación de rayos falla y se manifiestan la interferencia coherente y la difracción, fijando el límite físico de resolución de todo microscopio o telescopio.',
    sections: [
      {
        id: 'sec-16-1',
        number: '16.1',
        title: 'Experimento de la doble rendija de Young',
        paragraphs: [
          'En 1801 Thomas Young iluminó dos rendijas estrechas separadas una distancia $d$ con luz coherente monocromática de longitud de onda $\\lambda$ y observó sobre una pantalla lejana ($L \\gg d$) un patrón periódico de franjas brillantes y oscuras en lugar de dos líneas luminosas.',
          'La diferencia de camino óptico entre las ondas procedentes de ambas rendijas hacia un ángulo $\\theta$ es $\\Delta r = d\\sin\\theta$. Cuando $\\Delta r = m\\lambda$ ($m \\in \\mathbb{Z}$) las ondas llegan en fase (máximo brillante); cuando $\\Delta r = (m + \\frac{1}{2})\\lambda$ llegan en oposición de fase (mínimo oscuro). Sumando fasores de igual amplitud se obtiene el perfil de intensidad $I(\\theta) = I_{\\max}\\cos^2(\\pi d\\sin\\theta / \\lambda)$ (Hecht, 2017).',
        ],
        equations: [
          {
            label: 'Interferencia de doble rendija',
            latex: 'd\\sin\\theta = m\\lambda,\\qquad I(\\theta) = I_{\\max}\\cos^2\\!\\left(\\frac{\\pi d\\sin\\theta}{\\lambda}\\right)',
            note: 'Para ángulos pequeños, el espaciado entre franjas adyacentes sobre una pantalla a distancia $L$ es $\\Delta y \\approx \\lambda L / d$.',
          },
        ],
        historicalNote: {
          year: '1818',
          title: 'El punto luminoso de Poisson y Arago',
          body: 'Cuando Augustin-Jean Fresnel presentó su teoría ondulatoria de la difracción ante la Academia de Ciencias de París, Siméon Denis Poisson calculó que esa teoría predecía un punto brillante justo en el centro de la sombra geométrica de un disco circular opaco, considerándolo absurdo. François Arago ejecutó el experimento días después y observó el punto brillante exacto en el centro de la sombra.',
          citation: 'Fresnel, A. (1826). Mémoire sur la diffraction de la lumière. Mém. Acad. R. Sci., 5, 339–475.',
        },
      },
      {
        id: 'sec-16-2',
        number: '16.2',
        title: 'Interferencia en películas delgadas e interferometría',
        paragraphs: [
          'Los colores iridiscentes de una pompa de jabón o de una fina película de aceite sobre agua provienen de la interferencia entre el rayo reflejado en la cara superior y el reflejado en la cara inferior de una película de espesor $t$ e índice $n$.',
          'Para evaluar la diferencia de fase total deben sumarse dos contribuciones: el recorrido adicional dentro de la película ($2 n t$ en incidencia normal) y eventuales inversiones de fase de $\\pi$ radianes (equivalentes a $\\lambda/2$) cada vez que la luz se refleja al incidir desde un medio de menor índice hacia uno de mayor índice ($n_a < n_b$). Esta condición permite diseñar recubrimientos antirreflejo de espesor $t = \\lambda_0 / (4 n)$ para lentes de cámara y paneles solares.',
          'El interferómetro de Michelson divide un haz coherente en dos brazos ortogonales y lo recombina para detectar desplazamientos espejo-espejo de una fracción de longitud de onda; en los observatorios LIGO actuales esta técnica mide deformaciones relativas menores que $10^{-21}$.',
        ],
        equations: [
          {
            label: 'Condición antirreflejo ($n_{\\text{aire}} < n_{\\text{capa}} < n_{\\text{vidrio}}$)',
            latex: '2 n t = \\left(m + \\frac{1}{2}\\right)\\lambda_0 \\implies t_{\\min} = \\frac{\\lambda_0}{4 n}',
            note: 'Ambas reflexiones sufren inversión de fase de $\\pi$, por lo que la diferencia neta proviene solo del camino óptico $2 n t$.',
          },
        ],
      },
      {
        id: 'sec-16-3',
        number: '16.3',
        title: 'Difracción de Fraunhofer y rejillas de difracción',
        paragraphs: [
          'Por el principio de Huygens-Fresnel, cada punto de una rendija única de ancho finito $a$ actúa como fuente secundaria de ondas esféricas. Integrando la fase a través del ancho $a$ en el límite de campo lejano (Fraunhofer), la intensidad resultante sigue $I(\\theta) = I_0 (\\sin\\alpha / \\alpha)^2$ con $\\alpha = (\\pi a\\sin\\theta)/\\lambda$. Sus mínimos oscuros aparecen en $a\\sin\\theta = m\\lambda$ ($m = \\pm 1, \\pm 2, \\dots$), haciendo que el máximo central tenga el doble de anchura que los máximos secundarios.',
          'En una doble rendija real de separación $d$ y ancho $a$, el patrón observado es el producto exacto de ambos efectos: las franjas rápidas de interferencia quedan moduladas por la envolvente más ancha de difracción. Cuando $d/a$ es un entero $k$, el máximo de interferencia de orden $k$ coincide con el primer mínimo de difracción y desaparece (orden ausente).',
          'Al multiplicar el número de rendijas hasta miles por milímetro se obtiene una rejilla de difracción cuyos máximos principales $d\\sin\\theta = m\\lambda$ se vuelven extremadamente agudos, base de la espectroscopia astronómica y química (Pedrotti et al., 2017).',
        ],
        equations: [
          {
            label: 'Patrón combinado de doble rendija finita',
            latex: 'I(\\theta) = I_0 \\cos^2\\!\\left(\\frac{\\pi d\\sin\\theta}{\\lambda}\\right)\\left(\\frac{\\sin\\alpha}{\\alpha}\\right)^2,\\qquad \\alpha = \\frac{\\pi a\\sin\\theta}{\\lambda}',
            note: 'El primer mínimo de difracción fija el ancho angular de la envolvente central.',
          },
        ],
        figure: {
          number: 'Figura 16.1',
          src: '/src/assets/images/ch15_optics_prism_bench_1797515882036.jpg',
          alt: 'Haz láser verde colimado propagándose a través de componentes ópticos en riel de precisión',
          caption:
            'Haz láser monocromático de alta coherencia espacial y temporal ($\\lambda = 532\\ \\text{nm}$): la coherencia de fase a lo largo de la abertura permite observar patrones nítidos de interferencia y difracción de Fraunhofer.',
        },
        widget: 'ch16-young-diffraction',
      },
      {
        id: 'sec-16-4',
        number: '16.4',
        title: 'Abertura circular y criterio de resolución de Rayleigh',
        paragraphs: [
          'Cuando la luz de una estrella puntual atraviesa el objetivo circular de diámetro $D$ de un telescopio o la pupila del ojo, la difracción produce un disco central brillante (disco de Airy) rodeado de anillos tenues. El primer anillo oscuro se sitúa en el ángulo $\\sin\\theta \\approx 1.22\\,\\lambda/D$, donde el coeficiente $1.22$ proviene del primer cero de la función de Bessel $J_1(x)/x$.',
          'Lord Rayleigh estableció en 1879 un criterio operativo: dos fuentes puntuales incoherentes son apenas resolubles cuando el máximo central de una coincide con el primer mínimo oscuro de la otra, exigiendo una separación angular mínima $\\theta_{\\min} = 1.22\\,\\lambda / D$. Por esta razón los telescopios astronómicos y los radiotelescopios requieren diámetros grandes o arreglos interferométricos de gran línea de base.',
        ],
        equations: [
          {
            label: 'Criterio de Rayleigh',
            latex: '\\theta_{\\min} \\approx 1.22\\,\\frac{\\lambda}{D}',
            note: 'Mejorar la resolución exige reducir la longitud de onda $\\lambda$ (microscopía ultravioleta o electrónica) o aumentar el diámetro $D$.',
          },
        ],
        table: {
          caption: 'Tabla 16.1 · Límites teóricos de resolución angular por difracción ($\\lambda = 550\\ \\text{nm}$)',
          headers: ['Instrumento óptico', 'Abertura $D$', 'Límite $\\theta_{\\min}$ (rad)', 'Límite (segundos de arco)'],
          latexColumns: [2],
          rows: [
            ['Pupila humana diurna', '$2.5\\ \\text{mm}$', '2.7\\times 10^{-4}', '$55\'\'$'],
            ['Telescopio aficionado', '$20\\ \\text{cm}$', '3.4\\times 10^{-6}', '$0.69\'\'$'],
            ['Telescopio espacial Hubble', '$2.4\\ \\text{m}$', '2.8\\times 10^{-7}', '$0.058\'\'$'],
            ['Radiotelescopio ($\\lambda = 21\\ \\text{cm}$)', '$100\\ \\text{m}$', '2.6\\times 10^{-3}', '$528\'\'$'],
          ],
        },
        example: {
          id: 'ex-16-1',
          number: 'Ejemplo 16.1',
          title: 'Resolución espacial del telescopio Hubble en la Luna',
          statement:
            'El telescopio Hubble posee un espejo primario de diámetro $D = 2.4\\ \\text{m}$. En luz visible ($\\lambda = 550\\ \\text{nm}$), ¿cuál es el objeto más pequeño que podría resolver teóricamente sobre la Luna ($L = 3.84 \\times 10^8\\ \\text{m}$)?',
          steps: [
            {
              title: 'Calcular el ángulo mínimo de Rayleigh',
              explanation: 'Sustituyendo $\\lambda = 5.50 \\times 10^{-7}\\ \\text{m}$ y $D = 2.4\\ \\text{m}$.',
              latex: '\\theta_{\\min} = 1.22\\frac{5.50\\times 10^{-7}}{2.4} \\approx 2.80\\times 10^{-7}\\ \\text{rad}',
            },
            {
              title: 'Convertir la separación angular a distancia lineal en la Luna',
              explanation: 'Para ángulos muy pequeños, $s_{\\min} = L\\,\\theta_{\\min}$.',
              latex: 's_{\\min} = (3.84\\times 10^8\\ \\text{m})(2.80\\times 10^{-7}\\ \\text{rad}) \\approx 107\\ \\text{m}',
            },
          ],
          finalAnswerLatex: 's_{\\min} \\approx 107\\ \\text{m}',
        },
        conceptCheck: {
          id: 'cc-16-4',
          question:
            'Si reduces a la mitad el ancho $a$ de una rendija única iluminada con láser rojo, ¿qué le sucede al máximo central de difracción en la pantalla?',
          options: [
            'Se vuelve la mitad de ancho.',
            'Duplica aproximadamente su ancho.',
            'No cambia de ancho porque solo depende de $\\lambda$.',
            'Desaparece y se vuelve una sombra geométrica nítida.',
          ],
          correctIndex: 1,
          explanations: [
            'Una abertura más estrecha dispersa la onda en un cono más abierto, no más estrecho.',
            'Correcto. Como $\\sin\\theta_1 = \\lambda / a$, dividir $a$ entre $2$ duplica $\\sin\\theta_1$ y ensancha el patrón.',
            'El patrón depende directamente de la razón $\\lambda / a$.',
            'La sombra geométrica nítida aparece en el límite opuesto ($a \\gg \\lambda$).',
          ],
        },
      },
    ],
    commonErrors: [
      {
        wrong: 'Confundir la fórmula de máximos de doble rendija ($d\\sin\\theta = m\\lambda$) con la de mínimos de rendija única ($a\\sin\\theta = m\\lambda$).',
        why: 'Ambas tienen forma idéntica $X\\sin\\theta = m\\lambda$, pero con $d$ localizan máximos constructivos y con $a$ ($m \\ne 0$) localizan mínimos oscuros.',
        fix: 'Etiqueta siempre por separado la separación entre centros $d$ y el ancho de abertura $a$.',
      },
      {
        wrong: 'Omitir el cambio de fase de $\\pi$ en las reflexiones desde menor hacia mayor índice en películas delgadas.',
        why: 'Ignorar esa inversión intercambia las condiciones de interferencia constructiva y destructiva.',
        fix: 'Cuenta cuántas reflexiones ocurren con $n_{\\text{inc}} < n_{\\text{ref}}$: si son $0$ o $2$, no hay desfase relativo; si es $1$, suma $\\lambda_0/2$.',
      },
      {
        wrong: 'Usar grados directamente en $\\theta_{\\min} = 1.22\\lambda/D$.',
        why: 'La fórmula entrega el ángulo en radianes; tratarlo como grados sobrestima el resultado por un factor de $57.3$.',
        fix: 'Mantén $\\theta_{\\min}$ en radianes para multiplicar por distancias ($s = L\\theta$) y convierte solo al final si se piden grados o segundos de arco.',
      },
      {
        wrong: 'Usar la longitud de onda en el vacío $\\lambda_0$ dentro de una película de índice $n$ sin dividir por $n$.',
        why: 'Dentro del dieléctrico la longitud de onda se acorta a $\\lambda_n = \\lambda_0/n$, de modo que el espesor óptico es $n t$.',
        fix: 'Escribe siempre el camino óptico como $2 n t$ y compáralo con múltiplos de $\\lambda_0$.',
      },
    ],
    references: [
      { id: 'ref-16-1', citation: 'Hecht, E. (2017). Optics (5.ª ed.). Pearson Education.' },
      { id: 'ref-16-2', citation: 'Born, M., & Wolf, E. (1999). Principles of Optics (7.ª ed.). Cambridge University Press.' },
      { id: 'ref-16-3', citation: 'Pedrotti, F. L., Pedrotti, L. M., & Pedrotti, L. S. (2017). Introduction to Optics (3.ª ed.). Cambridge University Press.' },
      { id: 'ref-16-4', citation: 'Young, T. (1804). Experiments and Calculations Relative to Physical Optics. Phil. Trans. R. Soc. Lond., 94, 1–16.' },
      { id: 'ref-16-5', citation: 'Rayleigh, Lord (1879). Investigations in Optics, with Special Reference to the Spectroscope. Phil. Mag., 8(49), 261–274.' },
      { id: 'ref-16-6', citation: 'Halliday, D., Resnick, R., & Krane, K. S. (2002). Physics, Vol. 2 (5.ª ed.). Wiley.' },
    ],
  },
};
