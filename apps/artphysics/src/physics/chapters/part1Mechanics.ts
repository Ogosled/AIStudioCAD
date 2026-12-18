import type { RichChapterContent } from '../chapterContent';

export const PART1_CHAPTERS: Record<string, RichChapterContent> = {
  /* ==========================================================================
   * CAPÍTULO 04: TRABAJO Y CONSERVACIÓN DE ENERGÍA
   * ========================================================================== */
  'mech-work-energy': {
    chapterId: 'mech-work-energy',
    readingMinutes: 17,
    lead: 'Cuando una fuerza varía con la posición a lo largo de una trayectoria curva, integrar directamente las ecuaciones de Newton resulta laborioso. La formulación energética convierte ese problema vectorial en un balance escalar entre trabajo, energía cinética, potencial y disipación térmica.',
    sections: [
      {
        id: 'sec-4-1',
        number: '4.1',
        title: 'Trabajo mecánico como integral de línea',
        paragraphs: [
          'En mecánica clásica, una fuerza $\\vec{F}$ realiza trabajo sobre una partícula solo en la medida en que posee una componente paralela al desplazamiento infinitesimal $d\\vec{r}$. Cuando $\\vec{F}$ es constante en magnitud y dirección sobre un desplazamiento recto $\\Delta\\vec{r}$, el trabajo se reduce al producto escalar $W = \\vec{F}\\cdot\\Delta\\vec{r} = F\\,\\Delta r\\cos\\phi$.',
          'Si la fuerza cambia con la posición, como ocurre con un resorte que obedece la ley de Hooke $F_x(x) = -k x$ o con la atracción gravitatoria a grandes alturas, el desplazamiento se particiona en tramos $d\\vec{r}$ y se suma el límite continuo mediante una integral de línea entre las posiciones inicial $\\vec{r}_1$ y final $\\vec{r}_2$ (Kleppner y Kolenkow, 2014).',
          'La unidad de trabajo en el Sistema Internacional es el joule ($1\\ \\text{J} = 1\\ \\text{N}\\cdot\\text{m} = 1\\ \\text{kg}\\cdot\\text{m}^2/\\text{s}^2$). El signo de $W$ indica el sentido de la transferencia: es positivo cuando la fuerza favorece el desplazamiento ($0 \\le \\phi < 90^\\circ$), negativo cuando se opone ($90^\\circ < \\phi \\le 180^\\circ$) y nulo cuando actúa en dirección perpendicular, como la fuerza normal sobre una superficie rígida fija.',
        ],
        equations: [
          {
            label: 'Integral de trabajo',
            latex: 'W_{1\\to 2} = \\int_{\\vec{r}_1}^{\\vec{r}_2} \\vec{F}(\\vec{r})\\cdot d\\vec{r}',
            note: 'En una dimensión coincide con el área algebraica bajo la curva $F_x(x)$ entre $x_1$ y $x_2$.',
          },
          {
            label: 'Trabajo de un resorte ideal',
            latex: 'W_s = \\int_{x_1}^{x_2} (-k x)\\,dx = \\frac{1}{2}k x_1^2 - \\frac{1}{2}k x_2^2',
            note: 'Depende únicamente de las elongaciones inicial y final respecto al equilibrio $x = 0$.',
          },
        ],
        example: {
          id: 'ex-4-1',
          number: 'Ejemplo 4.1',
          title: 'Trabajo de una fuerza dependiente de la posición',
          statement:
            'Una partícula se desplaza sobre el eje $x$ desde $x_1 = 0$ hasta $x_2 = 4.0\\ \\text{m}$ bajo la acción de una fuerza $F_x(x) = (6.0\\ \\text{N/m})x - (1.5\\ \\text{N/m}^2)x^2$. Calcula el trabajo efectuado por la fuerza.',
          steps: [
            {
              title: 'Plantear la integral definida',
              explanation: 'Como el movimiento es unidimensional, $d\\vec{r} = dx\\,\\hat{i}$ y basta integrar $F_x(x)$ entre $0$ y $4.0\\ \\text{m}$.',
              latex: 'W = \\int_0^{4.0} (6.0\\,x - 1.5\\,x^2)\\,dx',
            },
            {
              title: 'Evaluar la primitiva',
              explanation: 'Se integra término a término y se sustituyen los límites.',
              latex: 'W = \\left[3.0\\,x^2 - 0.50\\,x^3\\right]_0^{4.0} = 3.0(16) - 0.50(64) = 48 - 32',
            },
          ],
          finalAnswerLatex: 'W = 16\\ \\text{J}',
        },
      },
      {
        id: 'sec-4-2',
        number: '4.2',
        title: 'Teorema del trabajo y la energía cinética',
        paragraphs: [
          'La conexión entre el trabajo neto y el cambio de rapidez se obtiene aplicando la regla de la cadena a la Segunda Ley de Newton. En una dimensión, $a_x = dv_x/dt = (dv_x/dx)(dx/dt) = v_x\\,dv_x/dx$. Al multiplicar ambos miembros por $m\\,dx$ e integrar entre los estados inicial y final, el tiempo desaparece de la ecuación.',
          'El mismo procedimiento en tres dimensiones utiliza la identidad $\\vec{a}\\cdot d\\vec{r} = (d\\vec{v}/dt)\\cdot\\vec{v}\\,dt = \\frac{1}{2}\\,d(\\vec{v}\\cdot\\vec{v}) = \\frac{1}{2}\\,d(v^2)$. La cantidad escalar $K = \\frac{1}{2}m v^2$ se define como energía cinética traslacional de la partícula (Halliday, Resnick y Krane, 2002).',
          'El teorema $W_{\\text{neto}} = \\Delta K$ vale para cualquier tipo de fuerza (constante, elástica, gravitatoria o de fricción) siempre que el cuerpo pueda modelarse como una partícula sin cambios internos de temperatura o deformación. Cuando existen fuerzas disipativas entre superficies extensas, conviene separar el trabajo conservativo del término térmico.',
        ],
        equations: [
          {
            label: 'Teorema trabajo-energía',
            latex: 'W_{\\text{neto}} = \\int_{\\vec{r}_1}^{\\vec{r}_2} \\left(\\sum \\vec{F}\\right)\\cdot d\\vec{r} = \\frac{1}{2}m v_2^2 - \\frac{1}{2}m v_1^2 = \\Delta K',
            note: 'Relaciona directamente el estado de movimiento inicial y final sin resolver $x(t)$.',
          },
        ],
        figure: {
          number: 'Figura 4.1',
          src: '/src/assets/images/ch4_newton_cradle_work_1797515877952.jpg',
          alt: 'Péndulo de Newton con cinco esferas de acero pulido y una esfera elevada lista para descender',
          caption:
            'Péndulo de Newton en banco de laboratorio: la altura inicial fija la energía potencial $m g h$, que se transforma en energía cinética al descender antes de transferirse a la cadena de esferas.',
        },
        conceptCheck: {
          id: 'cc-4-2',
          question:
            'Un satélite describe una órbita circular con rapidez constante alrededor de la Tierra. ¿Cuánto trabajo realiza la fuerza gravitatoria durante media vuelta?',
          options: [
            'Positivo, porque el satélite cambia de posición.',
            'Cero, porque la fuerza gravitatoria es siempre perpendicular a $d\\vec{r}$ y $\\Delta K = 0$.',
            'Negativo, porque la gravedad frena al satélite.',
            'Igual a $-2 G M m / r$.',
          ],
          correctIndex: 1,
          explanations: [
            'Que haya desplazamiento no implica trabajo no nulo si el ángulo entre $\\vec{F}$ y $d\\vec{r}$ es $90^\\circ$ en todo punto.',
            'Correcto. En una órbita circular la rapidez no cambia ($\\Delta K = 0$) y $\\vec{F}_g \\perp d\\vec{r}$ en cada instante, por lo que $W = 0$.',
            'La fuerza gravitatoria radial no tiene componente tangencial en un círculo y no altera la rapidez.',
            'El potencial cambia solo si varía la distancia radial $r$, lo cual no sucede en una órbita circular.',
          ],
        },
      },
      {
        id: 'sec-4-3',
        number: '4.3',
        title: 'Fuerzas conservativas, energía potencial y disipación',
        paragraphs: [
          'Una fuerza es conservativa cuando el trabajo que efectúa entre dos puntos $A$ y $B$ depende únicamente de sus posiciones y no del camino seguido. De forma equivalente, su integral a lo largo de cualquier trayectoria cerrada es nula: $\\oint \\vec{F}\\cdot d\\vec{r} = 0$. La gravedad y la fuerza elástica de un resorte ideal cumplen esta condición; la fricción cinética y el arrastre aerodinámico no la cumplen.',
          'Para toda fuerza conservativa existe una función escalar de energía potencial $U(\\vec{r})$ tal que el trabajo realizado por la fuerza coincide con el negativo del cambio de potencial, $W_c = -\\Delta U$. Invirtiendo esta integral en coordenadas cartesianas, cada componente de la fuerza se recupera como derivada espacial negativa del potencial: $\\vec{F} = -\\nabla U$.',
          'En un sistema con fuerzas conservativas y fricción cinética $f_k$, el trabajo no conservativo $W_{\\text{nc}} = -f_k d$ se convierte en energía térmica $E_{\\text{th}} = +f_k d$ distribuida entre las superficies en contacto. Así, la suma $K + U + E_{\\text{th}}$ se conserva a lo largo de todo el recorrido (Serway y Jewett, 2018).',
        ],
        equations: [
          {
            label: 'Gradiente de potencial',
            latex: '\\vec{F}(\\vec{r}) = -\\nabla U = -\\frac{\\partial U}{\\partial x}\\hat{i} - \\frac{\\partial U}{\\partial y}\\hat{j} - \\frac{\\partial U}{\\partial z}\\hat{k}',
            note: 'En equilibrio estable, $dU/dx = 0$ y $d^2U/dx^2 > 0$ (mínimo local de $U$).',
          },
          {
            label: 'Balance energético general',
            latex: 'K_i + U_i = K_f + U_f + E_{\\text{th}}',
            note: 'Cuando $E_{\\text{th}} = 0$, la energía mecánica $E = K + U$ permanece constante.',
          },
        ],
        table: {
          caption: 'Tabla 4.1 · Potenciales conservativos frecuentes y fuerza asociada',
          headers: ['Interacción', 'Energía potencial', 'Fuerza derivada', 'Referencia habitual'],
          latexColumns: [1, 2],
          rows: [
            ['Gravedad uniforme', 'U_g = m g y', 'F_y = -m g', 'Nivel arbitrario $y = 0$'],
            ['Resorte ideal (Hooke)', 'U_e = \\tfrac{1}{2}k x^2', 'F_x = -k x', 'Longitud natural $x = 0$'],
            ['Gravitación universal', 'U_G = -\\dfrac{G M m}{r}', 'F_r = -\\dfrac{G M m}{r^2}', '$U_G(\\infty) = 0$'],
            ['Electrostática puntual', 'U_E = \\dfrac{q_1 q_2}{4\\pi\\varepsilon_0 r}', 'F_r = \\dfrac{q_1 q_2}{4\\pi\\varepsilon_0 r^2}', '$U_E(\\infty) = 0$'],
          ],
        },
        widget: 'ch4-energy-roller',
        historicalNote: {
          year: '1845',
          title: 'El experimento de las paletas de James Prescott Joule',
          body: 'Mediante pesas de plomo que descendían una altura conocida y hacían girar un juego de paletas sumergidas en un calorímetro aislado de agua, Joule midió el ascenso de temperatura producido por el trabajo mecánico disipado. Su determinación del equivalente mecánico del calor estableció que el trabajo perdido por fricción no desaparece, sino que incrementa la energía interna del medio.',
          citation: 'Joule, J. P. (1850). Phil. Trans. R. Soc. Lond., 140, 61–82.',
        },
      },
      {
        id: 'sec-4-4',
        number: '4.4',
        title: 'Potencia mecánica y rendimiento',
        paragraphs: [
          'El trabajo indica cuánta energía se transfiere, pero no con qué rapidez ocurre esa transferencia. La potencia instantánea se define como la derivada temporal del trabajo: $P = dW/dt$. En el SI se expresa en watts ($1\\ \\text{W} = 1\\ \\text{J/s}$).',
          'Si una fuerza $\\vec{F}$ actúa sobre un cuerpo que se desplaza con velocidad $\\vec{v} = d\\vec{r}/dt$, la potencia entregada por esa fuerza toma la forma $P = \\vec{F}\\cdot\\vec{v}$. Esta expresión permite calcular la potencia que debe desarrollar un motor para mantener una rapidez constante venciendo una fuerza resistiva aerodinámica $F_d \\propto v^2$: en ese régimen la potencia necesaria crece proporcionalmente a $v^3$.',
          'En máquinas reales, parte de la potencia suministrada $P_{\\text{ent}}$ se disipa en fricción interna y pérdidas eléctricas. El rendimiento mecánico $\\eta = P_{\\text{útil}} / P_{\\text{ent}}$ cuantifica la fracción efectivamente convertida en trabajo útil y siempre satisface $0 \\le \\eta < 1$.',
        ],
        equations: [
          {
            label: 'Potencia instantánea',
            latex: 'P = \\frac{dW}{dt} = \\vec{F}\\cdot\\vec{v}',
            note: 'Si un vehículo duplica su rapidez bajo arrastre cuadrático, la potencia aerodinámica se multiplica por $8$.',
          },
        ],
        example: {
          id: 'ex-4-2',
          number: 'Ejemplo 4.2',
          title: 'Compresión de un resorte con fricción en plano horizontal',
          statement:
            'Un bloque de $m = 1.5\\ \\text{kg}$ desliza a $v_i = 4.0\\ \\text{m/s}$ hacia un resorte horizontal de constante $k = 300\\ \\text{N/m}$. El coeficiente de fricción cinética sobre toda la pista es $\\mu_k = 0.20$. Determina la compresión máxima $x$ si el bloque impacta el resorte de inmediato.',
          steps: [
            {
              title: 'Escribir el balance de energía entre el impacto y el reposo instantáneo',
              explanation: 'En el punto de compresión máxima $v_f = 0$, la energía cinética inicial se reparte entre la energía elástica del resorte y la energía térmica disipada por fricción en la distancia $x$.',
              latex: '\\frac{1}{2}m v_i^2 = \\frac{1}{2}k x^2 + \\mu_k m g x',
            },
            {
              title: 'Sustituir los datos y resolver la ecuación cuadrática',
              explanation: 'Se calculan los coeficientes numéricos con $g = 9.81\\ \\text{m/s}^2$: $\\frac{1}{2}m v_i^2 = 12.0\\ \\text{J}$, $\\frac{1}{2}k = 150\\ \\text{N/m}$ y $\\mu_k m g = 2.943\\ \\text{N}$.',
              latex: '150\\,x^2 + 2.943\\,x - 12.0 = 0 \\implies x = \\frac{-2.943 + \\sqrt{2.943^2 + 4(150)(12.0)}}{300}',
            },
          ],
          finalAnswerLatex: 'x \\approx 0.273\\ \\text{m}',
        },
        conceptCheck: {
          id: 'cc-4-4',
          question:
            'Un bloque parte del reposo desde una altura $h$ por una rampa curva sin fricción y otro bloque idéntico cae verticalmente desde la misma altura $h$. Al llegar al suelo, ¿cómo se comparan sus rapideces?',
          options: [
            'El que cae verticalmente llega más rápido porque recorre menor distancia.',
            'El de la rampa llega más rápido porque la normal lo acelera.',
            'Ambos llegan con la misma rapidez $v = \\sqrt{2 g h}$, aunque en distintos tiempos.',
            'Depende del radio de curvatura de la rampa.',
          ],
          correctIndex: 2,
          explanations: [
            'La caída vertical tarda menos tiempo, pero la rapidez final depende solo del desnivel $h$ cuando no hay fricción.',
            'La fuerza normal es perpendicular al desplazamiento en todo punto y no efectúa trabajo.',
            'Correcto. Como la gravedad es conservativa y la normal no trabaja, $\\frac{1}{2}m v^2 = m g h$ en ambos casos.',
            'La forma de la curva altera el tiempo de descenso, no el balance de energía mecánica.',
          ],
        },
      },
    ],
    commonErrors: [
      {
        wrong: 'Contar dos veces la gravedad: incluir $W_g$ en $W_{\\text{nc}}$ y al mismo tiempo escribir $U_g = m g y$.',
        why: 'El término $-\\Delta U_g$ ya representa el trabajo gravitatorio. Sumarlo de nuevo duplica el efecto del peso.',
        fix: 'Decide un esquema único: usa $W_{\\text{neto}} = \\Delta K$ con todas las fuerzas, o bien $K_i + U_i + W_{\\text{nc}} = K_f + U_f$ dejando fuera del trabajo no conservativo a la gravedad y al resorte.',
      },
      {
        wrong: 'Suponer que la fuerza de fricción realiza siempre trabajo negativo.',
        why: 'La fricción cinética sobre un bloque en un piso fijo se opone al desplazamiento, pero la fricción estática que acelera una caja sobre una cinta transportadora apunta en el mismo sentido que el movimiento.',
        fix: 'Calcula el signo del trabajo siempre con el producto escalar $\\vec{f}\\cdot d\\vec{r}$ en el marco inercial elegido.',
      },
      {
        wrong: 'Usar $W = F\\,\\Delta x$ para un resorte sustituyendo la fuerza máxima $k x$.',
        why: 'La fuerza elástica crece linealmente de $0$ a $k x$; multiplicar el máximo por $x$ sobrestima el trabajo por un factor de $2$.',
        fix: 'Integra $\\int k x\\,dx = \\frac{1}{2}k x^2$ o emplea la fuerza promedio $\\frac{1}{2}k x$.',
      },
      {
        wrong: 'Confundir energía potencial nula con fuerza nula.',
        why: 'El cero de $U$ es arbitrario y se puede desplazar sumando una constante sin cambiar la física.',
        fix: 'Verifica el equilibrio con la derivada $dU/dx = 0$, nunca con el valor puntual $U(x) = 0$.',
      },
    ],
    references: [
      { id: 'ref-4-1', citation: 'Halliday, D., Resnick, R., & Krane, K. S. (2002). Physics, Vol. 1 (5.ª ed.). Wiley.' },
      { id: 'ref-4-2', citation: 'Kleppner, D., & Kolenkow, R. (2014). An Introduction to Mechanics (2.ª ed.). Cambridge University Press.' },
      { id: 'ref-4-3', citation: 'Serway, R. A., & Jewett, J. W. (2018). Physics for Scientists and Engineers (10.ª ed.). Cengage Learning.' },
      { id: 'ref-4-4', citation: 'Joule, J. P. (1850). On the Mechanical Equivalent of Heat. Phil. Trans. R. Soc. Lond., 140, 61–82.' },
      { id: 'ref-4-5', citation: 'Feynman, R. P., Leighton, R. B., & Sands, M. (2010). The Feynman Lectures on Physics, Vol. I, Cap. 4 y 13. Basic Books.' },
      { id: 'ref-4-6', citation: 'Taylor, J. R. (2005). Classical Mechanics. University Science Books.' },
    ],
  },

  /* ==========================================================================
   * CAPÍTULO 05: MOMENTO LINEAL, CHOQUES Y ROTACIÓN
   * ========================================================================== */
  'mech-momentum-rotation': {
    chapterId: 'mech-momentum-rotation',
    readingMinutes: 18,
    lead: 'Durante un impacto breve las fuerzas internas alcanzan picos elevados difíciles de medir, pero se cancelan por pares debido a la Tercera Ley. El momento lineal y el momento angular permiten resolver colisiones y movimientos de cuerpos rígidos a partir de principios de conservación exactos.',
    sections: [
      {
        id: 'sec-5-1',
        number: '5.1',
        title: 'Impulso, conservación del momento lineal y colisiones',
        paragraphs: [
          'La forma general de la Segunda Ley de Newton expresa la fuerza neta como la derivada temporal del momento lineal $\\vec{p} = m\\vec{v}$. Integrando respecto al tiempo durante un intervalo $[t_1, t_2]$ se obtiene el teorema del impulso y el momento: $\\vec{J} = \\int_{t_1}^{t_2} \\vec{F}(t)\\,dt = \\Delta\\vec{p}$.',
          'En un sistema de muchas partículas, las fuerzas internas entre cada par $(i, j)$ cumplen $\\vec{F}_{ij} + \\vec{F}_{ji} = \\vec{0}$. Al sumar las ecuaciones de movimiento de todas las partículas, las interacciones internas se cancelan idénticamente y queda $d\\vec{P}/dt = \\sum \\vec{F}_{\\text{ext}}$. Si la fuerza externa neta es nula (o despreciable frente a la fuerza impulsiva durante la duración del choque), el momento total $\\vec{P}$ se conserva.',
          'Las colisiones unidimensionales se clasifican mediante el coeficiente de restitución $e = -(v_2\' - v_1\')/(v_2 - v_1) \\in [0, 1]$, que mide la razón entre la rapidez relativa de alejamiento y la de acercamiento. Cuando $e = 1$ la colisión es elástica y también se conserva la energía cinética total; cuando $e = 0$ los cuerpos quedan adheridos y la fracción de energía cinética disipada en calor y deformación es máxima (Kleppner y Kolenkow, 2014).',
        ],
        equations: [
          {
            label: 'Teorema impulso-momento',
            latex: '\\vec{J} = \\int_{t_1}^{t_2} \\vec{F}(t)\\,dt = \\vec{p}_f - \\vec{p}_i',
            note: 'Para fuerzas de corta duración, $\\vec{F}_{\\text{prom}} = \\Delta\\vec{p} / \\Delta t$.',
          },
          {
            label: 'Velocidades tras colisión 1D',
            latex: 'v_1\' = \\frac{m_1 v_1 + m_2 v_2 - m_2 e(v_1 - v_2)}{m_1 + m_2}',
            note: 'Intercambiando los índices $1 \\leftrightarrow 2$ se obtiene $v_2\'$. Para $e = 1$ y $m_1 = m_2$, las velocidades se intercambian.',
          },
        ],
        widget: 'ch5-collision-lab',
        historicalNote: {
          year: '1668',
          title: 'El concurso de la Royal Society sobre las leyes del choque',
          body: 'En 1668 la Royal Society de Londres convocó a los matemáticos europeos a formular las leyes del choque entre esferas. John Wallis resolvió el caso inelástico, mientras que Christopher Wren y Christiaan Huygens presentaron de manera independiente las reglas exactas del choque elástico, anticipando tanto la conservación de la cantidad de movimiento con signo como la conservación de $m v^2$ (vis viva).',
          citation: 'Huygens, C. (1669). Phil. Trans. R. Soc. Lond., 4(46), 925–928.',
        },
      },
      {
        id: 'sec-5-2',
        number: '5.2',
        title: 'Centro de masa y sistemas de partículas',
        paragraphs: [
          'Un cuerpo extenso que gira y cae bajo gravedad describe un movimiento complejo en cualquiera de sus bordes, pero existe un punto geométrico ponderado por la masa, el centro de masa $\\vec{R}_{\\text{cm}}$, que se traslada como si toda la masa $M$ estuviera concentrada allí y sobre él actuara la suma de las fuerzas externas.',
          'Para una distribución continua de densidad $\\rho(\\vec{r})$, la suma discreta se reemplaza por la integral $\\vec{R}_{\\text{cm}} = (1/M)\\int \\vec{r}\\,dm$. En objetos con planos o ejes de simetría de densidad uniforme, el centro de masa pertenece necesariamente a esos elementos de simetría, aunque puede quedar fuera del material sólido, como sucede en un anillo o una escuadra.',
          'En el marco de referencia del centro de masa el momento total es cero ($\\vec{P}_{\\text{cm}} = \\vec{0}$). Resolver colisiones en ese marco simplifica el álgebra: en una colisión elástica 1D, cada partícula simplemente invierte el signo de su velocidad respecto al centro de masa (Halliday, Resnick y Krane, 2002).',
        ],
        equations: [
          {
            label: 'Posición y dinámica del centro de masa',
            latex: '\\vec{R}_{\\text{cm}} = \\frac{1}{M}\\int \\vec{r}\\,dm,\\qquad \\sum \\vec{F}_{\\text{ext}} = M\\,\\vec{a}_{\\text{cm}}',
            note: 'Las fuerzas internas (explosiones, resortes internos, choques entre fragmentos) no alteran la trayectoria de $\\vec{R}_{\\text{cm}}$.',
          },
        ],
        figure: {
          number: 'Figura 5.1',
          src: '/src/assets/images/ch4_newton_cradle_work_1797515877952.jpg',
          alt: 'Cadena de cinco esferas metálicas suspendidas en un péndulo de Newton',
          caption:
            'Colisiones casi elásticas ($e \\approx 0.99$) en serie: conservar simultáneamente el momento lineal y la energía cinética exige que salga despedida exactamente una esfera del extremo opuesto con la misma rapidez.',
        },
      },
      {
        id: 'sec-5-3',
        number: '5.3',
        title: 'Torque, momento de inercia y rodadura sin deslizamiento',
        paragraphs: [
          'La capacidad de una fuerza $\\vec{F}$ para producir aceleración angular respecto a un origen $O$ depende tanto de su magnitud como de su brazo de palanca perpendicular. Esta acción se cuantifica mediante el vector torque $\\vec{\\tau} = \\vec{r}\\times\\vec{F}$, cuya magnitud es $r F\\sin\\phi$ y cuyas unidades son $\\text{N}\\cdot\\text{m}$.',
          'La inercia rotacional frente a cambios de velocidad angular alrededor de un eje fijo viene dada por el momento de inercia $I = \\int r_\\perp^2\\,dm$, donde $r_\\perp$ es la distancia perpendicular de cada elemento de masa al eje. Cuanto más alejada del eje esté la masa, mayor es $I$ y menor la aceleración angular $\\alpha$ bajo un mismo torque. Si se conoce $I_{\\text{cm}}$ respecto a un eje que pasa por el centro de masa, el teorema de los ejes paralelos (Steiner) entrega $I = I_{\\text{cm}} + M d^2$ para cualquier eje paralelo separado una distancia $d$.',
          'Cuando un cilindro o una esfera rueda sin deslizar sobre un plano, el punto de contacto está instantáneamente en reposo, lo que impone la ligadura cinemática $v_{\\text{cm}} = \\omega R$ y $a_{\\text{cm}} = \\alpha R$. La energía cinética total se divide entre traslación y rotación: $K = \\frac{1}{2}M v_{\\text{cm}}^2 + \\frac{1}{2}I_{\\text{cm}}\\omega^2$. Por ello una esfera maciza desciende más rápido por una rampa que un aro del mismo radio y masa.',
        ],
        equations: [
          {
            label: 'Dinámica rotacional y Steiner',
            latex: '\\sum \\tau_z = I\\,\\alpha_z,\\qquad I = I_{\\text{cm}} + M d^2',
            note: 'El teorema de Steiner muestra que el momento de inercia es mínimo para el eje que pasa por el centro de masa.',
          },
          {
            label: 'Aceleración en rodadura pura por un plano inclinado',
            latex: 'a_{\\text{cm}} = \\frac{g\\sin\\theta}{1 + I_{\\text{cm}}/(M R^2)}',
            note: 'Independiente de la masa $M$ y del radio $R$; depende solo del factor geométrico $I_{\\text{cm}}/(M R^2)$.',
          },
        ],
        table: {
          caption: 'Tabla 5.1 · Momentos de inercia principales de cuerpos homogéneos de masa $M$',
          headers: ['Cuerpo rígido', 'Eje de rotación', 'Momento de inercia', 'Factor $I/(MR^2)$'],
          latexColumns: [2, 3],
          rows: [
            ['Aro o cilindro hueco delgado', 'Eje de simetría', 'I = M R^2', '1'],
            ['Disco o cilindro macizo', 'Eje de simetría', 'I = \\tfrac{1}{2} M R^2', '0.50'],
            ['Esfera maciza', 'Diámetro central', 'I = \\tfrac{2}{5} M R^2', '0.40'],
            ['Cascarón esférico delgado', 'Diámetro central', 'I = \\tfrac{2}{3} M R^2', '0.67'],
            ['Varilla delgada de longitud $L$', 'Centro perpendicular', 'I = \\tfrac{1}{12} M L^2', '\\text{—}'],
          ],
        },
        example: {
          id: 'ex-5-1',
          number: 'Ejemplo 5.1',
          title: 'Carrera entre un disco macizo y un aro por una rampa',
          statement:
            'Un disco macizo ($I_{\\text{cm}} = \\frac{1}{2}M R^2$) y un aro ($I_{\\text{cm}} = M R^2$) se sueltan desde el reposo a una altura $h = 1.50\\ \\text{m}$ y ruedan sin deslizar. Calcula la rapidez traslacional de cada uno al pie de la rampa.',
          steps: [
            {
              title: 'Aplicar conservación de energía con la ligadura $\\omega = v / R$',
              explanation: 'La fricción estática en el punto de contacto instantáneo no desliza y no disipa energía mecánica.',
              latex: 'M g h = \\frac{1}{2}M v^2 + \\frac{1}{2}I_{\\text{cm}}\\left(\\frac{v}{R}\\right)^2 = \\frac{1}{2}M v^2\\left(1 + \\frac{I_{\\text{cm}}}{M R^2}\\right)',
            },
            {
              title: 'Despejar $v$ y evaluar para cada geometría',
              explanation: 'Con $2 g h = 2(9.81)(1.50) = 29.43\\ \\text{m}^2/\\text{s}^2$, se divide por $1.50$ (disco) y por $2.00$ (aro).',
              latex: 'v_{\\text{disco}} = \\sqrt{\\frac{29.43}{1.50}} = 4.43\\ \\text{m/s},\\qquad v_{\\text{aro}} = \\sqrt{\\frac{29.43}{2.00}} = 3.84\\ \\text{m/s}',
            },
          ],
          finalAnswerLatex: 'v_{\\text{disco}} = 4.43\\ \\text{m/s},\\quad v_{\\text{aro}} = 3.84\\ \\text{m/s}',
        },
      },
      {
        id: 'sec-5-4',
        number: '5.4',
        title: 'Momento angular y su conservación',
        paragraphs: [
          'El momento angular de una partícula respecto a un origen $O$ se define como $\\vec{L} = \\vec{r}\\times\\vec{p}$. Derivando respecto al tiempo, $\\frac{d\\vec{L}}{dt} = \\vec{v}\\times(m\\vec{v}) + \\vec{r}\\times\\vec{F} = \\vec{\\tau}$, pues el producto vectorial de un vector consigo mismo es cero.',
          'Para un cuerpo rígido que rota alrededor de un eje de simetría fijo, el momento angular proyectado sobre el eje es $L_z = I\\omega_z$. Si el torque externo neto respecto a ese eje es nulo, el producto $I\\omega$ se conserva aunque la distribución de masa cambie internamente. Cuando un patinador recoge los brazos, su momento de inercia disminuye de $I_1$ a $I_2$ y su rapidez angular aumenta en la razón $\\omega_2 = (I_1/I_2)\\omega_1$.',
          'Conviene notar que en esa contracción radial la energía cinética rotacional $K = L^2 / (2 I)$ aumenta: el incremento proviene exactamente del trabajo positivo que realizan los músculos al atraer las masas hacia el eje contra la fuerza centrípeta requerida (Serway y Jewett, 2018).',
        ],
        equations: [
          {
            label: 'Conservación del momento angular',
            latex: '\\sum \\vec{\\tau}_{\\text{ext}} = \\frac{d\\vec{L}}{dt} = \\vec{0} \\implies I_1\\omega_1 = I_2\\omega_2',
            note: 'La energía rotacional $K = L^2/(2I)$ varía si $I$ cambia mediante fuerzas internas.',
          },
        ],
        conceptCheck: {
          id: 'cc-5-4',
          question:
            'Una plataforma giratoria sin fricción rota con rapidez $\\omega_0$. Una persona parada en el borde camina lentamente hacia el centro. ¿Qué ocurre con el momento angular $L$ y la energía cinética $K$ del sistema?',
          options: [
            'Tanto $L$ como $K$ permanecen constantes.',
            '$L$ se conserva y $K$ aumenta.',
            '$L$ disminuye y $K$ se conserva.',
            'Tanto $L$ como $K$ disminuyen.',
          ],
          correctIndex: 1,
          explanations: [
            'Al disminuir $I$ con $L$ constante, $K = L^2/(2I)$ necesariamente cambia.',
            'Correcto. No existe torque externo respecto al eje, de modo que $L$ se conserva; al reducirse $I$, $K = L^2/(2I)$ crece gracias al trabajo muscular interno.',
            'Las fuerzas entre los zapatos y la plataforma son internas al sistema y no alteran el momento angular total.',
            'Ni el momento angular se pierde ni la rapidez angular disminuye al acercarse al eje.',
          ],
        },
      },
    ],
    commonErrors: [
      {
        wrong: 'Conservar la energía cinética en un péndulo balístico durante el impacto de la bala en el bloque.',
        why: 'La incrustación de la bala es una colisión totalmente inelástica ($e = 0$) que disipa la mayor parte de la energía cinética en calor y deformación.',
        fix: 'Divide el problema en dos etapas: conserva momento lineal durante el choque y conserva energía mecánica solo después del impacto, durante el ascenso del péndulo.',
      },
      {
        wrong: 'Tratar el momento lineal $\\vec{p}$ como un escalar sin signo en rebotes.',
        why: 'Si una pelota de masa $m$ rebota de $+v$ a $-v$, el cambio de momento es $\\Delta p = -2 m v$, no cero.',
        fix: 'Asigna un eje positivo claro antes de escribir las velocidades y conserva siempre los signos.',
      },
      {
        wrong: 'Aplicar el teorema de Steiner $I_2 = I_1 + M d^2$ entre dos ejes paralelos cualesquiera sin pasar por el centro de masa.',
        why: 'La fórmula exige que uno de los ejes pase por el centro de masa; de lo contrario aparecen términos cruzados no nulos.',
        fix: 'Traslada primero al eje del centro de masa ($I_{\\text{cm}} = I_1 - M d_1^2$) y luego al segundo eje ($I_2 = I_{\\text{cm}} + M d_2^2$).',
      },
      {
        wrong: 'Suponer que la fricción en rodadura sin deslizamiento es cinética ($f_k = \\mu_k N$).',
        why: 'Si no hay deslizamiento relativo en el punto de contacto, la fricción es estática y su magnitud se determina con $\\sum F$ y $\\sum \\tau$, quedando por debajo de $\\mu_s N$.',
        fix: 'Usa $f_s$ como incógnita junto con $a_{\\text{cm}} = \\alpha R$ y verifica al final que $f_s \\le \\mu_s N$.',
      },
    ],
    references: [
      { id: 'ref-5-1', citation: 'Kleppner, D., & Kolenkow, R. (2014). An Introduction to Mechanics (2.ª ed.). Cambridge University Press.' },
      { id: 'ref-5-2', citation: 'Halliday, D., Resnick, R., & Krane, K. S. (2002). Physics, Vol. 1 (5.ª ed.). Wiley.' },
      { id: 'ref-5-3', citation: 'Serway, R. A., & Jewett, J. W. (2018). Physics for Scientists and Engineers (10.ª ed.). Cengage Learning.' },
      { id: 'ref-5-4', citation: 'Huygens, C. (1669). De Motu Corporum ex Percussione. Phil. Trans. R. Soc. Lond., 4(46), 925–928.' },
      { id: 'ref-5-5', citation: 'Marion, J. B., & Thornton, S. T. (2004). Classical Dynamics of Particles and Systems (5.ª ed.). Brooks/Cole.' },
      { id: 'ref-5-6', citation: 'Taylor, J. R. (2005). Classical Mechanics. University Science Books.' },
    ],
  },

  /* ==========================================================================
   * CAPÍTULO 06: GRAVITACIÓN UNIVERSAL Y ÓRBITAS
   * ========================================================================== */
  'gravitation-orbits': {
    chapterId: 'gravitation-orbits',
    readingMinutes: 17,
    lead: 'Una única fuerza central inversamente proporcional al cuadrado de la distancia explica la caída de un proyectil cerca de la superficie terrestre, las mareas oceánicas y la geometría exacta de las órbitas planetarias y de escape.',
    sections: [
      {
        id: 'sec-6-1',
        number: '6.1',
        title: 'Ley de gravitación universal y teorema de la esfera',
        paragraphs: [
          'En los *Principia* (1687), Isaac Newton postuló que dos partículas cualesquiera de masas $m_1$ y $m_2$ separadas por una distancia $r$ se atraen a lo largo de la recta que las une con una fuerza de magnitud $F = G m_1 m_2 / r^2$. La constante gravitacional universal medida por la metrología contemporánea vale $G = 6.67430(15) \\times 10^{-11}\\ \\text{m}^3/(\\text{kg}\\cdot\\text{s}^2)$ (CODATA, 2022).',
          'Para aplicar esta ley a planetas y estrellas extensos, Newton demostró dos resultados integrales conocidos como el teorema de la corteza esférica: una cáscara esférica de densidad uniforme atrae a una masa exterior exactamente como si toda su masa estuviera concentrada en el centro, y ejerce fuerza neta nula sobre cualquier masa situada en su cavidad interior.',
          'Al nivel del mar, el campo gravitatorio terrestre tiene magnitud $g(R_\\oplus) = G M_\\oplus / R_\\oplus^2 \\approx 9.81\\ \\text{m/s}^2$, con pequeñas variaciones geográficas debidas al achatamiento polar y a la rotación terrestre (Halliday, Resnick y Krane, 2002).',
        ],
        equations: [
          {
            label: 'Ley de gravitación universal',
            latex: '\\vec{F}_{12} = -G\\frac{m_1 m_2}{r^2}\\,\\hat{r}_{12}',
            note: 'El signo menos indica atracción hacia el origen de $\\vec{r}_{12}$.',
          },
          {
            label: 'Gravedad en función de la altura',
            latex: 'g(h) = \\frac{G M_\\oplus}{(R_\\oplus + h)^2} = \\frac{g_0}{(1 + h/R_\\oplus)^2}',
            note: 'A la altura de la Estación Espacial Internacional ($h \\approx 400\\ \\text{km}$), $g$ conserva casi el $89\\%$ de su valor superficial.',
          },
        ],
        historicalNote: {
          year: '1798',
          title: 'La balanza de torsión de Henry Cavendish',
          body: 'Newton conocía el producto $G M_\\oplus$, pero no el valor separado de $G$ ni la masa de la Tierra. En 1798 Henry Cavendish utilizó una balanza de torsión extremadamente sensible diseñada por John Michell para medir la diminuta atracción entre esferas de plomo de laboratorio, determinando la densidad media terrestre en $5.48\\ \\text{g/cm}^3$ (a menos de $1\\%$ del valor actual de $5.51\\ \\text{g/cm}^3$).',
          citation: 'Cavendish, H. (1798). Phil. Trans. R. Soc. Lond., 88, 469–526.',
        },
      },
      {
        id: 'sec-6-2',
        number: '6.2',
        title: 'Leyes de Kepler a partir de la dinámica central',
        paragraphs: [
          'Antes de Newton, Johannes Kepler sintetizó décadas de observaciones posicionales de Tycho Brahe en tres regularidades empíricas: las órbitas planetarias son elipses con el Sol en un foco, el radio vector barre áreas iguales en tiempos iguales, y el cuadrado del periodo orbital es proporcional al cubo del semieje mayor.',
          'La segunda ley es una consecuencia inmediata de la conservación del momento angular: como la fuerza gravitatoria es radial ($\\vec{\\tau} = \\vec{r}\\times\\vec{F} = \\vec{0}$), el momento angular específico $\\vec{h} = \\vec{r}\\times\\vec{v}$ es constante. La órbita queda confinada a un plano fijo y la velocidad areolar cumple $dA/dt = h / 2 = \\text{constante}$ (Kleppner y Kolenkow, 2014).',
          'La primera y tercera ley se siguen específicamente de la dependencia exacta en $1/r^2$. Para una órbita cerrada alrededor de un cuerpo central de masa $M \\gg m$ (con $\\mu = G M$), el periodo depende únicamente del semieje mayor $a$ y no de la excentricidad $e$: $T^2 = (4\\pi^2 / \\mu)\\,a^3$.',
        ],
        equations: [
          {
            label: 'Segunda ley (velocidad areolar)',
            latex: '\\frac{dA}{dt} = \\frac{1}{2} r^2 \\dot{\\theta} = \\frac{L}{2 m} = \\text{constante}',
            note: 'El planeta se mueve más rápido en el perihelio ($r_{\\min}$) y más lento en el afelio ($r_{\\max}$).',
          },
          {
            label: 'Tercera ley de Kepler',
            latex: 'T^2 = \\frac{4\\pi^2}{G M}\\,a^3',
            note: 'Permite determinar la masa de planetas, estrellas binarias y agujeros negros a partir de las órbitas de sus satélites.',
          },
        ],
        figure: {
          number: 'Figura 6.1',
          src: '/src/assets/images/ch6_orrery_gravitation_1797515879146.jpg',
          alt: 'Planetario mecánico de latón con engranajes y brazo orbital elíptico',
          caption:
            'Modelo mecánico de órbitas planetarias: el foco desplazado del cuerpo central determina la variación entre distancia mínima (perihelio) y máxima (afelio) regulada por la conservación de $\\vec{L}$.',
        },
        table: {
          caption: 'Tabla 6.1 · Verificación de la tercera ley de Kepler en el Sistema Solar (NASA Fact Sheet)',
          headers: ['Planeta', 'Semieje mayor $a$ (UA)', 'Periodo $T$ (años)', 'Excentricidad $e$', '$T^2 / a^3$'],
          latexColumns: [4],
          rows: [
            ['Mercurio', '0.387', '0.241', '0.206', '1.002'],
            ['Venus', '0.723', '0.615', '0.007', '1.001'],
            ['Tierra', '1.000', '1.000', '0.017', '1.000'],
            ['Marte', '1.524', '1.881', '0.093', '0.999'],
            ['Júpiter', '5.204', '11.862', '0.049', '0.999'],
          ],
        },
      },
      {
        id: 'sec-6-3',
        number: '6.3',
        title: 'Energía potencial gravitatoria y clasificación de cónicas',
        paragraphs: [
          'A escala planetaria no es válido usar $m g y$, porque la aceleración gravitatoria decrece con la distancia. Integrando la fuerza gravitatoria desde $r$ hasta el infinito con referencia $U(\\infty) = 0$ se obtiene el potencial negativo $U(r) = -G M m / r$. El signo negativo refleja que el sistema está ligado: se requiere aportar trabajo externo para separar los cuerpos hasta el infinito.',
          'La energía mecánica por unidad de masa de un satélite, $\\varepsilon = \\frac{1}{2}v^2 - \\mu/r$, determina la geometría global de la órbita (una sección cónica en coordenadas polares). Para órbitas elípticas ligadas ($\\varepsilon < 0$), la energía depende solo del semieje mayor: $\\varepsilon = -\\mu / (2 a)$, relación conocida junto con el despeje de $v$ como ecuación vis-viva.',
          'Si $\\varepsilon = 0$ la trayectoria es una parábola y el cuerpo escapa con rapidez nula en el infinito. Si $\\varepsilon > 0$ la trayectoria es una hipérbola y el cuerpo conserva una rapidez residual $v_\\infty = \\sqrt{2\\varepsilon}$ lejos del astro central (Bate, Mueller y White, 1971).',
        ],
        equations: [
          {
            label: 'Ecuación vis-viva',
            latex: 'v^2 = \\mu\\left(\\frac{2}{r} - \\frac{1}{a}\\right),\\qquad \\varepsilon = -\\frac{\\mu}{2 a}',
            note: 'En una órbita circular ($r = a$), la energía cinética vale la mitad del módulo de la potencial: $K = -U/2$.',
          },
          {
            label: 'Velocidad de escape',
            latex: 'v_e = \\sqrt{\\frac{2 G M}{r}} = \\sqrt{2}\\,v_c',
            note: 'Desde la superficie terrestre, $v_e \\approx 11.19\\ \\text{km/s}$ sin considerar resistencia atmosférica.',
          },
        ],
        widget: 'ch6-orbit-kepler',
      },
      {
        id: 'sec-6-4',
        number: '6.4',
        title: 'Órbitas de transferencia y peso aparente en caída libre',
        paragraphs: [
          'Los astronautas a bordo de una estación espacial en órbita baja flotan no porque la gravedad terrestre haya desaparecido, sino porque tanto la nave como sus ocupantes caen continuamente hacia el centro de la Tierra con la misma aceleración centrípeta $g(h) \\approx 8.7\\ \\text{m/s}^2$. Al ser idéntica la aceleración, la fuerza normal del piso es cero.',
          'Para trasladar una sonda entre dos órbitas circulares coplanares de radios $r_1$ y $r_2$ con mínimo consumo de propelente se emplea una transferencia de Hohmann: una semielipse tangente a ambas órbitas con semieje mayor $a_t = (r_1 + r_2)/2$. Requiere un primer impulso tangencial en $r_1$ para entrar en la elipse y un segundo impulso en $r_2$ para circularizar la órbita final.',
        ],
        example: {
          id: 'ex-6-1',
          number: 'Ejemplo 6.1',
          title: 'Radio de una órbita geoestacionaria',
          statement:
            'Calcula el radio orbital $r$ y la altura $h$ sobre el ecuador de un satélite geoestacionario cuyo periodo coincide con el día sidéreo terrestre ($T = 86\\,164\\ \\text{s}$). Datos: $\\mu_\\oplus = G M_\\oplus = 3.986 \\times 10^{14}\\ \\text{m}^3/\\text{s}^2$, $R_\\oplus = 6371\\ \\text{km}$.',
          steps: [
            {
              title: 'Despejar el radio desde la tercera ley de Kepler',
              explanation: 'En una órbita circular $a = r$, de modo que $r^3 = \\mu_\\oplus T^2 / (4\\pi^2)$.',
              latex: 'r = \\left(\\frac{\\mu_\\oplus T^2}{4\\pi^2}\\right)^{1/3}',
            },
            {
              title: 'Evaluar numéricamente y restar el radio terrestre',
              explanation: 'Sustituyendo los valores en unidades SI se obtiene la distancia al centro de la Tierra y luego la altitud.',
              latex: 'r = \\left(\\frac{3.986\\times 10^{14} \\cdot (86164)^2}{4\\pi^2}\\right)^{1/3} \\approx 4.216\\times 10^7\\ \\text{m} = 42\\,164\\ \\text{km}',
            },
          ],
          finalAnswerLatex: 'h = r - R_\\oplus \\approx 35\\,793\\ \\text{km}',
        },
        conceptCheck: {
          id: 'cc-6-4',
          question:
            'Un satélite en órbita circular pierde ligeramente energía mecánica debido al roce tenue con la atmósfera superior. ¿Qué sucede con su radio orbital y su rapidez?',
          options: [
            'El radio disminuye y el satélite se frena.',
            'El radio aumenta y el satélite se frena.',
            'El radio disminuye y su rapidez orbital aumenta.',
            'Permanece en el mismo radio con menor rapidez.',
          ],
          correctIndex: 2,
          explanations: [
            'Al bajar el radio, la pérdida de energía potencial ($-\\mu/r$) supera la disipación y acelera al satélite.',
            'Perder energía implica hacer $\\varepsilon = -\\mu/(2r)$ más negativo, lo que reduce $r$.',
            'Correcto. Como $E = -\\mu m/(2r)$ y $v = \\sqrt{\\mu/r}$, al disminuir $E$ baja $r$ y crece $v$ (paradoja del satélite).',
            'Una órbita circular de menor rapidez no puede sostener el mismo radio contra la atracción gravitatoria.',
          ],
        },
      },
    ],
    commonErrors: [
      {
        wrong: 'Usar la altitud $h$ sobre la superficie en lugar de la distancia $r = R + h$ al centro del planeta.',
        why: 'La ley $1/r^2$ y la tercera ley de Kepler miden distancias desde el centro de masa del cuerpo central.',
        fix: 'Suma siempre el radio planetario $R$ a la altitud $h$ antes de evaluar fuerzas, potenciales o periodos.',
      },
      {
        wrong: 'Afirmar que en órbita baja la gravedad terrestre es prácticamente cero.',
        why: 'A $400\\ \\text{km}$ de altura $g$ es aún $8.7\\ \\text{m/s}^2$; la ingravidez se debe a la caída libre continua.',
        fix: 'Distingue entre fuerza gravitatoria (real y grande) y peso aparente (fuerza normal igual a cero en caída libre).',
      },
      {
        wrong: 'Usar $U = +G M m / r$ o mezclar $m g h$ con el potencial newtoniano en el mismo cálculo.',
        why: 'El signo positivo correspondería a una fuerza repulsiva, invirtiendo el balance de energía de escape.',
        fix: 'Mantén $U(r) = -G M m / r$ con referencia en el infinito en todo problema orbital.',
      },
      {
        wrong: 'Creer que la velocidad de escape depende de la masa del cohete o del ángulo de lanzamiento.',
        why: 'La masa $m$ se cancela en $\\frac{1}{2}m v_e^2 = G M m / r$ y la energía depende solo de $v^2$ (mientras la trayectoria no choque contra el planeta).',
        fix: 'Calcula $v_e = \\sqrt{2 G M / r}$ independientemente de la masa del proyectil.',
      },
    ],
    references: [
      { id: 'ref-6-1', citation: 'Newton, I. (1687). Philosophiæ Naturalis Principia Mathematica. Royal Society, Londres.' },
      { id: 'ref-6-2', citation: 'Cavendish, H. (1798). Experiments to Determine the Density of the Earth. Phil. Trans. R. Soc. Lond., 88, 469–526.' },
      { id: 'ref-6-3', citation: 'Kleppner, D., & Kolenkow, R. (2014). An Introduction to Mechanics (2.ª ed.). Cambridge University Press.' },
      { id: 'ref-6-4', citation: 'Bate, R. R., Mueller, D. D., & White, J. E. (1971). Fundamentals of Astrodynamics. Dover Publications.' },
      { id: 'ref-6-5', citation: 'Halliday, D., Resnick, R., & Krane, K. S. (2002). Physics, Vol. 1 (5.ª ed.). Wiley.' },
      { id: 'ref-6-6', citation: 'Tiesinga, E., Mohr, P. J., Newell, D. B., & Taylor, B. N. (2021). CODATA Recommended Values of the Fundamental Physical Constants. Rev. Mod. Phys., 93, 025010.' },
    ],
  },
};
