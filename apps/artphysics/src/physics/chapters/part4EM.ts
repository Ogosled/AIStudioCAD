import type { RichChapterContent } from '../chapterContent';

export const PART4_CHAPTERS: Record<string, RichChapterContent> = {
  /* ==========================================================================
   * CAPÍTULO 12: ELECTROSTÁTICA, GAUSS Y POTENCIAL
   * ========================================================================== */
  'em-electrostatics-gauss': {
    chapterId: 'em-electrostatics-gauss',
    readingMinutes: 18,
    lead: 'Las cargas eléctricas en reposo generan un campo vectorial conservativo cuyo flujo cerrado depende solo de la carga encerrada. El potencial escalar $V$ y la capacitancia traducen ese campo a diferencias de tensión medibles en circuitos reales.',
    sections: [
      {
        id: 'sec-12-1',
        number: '12.1',
        title: 'Ley de Coulomb y campo eléctrico',
        paragraphs: [
          'La carga eléctrica está cuantizada en múltiplos enteros de la carga elemental $e = 1.602176634 \\times 10^{-19}\\ \\text{C}$ (valor exacto en el SI desde 2019) y se conserva estrictamente en todo proceso físico. Dos cargas puntuales $q_1$ y $q_2$ separadas una distancia $r$ en el vacío interactúan con una fuerza proporcional a $q_1 q_2 / r^2$ a lo largo de la recta que las une.',
          'Para evitar describir la interacción como acción instantánea a distancia, se introduce el campo eléctrico $\\vec{E}(\\vec{r}) = \\lim_{q_0 \\to 0} \\vec{F}/q_0$, medido en $\\text{N/C}$ o $\\text{V/m}$. Para una distribución continua de carga con densidad volumétrica $\\rho(\\vec{r}\')$, el principio de superposición expresa $\\vec{E}$ como una integral sobre el volumen cargado (Griffiths, 2017).',
        ],
        equations: [
          {
            label: 'Ley de Coulomb y campo eléctrico',
            latex: '\\vec{E}(\\vec{r}) = \\frac{1}{4\\pi\\varepsilon_0}\\int \\frac{\\vec{r} - \\vec{r}\'}{|\\vec{r} - \\vec{r}\'|^3}\\,dq',
            note: 'La permitividad del vacío vale $\\varepsilon_0 \\approx 8.854 \\times 10^{-12}\\ \\text{F/m}$ y $k_e = 1/(4\\pi\\varepsilon_0) \\approx 8.988 \\times 10^9\\ \\text{N}\\cdot\\text{m}^2/\\text{C}^2$.',
          },
        ],
        historicalNote: {
          year: '1785',
          title: 'La balanza de torsión electrostática de Charles-Augustin de Coulomb',
          body: 'Mediante una aguja aislante suspendida de un hilo finísimo de plata dentro de una campana de vidrio, Coulomb equilibró la repulsión entre dos esferas cargadas contra el ángulo de torsión del hilo y confirmó la ley del inverso del cuadrado con precisiones cercanas al $2\\%$.',
          citation: 'Coulomb, C. A. (1785). Mémoires de l’Académie Royale des Sciences, 569–577.',
        },
      },
      {
        id: 'sec-12-2',
        number: '12.2',
        title: 'Flujo eléctrico y Ley de Gauss',
        paragraphs: [
          'El flujo del campo eléctrico a través de una superficie orientada $S$ se define como $\\Phi_E = \\int_S \\vec{E}\\cdot d\\vec{A}$. Para cualquier superficie cerrada, la Ley de Gauss afirma que el flujo neto saliente es exactamente igual a la carga neta encerrada dividida por $\\varepsilon_0$, sin importar cómo esté distribuida la carga adentro ni qué cargas existan afuera.',
          'Aunque la Ley de Gauss es válida para toda geometría, resulta útil para despejar $\\vec{E}$ en forma cerrada cuando la distribución posee simetría esférica, cilíndrica infinita o planar infinita, casos donde $E$ puede extraerse fuera de la integral de superficie. En un conductor en equilibrio electrostático, el campo interior es exactamente cero y cualquier exceso de carga reside exclusivamente en su superficie externa (Purcell y Morin, 2013).',
        ],
        equations: [
          {
            label: 'Ley de Gauss (integral y diferencial)',
            latex: '\\oint_S \\vec{E}\\cdot d\\vec{A} = \\frac{Q_{\\text{enc}}}{\\varepsilon_0},\\qquad \\nabla\\cdot\\vec{E} = \\frac{\\rho}{\\varepsilon_0}',
            note: 'El paso de la forma integral a la diferencial emplea el teorema de la divergencia de Gauss.',
          },
        ],
        table: {
          caption: 'Tabla 12.1 · Campos electrostáticos obtenidos mediante la Ley de Gauss',
          headers: ['Geometría cargada', 'Superficie gaussiana', 'Campo eléctrico $E$', 'Dependencia espacial'],
          latexColumns: [2, 3],
          rows: [
            ['Esfera conductora ($r < R$)', 'Esfera concéntrica', '0', 'Nulo en el interior'],
            ['Esfera aislante uniforme ($r < R$)', 'Esfera concéntrica', '\\dfrac{Q r}{4\\pi\\varepsilon_0 R^3}', '\\propto r'],
            ['Hilo infinito (densidad $\\lambda$)', 'Cilindro coaxial', '\\dfrac{\\lambda}{2\\pi\\varepsilon_0 r}', '\\propto 1/r'],
            ['Plano infinito (densidad $\\sigma$)', 'Cilindro perpendicular', '\\dfrac{\\sigma}{2\\varepsilon_0}', '\\text{constante}'],
          ],
        },
        widget: 'ch12-gauss-shell',
      },
      {
        id: 'sec-12-3',
        number: '12.3',
        title: 'Potencial eléctrico y superficies equipotenciales',
        paragraphs: [
          'Porque el campo electrostático tiene rotacional nulo ($\\nabla \\times \\vec{E} = \\vec{0}$), la integral de línea entre dos puntos $A$ y $B$ es independiente de la trayectoria y permite definir el potencial eléctrico escalar $V$ (en volts, $1\\ \\text{V} = 1\\ \\text{J/C}$) mediante $V(B) - V(A) = -\\int_A^B \\vec{E}\\cdot d\\vec{s}$.',
          'Conocido el potencial en el espacio, el campo vectorial se recupera tomando el gradiente negativo: $\\vec{E} = -\\nabla V$. Esto implica que las líneas de campo eléctrico son siempre perpendiculares a las superficies equipotenciales y apuntan en el sentido en que el potencial decrece más rápidamente. En un conductor en equilibrio, toda la pieza (interior y superficie) es un volumen equipotencial.',
        ],
        equations: [
          {
            label: 'Relación entre potencial y campo',
            latex: '\\Delta V = -\\int_A^B \\vec{E}\\cdot d\\vec{s},\\qquad \\vec{E} = -\\nabla V',
            note: 'El trabajo externo necesario para trasladar cuasiestáticamente una carga $q$ es $W_{\\text{ext}} = q\\,\\Delta V$.',
          },
        ],
      },
      {
        id: 'sec-12-4',
        number: '12.4',
        title: 'Capacitores, dieléctricos y densidad de energía',
        paragraphs: [
          'Dos conductores aislados que portan cargas iguales y opuestas $+Q$ y $-Q$ presentan una diferencia de potencial $\\Delta V$ proporcional a $Q$. El cociente $C = Q / \\Delta V$ (medido en farads, $1\\ \\text{F} = 1\\ \\text{C/V}$) depende solo de la geometría y del medio dieléctrico entre placas. Para placas paralelas de área $A$ separadas una distancia $d$, $C = \\kappa\\varepsilon_0 A / d$, donde $\\kappa \\ge 1$ es la constante dieléctrica del aislante.',
          'Al cargar un capacitor desde cero hasta $Q$, el trabajo acumulado queda almacenado en el propio campo eléctrico entre las placas con una densidad volumétrica $u_E = \\frac{1}{2}\\kappa\\varepsilon_0 E^2$ (Griffiths, 2017).',
        ],
        equations: [
          {
            label: 'Energía y densidad de energía electrostática',
            latex: 'U_E = \\frac{1}{2} C (\\Delta V)^2 = \\frac{Q^2}{2 C},\\qquad u_E = \\frac{1}{2}\\varepsilon_0 E^2',
            note: 'En serie se suman las inversas ($1/C_{\\text{eq}} = \\sum 1/C_i$); en paralelo se suman directamente ($C_{\\text{eq}} = \\sum C_i$).',
          },
        ],
        example: {
          id: 'ex-12-1',
          number: 'Ejemplo 12.1',
          title: 'Inserción de un dieléctrico en un capacitor aislado',
          statement:
            'Un capacitor de placas paralelas de $C_0 = 20\\ \\mu\\text{F}$ se carga a $V_0 = 100\\ \\text{V}$ y se desconecta de la batería. Luego se llena por completo el espacio entre placas con vidrio de constante dieléctrica $\\kappa = 4.0$. Calcula la nueva tensión $V$ y el cambio de energía almacenada.',
          steps: [
            {
              title: 'Aplicar conservación de carga tras desconectar la fuente',
              explanation: 'Al estar aislado, la carga $Q = C_0 V_0 = 2.0\\ \\text{mC}$ permanece fija mientras la capacitancia sube a $C = \\kappa C_0 = 80\\ \\mu\\text{F}$.',
              latex: 'V = \\frac{Q}{C} = \\frac{V_0}{\\kappa} = \\frac{100\\ \\text{V}}{4.0} = 25\\ \\text{V}',
            },
            {
              title: 'Comparar las energías antes y después',
              explanation: 'La energía inicial es $U_0 = \\frac{1}{2}C_0 V_0^2 = 0.10\\ \\text{J}$ y la final es $U = Q^2 / (2 C) = U_0 / \\kappa$.',
              latex: 'U = \\frac{0.10\\ \\text{J}}{4.0} = 0.025\\ \\text{J},\\qquad \\Delta U = -0.075\\ \\text{J}',
            },
          ],
          finalAnswerLatex: 'V = 25\\ \\text{V},\\quad \\Delta U = -75\\ \\text{mJ}',
        },
        conceptCheck: {
          id: 'cc-12-4',
          question:
            'En el ejemplo anterior, la energía electrostática bajó en $75\\ \\text{mJ}$ al introducir la lámina dieléctrica. ¿Adónde fue esa energía?',
          options: [
            'Se perdió porque el campo eléctrico violó la conservación de energía.',
            'El campo de borde atrajo la lámina hacia adentro, convirtiendo esa energía en trabajo mecánico sobre la lámina (o sobre la mano que la sostuvo).',
            'Se convirtió en carga eléctrica adicional en las placas.',
            'No hay cambio real porque la carga $Q$ es constante.',
          ],
          correctIndex: 1,
          explanations: [
            'La conservación de energía se cumple estrictamente al considerar la fuerza electrostática sobre los dipolos inducidos.',
            'Correcto. Un capacitor cargado atrae al dieléctrico hacia su interior; para insertarlo despacio hay que frenarlo, extrayendo $75\\ \\text{mJ}$ de trabajo mecánico.',
            'La carga libre en las placas aisladas no cambia.',
            'Aunque $Q$ sea constante, $C$ aumenta y $U = Q^2/(2C)$ disminuye.',
          ],
        },
      },
    ],
    commonErrors: [
      {
        wrong: 'Creer que si $\\vec{E} = \\vec{0}$ en una región, el potencial $V$ también debe ser cero allí.',
        why: '$\\vec{E} = -\\nabla V$ solo exige que $V$ sea constante, no necesariamente cero; dentro de una esfera conductora cargada $E = 0$ pero $V = k_e Q / R$.',
        fix: 'Recuerda que el campo depende de la pendiente espacial de $V$, no de su valor puntual.',
      },
      {
        wrong: 'Aplicar la Ley de Gauss con $E \\cdot 4\\pi r^2 = Q_{\\text{enc}}/\\varepsilon_0$ a un cubo o a un disco finito.',
        why: 'Solo se puede sacar $E$ de la integral de flujo cuando su módulo es constante sobre toda la superficie gaussiana y paralelo al vector normal.',
        fix: 'Comprueba la simetría antes de factorizar $E$; en geometrías sin simetría alta usa la integral de Coulomb o el potencial.',
      },
      {
        wrong: 'Confundir la fuerza sobre un capacitor conectado a batería ($V$ constante) con uno desconectado ($Q$ constante).',
        why: 'Con batería conectada entra carga adicional al insertar un dieléctrico y $U = \\frac{1}{2}C V^2$ aumenta; aislado, $Q$ es fija y $U = Q^2/(2C)$ disminuye.',
        fix: 'Identifica primero qué magnitud permanece fija ($V$ o $Q$) antes de elegir la fórmula de energía.',
      },
      {
        wrong: 'Sumar capacitores en serie como si fueran resistencias en serie.',
        why: 'Dos capacitores en serie comparten la misma carga $Q$ y suman sus caídas de tensión, por lo que $1/C_{\\text{eq}} = 1/C_1 + 1/C_2$.',
        fix: 'Verifica que la capacitancia equivalente en serie es siempre menor que la menor capacitancia individual.',
      },
    ],
    references: [
      { id: 'ref-12-1', citation: 'Griffiths, D. J. (2017). Introduction to Electrodynamics (4.ª ed.). Cambridge University Press.' },
      { id: 'ref-12-2', citation: 'Purcell, E. M., & Morin, D. J. (2013). Electricity and Magnetism (3.ª ed.). Cambridge University Press.' },
      { id: 'ref-12-3', citation: 'Halliday, D., Resnick, R., & Krane, K. S. (2002). Physics, Vol. 2 (5.ª ed.). Wiley.' },
      { id: 'ref-12-4', citation: 'Serway, R. A., & Jewett, J. W. (2018). Physics for Scientists and Engineers (10.ª ed.). Cengage Learning.' },
      { id: 'ref-12-5', citation: 'Jackson, J. D. (1999). Classical Electrodynamics (3.ª ed.). Wiley.' },
      { id: 'ref-12-6', citation: 'Coulomb, C. A. (1785). Premier Mémoire sur l’Électricité et le Magnétisme. Mém. Acad. R. Sci.' },
    ],
  },

  /* ==========================================================================
   * CAPÍTULO 13: MAGNETISMO Y FUERZA DE LORENTZ
   * ========================================================================== */
  'electromagnetism-lorentz': {
    chapterId: 'electromagnetism-lorentz',
    readingMinutes: 17,
    lead: 'Una carga en movimiento experimenta una fuerza magnética perpendicular a su velocidad y al campo $\\vec{B}$. Esa geometría ortogonal explica el movimiento helicoidal en aceleradores y plasmas, la espectrometría de masas y la generación de campos magnéticos por corrientes eléctricas.',
    sections: [
      {
        id: 'sec-13-1',
        number: '13.1',
        title: 'Fuerza de Lorentz y trabajo nulo del campo magnético',
        paragraphs: [
          'En presencia simultánea de campos eléctrico $\\vec{E}$ y magnético $\\vec{B}$ (medido en teslas, $1\\ \\text{T} = 1\\ \\text{N}/(\\text{A}\\cdot\\text{m})$), una partícula de carga $q$ y velocidad $\\vec{v}$ sufre la fuerza total de Lorentz $\\vec{F} = q(\\vec{E} + \\vec{v}\\times\\vec{B})$.',
          'La componente magnética $\\vec{F}_B = q(\\vec{v}\\times\\vec{B})$ es siempre perpendicular al vector velocidad $\\vec{v}$. Por consiguiente, su potencia instantánea $\\vec{F}_B\\cdot\\vec{v} = q(\\vec{v}\\times\\vec{B})\\cdot\\vec{v} = 0$ es idénticamente nula: un campo magnético estático nunca realiza trabajo sobre una carga libre ni modifica su energía cinética; solo curva su trayectoria (Griffiths, 2017).',
          'Sobre un conductor recto de longitud $\\vec{L}$ recorrido por una corriente estacionaria $I$, la suma de las fuerzas sobre los portadores de carga produce la fuerza macroscópica $\\vec{F} = I\\,\\vec{L}\\times\\vec{B}$, principio operativo de motores eléctricos y altavoces.',
        ],
        equations: [
          {
            label: 'Fuerza de Lorentz y fuerza sobre corriente',
            latex: '\\vec{F} = q\\left(\\vec{E} + \\vec{v}\\times\\vec{B}\\right),\\qquad d\\vec{F} = I\\,d\\vec{\\ell}\\times\\vec{B}',
            note: 'El sentido de $\\vec{v}\\times\\vec{B}$ sigue la regla de la mano derecha; para cargas negativas ($q < 0$) la fuerza se invierte.',
          },
        ],
      },
      {
        id: 'sec-13-2',
        number: '13.2',
        title: 'Movimiento ciclotrónico y radio de Larmor',
        paragraphs: [
          'Si una partícula entra en un campo magnético uniforme $\\vec{B}$ con $\\vec{E} = \\vec{0}$, su componente de velocidad paralela al campo ($v_\\parallel$) permanece constante mientras su componente perpendicular ($v_\\perp$) ejecuta un movimiento circular uniforme cuya aceleración centrípeta proviene de $|q| v_\\perp B$. La combinación de ambos movimientos traza una hélice cilíndrica.',
          'Igualando $|q| v_\\perp B = m v_\\perp^2 / r_L$ se obtienen el radio de Larmor $r_L = m v_\\perp / (|q| B)$ y la frecuencia angular ciclotrónica $\\omega_c = |q| B / m$. Un hecho notable en el régimen no relativista es que el periodo $T_c = 2\\pi m / (|q| B)$ no depende de la rapidez ni del radio orbital: partículas más rápidas describen círculos más grandes exactamente en el mismo tiempo, propiedad que permitió a Ernest Lawrence diseñar el ciclotrón en 1930.',
        ],
        equations: [
          {
            label: 'Radio de Larmor y frecuencia ciclotrónica',
            latex: 'r_L = \\frac{m v_\\perp}{|q| B},\\qquad \\omega_c = \\frac{|q| B}{m}',
            note: 'En espectrómetros de masas, medir $r_L$ para una rapidez conocida separa isótopos con distinta relación $m/q$.',
          },
        ],
      },
      {
        id: 'sec-13-3',
        number: '13.3',
        title: 'Campos cruzados, selector de Wien y deriva $\\vec{E}\\times\\vec{B}$',
        paragraphs: [
          'Cuando actúan campos uniformes perpendiculares $\\vec{E} \\perp \\vec{B}$, existe una velocidad específica $v_W = E / B$ en dirección de $\\vec{E}\\times\\vec{B}$ para la cual la fuerza eléctrica $q E$ cancela exactamente a la fuerza magnética $q v B$. Las partículas que ingresan con esa rapidez cruzan el dispositivo en línea recta sin desviarse, independientemente de su carga o masa (selector de velocidades de Wien).',
          'Si la velocidad inicial difiere de $E/B$, el centro de giro se traslada perpendicularmente a ambos campos con la velocidad de deriva $\\vec{v}_d = (\\vec{E}\\times\\vec{B})/B^2$, describiendo una trayectoria cicloide o trocoide. Como $\\vec{v}_d$ no depende del signo de $q$, electrones e iones positivos derivan juntos en el mismo sentido dentro de un plasma magnetizado (Purcell y Morin, 2013).',
        ],
        equations: [
          {
            label: 'Velocidad de deriva en campos cruzados',
            latex: '\\vec{v}_d = \\frac{\\vec{E}\\times\\vec{B}}{B^2}',
            note: 'Cuando $\\vec{v}_0 = \\vec{v}_d$, la fuerza neta es cero y el movimiento es rectilíneo uniforme.',
          },
        ],
        widget: 'ch13-lorentz-cyclotron',
        historicalNote: {
          year: '1897',
          title: 'La medición de $e/m$ de J. J. Thomson',
          body: 'Combinando un selector de velocidades con campos eléctrico y magnético cruzados en un tubo de rayos catódicos al vacío, Joseph John Thomson determinó en 1897 la relación carga-masa de las partículas catódicas y encontró un valor mil veces mayor que el del ion de hidrógeno, demostrando la existencia del electrón como constituyente subatómico.',
          citation: 'Thomson, J. J. (1897). Cathode Rays. Phil. Mag., 44(269), 293–316.',
        },
      },
      {
        id: 'sec-13-4',
        number: '13.4',
        title: 'Fuentes de campo magnético: Biot-Savart y Ley de Ampère',
        paragraphs: [
          'En 1820 Hans Christian Ørsted observó que una corriente eléctrica desvía una brújula cercana. Poco después, Jean-Baptiste Biot y Félix Savart formularon la ley integral que entrega el campo magnético producido por un elemento de corriente $I\\,d\\vec{\\ell}$, donde aparece la permeabilidad magnética del vacío $\\mu_0 \\approx 4\\pi \\times 10^{-7}\\ \\text{T}\\cdot\\text{m/A}$.',
          'Para corrientes estacionarias con alta simetría (hilo recto infinito, solenoide largo, toroide o lámina de corriente), la Ley de Ampère $\\oint \\vec{B}\\cdot d\\vec{\\ell} = \\mu_0 I_{\\text{enc}}$ ofrece un atajo análogo al de la Ley de Gauss en electrostática. Además, como no se han observado monopolos magnéticos aislados, el flujo magnético a través de toda superficie cerrada es siempre nulo: $\\oint \\vec{B}\\cdot d\\vec{A} = 0$.',
        ],
        equations: [
          {
            label: 'Ley de Biot-Savart y Ley de Ampère magnetostática',
            latex: 'd\\vec{B} = \\frac{\\mu_0}{4\\pi}\\frac{I\\,d\\vec{\\ell}\\times\\hat{r}}{r^2},\\qquad \\oint \\vec{B}\\cdot d\\vec{\\ell} = \\mu_0 I_{\\text{enc}}',
            note: 'Dos hilos paralelos separados una distancia $d$ con corrientes en el mismo sentido se atraen con fuerza por unidad de longitud $F/L = \\mu_0 I_1 I_2 / (2\\pi d)$.',
          },
        ],
        table: {
          caption: 'Tabla 13.1 · Campo magnético de configuraciones de corriente estacionaria',
          headers: ['Configuración', 'Región', 'Magnitud de $B$', 'Dirección'],
          latexColumns: [2],
          rows: [
            ['Alambre recto infinito', 'Distancia radial $r$', '\\dfrac{\\mu_0 I}{2\\pi r}', 'Tangencial (mano derecha)'],
            ['Centro de espira circular de radio $R$', 'Centro $z = 0$', '\\dfrac{\\mu_0 I}{2 R}', 'Normal al plano de la espira'],
            ['Solenoide ideal ($n = N/L$)', 'Interior uniforme', '\\mu_0 n I', 'A lo largo del eje'],
            ['Toroide de $N$ espiras', 'Núcleo a radio $r$', '\\dfrac{\\mu_0 N I}{2\\pi r}', 'Circunferencial interna'],
          ],
        },
        example: {
          id: 'ex-13-1',
          number: 'Ejemplo 13.1',
          title: 'Separación de isótopos en un espectrómetro de masas',
          statement:
            'Iones de $^{12}\\text{C}^+$ ($m_1 = 12\\ \\text{u}$) y $^{14}\\text{C}^+$ ($m_2 = 14\\ \\text{u}$, $1\\ \\text{u} = 1.6605\\times 10^{-27}\\ \\text{kg}$) salen de un selector de Wien con $v = 2.0\\times 10^5\\ \\text{m/s}$ y entran perpendicularmente a una cámara con $B = 0.50\\ \\text{T}$. Calcula la distancia $\\Delta x$ entre sus impactos tras describir un semicírculo.',
          steps: [
            {
              title: 'Relacionar la separación de impacto con los diámetros de Larmor',
              explanation: 'Cada ion recorre media circunferencia y golpea la placa detectora a una distancia $2 r_L$ de la rendija.',
              latex: '\\Delta x = 2(r_2 - r_1) = \\frac{2 v}{e B}(m_2 - m_1)',
            },
            {
              title: 'Evaluar numéricamente con $m_2 - m_1 = 2\\ \\text{u}$',
              explanation: 'Sustituyendo $e = 1.602\\times 10^{-19}\\ \\text{C}$ y $B = 0.50\\ \\text{T}$.',
              latex: '\\Delta x = \\frac{2(2.0\\times 10^5)(2 \\cdot 1.6605\\times 10^{-27})}{(1.602\\times 10^{-19})(0.50)} \\approx 1.66\\times 10^{-2}\\ \\text{m}',
            },
          ],
          finalAnswerLatex: '\\Delta x \\approx 1.66\\ \\text{cm}',
        },
        conceptCheck: {
          id: 'cc-13-4',
          question:
            'Un electrón entra perpendicularmente a un campo magnético uniforme $B$ con energía cinética $K$. Tras dar diez vueltas completas en vacío sin radiación significativa, ¿qué sucede con su energía cinética?',
          options: [
            'Aumenta porque la fuerza magnética lo acelera continuamente.',
            'Permanece exactamente igual a $K$ porque $\\vec{F}_B \\perp \\vec{v}$ realiza trabajo nulo.',
            'Disminuye a la mitad por cada vuelta.',
            'Se transfiere a la energía del campo magnético.',
          ],
          correctIndex: 1,
          explanations: [
            'La aceleración es puramente centrípeta: cambia la dirección de $\\vec{v}$, no su módulo.',
            'Correcto. Un campo magnético estático no efectúa trabajo sobre una carga libre.',
            'Sin radiación sincrotrón ni colisiones, la rapidez se mantiene constante.',
            'No existe intercambio neto de energía con un campo $\\vec{B}$ estático.',
          ],
        },
      },
    ],
    commonErrors: [
      {
        wrong: 'Aplicar la regla de la mano derecha sin invertir el signo para electrones ($q = -e$).',
        why: 'El producto $\\vec{v}\\times\\vec{B}$ apunta en el sentido de la fuerza sobre cargas positivas; para electrones la fuerza real apunta en sentido opuesto.',
        fix: 'Calcula primero $\\vec{v}\\times\\vec{B}$ y multiplica explícitamente por el signo de $q$.',
      },
      {
        wrong: 'Usar la rapidez total $v$ en $r_L = m v_\\perp / (|q| B)$ cuando la partícula entra formando un ángulo oblicuo $\\theta$ con $\\vec{B}$.',
        why: 'La componente paralela $v_\\parallel = v\\cos\\theta$ no genera fuerza magnética y solo define el paso de la hélice.',
        fix: 'Descompón $\\vec{v}$ en $v_\\perp = v\\sin\\theta$ (fija el radio) y $v_\\parallel = v\\cos\\theta$ (fija el avance axial).',
      },
      {
        wrong: 'Pensar que un campo magnético ejerce fuerza sobre una carga en reposo.',
        why: 'Si $\\vec{v} = \\vec{0}$, entonces $q\\vec{v}\\times\\vec{B} = \\vec{0}$; una carga estacionaria solo responde al campo eléctrico $\\vec{E}$.',
        fix: 'Comprueba siempre que haya velocidad relativa no paralela a $\\vec{B}$.',
      },
      {
        wrong: 'Creer que dos cables con corrientes en el mismo sentido se repelen por analogía con cargas del mismo signo.',
        why: 'Aplicando la regla de la mano derecha a $\\vec{B}_1$ sobre $I_2\\vec{L}$, la fuerza entre corrientes paralelas del mismo sentido es atractiva.',
        fix: 'Dibuja el campo de un hilo en la posición del otro y evalúa $I\\vec{L}\\times\\vec{B}$ paso a paso.',
      },
    ],
    references: [
      { id: 'ref-13-1', citation: 'Griffiths, D. J. (2017). Introduction to Electrodynamics (4.ª ed.). Cambridge University Press.' },
      { id: 'ref-13-2', citation: 'Purcell, E. M., & Morin, D. J. (2013). Electricity and Magnetism (3.ª ed.). Cambridge University Press.' },
      { id: 'ref-13-3', citation: 'Thomson, J. J. (1897). Cathode Rays. Phil. Mag., 44(269), 293–316.' },
      { id: 'ref-13-4', citation: 'Halliday, D., Resnick, R., & Krane, K. S. (2002). Physics, Vol. 2 (5.ª ed.). Wiley.' },
      { id: 'ref-13-5', citation: 'Serway, R. A., & Jewett, J. W. (2018). Physics for Scientists and Engineers (10.ª ed.). Cengage Learning.' },
      { id: 'ref-13-6', citation: 'Chen, F. F. (2016). Introduction to Plasma Physics and Controlled Fusion (3.ª ed.). Springer.' },
    ],
  },

  /* ==========================================================================
   * CAPÍTULO 14: INDUCCIÓN Y ECUACIONES DE MAXWELL
   * ========================================================================== */
  'em-faraday-maxwell': {
    chapterId: 'em-faraday-maxwell',
    readingMinutes: 18,
    lead: 'Cuando los campos eléctrico y magnético varían en el tiempo dejan de ser entidades independientes. La inducción de Faraday y la corriente de desplazamiento de Maxwell acoplan ambos campos en un sistema cerrado cuyas soluciones en el vacío son ondas electromagnéticas que viajan a la velocidad de la luz.',
    sections: [
      {
        id: 'sec-14-1',
        number: '14.1',
        title: 'Flujo magnético y Ley de Faraday-Lenz',
        paragraphs: [
          'En 1831 Michael Faraday descubrió que un campo magnético estacionario no produce corriente en una espira cerrada, pero cualquier variación del flujo magnético $\\Phi_B = \\int_S \\vec{B}\\cdot d\\vec{A}$ (medido en webers, $1\\ \\text{Wb} = 1\\ \\text{T}\\cdot\\text{m}^2$) induce una fuerza electromotriz $\\mathcal{E} = -d\\Phi_B/dt$. El flujo puede variar porque cambia la intensidad de $\\vec{B}$, porque varía el área de la espira o porque cambia el ángulo entre $\\vec{B}$ y el vector normal de la espira (como en un alternador).',
          'El signo menos expresa la Ley de Lenz: la corriente inducida genera un campo magnético propio que se opone al cambio de flujo que la originó. Este signo es exigido por la conservación de la energía; si la corriente reforzara el cambio, un pequeño empujón a un imán frente a una bobina desataría una aceleración ilimitada sin aporte de trabajo (Griffiths, 2017).',
        ],
        equations: [
          {
            label: 'Ley de Faraday-Lenz',
            latex: '\\mathcal{E} = \\oint \\vec{E}\\cdot d\\vec{s} = -N\\frac{d\\Phi_B}{dt}',
            note: 'El campo eléctrico inducido por un flujo variable no es conservativo: sus líneas forman lazos cerrados.',
          },
        ],
        figure: {
          number: 'Figura 14.1',
          src: '/src/assets/images/ch12_faraday_coil_magnet_1797515880030.jpg',
          alt: 'Solenoide de alambre de cobre esmaltado junto a un imán de barra metálico sobre banco oscuro',
          caption:
            'Inducción electromagnética en banco de laboratorio: acercar o alejar el imán de barra modifica el flujo $\\Phi_B$ a través de las espiras de cobre e induce una corriente cuyo sentido se invierte al cambiar la dirección del movimiento.',
        },
        widget: 'ch14-faraday-induction',
        historicalNote: {
          year: '1831',
          title: 'El anillo de hierro de Michael Faraday',
          body: 'El 29 de agosto de 1831, Faraday enrolló dos bobinas aisladas en lados opuestos de un anillo de hierro dulce. Al conectar una batería a la primera bobina, la aguja del galvanómetro de la segunda dio una sacudida breve y volvió a cero; al desconectar la batería, saltó en sentido contrario, revelando que la inducción responde únicamente a la tasa de cambio temporal del flujo.',
          citation: 'Faraday, M. (1832). Experimental Researches in Electricity. Phil. Trans. R. Soc. Lond., 122, 125–162.',
        },
      },
      {
        id: 'sec-14-2',
        number: '14.2',
        title: 'Inductancia, circuitos $RL$ y energía magnética',
        paragraphs: [
          'Cuando cambia la corriente $I(t)$ en una bobina, su propio campo magnético varía e induce una fuerza contraelectromotriz que se opone al cambio de corriente: $\\mathcal{E}_L = -L\\,dI/dt$. La constante geométrica $L = N\\Phi_B / I$ es la autoinductancia, medida en henrys ($1\\ \\text{H} = 1\\ \\text{V}\\cdot\\text{s/A}$). Para un solenoide largo de longitud $\\ell$ y sección $A$, $L = \\mu_0 n^2 A \\ell$.',
          'En un circuito serie $RL$ conectado a una batería $\\mathcal{E}_0$, la corriente no salta instantáneamente sino que crece exponencialmente con la constante de tiempo $\\tau = L/R$: $I(t) = (\\mathcal{E}_0/R)(1 - e^{-t/\\tau})$. La energía acumulada en el campo magnético del inductor es $U_B = \\frac{1}{2}L I^2$, equivalente a una densidad volumétrica de energía $u_B = B^2 / (2\\mu_0)$.',
        ],
        equations: [
          {
            label: 'Autoinductancia y energía magnética',
            latex: '\\mathcal{E}_L = -L\\frac{dI}{dt},\\qquad U_B = \\frac{1}{2}L I^2,\\qquad u_B = \\frac{B^2}{2\\mu_0}',
            note: 'Abrir bruscamente un circuito con alta inductancia produce un pico de tensión elevado porque $|dI/dt|$ es grande.',
          },
        ],
      },
      {
        id: 'sec-14-3',
        number: '14.3',
        title: 'Corriente de desplazamiento y síntesis de Maxwell',
        paragraphs: [
          'Al aplicar la Ley de Ampère magnetostática a un circuito que carga un capacitor de placas paralelas, aparece una contradicción matemática: una superficie plana que corta el cable encierra corriente $I$, pero una superficie abombada que pasa entre las placas no corta ningún cable ($I_{\\text{enc}} = 0$).',
          'James Clerk Maxwell resolvió la inconsistencia en 1861 añadiendo el término de corriente de desplazamiento $I_d = \\varepsilon_0\\,d\\Phi_E/dt$. Entre las placas del capacitor no fluyen cargas libres, pero el campo eléctrico crece a una tasa cuyo producto $\\varepsilon_0\\,d\\Phi_E/dt$ iguala exactamente la corriente de conducción $I$ en el alambre. Con ese término, las cuatro ecuaciones del electromagnetismo quedan completas y compatibles con la conservación de la carga (Purcell y Morin, 2013).',
        ],
        table: {
          caption: 'Tabla 14.1 · Las cuatro ecuaciones de Maxwell en el vacío',
          headers: ['Ley física', 'Forma integral', 'Forma diferencial', 'Significado'],
          latexColumns: [1, 2],
          rows: [
            ['Gauss eléctrica', '\\oint \\vec{E}\\cdot d\\vec{A} = \\dfrac{Q_{\\text{enc}}}{\\varepsilon_0}', '\\nabla\\cdot\\vec{E} = \\dfrac{\\rho}{\\varepsilon_0}', 'Las cargas son fuentes de $\\vec{E}$'],
            ['Gauss magnética', '\\oint \\vec{B}\\cdot d\\vec{A} = 0', '\\nabla\\cdot\\vec{B} = 0', 'No existen monopolos magnéticos'],
            ['Faraday-Lenz', '\\oint \\vec{E}\\cdot d\\vec{s} = -\\dfrac{d\\Phi_B}{dt}', '\\nabla\\times\\vec{E} = -\\dfrac{\\partial\\vec{B}}{\\partial t}', 'Un $\\vec{B}$ variable induce $\\vec{E}$'],
            ['Ampère-Maxwell', '\\oint \\vec{B}\\cdot d\\vec{s} = \\mu_0 I + \\mu_0\\varepsilon_0\\dfrac{d\\Phi_E}{dt}', '\\nabla\\times\\vec{B} = \\mu_0\\vec{J} + \\mu_0\\varepsilon_0\\dfrac{\\partial\\vec{E}}{\\partial t}', 'Corrientes y $\\vec{E}$ variable generan $\\vec{B}$'],
          ],
        },
      },
      {
        id: 'sec-14-4',
        number: '14.4',
        title: 'Ondas electromagnéticas y vector de Poynting',
        paragraphs: [
          'En una región vacía libre de cargas y corrientes ($\\rho = 0$, $\\vec{J} = \\vec{0}$), tomar el rotacional de las ecuaciones de Faraday y Ampère-Maxwell desacopla $\\vec{E}$ y $\\vec{B}$ en sendas ecuaciones de onda tridimensionales con rapidez de propagación $c = 1/\\sqrt{\\mu_0\\varepsilon_0} = 2.99792458 \\times 10^8\\ \\text{m/s}$, unificando la óptica con el electromagnetismo. Heinrich Hertz confirmó experimentalmente estas ondas en 1887 mediante osciladores de chispa.',
          'En una onda plana electromagnética en el vacío, $\\vec{E}$ y $\\vec{B}$ oscilan en fase, son mutuamente perpendiculares y ortogonales a la dirección de propagación, con amplitudes ligadas por $E = c B$. El flujo instantáneo de potencia por unidad de área viene dado por el vector de Poynting $\\vec{S} = (1/\\mu_0)\\vec{E}\\times\\vec{B}$, cuyo promedio temporal entrega la irradiancia $I = E_0^2 / (2\\mu_0 c)$ (Griffiths, 2017).',
        ],
        equations: [
          {
            label: 'Rapidez en el vacío y vector de Poynting',
            latex: 'c = \\frac{1}{\\sqrt{\\mu_0\\varepsilon_0}},\\qquad \\vec{S} = \\frac{1}{\\mu_0}\\,\\vec{E}\\times\\vec{B}',
            note: 'La radiación electromagnética transporta también momento lineal con presión de radiación $P_{\\text{rad}} = I/c$ en absorción total.',
          },
        ],
        example: {
          id: 'ex-14-1',
          number: 'Ejemplo 14.1',
          title: 'Amplitudes de $\\vec{E}$ y $\\vec{B}$ en la luz solar',
          statement:
            'La irradiancia solar media fuera de la atmósfera terrestre es $I = 1361\\ \\text{W/m}^2$. Modela la luz solar como una onda plana monocromática equivalente y estima los valores eficaces $E_{\\text{rms}}$ y $B_{\\text{rms}}$.',
          steps: [
            {
              title: 'Despejar $E_{\\text{rms}}$ desde la irradiancia media',
              explanation: 'Como $I = E_{\\text{rms}}^2 / (\\mu_0 c)$ y la impedancia del vacío es $Z_0 = \\mu_0 c \\approx 376.7\\ \\Omega$, se despeja directamente.',
              latex: 'E_{\\text{rms}} = \\sqrt{I\\,Z_0} = \\sqrt{1361 \\cdot 376.7} \\approx 716\\ \\text{V/m}',
            },
            {
              title: 'Calcular $B_{\\text{rms}} = E_{\\text{rms}} / c$',
              explanation: 'Dividiendo entre $c = 2.998 \\times 10^8\\ \\text{m/s}$ se obtiene la componente magnética.',
              latex: 'B_{\\text{rms}} = \\frac{716}{2.998\\times 10^8} \\approx 2.39\\times 10^{-6}\\ \\text{T} = 2.39\\ \\mu\\text{T}',
            },
          ],
          finalAnswerLatex: 'E_{\\text{rms}} \\approx 716\\ \\text{V/m},\\quad B_{\\text{rms}} \\approx 2.39\\ \\mu\\text{T}',
        },
        conceptCheck: {
          id: 'cc-14-4',
          question:
            'Un imán permanente cae verticalmente con su polo norte hacia abajo a través de un anillo horizontal de cobre cerrado. ¿Cómo se compara su aceleración con $g$ mientras entra al anillo?',
          options: [
            'Es igual a $g$ porque el cobre no es ferromagnético.',
            'Es mayor que $g$ porque el anillo lo succiona.',
            'Es menor que $g$ porque la corriente inducida genera un polo norte superior que repele al imán (Ley de Lenz).',
            'Es cero inmediatamente al acercarse al anillo.',
          ],
          correctIndex: 2,
          explanations: [
            'El cobre no es ferromagnético, pero es un excelente conductor y desarrolla corrientes inducidas de Foucault.',
            'Si la fuerza inducida acelerara al imán, se crearía energía cinética y calor sin fuente externa.',
            'Correcto. Por la Ley de Lenz el anillo induce una fuerza magnética ascendente que frena al imán, disipando energía gravitatoria en efecto Joule.',
            'La fuerza frenadora depende de la rapidez; mientras el imán se acelera desde el reposo, $a$ baja progresivamente por debajo de $g$.',
          ],
        },
      },
    ],
    commonErrors: [
      {
        wrong: 'Suponer que un campo magnético intenso constante induce una fem alta en una espira quieta.',
        why: 'La Ley de Faraday depende exclusivamente de la derivada temporal $d\\Phi_B/dt$; un flujo grande pero constante produce $\\mathcal{E} = 0$.',
        fix: 'Identifica qué variable dentro de $\\Phi_B = B A\\cos\\theta$ cambia con el tiempo antes de derivar.',
      },
      {
        wrong: 'Pensar que en una onda electromagnética en el vacío $\\vec{E}$ y $\\vec{B}$ están desfasados $90^\\circ$ porque el flujo y la fem en un generador lo están.',
        why: 'En una onda plana viajera, $\\vec{E}$ y $\\vec{B}$ alcanzan sus máximos y ceros exactamente en los mismos instantes y lugares.',
        fix: 'Recuerda: $\\vec{E}$ y $\\vec{B}$ son perpendiculares en el espacio, pero van en fase en el tiempo.',
      },
      {
        wrong: 'Interpretar la Ley de Lenz como que la corriente inducida se opone al campo $\\vec{B}$ en sí mismo.',
        why: 'Se opone al *cambio* del flujo magnético: si $\\Phi_B$ está disminuyendo, el campo inducido apunta en el mismo sentido que $\\vec{B}$ para tratar de sostenerlo.',
        fix: 'Determina primero si el flujo está creciendo o decreciendo y luego fija el sentido del campo inducido que compense esa variación.',
      },
      {
        wrong: 'Usar el potencial electrostático escalar $V$ alrededor de un circuito con flujo magnético variable.',
        why: 'Cuando $\\partial\\vec{B}/\\partial t \\ne \\vec{0}$, la integral cerrada $\\oint \\vec{E}\\cdot d\\vec{s}$ no es cero y la lectura de un voltímetro depende de por dónde pasen sus cables.',
        fix: 'Aplica la Ley de Faraday completa $\\oint \\vec{E}\\cdot d\\vec{s} = -d\\Phi_B/dt$ en presencia de campos magnéticos variables.',
      },
    ],
    references: [
      { id: 'ref-14-1', citation: 'Griffiths, D. J. (2017). Introduction to Electrodynamics (4.ª ed.). Cambridge University Press.' },
      { id: 'ref-14-2', citation: 'Purcell, E. M., & Morin, D. J. (2013). Electricity and Magnetism (3.ª ed.). Cambridge University Press.' },
      { id: 'ref-14-3', citation: 'Faraday, M. (1832). Experimental Researches in Electricity. Phil. Trans. R. Soc. Lond., 122, 125–162.' },
      { id: 'ref-14-4', citation: 'Maxwell, J. C. (1865). A Dynamical Theory of the Electromagnetic Field. Phil. Trans. R. Soc. Lond., 155, 459–512.' },
      { id: 'ref-14-5', citation: 'Halliday, D., Resnick, R., & Krane, K. S. (2002). Physics, Vol. 2 (5.ª ed.). Wiley.' },
      { id: 'ref-14-6', citation: 'Jackson, J. D. (1999). Classical Electrodynamics (3.ª ed.). Wiley.' },
    ],
  },
};
