import type { ChapterPatch } from './expandChapter';

export const PART456_EXPANSIONS: Record<string, ChapterPatch> = {
  'em-electrostatics-gauss': {
    readingMinutes: 36,
    sectionPatches: {
      'sec-12-1': {
        extraParagraphs: [
          'En distribuciones continuas de carga sobre alambres, placas o volúmenes, el principio de superposición transforma la suma discreta de Coulomb en integrales vectoriales sobre elementos infinitesimales $dq = \\lambda\\,dl$, $dq = \\sigma\\,dA$ o $dq = \\rho\\,dV$. Para una barra uniforme de longitud $L$ o un anillo cargado de radio $R$ sobre su eje de simetría, las componentes transversales se cancelan por pares simétricos y el campo axial resulta $E_z = (4\\pi\\varepsilon_0)^{-1} Q z / (z^2 + R^2)^{3/2}$. En el límite lejano ($z \\gg R$), la distribución recupera exactamente el campo de una carga puntual $Q/(4\\pi\\varepsilon_0 z^2)$, un control dimensional y asintótico indispensable en todo cálculo electrostático.',
          'Cuando dos cargas iguales y opuestas $+q$ y $-q$ se encuentran separadas una distancia $d$, forman un dipolo eléctrico de momento $\\vec{p} = q\\vec{d}$ dirigido desde $-q$ hacia $+q$. Aunque la carga neta es nula, a distancias $r \\gg d$ el potencial decae como $V(r, \\theta) = (4\\pi\\varepsilon_0)^{-1} (p\\cos\\theta)/r^2$ y el campo eléctrico decae más rápido que el monopolar, como $1/r^3$: sobre el eje del dipolo vale $E_{\\text{eje}} = 2p/(4\\pi\\varepsilon_0 r^3)$ y en el plano ecuatorial vale $E_{\\text{ec}} = -p/(4\\pi\\varepsilon_0 r^3)$.',
          'En un campo eléctrico externo uniforme $\\vec{E}$, la fuerza neta sobre un dipolo es nula pero aparece un torque $\\vec{\\tau} = \\vec{p}\\times\\vec{E}$ que tiende a alinear $\\vec{p}$ con $\\vec{E}$, asociado a la energía potencial $U = -\\vec{p}\\cdot\\vec{E}$. Si el campo externo no es uniforme, el dipolo experimenta además una fuerza traslacional $\\vec{F} = \\nabla(\\vec{p}\\cdot\\vec{E})$ dirigida hacia las regiones de mayor intensidad de campo, explicando por qué un peine cargado atrae trozos de papel eléctricamente neutros tras polarizarlos (Griffiths, 2017).',
        ],
        extraEquations: [
          {
            label: 'Campo y torque sobre un dipolo eléctrico $\\vec{p} = q\\vec{d}$',
            latex: '\\vec{E}_{\\text{eje}} \\approx \\frac{1}{4\\pi\\varepsilon_0}\\frac{2\\vec{p}}{r^3}, \\qquad \\vec{\\tau} = \\vec{p}\\times\\vec{E}, \\qquad U = -\\vec{p}\\cdot\\vec{E}',
            note: 'El modelo dipolar describe moléculas polares como el agua ($p \\approx 6.2\\times 10^{-30}\\ \\text{C}\\cdot\\text{m}$).',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 12.2',
            diagram: 'diag-ch12-dipole-field',
            alt: 'Líneas de campo eléctrico y superficies equipotenciales ortogonales de un dipolo eléctrico formado por dos cargas opuestas',
            caption:
              'Geometría del campo dipolar: las líneas continuas de $\\vec{E}$ nacen en $+q$ y mueren en $-q$, cruzando en ángulo recto las curvas punteadas equipotenciales $V = \\text{const}$, con el plano medio a potencial nulo ($V = 0$).',
          },
        ],
      },
      'sec-12-2': {
        extraParagraphs: [
          'La Ley de Gauss $\\oint \\vec{E}\\cdot d\\vec{A} = Q_{\\text{enc}}/\\varepsilon_0$ es equivalente en forma local a la primera ecuación de Maxwell $\\nabla\\cdot\\vec{E} = \\rho/\\varepsilon_0$, obtenida mediante el teorema de la divergencia. Aunque se cumple siempre para cualquier distribución de carga y cualquier superficie cerrada, solo permite despejar $\\vec{E}$ en forma algebraica cuando la distribución posee simetría esférica, cilíndrica infinita o planar infinita, de modo que la magnitud de $\\vec{E}$ salga constante fuera de la integral.',
          'En un conductor metálico en equilibrio electrostático, los electrones libres se redistribuyen en fracciones de picosegundo hasta anular completamente el campo eléctrico en el interior del material ($\\vec{E}_{\\text{int}} = 0$). Aplicando la Ley de Gauss a cualquier superficie encerrada dentro del conductor se deduce que la densidad volumétrica de carga interior es nula ($\\rho = 0$): toda carga neta reside exclusivamente en la superficie externa. En las inmediaciones de la superficie, un pequeño cilindro gaussiano demuestra que el campo exterior es normal a la frontera con magnitud $E = \\sigma/\\varepsilon_0$.',
          'Esta propiedad fundamenta el blindaje electrostático o jaula de Faraday: si una cavidad vacía está rodeada por un conductor cerrado, ninguna distribución de cargas externas puede generar campo eléctrico dentro de la cavidad. Asimismo, sobre la superficie de un conductor de curvatura variable, la densidad superficial $\\sigma$ se concentra en las puntas de menor radio de curvatura $R$ (aproximadamente $\\sigma \\propto 1/R$), produciendo campos intensos capaces de ionizar el aire circundante y dar lugar al efecto corona y a los pararrayos (Purcell y Morin, 2013).',
        ],
        extraEquations: [
          {
            label: 'Forma diferencial de Gauss y campo justo fuera de un conductor',
            latex: '\\nabla\\cdot\\vec{E} = \\frac{\\rho}{\\varepsilon_0}, \\qquad \\vec{E}_{\\text{sup}} = \\frac{\\sigma}{\\varepsilon_0}\\,\\hat{n}, \\qquad P_{\\text{es}} = \\frac{\\sigma^2}{2\\varepsilon_0}',
            note: 'La cantidad $P_{\\text{es}} = \\frac{1}{2}\\varepsilon_0 E^2$ representa la presión electrostática hacia afuera sobre la superficie cargada.',
          },
        ],
      },
      'sec-12-3': {
        extraParagraphs: [
          'El carácter conservativo del campo electrostático ($\\nabla\\times\\vec{E} = 0$) garantiza la existencia del potencial escalar $V(\\vec{r})$ tal que $\\vec{E} = -\\nabla V$. Combinando esta relación con $\\nabla\\cdot\\vec{E} = \\rho/\\varepsilon_0$ se obtiene la ecuación de Poisson $\\nabla^2 V = -\\rho/\\varepsilon_0$, que en regiones sin carga libre se reduce a la ecuación de Laplace $\\nabla^2 V = 0$. El teorema de unicidad asegura que si se fija el potencial $V$ sobre todas las superficies conductoras de un recinto (condiciones de Dirichlet), la solución en el interior es matemáticamente única.',
          'Una técnica elegante que explota el teorema de unicidad es el método de las imágenes. Para hallar el campo de una carga puntual $+q$ colocada a distancia $d$ frente a un plano conductor infinito conectado a tierra ($V = 0$), basta sustituir el plano por una carga imagen ficticia $-q$ en la posición simétrica $-d$ detrás del plano. En el semiespacio real $z > 0$, la superposición de $+q$ y $-q$ satisface $\\nabla^2 V = 0$ y anula $V$ sobre $z = 0$, entregando de inmediato la fuerza atractiva de inducción $F = -q^2/(16\\pi\\varepsilon_0 d^2)$ y la densidad de carga inducida $\\sigma(r) = -qd / [2\\pi(r^2 + d^2)^{3/2}]$.',
          'En un sistema de $N$ cargas puntuales, el trabajo necesario para ensamblarlas trayéndolas desde el infinito define la energía potencial electrostática total $U = \\frac{1}{2}\\sum_{i=1}^N q_i V_i(\\vec{r}_i)$, donde $V_i$ es el potencial creado en $\\vec{r}_i$ por todas las demás cargas. Para una distribución continua, esta suma pasa a $U = \\frac{1}{2}\\int \\rho V\\,dV = \\frac{\\varepsilon_0}{2}\\int E^2\\,dV$, demostrando que la energía puede localizarse en el propio campo eléctrico con densidad volumétrica $u_E = \\frac{1}{2}\\varepsilon_0 E^2$.',
        ],
        extraEquations: [
          {
            label: 'Ecuación de Poisson y densidad de energía del campo eléctrico',
            latex: '\\nabla^2 V = -\\frac{\\rho}{\\varepsilon_0}, \\qquad U = \\frac{1}{2}\\int \\rho V\\,dV = \\frac{\\varepsilon_0}{2}\\int_{\\mathbb{R}^3} E^2\\,dV',
            note: 'El factor $1/2$ evita contar doblemente cada par de cargas que interactúan entre sí.',
          },
        ],
      },
      'sec-12-4': {
        extraParagraphs: [
          'La capacitancia $C = Q/\\Delta V$ de un par de conductores depende exclusivamente de su geometría y del medio dieléctrico interpuesto. Además del capacitor de placas paralelas ($C = \\kappa\\varepsilon_0 A/d$), dos geometrías de interés práctico son el cable coaxial cilíndrico de radios $a < b$ y longitud $L$, cuya capacitancia es $C = 2\\pi\\kappa\\varepsilon_0 L / \\ln(b/a)$, y el capacitor esférico concéntrico de radios $a < b$, con $C = 4\\pi\\kappa\\varepsilon_0 ab/(b - a)$. Cuando varios capacitores se conectan en paralelo comparten la misma diferencia de potencial y sus capacitancias se suman ($C_{\\text{eq}} = \\sum C_i$); en serie comparten la misma carga $Q$ y se suman sus inversas ($C_{\\text{eq}}^{-1} = \\sum C_i^{-1}$).',
          'Al introducir un material dieléctrico lineal de constante $\\kappa = 1 + \\chi_e$ en un campo eléctrico, las moléculas se polarizan con vector polarización $\\vec{P} = \\varepsilon_0\\chi_e\\vec{E}$, haciendo aparecer cargas ligadas superficiales $\\sigma_b = \\vec{P}\\cdot\\hat{n}$ que reducen el campo neto en su interior. Para manejar directamente las cargas libres controladas por fuentes externas se introduce el vector desplazamiento eléctrico $\\vec{D} = \\varepsilon_0\\vec{E} + \\vec{P} = \\kappa\\varepsilon_0\\vec{E}$, que obedece la Ley de Gauss macroscópica $\\oint \\vec{D}\\cdot d\\vec{A} = Q_{\\text{libre}}$.',
          'En todo capacitor práctico existe un campo eléctrico máximo soportable por el aislante antes de que ocurra una avalancha de ionización o ruptura dieléctrica: la rigidez dieléctrica $E_{\\text{rupt}}$. Para aire seco a $1\\ \\text{atm}$ vale cerca de $3\\times 10^6\\ \\text{V/m}$, mientras que en polímeros como el polipropileno o en óxidos cerámicos supera $5\\times 10^7\\ \\text{V/m}$, permitiendo almacenar densidades de energía cientos de veces superiores sin arco eléctrico.',
        ],
        extraEquations: [
          {
            label: 'Capacitancia coaxial, vector desplazamiento $\\vec{D}$ y energía en dieléctricos',
            latex: 'C_{\\text{coax}} = \\frac{2\\pi\\kappa\\varepsilon_0 L}{\\ln(b/a)}, \\qquad \\vec{D} = \\varepsilon_0\\vec{E} + \\vec{P} = \\kappa\\varepsilon_0\\vec{E}, \\qquad u_E = \\frac{1}{2}\\vec{E}\\cdot\\vec{D}',
            note: 'El límite máximo de voltaje de un capacitor de placas paralelas es $\\Delta V_{\\max} = E_{\\text{rupt}}\\,d$.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 12.1',
            src: '/src/assets/images/ch12_electrostatic_capacitor_1797518376399.jpg',
            alt: 'Capacitor de placas paralelas circulares de latón sobre aisladores cerámicos junto a una esfera metálica electrostática',
            caption:
              'Capacitor de laboratorio de placas paralelas ajustables con dieléctrico de aire y esfera conductora: variar la separación $d$ modifica $C = \\varepsilon_0 A/d$ y permite verificar si el sistema opera a voltaje constante (fuente conectada) o a carga constante (aislado).',
          },
          {
            number: 'Figura 12.3',
            src: '/src/assets/images/ch12_faraday_coil_magnet_1797515880030.jpg',
            alt: 'Aparato electromagnético de laboratorio con bobina de cobre y terminales metálicos sobre mesa oscura',
            caption:
              'Transición entre electrostática y circuitos dinámicos: al descargar un capacitor a través de un conductor real, la corriente transitoria genera campos magnéticos y disipación térmica descritos por la Ley de Ohm y las leyes de Kirchhoff.',
          },
        ],
        extraExamples: [
          {
            id: 'ex-12-2',
            number: 'Ejemplo 12.2',
            title: 'Capacitancia y campo máximo en un cable coaxial',
            statement:
              'Un cable coaxial de $L = 2.0\\ \\text{m}$ tiene conductor interno de radio $a = 1.0\\ \\text{mm}$ y malla externa de radio $b = 4.0\\ \\text{mm}$, separados por polietileno ($\\kappa = 2.3$). Si se aplica $\\Delta V = 600\\ \\text{V}$, calcula la capacitancia total y el campo eléctrico máximo en el aislante.',
            steps: [
              {
                title: 'Calcular la capacitancia coaxial',
                explanation: 'Sustituimos $L = 2.0\\ \\text{m}$, $\\kappa = 2.3$ y $\\ln(b/a) = \\ln(4) = 1.386$.',
                latex: 'C = \\frac{2\\pi(2.3)(8.854\\times 10^{-12})(2.0)}{\\ln 4} = 1.85\\times 10^{-10}\\ \\text{F} = 185\\ \\text{pF}',
              },
              {
                title: 'Evaluar el campo máximo junto al conductor interno ($r = a$)',
                explanation: 'Como $E(r) = \\Delta V / [r\\ln(b/a)]$, el campo es máximo en el radio menor $r = a = 1.0\\times 10^{-3}\\ \\text{m}$.',
                latex: 'E_{\\max} = \\frac{600\\ \\text{V}}{(1.0\\times 10^{-3}\\ \\text{m})\\ln 4} = 4.33\\times 10^5\\ \\text{V/m}',
              },
            ],
            finalAnswerLatex: 'C = 185\\ \\text{pF}, \\quad E_{\\max} = 4.33\\times 10^5\\ \\text{V/m}',
          },
        ],
      },
    },
    extraSections: [
      {
        id: 'sec-12-5',
        number: '12.5',
        title: 'Corriente eléctrica, modelo de Drude y transitorios $RC$',
        paragraphs: [
          'Cuando se establece un campo eléctrico estacionario dentro de un metal, los electrones de conducción adquieren una pequeña velocidad de arrastre $\\vec{v}_d$ superpuesta a su agitación térmica aleatoria. En el modelo clásico de Drude, las colisiones con la red cristalina con tiempo medio $\\tau_c$ producen la ley microscópica de Ohm $\\vec{J} = \\sigma_e\\vec{E}$, con conductividad $\\sigma_e = n_e e^2 \\tau_c / m_e$. En un conductor de longitud $L$ y sección $A$, esto se traduce en la ley macroscópica $V = IR$ con resistencia $R = L/(\\sigma_e A) = \\rho_e L/A$ y potencia disipada por efecto Joule $P = I^2 R$.',
          'Si un capacitor descargado $C$ se conecta en serie con una resistencia $R$ y una fuente de fuerza electromotriz $\\mathcal{E}$, la regla de mallas de Kirchhoff da la ecuación diferencial $R(dq/dt) + q/C = \\mathcal{E}$. Su solución muestra que la carga crece exponencialmente como $q(t) = C\\mathcal{E}(1 - e^{-t/\\tau})$ mientras la corriente decae como $I(t) = (\\mathcal{E}/R)e^{-t/\\tau}$, donde $\\tau = RC$ es la constante de tiempo característica del circuito.',
          'Un resultado energético notable del circuito $RC$ en serie es que, al cargar completamente el capacitor desde cero hasta voltaje $\\mathcal{E}$, la fuente realiza trabajo $W_{\\text{fuente}} = Q\\mathcal{E} = C\\mathcal{E}^2$, pero el capacitor almacena exactamente la mitad ($U_C = \\frac{1}{2}C\\mathcal{E}^2$). La otra mitad ($\\frac{1}{2}C\\mathcal{E}^2$) se disipa inevitablemente como calor en la resistencia $R$, sin importar qué tan pequeño sea el valor de $R$ (siempre que no se considere radiación ni inductancia parásita).',
        ],
        equations: [
          {
            label: 'Ley de Ohm microscópica y carga de un circuito $RC$ serie',
            latex: '\\vec{J} = \\sigma_e\\vec{E}, \\qquad q(t) = C\\mathcal{E}\\left(1 - e^{-t/(RC)}\\right), \\qquad \\int_0^\\infty I^2 R\\,dt = \\frac{1}{2}C\\mathcal{E}^2',
            note: 'En $t = \\tau = RC$, el capacitor alcanza $1 - e^{-1} \\approx 63.2\\%$ de su carga final.',
          },
        ],
        conceptCheck: {
          id: 'chk-12-2',
          question:
            'Un capacitor de placas paralelas permanece conectado a una batería de voltaje fijo $V_0$ mientras se desliza una lámina dieléctrica de constante $\\kappa = 3$ llenando por completo el espacio entre placas. ¿Qué ocurre con la energía almacenada $U$?',
          options: [
            'Disminuye a un tercio de su valor inicial',
            'Permanece constante',
            'Se triplica porque aumenta la carga extraída de la batería',
            'Aumenta un factor $9$',
          ],
          correctIndex: 2,
          explanations: [
            'La disminución a $1/\\kappa$ ocurre solo cuando el capacitor está aislado ($Q$ constante), no cuando está conectado a una batería.',
            'Como $C$ se triplica a $V_0$ constante, $U = \\frac{1}{2}CV_0^2$ no puede permanecer constante.',
            'Correcto: a voltaje constante $V_0$, la capacitancia crece a $3C_0$, la batería suministra carga extra hasta $3Q_0$ y $U = \\frac{1}{2}(3C_0)V_0^2 = 3U_0$.',
            'El factor $9$ no aparece porque $V_0$ permanece fijo.',
          ],
        },
      },
    ],
    extraCommonErrors: [
      {
        wrong: 'Aplicar la Ley de Gauss diciendo que si $Q_{\\text{enc}} = 0$, entonces $\\vec{E} = 0$ en todos los puntos de la superficie gaussiana.',
        why: 'La Ley de Gauss solo garantiza que el flujo neto $\\oint \\vec{E}\\cdot d\\vec{A}$ es cero; las líneas de campo de cargas externas pueden entrar por un lado y salir por el otro dando flujo neto nulo con $\\vec{E} \\neq 0$.',
        fix: 'Solo concluye $\\vec{E} = 0$ cuando además exista una simetría que obligue al campo a ser constante en magnitud y paralelo a $d\\vec{A}$ sobre toda la superficie.',
      },
      {
        wrong: 'Suponer que el potencial $V$ debe ser cero donde el campo $\\vec{E}$ es cero (o viceversa).',
        why: 'El campo es el gradiente negativo del potencial ($\\vec{E} = -\\nabla V$): dentro de una esfera conductora cargada $\\vec{E} = 0$ pero $V = kQ/R \\neq 0$, mientras que en el punto medio de un dipolo $V = 0$ pero $\\vec{E} \\neq 0$.',
        fix: 'Recuerda que $E = 0$ indica que $V$ es localmente constante, no necesariamente igual a cero.',
      },
    ],
    extraReferences: [
      {
        id: 'ref-purcell-ch12',
        citation: 'Purcell, E. M. & Morin, D. J. (2013). Electricity and Magnetism, 3rd ed., Cap. 1–4. Cambridge University Press.',
      },
    ],
  },

  'electromagnetism-lorentz': {
    readingMinutes: 36,
    sectionPatches: {
      'sec-13-1': {
        extraParagraphs: [
          'Cuando una partícula de carga $q$ y masa $m$ entra en un campo magnético uniforme $\\vec{B} = B\\hat{k}$ con una velocidad inicial que tiene tanto componente perpendicular $v_{\\perp}$ como componente paralela $v_{\\parallel}$ al campo, la fuerza magnética $q\\vec{v}\\times\\vec{B}$ afecta únicamente al movimiento en el plano $xy$ y deja inalterada a $v_{\\parallel}$. En consecuencia, la trayectoria tridimensional es una hélice circular de radio de Larmor $r_L = m v_{\\perp}/(|q|B)$ y paso helicoidal (avance longitudinal por revolución) $p_h = v_{\\parallel} T_c = 2\\pi m v_{\\parallel}/(|q|B)$.',
          'En un campo magnético no uniforme cuyas líneas convergen en los extremos (botella magnética), la fuerza magnética adquiere una componente axial opuesta al gradiente de $B$ que frena el movimiento paralelo y refleja las partículas cargadas de vuelta hacia el centro (espejo magnético). Durante este movimiento, el momento magnético orbital $\\mu_m = m v_{\\perp}^2 / (2B)$ actúa como un invariante adiabático aproximado. Este mecanismo confina electrones y protones solares en los cinturones de radiación de Van Allen alrededor de la Tierra y se utiliza para confinar plasmas termonucleares.',
          'Si sobre la carga actúan simultáneamente un campo eléctrico $\\vec{E}$ y un campo magnético $\\vec{B}$ perpendiculares entre sí (campos cruzados), existe una única velocidad de deriva $\\vec{v}_E = (\\vec{E}\\times\\vec{B})/B^2$ para la cual la fuerza total de Lorentz se anula ($\\vec{E} + \\vec{v}_E\\times\\vec{B} = 0$). Los selectores de velocidad de los espectrómetros de masas aprovechan este equilibrio: dejan pasar en línea recta solo las partículas con rapidez $v = E/B$, independientemente de su carga y de su masa, antes de enviarlas a una cámara deflectora magnética donde se separan isótopos según $m/q$.',
        ],
        extraEquations: [
          {
            label: 'Paso helicoidal y velocidad de deriva $\\vec{E}\\times\\vec{B}$ en campos cruzados',
            latex: 'p_h = \\frac{2\\pi m v_{\\parallel}}{|q|B}, \\qquad \\vec{v}_E = \\frac{\\vec{E}\\times\\vec{B}}{B^2} \\implies v_{\\text{sel}} = \\frac{E}{B}',
            note: 'El periodo ciclotrónico $T_c = 2\\pi m/(|q|B)$ es independiente de la rapidez en el régimen no relativista.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 13.1',
            src: '/src/assets/images/ch13_lorentz_beam_coil_1797518378391.jpg',
            alt: 'Bobinas de Helmholtz de cobre rodeando una ampolla de vidrio al vacío con un haz circular luminoso de electrones',
            caption:
              'Tubo de haz fino dentro de bobinas de Helmholtz: los electrones acelerados por un potencial $V_a$ describen una órbita circular luminosa al excitar trazas de gas noble, permitiendo medir la razón $e/m = 2V_a/(B^2 r^2)$ directamente.',
          },
          {
            number: 'Figura 13.2',
            diagram: 'diag-ch13-helix-ampere',
            alt: 'Trayectoria helicoidal de una carga positiva alrededor de líneas de campo magnético uniforme y lazo amperiano alrededor de una corriente',
            caption:
              'Movimiento helicoidal de Lorentz en $\\vec{B}$ uniforme: la proyección transversal es una circunferencia de radio $r_L = m v_{\\perp}/(|q|B)$ recorrida con frecuencia $\\omega_c$, mientras la componente $v_{\\parallel}$ avanza libremente a paso $p_h$.',
          },
        ],
      },
      'sec-13-2': {
        extraParagraphs: [
          'La fuerza magnética sobre un conductor que transporta corriente estacionaria $I$ en un campo externo $\\vec{B}$ se obtiene sumando las fuerzas de Lorentz sobre todos los portadores móviles: $d\\vec{F} = I\\,d\\vec{l}\\times\\vec{B}$. Si el campo $\\vec{B}$ es uniforme, la fuerza neta sobre cualquier alambre curvo entre dos puntos $P_1$ y $P_2$ equivale a la fuerza sobre un segmento recto directo $\\vec{L}_{12}$ que une dichos extremos; en particular, la fuerza neta sobre una espira cerrada en un campo uniforme es siempre cero.',
          'Aunque la fuerza neta sea nula, una espira cerrada plana de área $A$ con $N$ vueltas y corriente $I$ posee un momento dipolar magnético $\\vec{\\mu} = N I A\\,\\hat{n}$ (con $\\hat{n}$ dado por la regla de la mano derecha) y experimenta un torque restaurador $\\vec{\\tau} = \\vec{\\mu}\\times\\vec{B}$ con energía potencial $U = -\\vec{\\mu}\\cdot\\vec{B}$. Este torque es el principio operativo tanto de los galvanómetros analógicos de bobina móvil como de los motores eléctricos de corriente continua.',
          'El efecto Hall ofrece una prueba experimental directa del signo y la densidad de los portadores de carga en un conductor o semiconductor. Al pasar corriente $I$ a lo largo de una cinta plana de espesor $t$ inmersa en un campo perpendicular $B$, la fuerza magnética desvía los portadores hacia un borde hasta que el campo eléctrico transversal de Hall $E_H = v_d B$ equilibra la fuerza magnética. El voltaje transversal medido vale $V_H = I B / (n_q |q| t)$, y su polaridad distingue inmediatamente semiconductores tipo $n$ (electrones) de semiconductores tipo $p$ (huecos positivos) (Halliday, Resnick y Krane, 2002).',
        ],
        extraEquations: [
          {
            label: 'Torque magnético sobre una espira y voltaje Hall',
            latex: '\\vec{\\tau} = \\vec{\\mu}\\times\\vec{B}, \\quad \\vec{\\mu} = N I\\vec{A}, \\qquad V_H = \\frac{I B}{n_q |q| t} = R_H\\frac{I B}{t}',
            note: 'El coeficiente de Hall $R_H = 1/(n_q q)$ lleva el signo de los portadores mayoritarios.',
          },
        ],
      },
      'sec-13-3': {
        extraParagraphs: [
          'La Ley de Biot-Savart desempeña en magnetostática el mismo papel integral que la Ley de Coulomb en electrostática, pero con un producto vectorial que hace que las líneas de campo magnético se cierren siempre sobre sí mismas ($\\nabla\\cdot\\vec{B} = 0$, ausencia de monopolos magnéticos). Al integrar Biot-Savart sobre una espira circular de radio $R$ con corriente $I$, el campo sobre el eje de simetría a distancia $z$ del centro resulta $B_z = \\mu_0 I R^2 / [2(R^2 + z^2)^{3/2}]$.',
          'En el laboratorio, para generar un campo magnético altamente uniforme en un volumen accesible como el tubo de haz electrónico de la Figura 13.1, se disponen dos bobinas coaxiales idénticas de radio $R$ y $N$ vueltas separadas una distancia exactamente igual a su radio ($d = R$): un par de bobinas de Helmholtz. A esa separación exacta no solo se anula la primera derivada $dB_z/dz$ en el punto medio por simetría, sino también la segunda derivada $d^2 B_z/dz^2 = 0$, produciendo un campo uniforme $B_0 = (4/5)^{3/2}\\,\\mu_0 N I / R \\approx 0.7155\\,\\mu_0 N I / R$ con variaciones menores al $1\\%$ en toda la región central.',
          'Dos conductores rectilíneos paralelos largos separados una distancia $d$ que transportan corrientes $I_1$ e $I_2$ ejercen entre sí una fuerza por unidad de longitud $F/L = \\mu_0 I_1 I_2 / (2\\pi d)$, atractiva cuando las corrientes circulan en el mismo sentido y repulsiva cuando son opuestas. Hasta la reforma del SI de 2019, esta fórmula fijó la definición oficial del amperio y el valor exacto $\\mu_0 = 4\\pi\\times 10^{-7}\\ \\text{T}\\cdot\\text{m/A}$.',
        ],
        extraEquations: [
          {
            label: 'Campo axial de una espira, bobinas de Helmholtz y fuerza entre hilos paralelos',
            latex: 'B_{\\text{Helmholtz}} = \\left(\\frac{4}{5}\\right)^{3/2}\\frac{\\mu_0 N I}{R}, \\qquad \\frac{F}{L} = \\frac{\\mu_0 I_1 I_2}{2\\pi d}',
            note: 'En el límite lejano ($z \\gg R$), la espira genera un campo dipolar magnético $B_z \\approx \\mu_0 \\mu / (2\\pi z^3)$.',
          },
        ],
        extraExamples: [
          {
            id: 'ex-13-2',
            number: 'Ejemplo 13.2',
            title: 'Campo magnético y medición de $e/m$ con bobinas de Helmholtz',
            statement:
              'Un par de bobinas de Helmholtz de radio $R = 0.150\\ \\text{m}$ y $N = 130$ vueltas conduce $I = 1.60\\ \\text{A}$. Dentro de la cámara, electrones acelerados desde el reposo por $V_a = 220\\ \\text{V}$ describen un círculo de radio $r = 4.18\\ \\text{cm}$. Calcula el campo magnético $B$ y el valor experimental resultante de $e/m$.',
            steps: [
              {
                title: 'Evaluar el campo magnético central de las bobinas de Helmholtz',
                explanation: 'Aplicamos $B = (4/5)^{3/2}\\mu_0 N I / R$ con $\\mu_0 = 4\\pi\\times 10^{-7}\\ \\text{T}\\cdot\\text{m/A}$.',
                latex: 'B = (0.7155)\\frac{(4\\pi\\times 10^{-7})(130)(1.60)}{0.150} = 1.247\\times 10^{-3}\\ \\text{T} = 1.25\\ \\text{mT}',
              },
              {
                title: 'Despejar la razón carga-masa desde $eV_a = \\frac{1}{2}mv^2$ y $r = mv/(eB)$',
                explanation: 'Eliminando $v = eBr/m$ se obtiene la fórmula directa $e/m = 2V_a/(B^2 r^2)$.',
                latex: '\\frac{e}{m} = \\frac{2(220\\ \\text{V})}{(1.247\\times 10^{-3}\\ \\text{T})^2 (0.0418\\ \\text{m})^2} = 1.62\\times 10^{11}\\ \\text{C/kg}',
              },
            ],
            finalAnswerLatex: 'B = 1.25\\ \\text{mT}, \\quad \\frac{e}{m} \\approx 1.62\\times 10^{11}\\ \\text{C/kg}',
          },
        ],
      },
      'sec-13-4': {
        extraParagraphs: [
          'La Ley de Ampère $\\oint \\vec{B}\\cdot d\\vec{l} = \\mu_0 I_{\\text{enc}}$ (o en forma diferencial $\\nabla\\times\\vec{B} = \\mu_0\\vec{J}$) permite calcular el campo magnético de distribuciones altamente simétricas con un esfuerzo mínimo: alambres cilíndricos de radio $R$ con densidad de corriente uniforme (donde $B(r)$ crece linealmente dentro como $\\mu_0 I r/(2\\pi R^2)$ y cae afuera como $\\mu_0 I/(2\\pi r)$), láminas infinitas de corriente superficial $\\vec{K}$ (campo uniforme $B = \\frac{1}{2}\\mu_0 K$), solenoides largos ($B = \\mu_0 n I$) y toroides ($B(r) = \\mu_0 N I / (2\\pi r)$ dentro del núcleo y cero afuera).',
          'En un solenoide finito real de longitud $L$ y radio $R$, la aproximación infinita $B = \\mu_0 n I$ vale bien en el centro cuando $L \\gg R$, pero justo en los planos extremos el campo se reduce exactamente a la mitad: $B_{\\text{extremo}} = \\frac{1}{2}\\mu_0 n I$, porque solo contribuye media extensión del devanado.',
          'Al introducir materia dentro de un solenoide, los momentos magnéticos atómicos (orbitales y de espín) responden creando una magnetización $\\vec{M}$ (momento dipolar magnético por unidad de volumen). Según el signo y magnitud de la susceptibilidad magnética $\\chi_m$, los materiales se clasifican en diamagnéticos ($\\chi_m \\sim -10^{-5}$, como bismuto o cobre), paramagnéticos ($\\chi_m \\sim +10^{-4}$, como aluminio u oxígeno líquido, que siguen la ley de Curie $\\chi_m = C/T$) y ferromagnéticos ($\\chi_m \\gg 1$, como hierro, níquel y cobalto), donde dominios magnéticos alineados amplifican $B$ miles de veces y exhiben ciclos de histéresis con magnetización remanente.',
        ],
        extraEquations: [
          {
            label: 'Campo dentro de un cilindro sólido, en un toroide y campo auxiliar $\\vec{H}$',
            latex: 'B_{\\text{int}}(r) = \\frac{\\mu_0 I r}{2\\pi R^2}, \\qquad B_{\\text{toroide}}(r) = \\frac{\\mu_0 N I}{2\\pi r}, \\qquad \\vec{B} = \\mu_0(\\vec{H} + \\vec{M})',
            note: 'El campo auxiliar $\\vec{H}$ satisface $\\oint \\vec{H}\\cdot d\\vec{l} = I_{\\text{libre}}$, simplificando el cálculo de núcleos ferromagnéticos.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 13.3',
            src: '/src/assets/images/ch12_faraday_coil_magnet_1797515880030.jpg',
            alt: 'Solenoide devanado en cobre esmaltado junto a un imán cilíndrico sobre banco de laboratorio',
            caption:
              'Bobina solenoidal de laboratorio: dentro del devanado de $n = N/L$ espiras por metro, la Ley de Ampère entrega $B = \\mu_0 n I$; un núcleo ferromagnético incrementa el flujo magnético en un factor $\\mu_r = 1 + \\chi_m$.',
          },
        ],
      },
    },
    extraSections: [
      {
        id: 'sec-13-5',
        number: '13.5',
        title: 'Relatividad del campo magnético y unificación electrodinámica',
        paragraphs: [
          'Aunque en un curso introductorio la fuerza eléctrica y la fuerza magnética aparecen como leyes separadas, la relatividad especial demuestra que el magnetismo es una manifestación relativista de la electrostática. Considérese un hilo metálico eléctricamente neutro en el marco del laboratorio: las cargas positivas fijas de la red y los electrones en movimiento a velocidad $v_d$ tienen la misma densidad lineal ($\\lambda_+ = |\\lambda_-|$), por lo que el campo eléctrico exterior es cero.',
          'Si una carga de prueba $q$ se mueve paralela al alambre con velocidad $v$, en el marco del laboratorio experimenta exclusivamente una fuerza magnética $\\vec{F} = q\\vec{v}\\times\\vec{B}$. Sin embargo, en el sistema de referencia en reposo con la carga de prueba $q$, su velocidad es nula y ninguna fuerza magnética puede actuar sobre ella. ¿Qué produce entonces su aceleración hacia el alambre? La contracción relativista de Lorentz modifica de forma asimétrica la separación entre los iones positivos (que ahora se mueven respecto a $q$) y los electrones de conducción (cuya velocidad relativa cambió), rompiendo la neutralidad del alambre y generando una densidad neta $\\lambda\' \\neq 0$ que ejerce una fuerza puramente eléctrica (Purcell y Morin, 2013).',
          'Incluso para rapideces de arrastre de apenas $v_d \\sim 10^{-4}\\ \\text{m/s}$, la densidad gigantesca de electrones libres en un metal ($\sim 10^{29}\\ \\text{m}^{-3}$) amplifica el diminuto factor relativista $v^2/c^2$ hasta producir fuerzas macroscópicas medibles. Campos $\\vec{E}$ y $\\vec{B}$ son por tanto componentes de una única entidad geométrica, el tensor electromagnético, que se mezclan al cambiar de observador inercial.',
        ],
        equations: [
          {
            label: 'Invariantes relativistas del campo electromagnético',
            latex: '\\vec{E}\\cdot\\vec{B} = \\text{invariante}, \\qquad E^2 - c^2 B^2 = \\text{invariante}',
            note: 'Si un observador mide $\\vec{E}\\perp\\vec{B}$ y $E < cB$, existe un marco inercial donde el campo eléctrico desaparece por completo.',
          },
        ],
        conceptCheck: {
          id: 'chk-13-2',
          question:
            'Un protón y una partícula alfa ($q_\\alpha = 2e$, $m_\\alpha = 4m_p$) entran perpendicularmente en el mismo campo magnético uniforme $\\vec{B}$ con igual energía cinética $K$. ¿Cómo se comparan sus radios orbitales de Larmor $r_\\alpha$ y $r_p$?',
          options: [
            '$r_\\alpha = r_p$',
            '$r_\\alpha = 2 r_p$',
            '$r_\\alpha = \\frac{1}{2} r_p$',
            '$r_\\alpha = 4 r_p$',
          ],
          correctIndex: 0,
          explanations: [
            'Correcto: como $r = mv/(qB) = \\sqrt{2mK}/(qB)$, la razón $r_\\alpha/r_p = (\\sqrt{4}/2) = 2/2 = 1$: ambas describen exactamente el mismo radio.',
            'Duplicaría el radio si tuvieran la misma rapidez en vez de la misma energía cinética.',
            'Subestima el factor $\\sqrt{m}$ en el numerador.',
            'Omite la raíz cuadrada en $p = \\sqrt{2mK}$ y el factor $2$ de la carga.',
          ],
        },
      },
    ],
    extraCommonErrors: [
      {
        wrong: 'Suponer que una fuerza magnética puede aumentar la energía cinética de una partícula libre.',
        why: 'Como $\\vec{F}_m = q\\vec{v}\\times\\vec{B}$ es siempre perpendicular al desplazamiento $d\\vec{r} = \\vec{v}\\,dt$, su potencia instantánea $\\vec{F}_m\\cdot\\vec{v} = 0$ es idénticamente nula.',
        fix: 'Recuerda que $\\vec{B}$ solo curva la dirección de la velocidad; cualquier cambio en la rapidez proviene de un campo eléctrico $\\vec{E}$ (o de fuerzas mecánicas externas).',
      },
      {
        wrong: 'Aplicar la regla de la mano derecha sin invertir el sentido del resultado cuando la carga es negativa ($q < 0$, como un electrón).',
        why: 'El producto vectorial $\\vec{v}\\times\\vec{B}$ da la dirección de la fuerza para $q > 0$; multiplicar por $q < 0$ invierte el sentido del vector.',
        fix: 'Calcula primero $\\vec{v}\\times\\vec{B}$ con la mano derecha y voltea el pulgar $180^\\circ$ siempre que la partícula sea un electrón o un ion negativo.',
      },
    ],
    extraReferences: [
      {
        id: 'ref-griffiths-ch13',
        citation: 'Griffiths, D. J. (2017). Introduction to Electrodynamics, 4th ed., Cap. 5 y 6. Cambridge University Press.',
      },
    ],
  },

  'em-faraday-maxwell': {
    readingMinutes: 36,
    sectionPatches: {
      'sec-14-1': {
        extraParagraphs: [
          'La Ley de Faraday $\\mathcal{E} = -d\\Phi_B/dt$ engloba dos mecanismos físicamente distintos en el marco del laboratorio: la fem de movimiento (cuando un conductor se desplaza a través de un campo $\\vec{B}$ estático y los electrones experimentan fuerza magnética $q\\vec{v}\\times\\vec{B}$) y la fem inducida por campo variable (cuando un circuito permanece inmóvil mientras $\\partial\\vec{B}/\\partial t \\neq 0$ crea un campo eléctrico rotacional no conservativo). En forma integral, esta segunda contribución se escribe $\\oint \\vec{E}\\cdot d\\vec{l} = -\\iint (\\partial\\vec{B}/\\partial t)\\cdot d\\vec{A}$, cuya versión local es $\\nabla\\times\\vec{E} = -\\partial\\vec{B}/\\partial t$.',
          'A diferencia de los campos electrostáticos, el campo eléctrico inducido por un flujo magnético variable forma líneas cerradas y realiza trabajo distinto de cero alrededor de una trayectoria cerrada. Por tanto, en presencia de campos magnéticos variables deja de existir un potencial escalar único $V(\\vec{r})$: dos voltímetros idénticos conectados a los mismos dos nodos de un circuito que abraza un solenoide variable pueden registrar lecturas distintas dependiendo de por qué lado del solenoide pasen sus cables de prueba (Lewin, 2002; Griffiths, 2017).',
          'En generadores de corriente alterna, una bobina de $N$ espiras y área $A$ gira con velocidad angular constante $\\omega$ dentro de un campo uniforme $B$, variando el flujo como $\\Phi_B(t) = B A\\cos(\\omega t)$ e induciendo una fem sinusoidal $\\mathcal{E}(t) = N B A \\omega\\sin(\\omega t)$. Cuando conductores masivos como discos metálicos se mueven en campos magnéticos no uniformes, la Ley de Faraday induce corrientes de Foucault (corrientes parásitas) en su volumen que, por la Ley de Lenz, disipan energía cinética en calor y permiten el frenado electromagnético sin desgaste mecánico de trenes de alta velocidad y montañas rusas.',
        ],
        extraEquations: [
          {
            label: 'Forma diferencial de Faraday y fem de un generador de corriente alterna',
            latex: '\\nabla\\times\\vec{E} = -\\frac{\\partial\\vec{B}}{\\partial t}, \\qquad \\mathcal{E}(t) = N B A \\omega\\sin(\\omega t)',
            note: 'La potencia mecánica aportada para girar la bobina contra el torque de Lenz coincide con la potencia eléctrica entregada $I\\mathcal{E}$.',
          },
        ],
      },
      'sec-14-2': {
        extraParagraphs: [
          'Cuando dos bobinas cercanas acoplan parte de su flujo magnético, una variación de corriente en la bobina 1 induce una fem en la bobina 2 dada por $\\mathcal{E}_2 = -M\\,(dI_1/dt)$, donde $M = N_2 \\Phi_{21} / I_1$ es la inductancia mutua. El teorema de reciprocidad de Neumann garantiza que $M_{12} = M_{21} = M$, independientemente de la forma y tamaño relativo de ambas bobinas. Este acoplamiento es el fundamento del transformador ideal de núcleo cerrado: como ambas bobinas comparten el mismo flujo por espira, las tensiones guardan la razón $V_2/V_1 = N_2/N_1$ mientras las corrientes cumplen $I_2/I_1 = N_1/N_2$, conservando la potencia $V_1 I_1 = V_2 I_2$ y permitiendo transmitir energía eléctrica a alto voltaje con mínimas pérdidas óhmicas $I^2 R$.',
          'En un circuito $RL$ serie alimentado por una fuente $\\mathcal{E}$, la autoinductancia $L$ se opone a los cambios bruscos de corriente igual que la masa se opone a los cambios bruscos de velocidad: la corriente crece como $I(t) = (\\mathcal{E}/R)(1 - e^{-t/\\tau_L})$ con constante de tiempo $\\tau_L = L/R$. Si se intenta abrir bruscamente un interruptor en un circuito inductivo con corriente elevada, el salto abrupto $dI/dt$ induce un pico de voltaje $-L(dI/dt)$ capaz de ionizar el aire y producir un arco eléctrico destructivo.',
          'Al combinar un inductor $L$, un capacitor $C$ y una resistencia $R$ en serie, la ecuación de mallas $L\\ddot{q} + R\\dot{q} + q/C = V_0\\cos(\\omega t)$ es matemáticamente idéntica a la del oscilador mecánico forzado y amortiguado del Capítulo 7. La reactancia inductiva $X_L = \\omega L$ bloquea altas frecuencias, la reactancia capacitiva $X_C = 1/(\\omega C)$ bloquea bajas frecuencias, y en la frecuencia de resonancia $\\omega_0 = 1/\\sqrt{LC}$ ambas se cancelan, minimizando la impedancia $Z = \\sqrt{R^2 + (X_L - X_C)^2}$ al valor puramente resistivo $R$.',
        ],
        extraEquations: [
          {
            label: 'Transformador ideal, energía magnética e impedancia de circuito $RLC$',
            latex: '\\frac{V_2}{V_1} = \\frac{N_2}{N_1} = \\frac{I_1}{I_2}, \\qquad U_B = \\frac{1}{2}LI^2 = \\int \\frac{B^2}{2\\mu_0}\\,dV, \\qquad Z = \\sqrt{R^2 + \\left(\\omega L - \\frac{1}{\\omega C}\\right)^2}',
            note: 'El factor de potencia en corriente alterna es $\\cos\\phi = R/Z$, máximo e igual a $1$ en resonancia.',
          },
        ],
        extraExamples: [
          {
            id: 'ex-14-2',
            number: 'Ejemplo 14.2',
            title: 'Circuito $RLC$ serie en resonancia de radiofrecuencia',
            statement:
              'Un receptor sintonizable conecta en serie $R = 20\\ \\Omega$, $L = 0.25\\ \\text{mH}$ y un capacitor variable $C$ alimentado con $V_{\\text{rms}} = 2.0\\ \\text{V}$ a $f = 1.00\\ \\text{MHz}$. Calcula la capacitancia $C$ necesaria para resonar, el factor de calidad $Q$ y el voltaje rms en el capacitor durante la resonancia.',
            steps: [
              {
                title: 'Despejar $C$ de la condición de resonancia $\\omega_0 = 1/\\sqrt{LC}$',
                explanation: 'Con $\\omega_0 = 2\\pi f = 6.283\\times 10^6\\ \\text{rad/s}$, calculamos $C = 1/(\\omega_0^2 L)$.',
                latex: 'C = \\frac{1}{(6.283\\times 10^6)^2 (2.50\\times 10^{-4})} = 1.01\\times 10^{-10}\\ \\text{F} = 101\\ \\text{pF}',
              },
              {
                title: 'Calcular el factor de calidad $Q$ y la sobretensión reactiva $V_C$',
                explanation: 'En resonancia $I_{\\text{rms}} = V_{\\text{rms}}/R = 0.10\\ \\text{A}$ y $V_C = Q\\,V_{\\text{rms}}$.',
                latex: 'Q = \\frac{\\omega_0 L}{R} = \\frac{(6.283\\times 10^6)(2.50\\times 10^{-4})}{20} = 78.5, \\qquad V_C = Q\\,V_{\\text{rms}} = 157\\ \\text{V}',
              },
            ],
            finalAnswerLatex: 'C = 101\\ \\text{pF}, \\quad Q = 78.5, \\quad V_C = 157\\ \\text{V}',
          },
        ],
      },
      'sec-14-3': {
        extraParagraphs: [
          'La inconsistencia de la Ley de Ampère original aparece al aplicar el teorema de Stokes a un capacitor de placas paralelas que se está cargando. Si la curva amperiana rodea el cable de alimentación, una superficie plana atravesada por el cable encierra corriente $I$, pero una superficie en forma de bolsa que pasa entre las placas no corta ningún cable y encierra corriente de conducción cero. Como el contorno cerrado es el mismo, el miembro izquierdo $\\oint \\vec{B}\\cdot d\\vec{l}$ no puede arrojar dos valores distintos.',
          'James Clerk Maxwell resolvió la contradicción en 1861 advirtiendo que la ecuación de continuidad de la carga $\\nabla\\cdot\\vec{J} + \\partial\\rho/\\partial t = 0$, combinada con la Ley de Gauss $\\rho = \\varepsilon_0\\nabla\\cdot\\vec{E}$, exige que la divergencia de $\\vec{J} + \\varepsilon_0\\,\\partial\\vec{E}/\\partial t$ sea idénticamente nula. Al añadir el término de corriente de desplazamiento $I_d = \\varepsilon_0\\,d\\Phi_E/dt$ a la Ley de Ampère, el campo magnético entre las placas del capacitor resulta continuo con el del cable y las cuatro ecuaciones adquieren coherencia matemática completa.',
          'Al tomar el rotacional de la Ley de Faraday en el vacío ($\\rho = 0$, $\\vec{J} = 0$) y sustituir la Ley de Ampère-Maxwell se deduce inmediatamente la ecuación de onda tridimensional $\\nabla^2\\vec{E} = \\mu_0\\varepsilon_0\\,\\partial^2\\vec{E}/\\partial t^2$, y una ecuación idéntica para $\\vec{B}$. La constante $c = 1/\\sqrt{\\mu_0\\varepsilon_0} \\approx 2.998\\times 10^8\\ \\text{m/s}$, calculada únicamente a partir de constantes estáticas de laboratorio medidas con balanzas y capacitores, coincidió con la velocidad de la luz medida astronómicamente por Fizeau y Foucault, demostrando que la luz es una onda electromagnética.',
        ],
        extraEquations: [
          {
            label: 'Las cuatro ecuaciones de Maxwell en forma diferencial (vacío)',
            latex: '\\nabla\\cdot\\vec{E} = \\frac{\\rho}{\\varepsilon_0}, \\quad \\nabla\\cdot\\vec{B} = 0, \\quad \\nabla\\times\\vec{E} = -\\frac{\\partial\\vec{B}}{\\partial t}, \\quad \\nabla\\times\\vec{B} = \\mu_0\\vec{J} + \\mu_0\\varepsilon_0\\frac{\\partial\\vec{E}}{\\partial t}',
            note: 'El acoplamiento mutuo entre $\\partial\\vec{B}/\\partial t$ y $\\partial\\vec{E}/\\partial t$ sostiene la propagación autosostenida en el vacío.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 14.3',
            src: '/src/assets/images/ch13_lorentz_beam_coil_1797518378391.jpg',
            alt: 'Experimento de bobinas electromagnéticas con haz luminoso de partículas cargadas',
            caption:
              'Unificación de campos y cargas aceleradas: mientras una carga en movimiento uniforme arrastra su campo sin radiar, las cargas aceleradas en órbitas ciclotrónicas o en antenas emiten radiación electromagnética (radiación sincrotrón y dipolar) descrita por la fórmula de Larmor.',
          },
        ],
      },
      'sec-14-4': {
        extraParagraphs: [
          'En una onda electromagnética plana monocromática que viaja en dirección $\\hat{k}$ en el vacío, las ecuaciones de Maxwell imponen tres restricciones simultáneas: la onda es estrictamente transversal ($\\hat{k}\\cdot\\vec{E} = \\hat{k}\\cdot\\vec{B} = 0$), los campos oscilan en fase y perpendiculares entre sí ($\\vec{B} = (\\hat{k}\\times\\vec{E})/c$), y sus densidades de energía eléctrica y magnética son idénticas en todo instante ($u_E = \\frac{1}{2}\\varepsilon_0 E^2 = u_B = B^2/(2\\mu_0)$). La impedancia característica del vacío vale $Z_0 = E/H = \\sqrt{\\mu_0/\\varepsilon_0} \\approx 376.7\\ \\Omega$.',
          'Además de energía, cuyo flujo por unidad de área y tiempo mide el vector de Poynting $\\vec{S} = (\\vec{E}\\times\\vec{B})/\\mu_0$, una onda electromagnética transporta densidad de momento lineal $\\vec{g} = \\vec{S}/c^2$. Cuando un haz de irradiancia media $I = \\langle S \\rangle$ incide normalmente sobre una superficie, ejerce una presión de radiación igual a $P_{\\text{rad}} = I/c$ si la superficie es totalmente absorbente y $P_{\\text{rad}} = 2I/c$ si es un espejo perfectamente reflector. Aunque diminuta en la vida cotidiana (la luz solar directa de $1361\\ \\text{W/m}^2$ ejerce apenas $9.1\\ \\mu\\text{Pa}$ sobre una vela reflectora), esta presión impulsa las velas solares interplanetarias y empuja el polvo de las colas cometarias lejos del Sol.',
          'El espectro electromagnético abarca sin solución de continuidad más de quince órdenes de magnitud en frecuencia: ondas de radio ($< 300\\ \\text{MHz}$), microondas, infrarrojo, luz visible ($380\\text{–}750\\ \\text{nm}$), ultravioleta, rayos X y rayos gamma. Todas se propagan exactamente a $c$ en el vacío y difieren únicamente en su longitud de onda $\\lambda = c/f$ y en el mecanismo cuántico o macroscópico que las emite y absorbe.',
        ],
        extraEquations: [
          {
            label: 'Impedancia del vacío, densidad de momento y presión de radiación',
            latex: 'Z_0 = \\sqrt{\\frac{\\mu_0}{\\varepsilon_0}} \\approx 376.7\\ \\Omega, \\qquad P_{\\text{rad, abs}} = \\frac{I}{c}, \\qquad P_{\\text{rad, ref}} = \\frac{2I}{c}',
            note: 'El teorema de Poynting $\\partial u/\\partial t + \\nabla\\cdot\\vec{S} = -\\vec{J}\\cdot\\vec{E}$ expresa la conservación local de energía electromagnética.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 14.2',
            diagram: 'diag-ch14-em-wave',
            alt: 'Onda electromagnética transversal polarizada linealmente mostrando el campo eléctrico vertical, el campo magnético horizontal y el vector de Poynting',
            caption:
              'Estructura ortogonal de una onda electromagnética plana: $\\vec{E}$ y $\\vec{B}$ oscilan en fase y perpendiculares entre sí y respecto a la dirección de propagación $\\hat{k}$, con $\\vec{S} = (\\vec{E}\\times\\vec{B})/\\mu_0$ paralelo a $\\hat{k}$.',
          },
        ],
      },
    },
    extraSections: [
      {
        id: 'sec-14-5',
        number: '14.5',
        title: 'Radiación dipolar, antenas y polarización de Malus',
        paragraphs: [
          'Una carga estacionaria o en movimiento rectilíneo uniforme no irradia energía al infinito porque sus campos caen como $1/r^2$ y el flujo de Poynting integrado sobre una esfera grande se anula cuando $r \\to \\infty$. Para emitir una onda electromagnética que transporte potencia finita a grandes distancias se requiere acelerar cargas eléctricas: los campos de radiación decaen como $1/r$, de modo que $S \\propto 1/r^2$ mantiene constante la potencia integrada sobre esferas arbitrariamente grandes. Para una carga puntual $q$ con aceleración $a \\ll c$, la potencia total irradiada obedece la fórmula de Larmor $P = q^2 a^2 / (6\\pi\\varepsilon_0 c^3)$.',
          'En una antena dipolar oscilante de momento $p(t) = p_0\\cos(\\omega t)$, la intensidad irradiada en zona lejana ($r \\gg \\lambda$) depende del ángulo polar $\\theta$ respecto al eje de la antena como $I(\\theta) \\propto \\sin^2\\theta / r^2$. La emisión es máxima en el plano ecuatorial ($\\theta = 90^\\circ$) y estrictamente nula a lo largo del eje del dipolo ($\\theta = 0^\\circ, 180^\\circ$). Asimismo, la potencia media total crece como $\\omega^4$: esta dependencia en la cuarta potencia de la frecuencia explica por qué la dispersión de Rayleigh en la atmósfera terrestre dispersa mucha más luz azul que roja, tiñendo de azul el cielo diurno.',
          'Cuando luz linealmente polarizada de intensidad $I_0$ atraviesa un filtro polarizador cuyo eje de transmisión forma un ángulo $\\theta$ con el campo eléctrico incidente, solo se transmite la componente paralela $E_0\\cos\\theta$. Como la intensidad es proporcional al cuadrado de la amplitud del campo, la intensidad transmitida obedece la ley de Malus $I(\\theta) = I_0\\cos^2\\theta$. Si la luz incidente no está polarizada, el promedio $\\langle\\cos^2\\theta\\rangle = 1/2$ reduce su intensidad exactamente a la mitad tras el primer polarizador.',
        ],
        equations: [
          {
            label: 'Fórmula de Larmor y ley de polarización de Malus',
            latex: 'P_{\\text{Larmor}} = \\frac{q^2 a^2}{6\\pi\\varepsilon_0 c^3}, \\qquad I(\\theta) = I_0\\cos^2\\theta',
            note: 'Intercalar un polarizador a $45^\\circ$ entre dos polarizadores cruzados a $90^\\circ$ permite pasar $I_0/8$ de luz no polarizada.',
          },
        ],
        conceptCheck: {
          id: 'chk-14-2',
          question:
            'Una onda electromagnética plana viaja en dirección $+\\hat{x}$ y en cierto instante su campo eléctrico apunta en dirección $+\\hat{y}$. ¿En qué dirección apunta su campo magnético $\\vec{B}$ en ese instante?',
          options: ['$+\\hat{z}$', '$-\\hat{z}$', '$-\\hat{y}$', '$+\\hat{x}$'],
          correctIndex: 0,
          explanations: [
            'Correcto: la dirección de propagación es paralela a $\\vec{E}\\times\\vec{B}$. Como $\\hat{y}\\times\\hat{z} = +\\hat{x}$, el campo magnético apunta en $+\\hat{z}$.',
            '$-\\hat{z}$ daría propagación en $-\\hat{x}$.',
            '$\\vec{B}$ siempre es perpendicular a $\\vec{E}$, nunca antiparalelo.',
            'Las ondas electromagnéticas en el vacío son estrictamente transversales ($\\vec{B}\\perp\\hat{x}$).',
          ],
        },
      },
    ],
    extraCommonErrors: [
      {
        wrong: 'Suponer que la Ley de Lenz se opone al campo magnético $\\vec{B}$ en sí mismo en vez de al cambio del flujo magnético $d\\Phi_B/dt$.',
        why: 'Si un flujo saliente está disminuyendo, la corriente inducida crea un campo saliente (en el mismo sentido que $\\vec{B}$) para compensar la pérdida.',
        fix: 'Determina primero el signo de $d\\Phi_B/dt$ (si aumenta o disminuye el flujo) y orienta el campo inducido para contrarrestar esa variación.',
      },
      {
        wrong: 'Sumar algebraicamente los voltajes rms $V_R + V_L + V_C$ en un circuito $RLC$ de corriente alterna.',
        why: 'Los voltajes en el inductor y el capacitor están desfasados $180^\\circ$ entre sí y $90^\\circ$ respecto a la resistencia; por eso en resonancia $V_L$ y $V_C$ pueden superar muchas veces el voltaje de la fuente.',
        fix: 'Combina las amplitudes vectorialmente con diagrama fasorial: $V_{\\text{fuente}} = \\sqrt{V_R^2 + (V_L - V_C)^2}$.',
      },
    ],
    extraReferences: [
      {
        id: 'ref-jackson-ch14',
        citation: 'Griffiths, D. J. (2017). Introduction to Electrodynamics, 4th ed., Cap. 7–9. Cambridge University Press.',
      },
    ],
  },

  'optics-geometric': {
    readingMinutes: 36,
    sectionPatches: {
      'sec-15-1': {
        extraParagraphs: [
          'La óptica geométrica surge como el límite de longitud de onda corta ($\\lambda \\to 0$) de las ecuaciones de Maxwell, conocido como aproximación eikonal. Cuando las aberturas, espejos y lentes tienen dimensiones mucho mayores que $\\lambda$, los frentes de onda locales se propagan siguiendo trayectorias llamadas rayos, perpendiculares en cada punto a las superficies de fase constante. El camino óptico entre dos puntos $A$ y $B$ en un medio con índice variable $n(\\vec{r})$ se define como la integral $\\mathcal{L} = \\int_A^B n(\\vec{r})\\,ds$, que equivale a $c$ veces el tiempo de vuelo de la luz.',
          'En medios estratificados donde el índice de refracción varía continuamente con la altura, el principio de Fermat ($\\delta\\mathcal{L} = 0$) curva suavemente los rayos hacia la región de mayor índice de refracción. Este fenómeno produce los espejismos inferiores sobre el asfalto caliente (donde el aire cercano al pavimento es menos denso y tiene menor $n$, curvando hacia arriba los rayos procedentes del cielo) y la refracción atmosférica que permite ver el Sol ligeramente por encima del horizonte cuando geométricamente ya se ocultó.',
          'El índice de refracción $n(\\lambda)$ de cualquier vidrio o cristal transparente varía con la longitud de onda debido a la respuesta resonante de los electrones ligados al campo eléctrico de la luz (dispersión cromática). En la región visible, los vidrios ordinarios exhiben dispersión normal ($dn/d\\lambda < 0$): la luz violeta tiene mayor índice que la roja y se desvía más al atravesar un prisma. La fórmula empírica de Cauchy $n(\\lambda) = A + B/\\lambda^2$ y el número de Abbe $V_d = (n_d - 1)/(n_F - n_C)$ cuantifican esta dispersión en el diseño de objetivos fotográficos acromáticos (Hecht, 2017).',
        ],
        extraEquations: [
          {
            label: 'Camino óptico estacionario y ecuación de dispersión de Cauchy',
            latex: '\\delta\\!\\int_A^B n(\\vec{r})\\,ds = 0, \\qquad n(\\lambda) \\approx A + \\frac{B}{\\lambda^2} + \\frac{C}{\\lambda^4}',
            note: 'Los vidrios flint tienen menor número de Abbe (mayor dispersión) que los vidrios crown; combinar ambos cancela la aberración cromática.',
          },
        ],
      },
      'sec-15-2': {
        extraParagraphs: [
          'Al cruzar una interfaz plana entre dos medios dieléctricos transparentes de índices $n_1$ y $n_2$, las condiciones de contorno de las ecuaciones de Maxwell determinan no solo las direcciones de los rayos (leyes de reflexión y Snell), sino también las fracciones de potencia reflejada y transmitida dadas por las ecuaciones de Fresnel. Para incidencia normal ($\\theta_1 = 0$), la reflectancia es independiente de la polarización y vale $R_0 = [(n_1 - n_2)/(n_1 + n_2)]^2$: una interfaz aire-vidrio ($n = 1.50$) refleja exactamente $4.0\\%$ de la luz en cada cara, razón por la cual los lentes de cámara de múltiples elementos necesitan recubrimientos antirreflejantes.',
          'Para incidencia oblicua, las ecuaciones de Fresnel distinguen la polarización $s$ (campo $\\vec{E}$ perpendicular al plano de incidencia) de la polarización $p$ (campo $\\vec{E}$ paralelo al plano de incidencia). Exactamente en el ángulo de Brewster $\\theta_B = \\arctan(n_2/n_1)$, el rayo reflejado y el rayo refractado forman $90^\\circ$ entre sí, los dipolos oscilantes de la polarización $p$ no pueden radiar a lo largo de su propio eje y la reflectancia $R_p$ se anula por completo. La luz reflejada en el ángulo de Brewster queda $100\\%$ polarizada en la dirección $s$, principio que aprovechan las gafas polarizadas para eliminar el resplandor horizontal del agua y las carreteras.',
          'Cuando la luz viaja de un medio más denso ópticamente a uno menos denso ($n_1 > n_2$) con ángulo superior al crítico $\\theta_c = \\arcsin(n_2/n_1)$, ocurre reflexión interna total ($R = 100\\%$). En realidad, el campo electromagnético penetra una distancia del orden de $\\lambda$ en el medio menos denso en forma de onda evanescente que decae exponencialmente sin transportar potencia media normal a la frontera. Las fibras ópticas de telecomunicaciones utilizan reflexión interna total guiada en núcleos de sílice ultrapura ($n_1 \\approx 1.48$, recubrimiento $n_2 \\approx 1.46$), logrando atenuaciones por debajo de $0.2\\ \\text{dB/km}$ en la banda infrarroja de $1550\\ \\text{nm}$.',
        ],
        extraEquations: [
          {
            label: 'Reflectancia de Fresnel a incidencia normal y apertura numérica de una fibra óptica',
            latex: 'R_0 = \\left(\\frac{n_1 - n_2}{n_1 + n_2}\\right)^2, \\qquad \\text{NA} = \\sin\\theta_{\\max} = \\sqrt{n_{\\text{núcleo}}^2 - n_{\\text{rec}}^2}',
            note: 'En un prisma simétrico de ángulo apical $\\alpha$, la desviación mínima $\\delta_m$ permite medir $n = \\sin[(\\alpha + \\delta_m)/2]/\\sin(\\alpha/2)$.',
          },
        ],
      },
      'sec-15-3': {
        extraParagraphs: [
          'La ecuación del constructor de lentes $1/f = (n - 1)(1/R_1 - 1/R_2)$ se deduce aplicando la ley de refracción paraxial en una superficie esférica única $n_1/s + n_2/s\' = (n_2 - n_1)/R$ dos veces consecutivas y despreciando el espesor central $d$ frente a $s, s\'$ y $f$. Cuando un sistema contiene varias lentes delgadas, la imagen formada por la primera lente actúa como objeto (real o virtual) para la segunda. Para dos lentes delgadas en contacto directo ($d = 0$), las potencias ópticas en dioptrías ($P = 1/f$ en $\\text{m}^{-1}$) se suman simplemente: $P_{\\text{eq}} = P_1 + P_2$. Si están separadas una distancia $d$, la distancia focal efectiva cumple $1/f_{\\text{eq}} = 1/f_1 + 1/f_2 - d/(f_1 f_2)$.',
          'En el diseño moderno de objetivos fotográficos, microscopios y cavidades láser, el trazado paraxial de múltiples superficies se sistematiza mediante matrices de transferencia de rayos $2\\times 2$ (matrices $ABCD$). Cada rayo en un plano transversal se representa por el vector columna $(y, \\theta)^T$ (altura sobre el eje óptico y ángulo paraxial). La propagación libre una distancia $d$ y la refracción en una lente delgada de focal $f$ corresponden a multiplicaciones matriciales simples cuyo determinante es igual a $n_1/n_2$.',
          'Los espejos esféricos cóncavos ($R > 0$, $f = R/2 > 0$) y convexos ($R < 0$, $f = R/2 < 0$) obedecen la misma ecuación paraxial $1/s + 1/s\' = 1/f$ y aumento $m = -s\'/s$, con la ventaja decisiva de no presentar aberración cromática porque la ley de reflexión es independiente de $\\lambda$. Por esta razón todos los grandes telescopios astronómicos modernos son reflectores y emplean espejos primarios parabólicos que eliminan además la aberración esférica para rayos paralelos al eje.',
        ],
        extraEquations: [
          {
            label: 'Matrices paraxiales $ABCD$ de traslación y lente delgada',
            latex: '\\begin{pmatrix} y_2 \\\\ \\theta_2 \\end{pmatrix} = \\begin{pmatrix} 1 & d \\\\ 0 & 1 \\end{pmatrix}\\begin{pmatrix} y_1 \\\\ \\theta_1 \\end{pmatrix}, \\qquad M_{\\text{lente}} = \\begin{pmatrix} 1 & 0 \\\\ -1/f & 1 \\end{pmatrix}',
            note: 'El sistema compuesto de $N$ elementos se obtiene multiplicando sus matrices en orden inverso: $M_{\\text{tot}} = M_N \\cdots M_2 M_1$.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 15.2',
            diagram: 'diag-ch15-ray-tracing',
            alt: 'Diagrama de trazado de tres rayos principales a través de una lente delgada convergente formando una imagen real invertida',
            caption:
              'Trazado paraxial de rayos en una lente convergente ($f > 0$, $s > 2f$): el rayo paralelo pasa por el foco imagen $F\'$, el rayo central atraviesa el vértice sin desviarse y el rayo focal emerge paralelo, convergiendo en la imagen real invertida.',
          },
        ],
        extraExamples: [
          {
            id: 'ex-15-2',
            number: 'Ejemplo 15.2',
            title: 'Sistema de dos lentes separadas (teleobjetivo simple)',
            statement:
              'Una lente convergente de $f_1 = +20.0\\ \\text{cm}$ se coloca a $d = 12.0\\ \\text{cm}$ delante de una lente divergente de $f_2 = -15.0\\ \\text{cm}$. Para un objeto muy lejano ($s_1 \\to \\infty$), determina la posición final de la imagen respecto a la segunda lente y la distancia focal efectiva del sistema.',
            steps: [
              {
                title: 'Localizar la imagen intermedia de la primera lente',
                explanation: 'Rayos paralelos convergen en el foco de la lente 1, a $s_1\' = +20.0\\ \\text{cm}$, es decir, $8.0\\ \\text{cm}$ detrás de la lente 2 (objeto virtual $s_2 = -8.0\\ \\text{cm}$).',
                latex: 's_2 = d - s_1\' = 12.0 - 20.0 = -8.0\\ \\text{cm}',
              },
              {
                title: 'Aplicar la ecuación de lentes delgadas a la segunda lente y hallar $f_{\\text{eq}}$',
                explanation: 'Resolvemos $1/s_2\' = 1/f_2 - 1/s_2$ y calculamos la focal efectiva del conjunto.',
                latex: '\\frac{1}{s_2\'} = \\frac{1}{-15.0} - \\frac{1}{-8.0} = +0.0583\\ \\text{cm}^{-1} \\implies s_2\' = +17.1\\ \\text{cm}, \\qquad f_{\\text{eq}} = \\frac{f_1 f_2}{f_1 + f_2 - d} = +42.9\\ \\text{cm}',
              },
            ],
            finalAnswerLatex: 's_2\' = +17.1\\ \\text{cm}, \\quad f_{\\text{eq}} = +42.9\\ \\text{cm}',
          },
        ],
      },
      'sec-15-4': {
        extraParagraphs: [
          'En los instrumentos visuales como el microscopio compuesto y el telescopio astronómico, lo que percibe la retina depende del ángulo subtendido por la imagen final. El microscopio compuesto combina un objetivo de focal muy corta ($f_{\\text{obj}} \\sim 2\\text{–}16\\ \\text{mm}$) que forma una imagen real ampliada a longitud de tubo $L$ con un ocular que actúa como lupa ($M_{\\text{oc}} = 25\\ \\text{cm}/f_{\\text{oc}}$), dando un aumento angular total $M = -(L/f_{\\text{obj}})(25\\ \\text{cm}/f_{\\text{oc}})$. En el telescopio refractor de Kepler ajustado para visión relajada al infinito, los focos internos coinciden ($d = f_{\\text{obj}} + f_{\\text{oc}}$) y el aumento angular vale $M = -f_{\\text{obj}}/f_{\\text{oc}}$.',
          'El ojo humano funciona como un sistema de dos lentes (córnea de $\\sim 43\\ \\text{D}$ y cristalino deformable de $\\sim 17\\text{–}29\\ \\text{D}$) que ajusta su focal mediante acomodación muscular entre el punto remoto y el punto próximo ($\\approx 25\\ \\text{cm}$ en adultos jóvenes). En la miopía el globo ocular es demasiado largo y los rayos paralelos enfocan delante de la retina, corrigiéndose con una lente divergente ($f < 0$); en la hipermetropía enfocan detrás de la retina y se corrigen con una lente convergente ($f > 0$).',
          'Más allá de la aproximación paraxial ($\\sin\\theta \\approx \\theta - \\theta^3/6$), los términos de tercer orden producen las cinco aberraciones monocromáticas de Seidel: aberración esférica (rayos marginales enfocan más cerca que los paraxiales), coma (manchas en forma de cometa fuera del eje), astigmatismo (foco distinto en planos tangencial y sagital), curvatura de campo de Petzval y distorsión (cojín o barril). Reducir la abertura del diafragma (aumentar el número $f/\\# = f/D$) atenúa fuertemente las aberraciones geométricas, pero demasiado cierre introduce difracción, tema central del Capítulo 16.',
        ],
        extraEquations: [
          {
            label: 'Aumento del microscopio compuesto, telescopio refractor y número $f$',
            latex: 'M_{\\text{mic}} = -\\frac{L}{f_{\\text{obj}}}\\frac{25\\ \\text{cm}}{f_{\\text{oc}}}, \\qquad M_{\\text{tel}} = -\\frac{f_{\\text{obj}}}{f_{\\text{oc}}}, \\qquad f/\\# = \\frac{f}{D}',
            note: 'La irradiancia en el sensor fotográfico es inversamente proporcional al cuadrado del número $f$: $I \\propto (f/\\#)^{-2}$.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 15.3',
            src: '/src/assets/images/home_theory_1797507799103.jpg',
            alt: 'Elementos ópticos y montaje geométrico de precisión en laboratorio con luz controlada',
            caption:
              'Control de trayectoria y abertura en bancos ópticos: limitar la apertura del haz controla simultáneamente la profundidad de campo y las aberraciones de Seidel fuera del régimen paraxial.',
          },
        ],
      },
    },
    extraSections: [
      {
        id: 'sec-15-5',
        number: '15.5',
        title: 'Fotometría básica, diafragmas y profundidad de campo',
        paragraphs: [
          'En cámaras fotográficas, telescopios y sistemas de visión por computadora (como los utilizados en el Laboratorio de ArtPhysics para seguir trayectorias de proyectiles), la calidad de la imagen depende tanto de la distancia focal como del diafragma de apertura. El diafragma limita el diámetro útil $D$ del haz que entra desde un punto del objeto y define el número $f$ ($N = f/D$). Cada paso estándar en la escala de diafragmas ($f/2, f/2.8, f/4, f/5.6, f/8$) multiplica $N$ por $\\sqrt{2}$ y reduce exactamente a la mitad el área de entrada y el flujo luminoso sobre el sensor.',
          'Cuando un punto objeto no está exactamente en el plano enfocado $s_0$, su haz intersecta el plano del sensor formando un disco borroso llamado círculo de confusión de diámetro $c$. Si $c$ es menor que el tamaño de píxel del sensor (o que el límite angular del ojo), el objeto se percibe nítido. El intervalo de distancias $[s_{\\text{cerc}}, s_{\\text{lej}}]$ que cumple este criterio constituye la profundidad de campo, que aumenta al cerrar el diafragma (mayor $N$), al acortar la focal $f$ y al enfocar a mayor distancia $s_0$.',
          'Esta relación tiene una consecuencia práctica directa en videogrametría de laboratorio: al grabar el movimiento de un cuerpo en un plano calibrado, elegir buena iluminación para cerrar el diafragma a $f/5.6\\text{–}f/8$ mantiene todo el volumen de movimiento enfocado y minimiza el error de localización del centroide en cada fotograma.',
        ],
        equations: [
          {
            label: 'Distancia hiperfocal aproximada en óptica fotográfica',
            latex: 'H \\approx \\frac{f^2}{N\\,c}, \\qquad s_{\\text{cerc}} = \\frac{H s_0}{H + s_0}, \\qquad s_{\\text{lej}} = \\frac{H s_0}{H - s_0} \\quad (s_0 < H)',
            note: 'Enfocando exactamente a la distancia hiperfocal $H$, todo queda nítido desde $H/2$ hasta el infinito.',
          },
        ],
        conceptCheck: {
          id: 'chk-15-2',
          question:
            'Si se cubre con un cartón opaco la mitad superior de una lente delgada convergente que forma la imagen real de una flecha luminosa en una pantalla, ¿qué sucede con la imagen?',
          options: [
            'Desaparece la mitad superior de la flecha',
            'Desaparece la mitad inferior de la flecha',
            'La flecha permanece completa, pero su brillo se reduce a la mitad',
            'La imagen se desplaza hacia abajo en la pantalla',
          ],
          correctIndex: 2,
          explanations: [
            'Cada punto de la flecha envía rayos a toda la superficie de la lente, no solo a su mitad correspondiente.',
            'La mitad inferior de la lente sigue refractando rayos provenientes tanto de la punta como de la base de la flecha.',
            'Correcto: todos los puntos del objeto iluminan la mitad descubierta de la lente, de modo que la imagen se forma completa con la mitad de flujo luminoso.',
            'Los rayos que atraviesan la lente obedecen las mismas leyes de refracción y convergen exactamente en el mismo punto.',
          ],
        },
      },
    ],
    extraCommonErrors: [
      {
        wrong: 'Usar el ángulo respecto a la superficie en lugar del ángulo respecto a la normal en la Ley de Snell.',
        why: 'Medir desde la superficie intercambia senos por cosenos y viola la condición de conservación de la componente tangencial del vector de onda.',
        fix: 'Traza siempre primero la recta normal perpendicular a la interfaz y mide $\\theta_1$ y $\\theta_2$ a partir de ella.',
      },
      {
        wrong: 'Ignorar la convención de signos de radios de curvatura $R_1, R_2$ o de imágenes virtuales ($s\' < 0$).',
        why: 'En una lente biconvexa, la primera cara tiene centro de curvatura a la derecha ($R_1 > 0$) y la segunda a la izquierda ($R_2 < 0$), de modo que $1/R_1 - 1/R_2 = 1/|R_1| + 1/|R_2|$.',
        fix: 'Comprueba siempre el signo esperado antes de calcular: una lente biconvexa en aire debe dar $f > 0$ y una imagen derecha del mismo lado del objeto debe dar $s\' < 0$.',
      },
    ],
    extraReferences: [
      {
        id: 'ref-pedrotti-ch15',
        citation: 'Pedrotti, F. L., Pedrotti, L. M. & Pedrotti, L. S. (2017). Introduction to Optics, 3rd ed., Cap. 2 y 18. Cambridge University Press.',
      },
    ],
  },

  'optics-diffraction': {
    readingMinutes: 36,
    sectionPatches: {
      'sec-16-1': {
        extraParagraphs: [
          'En el experimento de la doble rendija de Young, la aparición de franjas de interferencia estables exige coherencia espacial y temporal entre los haces procedentes de ambas rendijas. La longitud de coherencia temporal $L_c = c\\,\\tau_c \\approx \\lambda^2/\\Delta\\lambda$ mide la máxima diferencia de camino óptico para la cual los trenes de onda mantienen una relación de fase definida. Para una lámpara de vapor de sodio con ancho espectral $\\Delta\\lambda \\approx 0.6\\ \\text{nm}$ alrededor de $589\\ \\text{nm}$, $L_c$ es de apenas $0.6\\ \\text{mm}$; para un láser de helio-neón estabilizado supera decenas de metros.',
          'Cuando dos ondas monocromáticas de intensidades $I_1$ e $I_2$ y desfase $\\delta = (2\\pi/\\lambda)\\Delta r$ se superponen, la intensidad resultante es $I = I_1 + I_2 + 2\\sqrt{I_1 I_2}\\cos\\delta$. Para intensidades iguales ($I_1 = I_2 = I_0$), esta expresión se simplifica a $I(\\delta) = 4I_0\\cos^2(\\delta/2)$: en los máximos constructivos la intensidad cuadruplica la de una rendija individual, mientras que en los mínimos destructivos cae a cero, conservando la potencia total promediada sobre la pantalla ($\\langle 4I_0\\cos^2(\\delta/2) \\rangle = 2I_0$).',
          'En un experimento real con rendijas de anchura finita $a$ separadas una distancia $d$, el patrón observado es el producto del factor de interferencia de dos rendijas por la envolvente de difracción de una rendija individual: $I(\\theta) = I_{\\max}\\cos^2(\\beta)\\,[\\sin(\\alpha)/\\alpha]^2$, donde $\\beta = (\\pi d\\sin\\theta)/\\lambda$ y $\\alpha = (\\pi a\\sin\\theta)/\\lambda$. Cuando la razón $d/a$ es un entero $m$, el $m$-ésimo máximo de interferencia coincide exactamente con el primer cero de la envolvente de difracción y desaparece del patrón (órdenes faltantes) (Hecht, 2017).',
        ],
        extraEquations: [
          {
            label: 'Patrón combinado de doble rendija con anchura finita $a$ y longitud de coherencia',
            latex: 'I(\\theta) = I_{\\max}\\cos^2\\!\\left(\\frac{\\pi d\\sin\\theta}{\\lambda}\\right)\\left[\\frac{\\sin(\\pi a\\sin\\theta/\\lambda)}{\\pi a\\sin\\theta/\\lambda}\\right]^2, \\qquad L_c \\approx \\frac{\\lambda^2}{\\Delta\\lambda}',
            note: 'El contraste o visibilidad de franjas se define como $\\mathcal{V} = (I_{\\max} - I_{\\min})/(I_{\\max} + I_{\\min}) \\in [0, 1]$.',
          },
        ],
      },
      'sec-16-2': {
        extraParagraphs: [
          'En películas delgadas transparentes de espesor $t$ e índice $n_f$ depositadas sobre un sustrato de índice $n_s$, el desfase entre el rayo reflejado en la cara superior y el reflejado en la cara inferior combina la diferencia geométrica de camino óptico $2n_f t\\cos\\theta_t$ con eventuales saltos de fase de $\\pi$ radianes (equivalentes a $\\lambda/2$) cada vez que ocurre reflexión externa hacia un medio de mayor índice ($n_{\\text{inc}} < n_{\\text{trans}}$). Por eso una película de jabón en aire ($n_1 = 1 < n_f = 1.33 > n_2 = 1$) sufre un único salto de $\\pi$ y se ve oscura por reflexión cuando su espesor tiende a cero ($t \\ll \\lambda$).',
          'Los recubrimientos antirreflejantes de lentes ópticos colocan una capa de fluoruro de magnesio ($n_f = 1.38$) sobre vidrio ($n_s = 1.52$). Como ambos saltos ocurren hacia índices crecientes ($1 < 1.38 < 1.52$), ambos rayos sufren un cambio de fase de $\\pi$ y su desfase relativo proviene solo del espesor. Al elegir un cuarto de longitud de onda ($t = \\lambda / (4n_f)$), las reflexiones interfieren destructivamente; si además se cumple $n_f = \\sqrt{n_1 n_s}$, las amplitudes reflejadas son idénticas y la reflectancia se anula exactamente para esa longitud de onda.',
          'En el interferómetro de Michelson, un divisor de haz a $45^\\circ$ separa un haz en dos brazos perpendiculares terminados en espejos planos. Desplazar uno de los espejos una distancia $\\Delta d$ cambia el camino óptico de ida y vuelta en $2\\Delta d$, haciendo desfilar $N = 2\\Delta d / \\lambda$ franjas por el centro del detector. Esta sensibilidad submicrométrica sustenta desde la metrología láser de calibración industrial hasta los observatorios de ondas gravitacionales LIGO, cuyos brazos de $4\\ \\text{km}$ detectan deformaciones relativas $\\Delta L/L \\sim 10^{-21}$.',
        ],
        extraEquations: [
          {
            label: 'Recubrimiento antirreflejante ideal e interferómetro de Michelson',
            latex: 't_{\\text{AR}} = \\frac{\\lambda}{4 n_f}, \\quad n_f = \\sqrt{n_1 n_s}, \\qquad \\Delta d = N\\,\\frac{\\lambda}{2}',
            note: 'En el interferómetro de Fabry-Pérot de reflexiones múltiples, espejos de alta reflectancia estrechan las franjas logrando resoluciones espectrales $R > 10^6$.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 16.2',
            src: '/src/assets/images/ch17_michelson_interferometer_1797518377642.jpg',
            alt: 'Interferómetro óptico de Michelson sobre mesa óptica con divisor de haz láser verde y anillos concéntricos de interferencia',
            caption:
              'Interferómetro de Michelson con láser monocromático: los brazos ortogonales recombinan ambos frentes de onda en el divisor a $45^\\circ$, produciendo anillos circulares de igual inclinación cuya cuenta mide desplazamientos en unidades de $\\lambda/2$.',
          },
          {
            number: 'Figura 16.3',
            diagram: 'diag-ch16-thin-film',
            alt: 'Esquema de interferencia en una película delgada dieléctrica mostrando los rayos reflejados en las caras superior e inferior y los cambios de fase',
            caption:
              'Geometría de interferencia en películas delgadas: la diferencia de camino óptico $2 n_f t \\cos\\theta_t$ sumada a los posibles saltos de fase de $\\pi$ en reflexiones con $n_1 < n_2$ determina si la luz reflejada refuerza o se cancela.',
          },
        ],
        extraExamples: [
          {
            id: 'ex-16-2',
            number: 'Ejemplo 16.2',
            title: 'Espesor mínimo de un recubrimiento antirreflejante de $\\text{MgF}_2$',
            statement:
              'Se deposita una película de fluoruro de magnesio ($n_f = 1.38$) sobre un lente de vidrio crown ($n_s = 1.52$) para suprimir la reflexión de luz verde de $\\lambda = 550\\ \\text{nm}$ a incidencia normal en aire ($n_0 = 1.00$). Calcula el espesor mínimo $t$ de la capa y verifica si la longitud de onda del aire cambia dentro de la película.',
            steps: [
              {
                title: 'Contar los cambios de fase por reflexión en ambas interfaces',
                explanation: 'Como $1.00 < 1.38 < 1.52$, ambos rayos sufren un salto de fase de $\\pi$, por lo que el salto neto relativo es cero.',
                latex: '\\Delta\\phi_{\\text{ref}} = \\pi - \\pi = 0',
              },
              {
                title: 'Imponer interferencia destructiva de primer orden ($m = 0$)',
                explanation: 'Exigimos que el camino óptico de ida y vuelta $2 n_f t$ iguale media longitud de onda en vacío.',
                latex: '2 n_f t = \\frac{\\lambda}{2} \\implies t = \\frac{\\lambda}{4 n_f} = \\frac{550\\ \\text{nm}}{4(1.38)} = 99.6\\ \\text{nm}',
              },
            ],
            finalAnswerLatex: 't_{\\min} = 99.6\\ \\text{nm} \\approx 100\\ \\text{nm}',
          },
        ],
      },
      'sec-16-3': {
        extraParagraphs: [
          'La difracción de Fraunhofer ocurre en el régimen de campo lejano, cuando la distancia $L$ entre la abertura de tamaño $a$ y la pantalla cumple la condición de número de Fresnel pequeño: $N_F = a^2 / (\\lambda L) \\ll 1$ (o mediante una lente convergente que proyecta el infinito en su plano focal). En este límite, la amplitud del campo eléctrico difractado en función de la frecuencia espacial $k_x = (2\\pi/\\lambda)\\sin\\theta$ coincide matemáticamente con la transformada de Fourier bidimensional de la función de transmisión de la abertura.',
          'Para una rendija única de anchura $a$, el máximo central tiene el doble de anchura que los máximos secundarios y contiene más del $90\\%$ de la energía transmitida; el primer máximo secundario (en $\\alpha \\approx 1.43\\pi$) posee apenas $4.7\\%$ de la intensidad central. Cuando en lugar de una sola rendija se iluminan $N$ rendijas equidistantes separadas una distancia $d$ (rejilla de difracción), los máximos principales permanecen en $d\\sin\\theta = m\\lambda$, pero su intensidad crece como $N^2$ y su anchura angular se estrecha como $1/N$, permitiendo separar longitudes de onda muy próximas.',
          'El poder resolutivo cromático de una rejilla de difracción con $N$ surcos iluminados observada en el orden $m$ vale $R = \\lambda/\\Delta\\lambda = m N$. Por ejemplo, para distinguir el doblete amarillo del sodio ($\\lambda_1 = 589.0\\ \\text{nm}$, $\\lambda_2 = 589.6\\ \\text{nm}$, $R \\approx 982$) en el primer orden ($m = 1$) basta iluminar al menos $N = 982$ surcos de la rejilla, independientemente del espaciado $d$ siempre que $m = 1$ sea geométricamente accesible ($d > \\lambda$).',
        ],
        extraEquations: [
          {
            label: 'Poder resolutivo de una rejilla de difracción y ley de Bragg en cristales',
            latex: 'R = \\frac{\\lambda}{\\Delta\\lambda} = m N, \\qquad 2 d\\sin\\theta = m\\lambda \\quad (m = 1, 2, 3, \\dots)',
            note: 'En cristalografía de rayos X, la ley de Bragg usa los planos atómicos periódicos ($d \\sim 0.1\\text{–}0.3\\ \\text{nm}$) como una rejilla 3D natural.',
          },
        ],
      },
      'sec-16-4': {
        extraParagraphs: [
          'Cuando un frente de onda plano atraviesa una abertura circular de diámetro $D$, la integral de difracción bidimensional en coordenadas polares conduce a la función de Bessel de primera especie de orden uno $J_1(u)$, dando el patrón de discos concéntricos conocido como disco de Airy: $I(\\theta) = I_0 [2 J_1(u)/u]^2$ con $u = (\\pi D\\sin\\theta)/\\lambda$. El primer cero de $J_1(u)$ ocurre en $u_1 = 3.8317$, lo que produce directamente el célebre factor numérico $3.8317/\\pi = 1.2197 \\approx 1.22$ del criterio de resolución de Rayleigh: $\\theta_{\\min} = 1.22\\lambda/D$.',
          'El límite de difracción explica por qué aumentar el aumento de un microscopio óptico más allá de unos $1000\\times$ produce "aumento vacío" sin revelar nuevos detalles. Ernst Abbe demostró que la mínima separación resoluble entre dos puntos bajo un microscopio con apertura numérica $\\text{NA} = n\\sin\\alpha$ es $d_{\\min} = 0.61\\lambda/\\text{NA}$. Empleando aceite de inmersión ($n \\approx 1.52$) y luz azul ($\\lambda \\approx 450\\ \\text{nm}$), el límite óptico clásico se sitúa alrededor de $200\\ \\text{nm}$; para observar virus o átomos se requieren longitudes de onda de De Broglie mucho menores en microscopios electrónicos.',
          'En radioastronomía, donde las longitudes de onda son de centímetros o metros, una sola antena parabólica tendría una resolución angular muy pobre. La interferometría de muy larga base (VLBI) combina las señales registradas coherentemente por radiotelescopios separados miles de kilómetros (una línea de base efectiva $D$ del tamaño de la Tierra), logrando resoluciones de decenas de microsegundos de arco con las que el Event Horizon Telescope obtuvo imágenes directas de la sombra de agujeros negros supermasivos.',
        ],
        extraEquations: [
          {
            label: 'Patrón de Airy y límite de resolución de Abbe en microscopía',
            latex: 'I(\\theta) = I_0\\left[\\frac{2 J_1(u)}{u}\\right]^2, \\quad u = \\frac{\\pi D\\sin\\theta}{\\lambda}, \\qquad d_{\\min} = \\frac{0.61\\,\\lambda}{n\\sin\\alpha}',
            note: 'El $83.8\\%$ de toda la luz que atraviesa la abertura circular se concentra dentro del disco central de Airy.',
          },
        ],
      },
    },
    extraSections: [
      {
        id: 'sec-16-5',
        number: '16.5',
        title: 'Principio de Babinet, difracción de rayos X y holografía',
        paragraphs: [
          'El principio de Babinet establece que dos pantallas complementarias (como un pequeño disco opaco de diámetro $D$ y una abertura circular del mismo diámetro $D$) producen exactamente el mismo patrón de difracción de Fraunhofer en todos los puntos fuera del eje directo ($\\theta \\neq 0$). Esto se deduce porque la suma de los campos transmitidos por ambas pantallas reconstruye el frente de onda sin obstáculos, cuyo campo fuera del haz incidente es nulo; en consecuencia $E_1(\\theta) = -E_2(\\theta)$ y sus intensidades $|E|^2$ coinciden. Así puede medirse el grosor de un cabello humano iluminándolo con un puntero láser y aplicando la misma fórmula $a\\sin\\theta = m\\lambda$ de una rendija.',
          'En 1912 Max von Laue y William y Lawrence Bragg extendieron la difracción de ondas a los rayos X ($\\lambda \\sim 0.05\\text{–}0.2\\ \\text{nm}$) incidiendo sobre cristales sólidos. Los planos atómicos paralelos separados una distancia $d$ reflejan constructivamente los rayos X cuando satisfacen $2d\\sin\\theta = m\\lambda$. El análisis de los patrones de difracción de rayos X permitió descifrar desde la estructura cúbica del cloruro de sodio hasta la doble hélice del ADN en 1953 (Fotografía 51 de Rosalind Franklin).',
          'Mientras una fotografía convencional registra únicamente la distribución de intensidad $|E|^2$ (perdiendo toda la información de fase y profundidad), un holograma de Dennis Gabor registra el patrón de interferencia entre el haz dispersado por el objeto y un haz de referencia coherente. Al iluminar la placa revelada nuevamente con el haz de referencia, la difracción reconstruye tanto la amplitud como la fase original del frente de onda tridimensional.',
        ],
        equations: [
          {
            label: 'Relación de campos complementarios de Babinet (fuera del eje $\\theta \\neq 0$)',
            latex: 'E_{\\text{abertura}}(\\theta) + E_{\\text{obstáculo}}(\\theta) = 0 \\implies I_{\\text{abertura}}(\\theta) = I_{\\text{obstáculo}}(\\theta)',
            note: 'Medir el primer mínimo de difracción de un cabello bajo un láser de $650\\ \\text{nm}$ permite determinar su diámetro con error menor al $5\\%$.',
          },
        ],
        conceptCheck: {
          id: 'chk-16-2',
          question:
            'Un experimento de doble rendija de Young en aire se sumerge por completo en agua ($n = 1.33$) manteniendo la misma fuente láser de frecuencia fija. ¿Qué ocurre con la separación entre franjas brillantes consecutivas $\\Delta y$?',
          options: [
            'Aumenta un factor $1.33$',
            'Disminuye dividiéndose por $1.33$',
            'Permanece invariable porque la frecuencia no cambia',
            'Desaparecen todas las franjas de interferencia',
          ],
          correctIndex: 1,
          explanations: [
            'La longitud de onda se acorta en el agua, no se alarga.',
            'Correcto: dentro del agua la longitud de onda disminuye a $\\lambda_{\\text{agua}} = \\lambda_0 / n$, por lo que la separación $\\Delta y = \\lambda L / d$ se reduce en el mismo factor $1/1.33$.',
            'Aunque la frecuencia $f$ permanece constante, el patrón espacial depende de $\\lambda = v/f$.',
            'Las franjas siguen formándose con total claridad, solo más juntas entre sí.',
          ],
        },
      },
    ],
    extraCommonErrors: [
      {
        wrong: 'Confundir la condición de mínimos de una sola rendija ($a\\sin\\theta = m\\lambda$) con la de máximos de doble rendija ($d\\sin\\theta = m\\lambda$).',
        why: 'Ambas fórmulas tienen el mismo aspecto algebraico $L\\sin\\theta = m\\lambda$, pero en una rendija única dan ceros de intensidad (con $m \\neq 0$) y en doble rendija o rejilla dan máximos constructivos.',
        fix: 'Recuerda siempre que $m = 0$ es el máximo central en ambos casos; para rendija única $m = \\pm 1, \\pm 2$ son mínimos, mientras que para interferencia de rendijas son máximos.',
      },
      {
        wrong: 'Olvidar dividir la longitud de onda en vacío por el índice de refracción $n_f$ de la película delgada.',
        why: 'El número de ciclos acumulados dentro del medio depende de $\\lambda_f = \\lambda_0 / n_f$, equivalente a multiplicar el espesor geométrico por $n_f$.',
        fix: 'Trabaja sistemáticamente en camino óptico $2 n_f t \\cos\\theta_t$ comparado con múltiplos de $\\lambda_0$.',
      },
    ],
    extraReferences: [
      {
        id: 'ref-born-wolf-ch16',
        citation: 'Born, M. & Wolf, E. (1999). Principles of Optics, 7th ed., Cap. 7 y 8. Cambridge University Press.',
      },
    ],
  },

  'modern-relativity-quantum': {
    readingMinutes: 38,
    sectionPatches: {
      'sec-17-1': {
        extraParagraphs: [
          'En 1887, Albert Michelson y Edward Morley utilizaron un interferómetro montado sobre una losa de piedra flotando en mercurio para detectar el movimiento de la Tierra a través del supuesto éter luminífero. Al girar el aparato $90^\\circ$, esperaban un corrimiento de unas $0.4$ franjas debido a la velocidad orbital terrestre de $30\\ \\text{km/s}$; sin embargo, el corrimiento medido fue nulo dentro de la incertidumbre experimental. Albert Einstein resolvió este resultado en 1905 elevando la constancia de la rapidez de la luz $c$ a postulado universal y abandonando el tiempo absoluto de Newton.',
          'Hermann Minkowski reformuló en 1908 las transformaciones de Lorentz en el lenguaje geométrico del espacio-tiempo de cuatro dimensiones. Entre dos sucesos cualesquiera separados por $(\\Delta t, \\Delta x, \\Delta y, \\Delta z)$, el intervalo espacio-temporal $(\\Delta s)^2 = c^2(\\Delta t)^2 - (\\Delta x)^2 - (\\Delta y)^2 - (\\Delta z)^2$ permanece estrictamente invariante para todos los observadores inerciales. Si $(\\Delta s)^2 > 0$ (intervalo de tipo tiempo), un suceso puede causar físicamente al otro y todos los observadores coinciden en su orden temporal; si $(\\Delta s)^2 = 0$ (tipo luz), solo una señal luminosa los conecta; si $(\\Delta s)^2 < 0$ (tipo espacio), ningún vínculo causal es posible y existen observadores para los cuales el orden temporal se invierte.',
          'Al dividir los diferenciales de las transformaciones de Lorentz se deduce la ley relativista de adición de velocidades colineales $u_x = (u_x\' + v)/(1 + u_x\' v/c^2)$. Si un cohete que viaja a $0.8c$ dispara un haz láser hacia adelante ($u_x\' = c$), la fórmula entrega exactamente $u_x = (c + 0.8c)/(1 + 0.8) = c$, preservando automáticamente el límite cósmico de velocidad. En la tecnología moderna, los satélites del sistema GPS deben corregir tanto la dilatación temporal cinemática ($-7.2\\ \\mu\\text{s/día}$) como el corrimiento gravitacional predicho por la relatividad general ($+45.9\\ \\mu\\text{s/día}$); sin esta corrección neta de $+38.7\\ \\mu\\text{s/día}$, los receptores acumularían un error de posicionamiento superior a $11\\ \\text{km}$ diarios (Taylor y Wheeler, 1992).',
        ],
        extraEquations: [
          {
            label: 'Intervalo invariante de Minkowski y adición relativista de velocidades',
            latex: '(\\Delta s)^2 = c^2(\\Delta t)^2 - (\\Delta x)^2 - (\\Delta y)^2 - (\\Delta z)^2, \\qquad u_x = \\frac{u_x\' + v}{1 + u_x\' v / c^2}',
            note: 'El tiempo propio medido por un reloj que viaja entre dos sucesos de tipo tiempo es $\\Delta\\tau = \\Delta s / c$.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 17.1',
            src: '/src/assets/images/ch17_michelson_interferometer_1797518377642.jpg',
            alt: 'Interferómetro de Michelson de laboratorio con brazos perpendiculares iluminados por haz láser verde y franjas de interferencia',
            caption:
              'Geometría del experimento de Michelson-Morley: comparar los tiempos de ida y vuelta de la luz en dos brazos perpendiculares demostró que la rapidez $c$ es isotrópica e independiente del movimiento orbital de la Tierra.',
          },
          {
            number: 'Figura 17.2',
            diagram: 'diag-ch17-minkowski-cone',
            alt: 'Diagrama espacio-temporal de Minkowski mostrando los ejes ct y x, el cono de luz a 45 grados y una línea de universo de una partícula masiva',
            caption:
              'Estructura causal en un diagrama de Minkowski ($ct$ frente a $x$): las señales luminosas trazan diagonales a $\\pm 45^\\circ$ que separan el futuro y pasado causales (tipo tiempo) de las regiones causalmente desconectadas (tipo espacio).',
          },
        ],
      },
      'sec-17-2': {
        extraParagraphs: [
          'En mecánica relativista, la conservación del cuadrimomento $(E/c, \\vec{p})$ en colisiones entre observadores inerciales exige definir $\\vec{p} = \\gamma m\\vec{v}$ y $E = \\gamma m c^2 = K + mc^2$. Al eliminar la rapidez $v$ entre ambas expresiones se obtiene la relación fundamental energía-momento $E^2 = (pc)^2 + (mc^2)^2$, que es un invariante de Lorentz válido tanto para partículas masivas como para partículas sin masa en reposo. Para un fotón ($m = 0$), la ecuación se reduce directamente a $E = pc$, confirmando por qué la luz transporta momento lineal $p = E/c$ y ejerce presión de radiación.',
          'La equivalencia masa-energía $E_0 = mc^2$ significa que toda forma de energía interna (térmica, química o nuclear) contribuye a la masa inercial de un sistema compuesto. En las reacciones químicas ordinarias, el cambio de energía es del orden de unos pocos electronvoltios por molécula, por lo que $\\Delta m / m \\sim 10^{-10}$ resulta indetectable con balanzas convencionales. En las reacciones nucleares, en cambio, las energías de enlace alcanzan varios megaelectronvoltios ($\\text{MeV}$) por nucleón: la fusión de cuatro protones en un núcleo de helio-4 en el núcleo solar convierte el $0.7\\%$ de la masa en energía radiada ($26.7\\ \\text{MeV}$ por núcleo formado), haciendo que el Sol pierda unos $4.3\\times 10^9\\ \\text{kg}$ de masa cada segundo.',
          'En aceleradores de partículas como el Gran Colisionador de Hadrones (LHC), donde los protones ($mc^2 = 938.3\\ \\text{MeV}$) se aceleran hasta $E = 6.8\\ \\text{TeV}$ ($\\gamma \\approx 7250$), la rapidez ya alcanza $0.999\\,999\\,990\\,5\\,c$: seguir inyectando energía apenas incrementa $v$, pero hace crecer $\\gamma$ y el momento $p \\approx E/c$ de forma casi lineal, aumentando el radio de curvatura magnético requerido $R = p/(qB)$ hasta varios kilómetros.',
        ],
        extraEquations: [
          {
            label: 'Energía cinética relativista y límite ultrarrelativista ($E \\gg mc^2$)',
            latex: 'K = (\\gamma - 1)mc^2, \\qquad E^2 = (pc)^2 + (mc^2)^2, \\qquad R_{\\text{sinc}} = \\frac{\\gamma m v}{|q|B} = \\frac{p}{|q|B}',
            note: 'Para $v \\ll c$, la expansión $\\gamma = 1 + \\frac{1}{2}(v/c)^2 + \\frac{3}{8}(v/c)^4 + \\cdots$ recupera $K \\approx \\frac{1}{2}mv^2$.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 17.3',
            src: '/src/assets/images/ch13_lorentz_beam_coil_1797518378391.jpg',
            alt: 'Haz circular de electrones en un campo magnético uniforme dentro de bobinas de Helmholtz',
            caption:
              'Dinámica relativista en campos magnéticos: a altas energías la inercia efectiva crece como $\\gamma m$, incrementando el radio de curvatura $r = \\gamma m v/(eB)$ y disminuyendo la frecuencia de giro ciclotrónica $\\omega_c = eB/(\\gamma m)$.',
          },
        ],
      },
      'sec-17-3': {
        extraParagraphs: [
          'La física cuántica nació de tres anomalías experimentales que la electrodinámica clásica no podía explicar: la radiación del cuerpo negro (resuelta por Max Planck en 1900 al cuantizar los intercambios de energía de los osciladores de las paredes en múltiplos de $hf$), el efecto fotoeléctrico (explicado por Einstein en 1905 mediante fotones de energía $E = hf$) y la dispersión de rayos X por electrones libres medida por Arthur Compton en 1923.',
          'En el efecto Compton, un fotón de rayos X de longitud de onda $\\lambda$ choca elásticamente contra un electrón casi en reposo y sale desviado un ángulo $\\theta$ con una longitud de onda mayor $\\lambda\'$. La teoría ondulatoria clásica predecía que la luz dispersada conservaría exactamente la misma frecuencia incidente. Aplicando conservación relativista de energía y momento a la colisión fotón-electrón se deduce $\\lambda\' - \\lambda = (h / m_e c)(1 - \\cos\\theta)$, donde $\\lambda_C = h/(m_e c) = 2.426\\ \\text{pm}$ es la longitud de onda de Compton del electrón. Este resultado probó de manera definitiva que el fotón posee momento lineal discreto $p = h/\\lambda$.',
          'En 1913 Niels Bohr combinó la cuantización de la energía con el modelo nuclear de Rutherford imponiendo que el momento angular orbital del electrón en el átomo de hidrógeno solo adopte múltiplos enteros de $\\hbar = h/(2\\pi)$: $L = n\\hbar$. Aunque sustituido posteriormente por la mecánica cuántica ondulatoria de Schrödinger, el modelo de Bohr predijo con exactitud los niveles de energía $E_n = -13.6\\ \\text{eV}/n^2$ y la constante empírica de Rydberg de las líneas espectrales del hidrógeno (Tipler y Llewellyn, 2012).',
        ],
        extraEquations: [
          {
            label: 'Corrimiento de Compton y niveles de energía del átomo de hidrógeno',
            latex: '\\Delta\\lambda = \\lambda\' - \\lambda = \\frac{h}{m_e c}(1 - \\cos\\theta), \\qquad E_n = -\\frac{13.6\\ \\text{eV}}{n^2} \\quad (n = 1, 2, 3, \\dots)',
            note: 'El máximo corrimiento de Compton ocurre en retrodispersión ($\\theta = 180^\\circ$) y vale $2\\lambda_C = 4.85\\ \\text{pm}$.',
          },
        ],
        extraExamples: [
          {
            id: 'ex-17-2',
            number: 'Ejemplo 17.2',
            title: 'Dispersión de Compton de rayos X a $90^\\circ$',
            statement:
              'Un fotón de rayos X de longitud de onda $\\lambda = 0.0500\\ \\text{nm}$ ($50.0\\ \\text{pm}$) se dispersa a $\\theta = 90^\\circ$ tras chocar con un electrón libre en reposo. Calcula la longitud de onda del fotón dispersado y la energía cinética transferida al electrón.',
            steps: [
              {
                title: 'Aplicar la fórmula de Compton con $\\cos 90^\\circ = 0$',
                explanation: 'Con $\\lambda_C = 2.426\\ \\text{pm}$, el incremento de longitud de onda coincide con una longitud de Compton.',
                latex: '\\lambda\' = \\lambda + \\lambda_C(1 - 0) = 50.0\\ \\text{pm} + 2.43\\ \\text{pm} = 52.43\\ \\text{pm}',
              },
              {
                title: 'Calcular la energía cinética del electrón por conservación de energía',
                explanation: 'Usamos $hc = 1239.8\\ \\text{eV}\\cdot\\text{nm} = 1.240\\times 10^6\\ \\text{eV}\\cdot\\text{pm}$ y restamos $E - E\'$.',
                latex: 'K_e = hc\\left(\\frac{1}{\\lambda} - \\frac{1}{\\lambda\'}\\right) = (1.240\\times 10^6)\\left(\\frac{1}{50.0} - \\frac{1}{52.43}\\right) = 1.15\\times 10^3\\ \\text{eV} = 1.15\\ \\text{keV}',
              },
            ],
            finalAnswerLatex: '\\lambda\' = 52.4\\ \\text{pm}, \\quad K_e = 1.15\\ \\text{keV}',
          },
        ],
      },
      'sec-17-4': {
        extraParagraphs: [
          'La hipótesis de ondas de materia de Louis de Broglie ($\\lambda = h/p$) fue confirmada directamente en 1927 por Clinton Davisson y Lester Germer al observar máximos de difracción de Bragg en un haz de electrones de $54\\ \\text{eV}$ reflejados en un monocristal de níquel, y de forma independiente por George Paget Thomson difractando electrones a través de láminas delgadas metálicas. Para un electrón no relativista acelerado a través de un potencial $V_a$ en voltios, su longitud de onda vale $\\lambda \\approx 1.226/\\sqrt{V_a}\\ \\text{nm}$: a $100\\ \\text{kV}$ alcanza pocos picómetros, fundamento de los microscopios electrónicos de transmisión.',
          'Erwin Schrödinger formuló en 1926 la ecuación diferencial que gobierna la función de onda $\\psi(x, t)$ de una partícula en un potencial $V(x)$: $-(\\hbar^2 / 2m)\\,(d^2\\psi/dx^2) + V(x)\\psi = E\\psi$ en estados estacionarios. Max Born estableció que $|\\psi(x, t)|^2\\,dx$ da la densidad de probabilidad de encontrar la partícula en $[x, x + dx]$. Al confinar una partícula de masa $m$ en un pozo infinito unidimensional de anchura $L$ ($\\psi(0) = \\psi(L) = 0$), las condiciones de contorno seleccionan ondas estacionarias idénticas a las de una cuerda tensa ($\\psi_n = \\sqrt{2/L}\\sin(n\\pi x/L)$), cuantizando automáticamente la energía en $E_n = n^2 h^2 / (8mL^2)$.',
          'En particular, el estado fundamental ($n = 1$) posee una energía de punto cero estrictamente positiva $E_1 = h^2/(8mL^2) > 0$, exigida por el principio de incertidumbre de Heisenberg $\\Delta x\\,\\Delta p_x \\ge \\hbar/2$: confinar la partícula a una región $\\Delta x \\sim L$ impone un momento mínimo no nulo y prohíbe el reposo absoluto. Asimismo, cuando una partícula enfrenta una barrera de potencial de altura $V_0 > E$ y espesor finito $a$, su función de onda no se anula en la frontera sino que decae exponencialmente como $e^{-\\kappa x}$ dentro de la barrera y reaparece al otro lado con probabilidad de transmisión finita (efecto túnel cuántico).',
        ],
        extraEquations: [
          {
            label: 'Ecuación de Schrödinger estacionaria 1D y niveles del pozo infinito',
            latex: '-\\frac{\\hbar^2}{2m}\\frac{d^2\\psi}{dx^2} + V(x)\\psi = E\\psi, \\qquad E_n = \\frac{n^2 h^2}{8 m L^2} = \\frac{n^2 \\pi^2 \\hbar^2}{2 m L^2}',
            note: 'El efecto túnel explica la desintegración radiactiva alfa, la fusión nuclear estelar y el microscopio de efecto túnel (STM).',
          },
        ],
      },
    },
    extraSections: [
      {
        id: 'sec-17-5',
        number: '17.5',
        title: 'Efecto túnel, espín y principio de exclusión de Pauli',
        paragraphs: [
          'En la región clásicamente prohibida de una barrera rectangular de altura $V_0 > E$ y espesor $a$, la constante de atenuación espacial vale $\\kappa = \\sqrt{2m(V_0 - E)}/\\hbar$, y la probabilidad de transmisión por efecto túnel para barreras gruesas ($\\kappa a \\gg 1$) escala exponencialmente como $T \\approx \\exp(-2\\kappa a)$. En el microscopio de efecto túnel (STM), la corriente túnel entre una punta metálica y una muestra conductora cambia en un orden de magnitud al variar la separación vertical en apenas $0.1\\ \\text{nm}$, permitiendo cartografiar átomos individuales sobre una superficie.',
          'En 1922 Otto Stern y Walther Gerlach enviaron un haz de átomos de plata neutros a través de un campo magnético no uniforme y observaron que el haz se dividía en exactamente dos manchas discretas en lugar de una banda continua. Este resultado reveló que el electrón posee un momento angular intrínseco cuantizado llamado espín ($s = 1/2$, con proyecciones $m_s = \\pm 1/2$), sin análogo en la rotación clásica de una esfera sólida.',
          'Wolfgang Pauli formuló en 1925 el principio de exclusión que gobierna a todos los fermiones (partículas de espín semientero como electrones, protones y neutrones): dos fermiones idénticos no pueden ocupar el mismo estado cuántico caracterizado por los cuatro números cuánticos $(n, l, m_l, m_s)$. Este principio ordena las capas electrónicas de la tabla periódica, explica la rigidez de la materia sólida y sostiene a las estrellas enanas blancas frente al colapso gravitacional mediante la presión de degeneración electrónica.',
        ],
        equations: [
          {
            label: 'Transmisión por efecto túnel y proyección del espín electrónico',
            latex: 'T \\sim e^{-2\\kappa a}, \\quad \\kappa = \\frac{\\sqrt{2m(V_0 - E)}}{\\hbar}, \\qquad S_z = \\pm\\frac{1}{2}\\hbar',
            note: 'A diferencia de los fermiones, los bosones (espín entero, como los fotones) pueden condensarse masivamente en el mismo estado cuántico (láseres y condensados de Bose-Einstein).',
          },
        ],
        conceptCheck: {
          id: 'chk-17-2',
          question:
            'Un electrón y un protón tienen la misma longitud de onda de De Broglie $\\lambda$. ¿Qué magnitud física tienen exactamente igual ambos?',
          options: [
            'Su rapidez $v$',
            'Su energía cinética $K$',
            'La magnitud de su momento lineal $p$',
            'Su frecuencia de oscilación $E/h$',
          ],
          correctIndex: 2,
          explanations: [
            'Como $p = mv$ y $m_p \\approx 1836 m_e$, el electrón se mueve mucho más rápido que el protón.',
            'Como $K = p^2/(2m)$ en el régimen no relativista, el electrón tiene mucha mayor energía cinética.',
            'Correcto: la relación de De Broglie $\\lambda = h/p$ implica que igual $\\lambda$ corresponde necesariamente a igual momento $p = h/\\lambda$.',
            'Sus energías totales $E = \\sqrt{(pc)^2 + (mc^2)^2}$ difieren enormemente por la masa en reposo.',
          ],
        },
      },
    ],
    extraCommonErrors: [
      {
        wrong: 'Aumentar la intensidad luminosa en el efecto fotoeléctrico esperando incrementar la energía cinética máxima de los fotoelectrones.',
        why: 'La intensidad aumenta el número de fotones por segundo (fotocorriente), pero la energía de cada fotón individual $hf$ depende solo de la frecuencia.',
        fix: 'Para aumentar $K_{\\max} = hf - \\phi$ hay que aumentar la frecuencia $f$ (acortar la longitud de onda $\\lambda$) o cambiar a un cátodo con menor función trabajo $\\phi$.',
      },
      {
        wrong: 'Calcular el momento relativista usando $p = mv$ o la energía cinética usando $K = \\frac{1}{2}mv^2$ cuando $v > 0.1c$.',
        why: 'Para $v = 0.8c$, el factor $\\gamma = 1.667$ introduce errores superiores al $60\\%$ en el momento y al $100\\%$ en la energía cinética.',
        fix: 'Calcula primero $\\beta = v/c$ y $\\gamma = (1 - \\beta^2)^{-1/2}$, y utiliza siempre $p = \\gamma mv$ y $K = (\\gamma - 1)mc^2$.',
      },
    ],
    extraReferences: [
      {
        id: 'ref-tipler-ch17',
        citation: 'Tipler, P. A. & Llewellyn, R. A. (2012). Modern Physics, 6th ed., Cap. 1–6. W. H. Freeman.',
      },
    ],
  },

  'experimental-analysis': {
    readingMinutes: 36,
    sectionPatches: {
      'sec-18-1': {
        extraParagraphs: [
          'En fotogrametría de laboratorio, un video digital muestrea un movimiento continuo a intervalos discretos $\\Delta t = 1/f_{\\text{fps}}$ mediante un sensor CMOS. Dos artefactos óptico-temporales deben controlarse desde la grabación: el desenfoque de movimiento (motion blur) cuando el tiempo de obturación $t_{\\text{exp}}$ es largo respecto a la rapidez del objeto ($v\\,t_{\\text{exp}}$ excede varios píxeles), y el efecto de obturador rodante (rolling shutter) en cámaras de teléfonos móviles, que leen las filas del sensor secuencialmente durante $10\\text{–}30\\ \\text{ms}$ inclinando objetos rápidos.',
          'Para minimizar el error de paralaje sin necesidad de calibración 3D completa, conviene situar la cámara con el eje óptico perpendicular al plano de movimiento y a una distancia $D$ mucho mayor que el grosor $h$ del objeto (de modo que el sesgo relativo de escala $h/D$ quede por debajo del $0.5\\%$). La regla o patrón de calibración de longitud conocida $L_{\\text{ref}}$ debe colocarse exactamente en el mismo plano que recorre el centro de masa del proyectil y ocupar al menos un tercio del campo visual para reducir la incertidumbre relativa en la escala métrica $s = L_{\\text{ref}} / \\Delta u_{\\text{px}}$.',
          'Cuando el objeto tiene un contorno circular o un marcador de alto contraste, localizar su centroide ponderado por intensidad luminosa permite alcanzar precisión subpíxel ($\\sigma_u \\approx 0.2\\text{–}0.5\\ \\text{px}$), mejorando en un factor $2$ a $5$ la precisión del clic manual. Además, registrar la frecuencia exacta de fotogramas reales (no solo la nominal de $30$ o $60\\ \\text{fps}$, ya que muchos teléfonos usan tasa variable VFR) evita sesgos sistemáticos directos sobre la estimación de aceleraciones, pues $g$ escala con el cuadrado de la frecuencia temporal ($g \\propto f_{\\text{fps}}^2$).',
        ],
        extraEquations: [
          {
            label: 'Sesgo por paralaje y propagación de la escala métrica $s$',
            latex: '\\frac{\\Delta L_{\\text{par}}}{L} \\approx \\frac{\\Delta z}{D}, \\qquad \\left(\\frac{u_s}{s}\\right)^2 = \\left(\\frac{u_{L_{\\text{ref}}}}{L_{\\text{ref}}}\\right)^2 + \\left(\\frac{\\sqrt{2}\\,\\sigma_{\\text{px}}}{\\Delta u_{\\text{px}}}\\right)^2',
            note: 'El factor $\\sqrt{2}$ proviene de marcar los dos extremos independientes de la regla de referencia en el fotograma.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 18.3',
            src: '/src/assets/images/ch2_stroboscopic_projectile_1797513660573.jpg',
            alt: 'Captura estroboscópica de un proyectil metálico a intervalos iguales de tiempo sobre fondo graduado',
            caption:
              'Registro estroboscópico de laboratorio: cada exposición a intervalos constantes $\\Delta t$ equivale a un fotograma calibrado; el espaciado horizontal constante confirma $a_x \\approx 0$ mientras los desplazamientos verticales crecen linealmente en el tiempo.',
          },
        ],
      },
      'sec-18-2': {
        extraParagraphs: [
          'Cuando la cámara observa el plano de movimiento con un ángulo oblicuo (por ejemplo, una pelota que rueda sobre una mesa o un péndulo visto desde un costado), la proyección perspectiva ya no conserva razones de longitudes ni paralelismo. Sin embargo, cualquier transformación entre dos planos en geometría proyectiva queda descrita de manera exacta por una matriz de homografía invertible $\\mathbf{H} \\in \\mathbb{R}^{3\\times 3}$ definida salvo un factor escalar no nulo (8 grados de libertad independientes).',
          'Para calcular $\\mathbf{H}$ mediante el algoritmo Direct Linear Transform (DLT), basta identificar cuatro puntos coplanares conocidos en la escena (como las cuatro esquinas de un tablero o rectángulo métrico de dimensiones $W \\times H$) tales que no haya tres colineales. Cada correspondencia $(u_i, v_i) \\leftrightarrow (X_i, Y_i)$ genera dos ecuaciones lineales homogéneas en las nueve entradas de $\\mathbf{H}$, formando un sistema $8\\times 9$ cuya solución óptima en norma euclidiana se obtiene mediante descomposición en valores singulares (SVD) tras normalizar las coordenadas (Hartley y Zisserman, 2004).',
          'Más allá de la proyección lineal, las lentes gran angulares de cámaras compactas introducen distorsión radial de barril modelada por $r_{\\text{dist}} = r(1 + k_1 r^2 + k_2 r^4)$. Evaluar si una recta física (como el borde de la regla o una plomada vertical) aparece recta en los bordes del encuadre permite verificar rápidamente si la distorsión radial es despreciable o si conviene restringir el movimiento a la zona central del fotograma.',
        ],
        extraEquations: [
          {
            label: 'Proyección homogénea planar y coordenadas rectificadas',
            latex: '\\begin{pmatrix} w X \\\\ w Y \\\\ w \\end{pmatrix} = \\mathbf{H}\\begin{pmatrix} u \\\\ v \\\\ 1 \\end{pmatrix} \\implies X = \\frac{h_{11}u + h_{12}v + h_{13}}{h_{31}u + h_{32}v + h_{33}}',
            note: 'El módulo de calibración de perspectiva del Laboratorio de ArtPhysics resuelve exactamente esta matriz $\\mathbf{H}$ con 4 puntos coplanares.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 18.2',
            diagram: 'diag-ch18-homography',
            alt: 'Transformación proyectiva mediante homografía H de un cuadrilátero trapezoidal en píxeles a un plano métrico rectangular ortogonal en metros',
            caption:
              'Rectificación planar por homografía $\\mathbf{H}$: cuatro esquinas coplanares en perspectiva trapezoidal determinan de forma única el mapeo inverso hacia coordenadas métricas $(X, Y)$ ortogonales libres de escorzo.',
          },
        ],
      },
      'sec-18-3': {
        extraParagraphs: [
          'La Guía GUM (JCGM 100:2008) clasifica todas las fuentes de incertidumbre según el método empleado para estimarlas, no por su origen físico. Las incertidumbres Tipo A se evalúan mediante el análisis estadístico de series de observaciones repetidas: para $N$ mediciones independientes, la incertidumbre estándar de la media es $u_A(\\bar{x}) = s / \\sqrt{N}$, donde $s$ es la desviación estándar muestral con $N - 1$ grados de libertad. Las incertidumbres Tipo B se estiman a partir de especificaciones del fabricante, certificados de calibración o resolución instrumental: si un instrumento digital tiene resolución $a$, se modela con una distribución rectangular de semiancho $a/2$, dando incertidumbre estándar $u_B = a / (2\\sqrt{3}) \\approx 0.289\\,a$.',
          'Cuando un mensurando $y = f(x_1, \\dots, x_m)$ depende de entradas correlacionadas con covarianza $u(x_i, x_j)$, la ley de propagación de incertidumbres incluye términos cruzados $2(\\partial f/\\partial x_i)(\\partial f/\\partial x_j)u(x_i, x_j)$. Esto es frecuente en ajustes polinomiales, donde los parámetros estimados $(c_0, c_1, c_2)$ están fuertemente correlacionados si la variable tiempo no se centra alrededor de su promedio $\\bar{t}$.',
          'Para informar un intervalo de confianza del $95\\%$ en un informe técnico o artículo científico se multiplica la incertidumbre combinada $u_c(y)$ por un factor de cobertura $k$ (tomado de la distribución $t$ de Student según los grados efectivos de libertad de Welch-Satterthwaite; para muchos datos $k \\approx 2$), obteniendo la incertidumbre expandida $U = k\\,u_c(y)$.',
        ],
        extraEquations: [
          {
            label: 'Incertidumbre Tipo A, Tipo B rectangular e incertidumbre expandida',
            latex: 'u_A(\\bar{x}) = \\frac{s}{\\sqrt{N}}, \\qquad u_B = \\frac{a}{2\\sqrt{3}}, \\qquad U_{95\\%} = k\\,u_c(y) = k\\sqrt{u_A^2 + u_B^2}',
            note: 'El presupuesto de incertidumbre lista cada fuente, su coeficiente de sensibilidad $\\partial f/\\partial x_i$ y su porcentaje de contribución a la varianza total.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 18.4',
            src: '/src/assets/images/ch1_si_metrology_1797512403109.jpg',
            alt: 'Sistema metrológico de laboratorio calibrado con estándares de referencia',
            caption:
              'Trazabilidad metrológica: combinar incertidumbres Tipo A (repetibilidad estadística) y Tipo B (resolución de cámara y calibración del patrón) cierra el puente entre la metrología del Capítulo 1 y el análisis experimental de datos.',
          },
        ],
      },
      'sec-18-4': {
        extraParagraphs: [
          'En el ajuste por mínimos cuadrados ponderados (WLS) de un modelo lineal en los parámetros $\\mathbf{y} = \\mathbf{X}\\boldsymbol{\\beta} + \\boldsymbol{\\varepsilon}$, donde cada dato $y_i$ posee incertidumbre $\\sigma_i$, se minimiza la suma de cuadrados normalizada $\\chi^2(\\boldsymbol{\\beta}) = \\sum_{i=1}^N [(y_i - \\hat{y}_i)/\\sigma_i]^2$. El estimador óptimo $\\hat{\\boldsymbol{\\beta}} = (\\mathbf{X}^T \\mathbf{W} \\mathbf{X})^{-1}\\mathbf{X}^T \\mathbf{W}\\mathbf{y}$ (con matriz de pesos diagonal $W_{ii} = 1/\\sigma_i^2$) entrega automáticamente la matriz de covarianza de los parámetros $\\mathbf{\\Sigma}_{\\beta} = (\\mathbf{X}^T \\mathbf{W} \\mathbf{X})^{-1}$, cuyas raíces diagonales son las incertidumbres estándar $\\sigma_{\\beta_j}$ (Bevington y Robinson, 2003).',
          'El coeficiente de determinación $R^2$ puede ser engañoso: un ajuste cuadrático a una trayectoria afectada por arrastre aerodinámico cúbico puede arrojar $R^2 = 0.9992$ y aun así contener un sesgo sistemático grave en $g$. La herramienta diagnóstica verdadera son la gráfica de residuales $r_i = y_i - \\hat{y}_i$ y el estadístico chi-cuadrado reducido $\\chi^2_{\\nu} = \\chi^2 / (N - p)$, donde $\\nu = N - p$ son los grados de libertad. Un modelo físicamente correcto con incertidumbres bien estimadas produce residuales distribuidos al azar alrededor de cero sin curvatura aparente y $\\chi^2_{\\nu} \\approx 1$.',
          'Si $\\chi^2_{\\nu} \\gg 1$, existen dos causas posibles: el modelo físico omite un efecto real (como resistencia del aire o deslizamiento del plano) o las barras de error $\\sigma_i$ fueron subestimadas. Si $\\chi^2_{\\nu} \\ll 1$, las incertidumbres $\\sigma_i$ fueron probablemente sobreestimadas. En el análisis de residuales, una forma en "U" o en "S" delata inmediatamente un término no modelado de orden superior.',
        ],
        extraEquations: [
          {
            label: 'Estimador de mínimos cuadrados ponderados y chi-cuadrado reducido',
            latex: '\\hat{\\boldsymbol{\\beta}} = (\\mathbf{X}^T \\mathbf{W} \\mathbf{X})^{-1}\\mathbf{X}^T \\mathbf{W}\\mathbf{y}, \\qquad \\chi^2_\\nu = \\frac{1}{N - p}\\sum_{i=1}^{N}\\left(\\frac{y_i - \\hat{y}_i}{\\sigma_i}\\right)^2',
            note: 'Para un ajuste cuadrático $y(t) = c_0 + c_1 t + c_2 t^2$, el número de parámetros es $p = 3$ y $\\nu = N - 3$.',
          },
        ],
        extraExamples: [
          {
            id: 'ex-18-2',
            number: 'Ejemplo 18.2',
            title: 'Evaluación de bondad de ajuste $\\chi^2_\\nu$ y diagnóstico de residuales',
            statement:
              'Un estudiante ajusta $N = 15$ posiciones verticales de una esfera en caída libre con el modelo parabólico $y(t) = c_0 + c_1 t + c_2 t^2$ usando $\\sigma_y = 2.0\\ \\text{mm}$ y obtiene $\\chi^2 = 13.8$. En un segundo lanzamiento con una pelota de espuma ligera obtiene $\\chi^2 = 84.0$ y residuales positivos en los extremos y negativos en el centro. Interpreta ambos valores de $\\chi^2_\\nu$.',
            steps: [
              {
                title: 'Calcular los grados de libertad $\\nu = N - p$ y $\\chi^2_\\nu$ para ambos ensayos',
                explanation: 'Con $N = 15$ puntos y $p = 3$ parámetros ajustados, tenemos $\\nu = 12$ grados de libertad.',
                latex: '\\chi^2_{\\nu,\\text{esfera}} = \\frac{13.8}{12} = 1.15, \\qquad \\chi^2_{\\nu,\\text{espuma}} = \\frac{84.0}{12} = 7.00',
              },
              {
                title: 'Diagnosticar la adecuación del modelo físico',
                explanation: 'Para la esfera metálica, $\\chi^2_\\nu = 1.15 \\approx 1$ confirma compatibilidad con caída libre sin arrastre. Para la espuma, $\\chi^2_\\nu = 7.00 \\gg 1$ junto con la curvatura sistemática de los residuales indica que el modelo sin rozamiento es insuficiente y debe incorporarse arrastre aerodinámico.',
              },
            ],
            finalAnswerLatex: '\\chi^2_{\\nu,1} = 1.15\\ (\\text{adecuado}), \\quad \\chi^2_{\\nu,2} = 7.00\\ (\\text{arrastre no modelado})',
          },
        ],
      },
    },
    extraSections: [
      {
        id: 'sec-18-5',
        number: '18.5',
        title: 'Derivación numérica, suavizado de señales y diseño experimental',
        paragraphs: [
          'Calcular la velocidad $v_i$ y la aceleración $a_i$ derivando directamente datos ruidosos de posición $x_i$ amplifica el ruido experimental de manera severa. Usando diferencias centradas $v_i = (x_{i+1} - x_{i-1})/(2\\Delta t)$, la propagación de incertidumbres entrega $\\sigma_v = \\sigma_x / (\\sqrt{2}\\,\\Delta t)$, y para la segunda diferencia $a_i = (x_{i+1} - 2x_i + x_{i-1})/(\\Delta t)^2$ resulta $\\sigma_a = \\sqrt{6}\\,\\sigma_x / (\\Delta t)^2$. Reducir $\\Delta t$ a la mitad cuadruplica el ruido de la aceleración estimada punto a punto.',
          'Por esta razón, en física experimental nunca conviene estimar $g$ promediando aceleraciones instantáneas obtenidas por diferencias finitas a alta tasa de cuadros. En su lugar, existen dos estrategias robustas: ajustar globalmente la trayectoria integrada $y(t)$ (como hace el Laboratorio de ArtPhysics) o aplicar un filtro de Savitzky-Golay, que ajusta un polinomio local de grado bajo sobre una ventana móvil de $2m + 1$ puntos para estimar derivadas suaves sin distorsionar picos reales como un promedio móvil simple.',
          'Finalmente, un buen diseño experimental comienza planificando la propagación de incertidumbres antes de recoger datos. Elegir tiempos de vuelo suficientemente largos, contrastar al menos dos métodos independientes (por ejemplo, caída libre por video y péndulo simple con corrección angular) y documentar explícitamente la temperatura, la resolución espacial y el puntaje de discrepancia $z$ convierte una práctica de aula en una medición científica reproducible.',
        ],
        equations: [
          {
            label: 'Amplificación del ruido al derivar datos discretos por diferencias centradas',
            latex: '\\sigma_v = \\frac{\\sigma_x}{\\sqrt{2}\\,\\Delta t}, \\qquad \\sigma_a = \\frac{\\sqrt{6}\\,\\sigma_x}{(\\Delta t)^2}',
            note: 'El ruido en $a_i$ crece como $f_{\\text{fps}}^2$, demostrando la superioridad del ajuste global sobre $y(t)$ frente a la doble derivación numérica.',
          },
        ],
        conceptCheck: {
          id: 'chk-18-2',
          question:
            'Dos laboratorios miden la aceleración gravitacional local y reportan $g_A = 9.76 \\pm 0.04\\ \\text{m/s}^2$ y $g_B = 9.81 \\pm 0.03\\ \\text{m/s}^2$. ¿Cuál es el puntaje de discrepancia $z = |g_A - g_B| / \\sqrt{\\sigma_A^2 + \\sigma_B^2}$ y son compatibles ambos resultados?',
          options: [
            '$z = 0.71$, compatibles',
            '$z = 1.00$, compatibles (dentro de $2\\sigma$)',
            '$z = 1.67$, incompatibles',
            '$z = 2.50$, incompatibles',
          ],
          correctIndex: 1,
          explanations: [
            'La suma en cuadratura de $0.04$ y $0.03$ es $0.05$, no $0.07$.',
            'Correcto: $|9.76 - 9.81| = 0.05$ y $\\sqrt{0.04^2 + 0.03^2} = 0.05$, dando $z = 1.00 < 2$, por lo que ambas mediciones son estadísticamente compatibles.',
            '$1.67$ usa solo $\\sigma_B = 0.03$ en el denominador.',
            '$2.50$ subestima la incertidumbre combinada.',
          ],
        },
      },
    ],
    extraCommonErrors: [
      {
        wrong: 'Confiar únicamente en $R^2 > 0.999$ para validar un modelo físico sin inspeccionar la gráfica de residuales ni $\\chi^2_\\nu$.',
        why: 'Una señal con gran rango dinámico produce $R^2$ muy cercano a $1$ incluso cuando existen errores sistemáticos evidentes de varias veces $\\sigma$.',
        fix: 'Revisa siempre los residuales normalizados $(y_i - \\hat{y}_i)/\\sigma_i$: deben fluctuar aleatoriamente alrededor de cero sin patrones curvos.',
      },
      {
        wrong: 'Eliminar puntos atípicos (outliers) del conjunto de datos sin una justificación experimental documentada.',
        why: 'Descartar datos inconvenientes sesga artificialmente la media y subestima la incertidumbre real del experimento.',
        fix: 'Conserva todos los puntos salvo error identificable de registro (por ejemplo, oclusión del marcador) y reporta explícitamente cualquier dato excluido y su causa.',
      },
    ],
    extraReferences: [
      {
        id: 'ref-hartley-ch18',
        citation: 'Hartley, R. & Zisserman, A. (2004). Multiple View Geometry in Computer Vision, 2nd ed., Cap. 4 (Estimation of 2D Homographies). Cambridge University Press.',
      },
    ],
  },
};
