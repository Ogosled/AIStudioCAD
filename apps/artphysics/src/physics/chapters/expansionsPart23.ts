import type { ChapterPatch } from './expandChapter';

export const PART23_EXPANSIONS: Record<string, ChapterPatch> = {
  'oscillations-energy': {
    readingMinutes: 36,
    sectionPatches: {
      'sec-7-1': {
        extraParagraphs: [
          'Cualquier sistema unidimensional con energía potencial $U(x)$ que presente un mínimo local en $x = x_0$ se comporta como un oscilador armónico simple cuando las desviaciones $u = x - x_0$ son pequeñas. Al desarrollar $U(x)$ en serie de Taylor alrededor de $x_0$, el término lineal se anula porque $U\'(x_0) = 0$ en un punto de equilibrio, de modo que $U(x) \\approx U(x_0) + \\frac{1}{2} U\'\'(x_0)\\,u^2$. La fuerza restauradora resultante $F = -dU/du \\approx -k_{\\text{ef}}\\,u$ queda determinada por la curvatura positiva $k_{\\text{ef}} = U\'\'(x_0) > 0$. Por esta propiedad matemática, las vibraciones de moléculas diatómicas alrededor de su distancia de enlace, las oscilaciones de un circuito $LC$ sin resistencia y el cabeceo de un buque estable obedecen todos la misma ecuación diferencial lineal.',
          'La solución general $x(t) = A\\cos(\\omega_0 t + \\phi)$ puede escribirse de forma equivalente como combinación lineal $x(t) = C_1\\cos(\\omega_0 t) + C_2\\sin(\\omega_0 t)$ o mediante la parte real de una exponencial compleja $\\text{Re}[\\tilde{A}\\,e^{i\\omega_0 t}]$. A partir de las condiciones iniciales $x(0) = x_0$ y $v(0) = v_0$, la amplitud queda fijada por $A = \\sqrt{x_0^2 + (v_0/\\omega_0)^2}$ y la fase inicial por $\\tan\\phi = -v_0/(\\omega_0 x_0)$, eligiendo el cuadrante compatible con los signos de $x_0$ y $v_0$. En un resorte vertical suspendido en el campo gravitacional, la gravedad desplaza el punto de equilibrio una distancia estática $y_{\\text{eq}} = mg/k$, pero no modifica la frecuencia angular $\\omega_0 = \\sqrt{k/m}$ porque la fuerza constante $mg$ se cancela exactamente con la tensión estática del resorte.',
          'En el espacio de fases con coordenadas $(x, v/\\omega_0)$, la trayectoria de un oscilador armónico sin rozamiento es una circunferencia de radio $A$ recorrida en sentido horario con velocidad angular constante $\\omega_0$. La energía mecánica total $E = \\frac{1}{2}kA^2$ determina el área encerrada por esa órbita cerrada, igual a $\\pi A^2 = 2\\pi E / k$. Los promedios temporales durante un ciclo completo verifican el teorema del virial para potenciales cuadráticos: $\\langle K \\rangle = \\langle U \\rangle = \\frac{1}{2}E$, ya que $\\langle \\cos^2(\\omega_0 t + \\phi) \\rangle = \\langle \\sin^2(\\omega_0 t + \\phi) \\rangle = 1/2$.',
        ],
        extraEquations: [
          {
            label: 'Aproximación armónica de un potencial suave $U(x)$',
            latex: 'U(x) \\approx U(x_0) + \\frac{1}{2}\\left.\\frac{d^2 U}{dx^2}\\right|_{x_0}(x - x_0)^2, \\qquad \\omega_0 = \\sqrt{\\frac{U\'\'(x_0)}{m}}',
            note: 'El equilibrio es estable solo si $U\'\'(x_0) > 0$; si es negativo, el sistema diverge exponencialmente.',
          },
          {
            label: 'Amplitud y fase desde condiciones iniciales',
            latex: 'A = \\sqrt{x_0^2 + \\left(\\frac{v_0}{\\omega_0}\\right)^2}, \\qquad \\cos\\phi = \\frac{x_0}{A}, \\quad \\sin\\phi = -\\frac{v_0}{\\omega_0 A}',
            note: 'El par $(\\cos\\phi, \\sin\\phi)$ elimina la ambigüedad de $\\pi$ radianes de la función arcotangente.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 7.1',
            src: '/src/assets/images/ch7_harmonic_oscillator_1797518377557.jpg',
            alt: 'Resorte helicoidal cromado con masa calibrada de latón suspendida en un soporte de laboratorio frente a escala graduada',
            caption:
              'Oscilador masa-resorte vertical en laboratorio: la deformación estática $y_{\\text{eq}} = mg/k$ fija el nuevo cero de equilibrio, mientras el periodo $T = 2\\pi\\sqrt{m/k}$ depende solo de la rigidez $k$ y la inercia efectiva del sistema.',
          },
        ],
      },
      'sec-7-2': {
        extraParagraphs: [
          'En un péndulo simple real de longitud $L$, la ecuación exacta $\\ddot{\\theta} + (g/L)\\sin\\theta = 0$ no es lineal. Si la amplitud angular $\\theta_0$ deja de ser muy pequeña, el término cúbico de la expansión $\\sin\\theta = \\theta - \\theta^3/6 + \\cdots$ debilita la fuerza restauradora cerca de los extremos y alarga el periodo respecto al límite isócrono $T_0 = 2\\pi\\sqrt{L/g}$. Integrando la conservación de energía $\\frac{1}{2}L^2\\dot{\\theta}^2 + gL(1 - \\cos\\theta) = gL(1 - \\cos\\theta_0)$ se obtiene la integral elíptica completa de primera especie, cuya expansión en serie entrega la corrección de primer orden $T(\\theta_0) = T_0(1 + \\frac{1}{16}\\theta_0^2 + \\frac{11}{3072}\\theta_0^4 + \\cdots)$ con $\\theta_0$ en radianes (Marion y Thornton, 2004).',
          'Para $\\theta_0 = 10^\\circ$ ($0.175\\ \\text{rad}$), la desviación respecto al periodo isócrono es de apenas $0.19\\%$, pero a $\\theta_0 = 45^\\circ$ asciende a $4.0\\%$, una diferencia fácilmente medible con cronómetros de laboratorio y cámaras de 60 fps. Cuando un cuerpo rígido de masa $m$ y momento de inercia $I_O$ respecto a un pivote $O$ oscila a distancia $d$ de su centro de masa, se comporta como un péndulo físico con longitud reducida $L_{\\text{red}} = I_O / (md)$. El péndulo reversible de Kater aprovecha esta relación para medir $g$ con alta precisión sin conocer $I_O$ directamente: basta ajustar dos cuchillas opuestas hasta que el periodo sea idéntico al suspender el cuerpo desde cualquiera de ellas, en cuyo caso la distancia entre cuchillas coincide exactamente con $L_{\\text{red}}$.',
          'Otro oscilador mecánico de uso frecuente en metrología es el péndulo de torsión, formado por un disco rígido de momento de inercia $I$ suspendido de un hilo metálico de constante torsional $\\kappa$. Como el par restaurador $\\tau = -\\kappa\\theta$ es lineal incluso para ángulos grandes dentro del límite elástico del alambre, su periodo $T = 2\\pi\\sqrt{I/\\kappa}$ es estrictamente independiente de la amplitud. Henry Cavendish empleó este montaje en 1798 para medir la constante gravitacional $G$, y Charles-Augustin de Coulomb lo utilizó para establecer la ley de fuerza electrostática.',
        ],
        extraEquations: [
          {
            label: 'Corrección anarmónica del péndulo simple',
            latex: 'T(\\theta_0) = 2\\pi\\sqrt{\\frac{L}{g}}\\left(1 + \\frac{1}{16}\\theta_0^2 + \\frac{11}{3072}\\theta_0^4 + \\cdots\\right)',
            note: 'El ángulo $\\theta_0$ debe expresarse en radianes; a $\\theta_0 = 23^\\circ$ el error de la aproximación lineal alcanza $1\\%$.',
          },
          {
            label: 'Longitud equivalente del péndulo físico y de torsión',
            latex: 'L_{\\text{red}} = \\frac{I_O}{m d} = \\frac{I_{\\text{CM}}}{m d} + d, \\qquad \\omega_{\\text{torsión}} = \\sqrt{\\frac{\\kappa}{I}}',
            note: 'El valor mínimo de $L_{\\text{red}}$ ocurre cuando el pivote se ubica a distancia $d = \\sqrt{I_{\\text{CM}}/m}$ del centro de masa.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 7.3',
            src: '/src/assets/images/ch3_conical_pendulum_1797514445979.jpg',
            alt: 'Péndulo metálico de precisión suspendido de un bastidor rígido en estudio oscuro',
            caption:
              'Geometría pendular de laboratorio: para pequeñas desviaciones angulares alrededor de la vertical la componente tangencial $-mg\\sin\\theta \\approx -mg\\theta$ reproduce un movimiento armónico isócrono; al aumentar $\\theta_0$, la curvatura no lineal incrementa el periodo.',
          },
        ],
      },
      'sec-7-3': {
        extraParagraphs: [
          'En sistemas reales, la fricción viscosa proporcional a la velocidad ($F_{\\text{visc}} = -b\\dot{x}$) introduce el parámetro de amortiguamiento $\\gamma = b/(2m)$ o la relación adimensional $\\zeta = \\gamma / \\omega_0 = b / (2\\sqrt{km})$. Según el valor de $\\zeta$, la ecuación característica $r^2 + 2\\gamma r + \\omega_0^2 = 0$ produce tres regímenes cualitativamente distintos: subamortiguado ($\\zeta < 1$), críticamente amortiguado ($\\zeta = 1$) y sobreamortiguado ($\\zeta > 1$). En el régimen subamortiguado, el oscilador vibra con cuasifrecuencia $\\omega_d = \\omega_0\\sqrt{1 - \\zeta^2}$ mientras su envolvente decae exponencialmente como $A_0 e^{-\\gamma t}$.',
          'En el diseño de instrumentos de medición, balanzas analíticas y suspensiones automotrices interesa alcanzar el equilibrio sin rebotes en el menor tiempo posible. Ese criterio corresponde al amortiguamiento crítico ($\\zeta = 1$), donde la solución tiene la forma $x(t) = (C_1 + C_2 t)e^{-\\omega_0 t}$. Si $\\zeta > 1$, la raíz lenta $r_+ = -\\omega_0(\\zeta - \\sqrt{\\zeta^2 - 1})$ retrasa la relajación hacia $x = 0$ mucho más que en el caso crítico. Para cuantificar experimentalmente el amortiguamiento débil se mide el decremento logarítmico $\\Lambda = \\ln[x(t)/x(t + T_d)] = \\gamma T_d = 2\\pi\\zeta / \\sqrt{1 - \\zeta^2}$.',
          'La disipación energética promedio obedece $dE/dt = -b\\dot{x}^2 \\le 0$. Cuando el amortiguamiento es débil ($\\gamma \\ll \\omega_0$), la energía mecánica promedio decrece exponencialmente como $E(t) = E_0 e^{-2\\gamma t} = E_0 e^{-t/\\tau_E}$, donde $\\tau_E = m/b = 1/(2\\gamma)$ es el tiempo de decaimiento energético. El factor de calidad adimensional $Q = \\omega_0\\tau_E = \\omega_0 m / b = 1/(2\\zeta)$ mide cuánta energía almacena el oscilador respecto a la energía disipada por radián de oscilación: $Q = 2\\pi E / |\\Delta E_{\\text{ciclo}}|$. Un péndulo de reloj mecánico típico tiene $Q \\sim 10^2$, un diapasón metálico alcanza $Q \\sim 10^3$ y un resonador de cuarzo de relojería supera $Q \\sim 10^5$.',
        ],
        extraEquations: [
          {
            label: 'Decremento logarítmico y factor de calidad $Q$',
            latex: '\\Lambda = \\ln\\left(\\frac{A_n}{A_{n+1}}\\right) = \\frac{2\\pi\\zeta}{\\sqrt{1 - \\zeta^2}}, \\qquad Q = \\frac{\\omega_0 m}{b} = \\frac{1}{2\\zeta} \\approx \\frac{\\pi}{\\Lambda}',
            note: 'Medir la razón de amplitudes tras $N$ ciclos reduce el error aleatorio: $\\Lambda = \\frac{1}{N}\\ln(A_0/A_N)$.',
          },
        ],
        extraExamples: [
          {
            id: 'ex-7-2',
            number: 'Ejemplo 7.2',
            title: 'Determinación experimental de $b$ y $Q$ por decremento logarítmico',
            statement:
              'Un bloque de $m = 0.40\\ \\text{kg}$ unido a un resorte de $k = 160\\ \\text{N/m}$ oscila en aire con amortiguamiento viscoso. Tras $10$ ciclos completos, su amplitud disminuye de $8.0\\ \\text{cm}$ a $2.94\\ \\text{cm}$. Calcula el decremento logarítmico $\\Lambda$, el coeficiente de amortiguamiento $b$ y el factor de calidad $Q$.',
            steps: [
              {
                title: 'Calcular la frecuencia natural $\\omega_0$ y el decremento logarítmico $\\Lambda$',
                explanation: 'Usamos la relación acumulada sobre $N = 10$ ciclos para obtener $\\Lambda$ con menor incertidumbre.',
                latex: '\\omega_0 = \\sqrt{\\frac{160}{0.40}} = 20.0\\ \\text{rad/s}, \\qquad \\Lambda = \\frac{1}{10}\\ln\\left(\\frac{8.0}{2.94}\\right) = 0.100',
              },
              {
                title: 'Despejar $\\zeta$, $b$ y el factor de calidad $Q$',
                explanation: 'Como $\\Lambda = 0.100 \\ll 2\\pi$, resulta $\\zeta \\approx \\Lambda/(2\\pi) = 0.0159$ y $\\omega_d \\approx \\omega_0$.',
                latex: 'Q = \\frac{1}{2\\zeta} = \\frac{\\pi}{\\Lambda} = 31.4, \\qquad b = \\frac{m\\omega_0}{Q} = \\frac{0.40\\times 20.0}{31.4} = 0.255\\ \\text{kg/s}',
              },
            ],
            finalAnswerLatex: '\\Lambda = 0.100, \\quad b = 0.255\\ \\text{kg/s}, \\quad Q = 31.4',
          },
        ],
      },
      'sec-7-4': {
        extraParagraphs: [
          'Cuando un oscilador amortiguado recibe un forzamiento armónico $F(t) = F_0\\cos(\\omega t)$, la solución completa es la suma de una parte transitoria $x_{\\text{tr}}(t)$ que decae como $e^{-\\gamma t}$ y una parte estacionaria $x_{\\text{est}}(t) = A(\\omega)\\cos(\\omega t - \\delta)$ que oscila exactamente a la frecuencia del agente impulsor $\\omega$. Usando representación compleja $\\tilde{x}(t) = \\tilde{A} e^{i\\omega t}$, la ecuación diferencial se reduce a una ecuación algebraica cuya solución da la impedancia mecánica $Z_m(\\omega) = b + i(m\\omega - k/\\omega)$.',
          'La amplitud estacionaria $A(\\omega) = (F_0/m)/\\sqrt{(\\omega_0^2 - \\omega^2)^2 + (2\\gamma\\omega)^2}$ presenta tres regiones claras. A bajas frecuencias ($\\omega \\ll \\omega_0$), la rigidez domina y el bloque se desplaza en fase con la fuerza ($\\delta \\to 0$, $A \\to F_0/k$). A altas frecuencias ($\\omega \\gg \\omega_0$), la inercia domina, la respuesta decae como $F_0/(m\\omega^2)$ y se retrasa casi $180^\\circ$ ($\\delta \\to \\pi$) respecto a la fuerza aplicada. Cerca de $\\omega \\approx \\omega_0$, el desfase cruza exactamente $\\delta = \\pi/2$ en $\\omega = \\omega_0$, punto donde la potencia media absorbida $\\bar{P}(\\omega) = \\frac{1}{2} F_0 \\omega A(\\omega)\\sin\\delta$ alcanza su máximo absoluto.',
          'Conviene distinguir el pico de amplitud del pico de potencia. El máximo de amplitud ocurre en $\\omega_{\\text{amp}} = \\omega_0\\sqrt{1 - 2\\zeta^2}$ (que solo existe si $\\zeta < 1/\\sqrt{2}$), mientras que el máximo de potencia absorbida y de amplitud de velocidad ocurre exactamente en $\\omega = \\omega_0$. El ancho completo a mitad de altura de la curva de potencia vale $\\Delta\\omega_{\\text{FWHM}} = 2\\gamma = \\omega_0 / Q$: cuanto mayor es el factor de calidad $Q$, más alto y angosto resulta el pico de resonancia (French, 1971).',
        ],
        extraEquations: [
          {
            label: 'Desfase y potencia media absorbida en estado estacionario',
            latex: '\\tan\\delta = \\frac{2\\gamma\\omega}{\\omega_0^2 - \\omega^2}, \\qquad \\bar{P}(\\omega) = \\frac{F_0^2}{2m}\\frac{2\\gamma\\omega^2}{(\\omega_0^2 - \\omega^2)^2 + (2\\gamma\\omega)^2}',
            note: 'En resonancia de velocidad ($\\omega = \\omega_0$), la fuerza externa está en fase con $\\dot{x}$ y $\\bar{P}_{\\max} = F_0^2/(2b)$.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 7.2',
            diagram: 'diag-ch7-resonance-curve',
            alt: 'Curvas de amplitud estacionaria normalizada frente a la razón de frecuencias para tres valores del factor de calidad Q',
            caption:
              'Espectro de respuesta estacionaria de un oscilador forzado para $Q = 1$, $Q = 2.5$ y $Q = 6$. Al reducir el amortiguamiento, la ganancia en $\\omega \\approx \\omega_0$ crece como $Q$ y el ancho de banda $\\Delta\\omega = \\omega_0/Q$ se estrecha.',
          },
        ],
      },
    },
    extraSections: [
      {
        id: 'sec-7-5',
        number: '7.5',
        title: 'Osciladores acoplados y modos normales',
        paragraphs: [
          'Cuando dos o más osciladores interactúan mediante resortes de acoplamiento, el movimiento individual de cada masa deja de ser armónico simple y exhibe intercambios periódicos de energía llamados batidos. Considérense dos masas iguales $m$ unidas a paredes fijas por resortes de rigidez $k$ y conectadas entre sí por un resorte central de rigidez $k_c$. Sus desplazamientos $x_1(t)$ y $x_2(t)$ satisfacen un sistema acoplado de dos ecuaciones diferenciales lineales de segundo orden.',
          'Al introducir las coordenadas normales $q_1 = (x_1 + x_2)/2$ y $q_2 = (x_1 - x_2)/2$, las ecuaciones se desacoplan por completo en dos osciladores armónicos independientes. El modo simétrico ($x_1 = x_2$) no deforma el resorte central y vibra con frecuencia $\\omega_1 = \\sqrt{k/m}$. El modo antisimétrico ($x_1 = -x_2$) comprime y estira doblemente el resorte central, dando una frecuencia más alta $\\omega_2 = \\sqrt{(k + 2k_c)/m}$.',
          'Cualquier movimiento libre del sistema acoplado es una superposición única de estos dos modos normales. Si en $t = 0$ desplazamos solo la primera masa ($x_1(0) = A$, $x_2(0) = 0$) desde el reposo, se excitan ambos modos con igual amplitud y la energía mecánica fluye íntegramente hacia la segunda masa y regresa con frecuencia de modulación $\\omega_{\\text{bat}} = (\\omega_2 - \\omega_1)/2$. Este mismo formalismo de modos normales se generaliza a cadenas de $N$ átomos en sólidos cristalinos y da origen a las ondas mecánicas continuas del Capítulo 8.',
        ],
        equations: [
          {
            label: 'Frecuencias de los modos normales para dos osciladores acoplados',
            latex: '\\omega_1 = \\sqrt{\\frac{k}{m}} \\quad (x_1 = x_2), \\qquad \\omega_2 = \\sqrt{\\frac{k + 2k_c}{m}} \\quad (x_1 = -x_2)',
            note: 'El desdoblamiento de frecuencias aumenta cuanto más rígido es el acoplamiento $k_c$.',
          },
        ],
        table: {
          caption: 'Tabla 7.1 · Analogía formal entre sistemas oscilatorios mecánicos y eléctricos',
          headers: ['Sistema mecánico traslacional', 'Símbolo', 'Sistema eléctrico RLC serie', 'Símbolo eléctrico'],
          latexColumns: [1, 3],
          rows: [
            ['Desplazamiento', 'x', 'Carga en el capacitor', 'q'],
            ['Velocidad', 'v = \\dot{x}', 'Corriente eléctrica', 'I = \\dot{q}'],
            ['Inercia (masa)', 'm', 'Inductancia', 'L'],
            ['Amortiguamiento viscoso', 'b', 'Resistencia óhmica', 'R'],
            ['Rigidez elástica', 'k', 'Inversa de la capacitancia', '1/C'],
            ['Frecuencia natural', '\\sqrt{k/m}', 'Frecuencia de resonancia', '1/\\sqrt{LC}'],
          ],
        },
        conceptCheck: {
          id: 'chk-7-2',
          question:
            'En dos masas iguales acopladas por un resorte central $k_c$, si ambas se sueltan desde $x_1(0) = +A$ y $x_2(0) = -A$ con velocidad nula, ¿cómo evoluciona el sistema?',
          options: [
            'La energía se transfiere alternadamente de una masa a la otra',
            'Ambas masas oscilan en oposición de fase con la única frecuencia $\\omega_2 = \\sqrt{(k + 2k_c)/m}$',
            'Ambas masas oscilan con frecuencia $\\omega_1 = \\sqrt{k/m}$',
            'El resorte central permanece sin deformarse',
          ],
          correctIndex: 1,
          explanations: [
            'Los batidos solo aparecen cuando la condición inicial combina ambos modos normales.',
            'Correcto: la condición inicial $x_1(0) = -x_2(0)$ excita únicamente el modo normal antisimétrico, por lo que no hay transferencia de energía ni batidos.',
            '$\\omega_1$ corresponde al modo en fase $x_1 = x_2$.',
            'En oposición de fase, el resorte central sufre el doble de elongación que cada masa.',
          ],
        },
      },
    ],
    extraCommonErrors: [
      {
        wrong: 'Usar $T = 2\\pi\\sqrt{L/g}$ en un péndulo simple lanzado desde $\\theta_0 = 60^\\circ$ sin considerar el error anarmónico.',
        why: 'La linealización $\\sin\\theta \\approx \\theta$ falla para amplitudes grandes: a $60^\\circ$ el periodo real supera en $7.3\\%$ al valor isócrono.',
        fix: 'Aplica la serie $T = T_0(1 + \\theta_0^2/16 + \\cdots)$ o restringe los experimentos de medición de $g$ a $\\theta_0 \\le 10^\\circ$.',
      },
      {
        wrong: 'Confundir la frecuencia natural $\\omega_0$ con la frecuencia del forzamiento $\\omega$ en el régimen estacionario.',
        why: 'Una vez extinguido el transitorio exponencial $e^{-\\gamma t}$, el sistema oscila exactamente a la frecuencia $\\omega$ de la fuerza externa, nunca a $\\omega_0$ (salvo cuando ambas coinciden).',
        fix: 'Escribe la respuesta estacionaria como $A(\\omega)\\cos(\\omega t - \\delta)$ y reserva $\\omega_0 = \\sqrt{k/m}$ para calcular el denominador de resonancia.',
      },
    ],
    extraReferences: [
      {
        id: 'ref-marion-ch7',
        citation: 'Marion, J. B. & Thornton, S. T. (2004). Classical Dynamics of Particles and Systems, 5th ed., Cap. 3 y 12. Thomson Brooks/Cole.',
      },
    ],
  },

  'waves-interference': {
    readingMinutes: 36,
    sectionPatches: {
      'sec-8-1': {
        extraParagraphs: [
          'La ecuación diferencial de onda en una cuerda tensa se deduce aplicando la Segunda Ley de Newton a un elemento infinitesimal de longitud $dx$ y masa $dm = \\mu\\,dx$. Bajo la aproximación de pequeñas pendientes ($|\\partial y/\\partial x| \\ll 1$), la tensión $T$ permanece casi uniforme y la componente vertical neta es $F_y = T(\\sin\\theta_{x+dx} - \\sin\\theta_x) \\approx T(\\partial^2 y/\\partial x^2)\\,dx$. Igualar esta fuerza a $\\mu\\,dx\\,(\\partial^2 y/\\partial t^2)$ produce directamente la ecuación de D\'Alembert $\\partial^2 y/\\partial t^2 = v^2\\,\\partial^2 y/\\partial x^2$ con velocidad de propagación $v = \\sqrt{T/\\mu}$.',
          'Jean le Rond d\'Alembert demostró en 1747 que la solución más general de esta ecuación en un medio infinito es la suma de dos perfiles arbitrarios que viajan sin distorsión en sentidos opuestos: $y(x, t) = f(x - vt) + g(x + vt)$. La forma del pulso $f$ no necesita ser sinusoidal; puede ser un pulso gaussiano, triangular o cualquier función dos veces diferenciable. Si se conocen el perfil inicial $y(x, 0) = \\phi(x)$ y la velocidad transversal inicial $y_t(x, 0) = \\psi(x)$, la fórmula de D\'Alembert reconstruye de manera única el campo de onda en todo instante futuro.',
          'Aunque las partículas de la cuerda solo oscilan transversalmente alrededor de su posición de equilibrio, la onda transporta energía y momento lineal a lo largo del eje $x$. La densidad lineal de energía cinética es $u_k = \\frac{1}{2}\\mu(\\partial y/\\partial t)^2$ y la densidad de energía potencial elástica asociada al estiramiento diferencial vale $u_p = \\frac{1}{2}T(\\partial y/\\partial x)^2$. Para una onda viajera armónica $y = A\\cos(kx - \\omega t)$, ambas densidades coinciden en cada punto y la potencia mecánica media transmitida resulta $\\bar{P} = \\frac{1}{2}\\mu\\omega^2 A^2 v = \\frac{1}{2}Z\\omega^2 A^2$, donde $Z = \\sqrt{T\\mu} = \\mu v$ es la impedancia mecánica de la cuerda.',
        ],
        extraEquations: [
          {
            label: 'Solución general de D\'Alembert y potencia media transmitida',
            latex: 'y(x,t) = f(x - vt) + g(x + vt), \\qquad \\bar{P} = \\frac{1}{2}\\mu v \\omega^2 A^2 = \\frac{1}{2} Z \\omega^2 A^2',
            note: 'La impedancia $Z = \\sqrt{T\\mu}$ gobierna la reflexión y transmisión en uniones entre cuerdas de distinta densidad.',
          },
        ],
      },
      'sec-8-2': {
        extraParagraphs: [
          'Cuando una onda viajera encuentra una frontera entre dos cuerdas de impedancias $Z_1 = \\mu_1 v_1$ y $Z_2 = \\mu_2 v_2$, la continuidad del desplazamiento $y(0^-, t) = y(0^+, t)$ y de la fuerza transversal $T\\,\\partial y/\\partial x$ fija de forma única las amplitudes de las ondas reflejada y transmitida. El coeficiente de reflexión en amplitud vale $r = (Z_1 - Z_2)/(Z_1 + Z_2)$ y el de transmisión vale $\\tau = 2Z_1/(Z_1 + Z_2)$. Si la segunda cuerda es más pesada ($Z_2 > Z_1$), el coeficiente $r$ es negativo y el pulso reflejado se invierte con un cambio de fase de $\\pi$ radianes.',
          'En el caso límite de un extremo completamente fijo ($Z_2 \\to \\infty$), se obtiene $r = -1$ y $\\tau = 0$: toda la energía se refleja con inversión exacta de fase. En el límite opuesto de un anillo sin masa que desliza sin fricción por una barra vertical ($Z_2 \\to 0$), resulta $r = +1$: la onda regresa sin invertirse y la pendiente en la frontera es nula. La conservación de la energía exige que las fracciones de potencia reflejada $R = r^2$ y transmitida $T_P = (Z_2/Z_1)\\tau^2$ cumplan siempre $R + T_P = 1$.',
          'En dos dimensiones, la superposición de dos fuentes puntuales coherentes separadas una distancia $d$ produce familias de hipérbolas nodales y antinodales cuya condición geométrica depende de la diferencia de caminos $\\Delta r = r_2 - r_1$. Cuando las fuentes oscilan en fase, las crestas coinciden en las curvas $\\Delta r = m\\lambda$ ($m \\in \\mathbb{Z}$) y la interferencia es destructiva en $\\Delta r = (m + \\frac{1}{2})\\lambda$. Esta geometría hiperbólica es idéntica para ondas superficiales en una cubeta de ondas, para altavoces acústicos y para las rendijas ópticas del Capítulo 16.',
        ],
        extraEquations: [
          {
            label: 'Coeficientes de reflexión y transmisión entre dos medios',
            latex: 'r = \\frac{Z_1 - Z_2}{Z_1 + Z_2}, \\qquad \\tau = \\frac{2Z_1}{Z_1 + Z_2}, \\qquad R + T_P = r^2 + \\frac{Z_2}{Z_1}\\tau^2 = 1',
            note: 'Si $Z_1 = Z_2$ (adaptación de impedancias), la reflexión desaparece por completo ($r = 0$).',
          },
        ],
        extraExamples: [
          {
            id: 'ex-8-2',
            number: 'Ejemplo 8.2',
            title: 'Reflexión y transmisión en la unión de dos cuerdas',
            statement:
              'Dos cuerdas unidas en $x = 0$ soportan la misma tensión $T = 36\\ \\text{N}$. La primera tiene densidad lineal $\\mu_1 = 0.010\\ \\text{kg/m}$ y la segunda $\\mu_2 = 0.040\\ \\text{kg/m}$. Una onda armónica de amplitud $A_i = 2.4\\ \\text{cm}$ incide desde la cuerda 1. Calcula las amplitudes reflejada y transmitida y la fracción de potencia transmitida.',
            steps: [
              {
                title: 'Determinar las impedancias mecánicas $Z_1$ y $Z_2$',
                explanation: 'Con $Z = \\sqrt{T\\mu}$, calculamos ambas impedancias directamente en $\\text{kg/s}$.',
                latex: 'Z_1 = \\sqrt{36 \\times 0.010} = 0.60\\ \\text{kg/s}, \\qquad Z_2 = \\sqrt{36 \\times 0.040} = 1.20\\ \\text{kg/s}',
              },
              {
                title: 'Evaluar los coeficientes $r$, $\\tau$ y las amplitudes',
                explanation: 'Como $Z_2 > Z_1$, el coeficiente $r$ es negativo e indica inversión de fase en la reflexión.',
                latex: 'r = \\frac{0.60 - 1.20}{0.60 + 1.20} = -\\frac{1}{3} \\implies A_r = -0.80\\ \\text{cm}, \\qquad \\tau = \\frac{2(0.60)}{1.80} = \\frac{2}{3} \\implies A_t = 1.60\\ \\text{cm}',
              },
              {
                title: 'Verificar el balance de potencia',
                explanation: 'Calculamos $R = r^2$ y $T_P = (Z_2/Z_1)\\tau^2$.',
                latex: 'R = \\frac{1}{9} \\approx 11.1\\%, \\qquad T_P = 2\\left(\\frac{4}{9}\\right) = \\frac{8}{9} \\approx 88.9\\%',
              },
            ],
            finalAnswerLatex: 'A_r = -0.80\\ \\text{cm}, \\quad A_t = 1.60\\ \\text{cm}, \\quad T_P = 88.9\\%',
          },
        ],
      },
      'sec-8-3': {
        extraParagraphs: [
          'En una cuerda de longitud $L$ con ambos extremos fijos, las condiciones de contorno $y(0, t) = y(L, t) = 0$ seleccionan un conjunto discreto de números de onda $k_n = n\\pi/L$ ($n = 1, 2, 3, \\dots$). Cada función espacial $\\phi_n(x) = \\sin(n\\pi x / L)$ es un modo normal o autofunción del operador $\\partial^2/\\partial x^2$. Una propiedad matemática decisiva de estos modos es su ortogonalidad en el intervalo $[0, L]$: la integral $\\int_0^L \\sin(n\\pi x/L)\\sin(m\\pi x/L)\\,dx$ vale $L/2$ si $n = m$ y cero si $n \\neq m$.',
          'Gracias a la ortogonalidad y al teorema de Fourier, cualquier configuración inicial de una cuerda pulsada o percutida se expresa como una serie infinita $y(x, t) = \\sum_{n=1}^{\\infty} \\sin(n\\pi x/L)[A_n\\cos(\\omega_n t) + B_n\\sin(\\omega_n t)]$. El timbre de un instrumento de cuerda depende directamente de los coeficientes espectrales $A_n$ y $B_n$: si se pulsa una cuerda exactamente en su punto medio ($x = L/2$), todos los armónicos pares ($n = 2, 4, 6, \\dots$) tienen un nodo en $L/2$ y quedan ausentes del espectro sonoro.',
          'Al pasar de una cuerda unidimensional a una membrana rectangular de lados $L_x$ y $L_y$ sujeta por su perímetro, cada modo normal se indexa con dos enteros positivos $(n_x, n_y)$ y su frecuencia resulta $f_{n_x, n_y} = (v/2)\\sqrt{(n_x/L_x)^2 + (n_y/L_y)^2}$. En placas rígidas como las de Chladni, la rigidez a la flexión introduce una derivada espacial de cuarto orden y produce una relación de dispersión cuadrática $\\omega \\propto k^2$, por lo que los sobretonos dejan de ser múltiplos enteros de la frecuencia fundamental.',
        ],
        extraEquations: [
          {
            label: 'Desarrollo de Fourier de una cuerda con extremos fijos',
            latex: 'y(x, t) = \\sum_{n=1}^{\\infty} \\sin\\!\\left(\\frac{n\\pi x}{L}\\right)\\!\\left[A_n\\cos(\\omega_n t) + B_n\\sin(\\omega_n t)\\right], \\quad A_n = \\frac{2}{L}\\int_0^L y(x,0)\\sin\\!\\left(\\frac{n\\pi x}{L}\\right)dx',
            note: 'La energía total de la cuerda es la suma independiente de las energías de cada modo normal $E = \\sum E_n$.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 8.3',
            src: '/src/assets/images/ch9_acoustic_resonance_1797518375645.jpg',
            alt: 'Tubo transparente de resonancia de Kundt con acumulación periódica de partículas finas en los nodos de una onda estacionaria',
            caption:
              'Visualización experimental de nodos estacionarios en un tubo de Kundt: la separación entre montículos sucesivos mide directamente media longitud de onda $\\lambda/2$, permitiendo determinar la velocidad de fase con precisión centimétrica.',
          },
        ],
      },
      'sec-8-4': {
        extraParagraphs: [
          'Cuando un medio es dispersivo, la relación $\\omega(k)$ deja de ser proporcional a $k$ y cada componente monocromática viaja a una velocidad de fase $v_p = \\omega(k)/k$ diferente. Un pulso localizado de anchura espacial $\\Delta x$ se construye integrando un espectro continuo de números de onda concentrado alrededor de $k_0$ con anchura espectral $\\Delta k$. Al desarrollar $\\omega(k) \\approx \\omega(k_0) + (d\\omega/dk)_{k_0}(k - k_0)$ dentro de la integral de Fourier, la envolvente del paquete se desplaza sin deformarse en primera aproximación con la velocidad de grupo $v_g = (d\\omega/dk)_{k_0}$.',
          'En aguas profundas ($h \\gg \\lambda$), las ondas gravitacionales superficiales obedecen la relación de dispersión $\\omega = \\sqrt{gk}$, lo que implica $v_p = \\sqrt{g/k}$ y $v_g = \\frac{1}{2}v_p$. Por eso, al observar un tren de olas en el océano, las crestas individuales nacen en la parte trasera del grupo, avanzan el doble de rápido que la envolvente y se desvanecen al llegar al frente. Por el contrario, en ondas capilares dominadas por la tensión superficial $\\gamma_s$ ($\\omega = \\sqrt{\\gamma_s k^3/\\rho}$), se cumple $v_g = \\frac{3}{2}v_p > v_p$.',
          'El término cuadrático de la expansión de Taylor $\\frac{1}{2}(d^2\\omega/dk^2)(k - k_0)^2$ controla la dispersión de la velocidad de grupo y ensancha temporalmente el paquete conforme propaga. Un pulso gaussiano de anchura inicial $\\sigma_0$ se ensancha según $\\sigma(t) = \\sigma_0\\sqrt{1 + (\\beta_2 t / \\sigma_0^2)^2}$ con $\\beta_2 = d^2\\omega/dk^2$. Asimismo, el análisis de Fourier impone una relación de ancho de banda mínima $\\Delta x\\,\\Delta k \\ge 1/2$ y $\\Delta t\\,\\Delta\\omega \\ge 1/2$: un pulso muy breve en el tiempo exige necesariamente un espectro amplio de frecuencias (Crawford, 1968).',
        ],
        extraEquations: [
          {
            label: 'Relación entre velocidad de grupo, fase y longitud de onda',
            latex: 'v_g = \\frac{d\\omega}{dk} = v_p + k\\frac{dv_p}{dk} = v_p - \\lambda\\frac{dv_p}{d\\lambda}',
            note: 'En medios con dispersión normal ($dv_p/d\\lambda > 0$), la velocidad de grupo es menor que la velocidad de fase.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 8.2',
            diagram: 'diag-ch8-wave-packet',
            alt: 'Paquete de ondas localizado mostrando portadora interna que avanza a velocidad de fase y envolvente gaussiana a velocidad de grupo',
            caption:
              'Estructura de un paquete de ondas dispersivo: la portadora interna oscila con periodo espacial $2\\pi/k_0$ y avanza a $v_p = \\omega/k_0$, mientras la energía localizada viaja con la envolvente a $v_g = d\\omega/dk$.',
          },
        ],
      },
    },
    extraSections: [
      {
        id: 'sec-8-5',
        number: '8.5',
        title: 'Polarización y ondas en medios elásticos',
        paragraphs: [
          'En una onda transversal que se propaga a lo largo del eje $z$, el desplazamiento vectorial $\\vec{u}(z, t)$ dispone de dos direcciones ortogonales independientes ($\\hat{i}$ y $\\hat{j}$). Si las componentes $u_x = A_x\\cos(kz - \\omega t)$ y $u_y = A_y\\cos(kz - \\omega t + \\delta)$ tienen desfase $\\delta = 0$ o $\\pi$, el vector desplazamiento oscila sobre una línea fija y la onda tiene polarización lineal. Si $A_x = A_y$ y $\\delta = \\pm\\pi/2$, el extremo de $\\vec{u}$ describe una circunferencia en cada plano fijo $z$, generando polarización circular derecha o izquierda.',
          'Los sólidos elásticos isótropos soportan simultáneamente ondas longitudinales (ondas P o de compresión) y ondas transversales (ondas S o de cizalladura). La velocidad de las ondas P depende tanto del módulo de compresibilidad $B$ como del módulo de corte $G$: $v_P = \\sqrt{(B + \\frac{4}{3}G)/\\rho}$, mientras que las ondas S solo dependen de la rigidez al corte: $v_S = \\sqrt{G/\\rho}$. Como los fluidos ideales carecen de rigidez al corte ($G = 0$), las ondas S no pueden propagarse a través del núcleo externo líquido de la Tierra.',
          'En sismología, la diferencia entre $v_P$ y $v_S$ permite localizar epicentros a partir de un único registro de retraso $\\Delta t = t_S - t_P = d(1/v_S - 1/v_P)$, y la zona de sombra de ondas S en ángulos epicentrales mayores a $104^\\circ$ constituyó la prueba física directa de que el núcleo externo terrestre se encuentra en estado fundido.',
        ],
        equations: [
          {
            label: 'Velocidades de ondas sísmicas P y S en un sólido isótropo',
            latex: 'v_P = \\sqrt{\\frac{B + \\frac{4}{3}G}{\\rho}}, \\qquad v_S = \\sqrt{\\frac{G}{\\rho}}, \\qquad v_P > \\sqrt{\\frac{4}{3}}\\,v_S',
            note: 'En la corteza terrestre típica $v_P \\approx 6.0\\ \\text{km/s}$ y $v_S \\approx 3.5\\ \\text{km/s}$.',
          },
        ],
        conceptCheck: {
          id: 'chk-8-2',
          question:
            'Una cuerda de densidad $\\mu_1$ se une a una cuerda más gruesa de densidad $\\mu_2 = 9\\mu_1$ bajo la misma tensión $T$. ¿Qué fracción de la potencia incidente se refleja en la unión?',
          options: ['$10\\%$', '$25\\%$', '$50\\%$', '$75\\%$'],
          correctIndex: 1,
          explanations: [
            'Revisa la relación $Z = \\sqrt{T\\mu}$, que da $Z_2 = 3Z_1$.',
            'Correcto: $r = (Z_1 - 3Z_1)/(Z_1 + 3Z_1) = -1/2$, por lo que $R = r^2 = 1/4 = 25\\%$.',
            '$50\\%$ sería $|r|$, no $r^2$.',
            '$75\\%$ corresponde a la fracción transmitida $T_P = 1 - R$.',
          ],
        },
      },
    ],
    extraCommonErrors: [
      {
        wrong: 'Suponer que la velocidad de una partícula de la cuerda $\\partial y/\\partial t$ coincide con la velocidad de propagación $v = \\sqrt{T/\\mu}$.',
        why: 'La rapidez transversal máxima $v_{\\max} = \\omega A$ depende de la amplitud y la frecuencia de excitación, mientras que $v$ depende solo de las propiedades físicas del medio.',
        fix: 'Distingue explícitamente $v = \\lambda f$ (propagación del perfil) de $v_y(x,t) = \\partial y/\\partial t$ (oscilación local del elemento de masa).',
      },
      {
        wrong: 'Afirmar que una onda estacionaria transporta energía neta a lo largo de la cuerda.',
        why: 'En los nodos el desplazamiento es idénticamente nulo en todo instante, impidiendo el paso de trabajo mecánico a través de ellos.',
        fix: 'Recuerda que en una onda estacionaria la energía oscila localmente entre cinética y potencial dentro de cada bucle entre dos nodos consecutivos.',
      },
    ],
    extraReferences: [
      {
        id: 'ref-crawford-ch8',
        citation: 'Crawford, F. S. (1968). Waves: Berkeley Physics Course, Vol. 3, Cap. 2 y 6. McGraw-Hill.',
      },
    ],
  },

  'waves-sound-doppler': {
    readingMinutes: 36,
    sectionPatches: {
      'sec-9-1': {
        extraParagraphs: [
          'Una onda sonora en un fluido es una perturbación acoplada del campo de desplazamiento longitudinal $s(x, t)$, la densidad $\\rho = \\rho_0 + \\delta\\rho$ y la presión $P = P_0 + \\Delta p$. La relación constitutiva entre sobrepresión y deformación volumétrica es $\\Delta p = -B\\,\\partial s/\\partial x$, donde $B = -V(\\partial P/\\partial V)$ es el módulo de compresibilidad. Debido a la derivada espacial, los nodos de desplazamiento coinciden exactamente con los antinodos de presión (desfase de $\\pi/2$ radianes): en un punto que no se desplaza, el gas a ambos lados se comprime y expande alternadamente al máximo.',
          'Isaac Newton estimó la rapidez del sonido en aire asumiendo compresiones isotérmicas ($PV = \\text{const}$), obteniendo $B_T = P_0$ y $v_{\\text{Newton}} = \\sqrt{P_0/\\rho_0} \\approx 280\\ \\text{m/s}$ a $0^\\circ\\text{C}$, un $15\\%$ por debajo del valor experimental. Pierre-Simon Laplace resolvió la discrepancia en 1816 demostrando que, a frecuencias audibles, la conductividad térmica del aire no tiene tiempo de equilibrar la temperatura entre crestas calientes y valles fríos durante medio periodo. El proceso es adiabático ($PV^\\gamma = \\text{const}$), lo que sustituye $B_T$ por $B_S = \\gamma P_0$ y eleva la predicción a $v = \\sqrt{\\gamma R T / M} \\approx 331.3\\ \\text{m/s}$ a $273.15\\ \\text{K}$ (Kinsler et al., 2000).',
          'En gases ideales la rapidez del sonido depende de la temperatura absoluta y de la masa molar $M$, pero es independiente de la presión estática $P_0$ a temperatura fija porque el cociente $P_0/\\rho_0 = RT/M$ permanece constante. Alrededor de $0^\\circ\\text{C}$, la expansión lineal $v(T_C) \\approx 331.3 + 0.606\\,T_C$ (en $\\text{m/s}$) ofrece una aproximación útil para laboratorio. En líquidos y sólidos, la baja compresibilidad produce velocidades mucho mayores: alrededor de $1480\\ \\text{m/s}$ en agua dulce a $20^\\circ\\text{C}$ y $5100\\ \\text{m/s}$ en acero longitudinal.',
        ],
        extraEquations: [
          {
            label: 'Relación entre sobrepresión acústica y desplazamiento longitudinal',
            latex: '\\Delta p(x,t) = -B\\frac{\\partial s}{\\partial x}, \\qquad \\Delta p_{\\max} = \\rho_0 v \\omega s_{\\max} = Z_a \\omega s_{\\max}',
            note: 'La impedancia acústica específica del medio es $Z_a = \\rho_0 v$ ($\\approx 413\\ \\text{Pa}\\cdot\\text{s/m}$ en aire a $20^\\circ\\text{C}$).',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 9.1',
            src: '/src/assets/images/ch9_acoustic_resonance_1797518375645.jpg',
            alt: 'Tubo acústico de vidrio con transductor de latón y polvo fino agrupado en los nodos de velocidad del aire',
            caption:
              'Montaje experimental de tubo de Kundt: el transductor excita ondas longitudinales estacionarias en aire; el polvo fino se acumula en los nodos de desplazamiento (que corresponden a antinodos de presión), permitiendo medir $\\lambda/2$ y deducir $v = \\lambda f$.',
          },
        ],
      },
      'sec-9-2': {
        extraParagraphs: [
          'La intensidad acústica instantánea es el producto de la sobrepresión por la velocidad de partícula $I(t) = \\Delta p\\,(\\partial s/\\partial t)$. Para una onda plana armónica, su promedio temporal vale $I = \\Delta p_{\\max}^2 / (2\\rho_0 v) = \\Delta p_{\\text{rms}}^2 / Z_a$. El oído humano sano abarca doce órdenes de magnitud en intensidad, desde el umbral de audición $I_0 = 1.0\\times 10^{-12}\\ \\text{W/m}^2$ a $1\\ \\text{kHz}$ (correspondiente a $\\Delta p_{\\text{rms}} = 20\\ \\mu\\text{Pa}$ y desplazamientos de aire menores que el diámetro de un átomo de hidrógeno) hasta el umbral de dolor cerca de $1\\ \\text{W/m}^2$.',
          'En un campo libre sin obstáculos ni absorción atmosférica, una fuente puntual isótropa de potencia acústica $P$ reparte su flujo sobre esferas de área $4\\pi r^2$, siguiendo la ley del inverso del cuadrado $I(r) = P/(4\\pi r^2)$. Duplicar la distancia $r$ reduce la intensidad a la cuarta parte, lo que equivale exactamente a una caída de $10\\log_{10}(4) \\approx 6.02\\ \\text{dB}$. Si dos fuentes incoherentes de igual nivel $\\beta$ suenan simultáneamente, las intensidades se suman ($I_{\\text{tot}} = 2I$) y el nivel aumenta en $10\\log_{10}(2) \\approx 3.01\\ \\text{dB}$.',
          'Cuando el sonido cruza la interfaz entre dos medios con impedancias acústicas muy dispares, como el aire ($Z_1 \\approx 413\\ \\text{rayl}$) y el agua ($Z_2 \\approx 1.48\\times 10^6\\ \\text{rayl}$), el coeficiente de reflexión de potencia $R = [(Z_2 - Z_1)/(Z_2 + Z_1)]^2$ alcanza $99.89\\%$. Por esta razón casi ningún sonido aéreo penetra bajo la superficie de una piscina, y las ecografías médicas emplean un gel acuoso entre el transductor piezoeléctrico y la piel para eliminar la lámina de aire que reflejaría el haz ultrasónico.',
        ],
        extraEquations: [
          {
            label: 'Nivel de intensidad, ley del inverso del cuadrado y atenuación por distancia',
            latex: '\\beta = 10\\log_{10}\\!\\left(\\frac{I}{I_0}\\right) = 20\\log_{10}\\!\\left(\\frac{\\Delta p_{\\text{rms}}}{p_0}\\right), \\qquad \\beta_2 - \\beta_1 = 20\\log_{10}\\!\\left(\\frac{r_1}{r_2}\\right)',
            note: 'Con $I_0 = 10^{-12}\\ \\text{W/m}^2$ y $p_0 = 20\\ \\mu\\text{Pa}$ en aire estándar.',
          },
        ],
        table: {
          caption: 'Tabla 9.1 · Rapidez del sonido e impedancia acústica en medios representativos a $20^\\circ\\text{C}$',
          headers: ['Medio', 'Densidad $\\rho$ ($\\text{kg/m}^3$)', 'Rapidez $v$ ($\\text{m/s}$)', 'Impedancia $Z_a = \\rho v$ ($\\text{Pa}\\cdot\\text{s/m}$)'],
          latexColumns: [1, 2, 3],
          rows: [
            ['Aire seco ($1\\ \\text{atm}$)', '1.204', '343', '4.13\\times 10^2'],
            ['Helio ($1\\ \\text{atm}$)', '0.166', '1007', '1.67\\times 10^2'],
            ['Agua dulce', '998', '1482', '1.48\\times 10^6'],
            ['Tejido blando humano', '1060', '1540', '1.63\\times 10^6'],
            ['Acero estructural', '7850', '5100', '4.00\\times 10^7'],
          ],
        },
      },
      'sec-9-3': {
        extraParagraphs: [
          'En los instrumentos de viento, la columna de aire confinada presenta condiciones de frontera distintas en cada extremo. En un extremo rígido cerrado, las moléculas no pueden atravesar la pared, imponiendo un nodo de desplazamiento ($s = 0$) y un antinodo de presión. En un extremo abierto al aire exterior, la sobrepresión se iguala aproximadamente a cero ($\\Delta p \\approx 0$), generando un nodo de presión y un antinodo de desplazamiento. Por esta simetría, un tubo abierto-abierto admite todos los armónicos $f_n = nv/(2L)$ ($n = 1, 2, 3, \\dots$), mientras que un tubo cerrado-abierto solo sostiene armónicos impares $f_n = nv/(4L)$ ($n = 1, 3, 5, \\dots$).',
          'En un tubo real de radio interior $a$, la onda de presión no cae instantáneamente a cero en el plano geométrico de la boca sino una pequeña fracción de radio más afuera, debido a la radiación acústica hacia el entorno. Rayleigh calculó esta corrección de extremo para un tubo cilíndrico sin brida como $\\Delta L \\approx 0.61\\,a$ por cada extremo abierto. Así, la longitud acústica efectiva es $L_{\\text{ef}} = L + 0.61\\,a$ en un tubo cerrado-abierto y $L_{\\text{ef}} = L + 1.22\\,a$ en uno abierto-abierto. Al medir dos resonancias consecutivas $L_1$ y $L_2$ en un tubo con pistón de agua, la resta $L_2 - L_1 = \\lambda/2$ cancela exactamente la corrección de extremo $\\Delta L$.',
          'Cuando dos tonos puros de frecuencias muy cercanas $f_1$ y $f_2$ se superponen en el oído, la identidad trigonométrica $\\cos(2\\pi f_1 t) + \\cos(2\\pi f_2 t) = 2\\cos[\\pi(f_1 - f_2)t]\\cos[\\pi(f_1 + f_2)t]$ describe un sonido de frecuencia media $(f_1 + f_2)/2$ cuya envolvente de intensidad pulsa a la frecuencia de batido $f_{\\text{bat}} = |f_1 - f_2|$. Este fenómeno permite afinar instrumentos musicales con precisión inferior a $0.2\\ \\text{Hz}$ sin necesidad de un frecuencímetro electrónico.',
        ],
        extraEquations: [
          {
            label: 'Corrección de extremo de Rayleigh y frecuencia de pulsaciones',
            latex: 'L_{\\text{ef, cerrado}} = L + 0.61\\,a, \\qquad f_{\\text{bat}} = |f_1 - f_2|',
            note: 'La cancelación de $\\Delta L$ mediante diferencias $L_{n+2} - L_n = \\lambda/2$ evita sesgos sistemáticos al medir $v$.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 9.2',
            diagram: 'diag-ch9-pipe-harmonics',
            alt: 'Comparación de los modos estacionarios de desplazamiento en un tubo abierto-abierto y en un tubo cerrado-abierto',
            caption:
              'Perfiles espaciales de amplitud de desplazamiento $s(x)$ en columnas de aire: el tubo abierto-abierto sostiene toda la serie armónica ($n = 1, 2, 3, \\dots$), mientras el tubo cerrado-abierto elimina los armónicos pares ($n = 1, 3, 5, \\dots$).',
          },
        ],
      },
      'sec-9-4': {
        extraParagraphs: [
          'En el efecto Doppler acústico existe un medio material de referencia (el aire en reposo), por lo que mover la fuente hacia el observador no produce exactamente el mismo corrimiento de frecuencia que mover al observador hacia la fuente a igual rapidez $u$. Cuando la fuente se acerca a velocidad $v_s$, comprime físicamente la longitud de onda en la dirección de avance a $\\lambda\' = (v - v_s)/f_0$, dando $f\' = f_0 / (1 - v_s/v)$. Cuando el observador se acerca a velocidad $v_o$, cruza más crestas por segundo sin alterar $\\lambda$, dando $f\' = f_0(1 + v_o/v)$. Ambos resultados coinciden a primer orden en $u/v \\ll 1$, pero divergen cuando $u$ se aproxima a $v$.',
          'Si además existe viento de velocidad $\\vec{w}$ respecto al suelo, basta proyectar la velocidad de la fuente y del observador sobre la recta que los une en el marco del aire (sustituyendo $v$ por $v + w_{\\parallel}$ en la dirección de propagación). En aplicaciones de sonar, radar de tránsito y ecografía Doppler vascular, una señal reflejada por un blanco móvil sufre un doble corrimiento Doppler: primero el blanco actúa como receptor móvil y luego reemite la onda como fuente móvil, resultando para $u \\ll v$ en un corrimiento neto $\\Delta f / f_0 \\approx 2u\\cos\\theta / v$.',
          'Cuando una fuente supera la velocidad del sonido ($M = v_s / v > 1$, número de Mach mayor que la unidad), los frentes de onda esféricos emitidos en instantes sucesivos se superponen constructivamente sobre una superficie cónica envolvente llamada cono de Mach, cuyo semiángulo satisface $\\sin\\alpha = v / v_s = 1/M$. La discontinuidad abrupta de presión y temperatura a través de ese frente constituye una onda de choque o estampido sónico, cuya dinámica deja de obedecer la ecuación lineal de onda.',
        ],
        extraEquations: [
          {
            label: 'Doble corrimiento Doppler por reflexión en blanco móvil ($u \\ll v$) y ángulo de Mach',
            latex: '\\Delta f \\approx \\frac{2\\,u\\cos\\theta}{v}\\,f_0, \\qquad \\sin\\alpha = \\frac{v}{v_s} = \\frac{1}{M}',
            note: 'El factor 2 del Doppler por reflexión se emplea tanto en ecografías del flujo sanguíneo como en velocímetros ultrasónicos.',
          },
        ],
        extraExamples: [
          {
            id: 'ex-9-2',
            number: 'Ejemplo 9.2',
            title: 'Ecografía Doppler del flujo sanguíneo arterial',
            statement:
              'Un transductor ultrasónico emite a $f_0 = 5.00\\ \\text{MHz}$ hacia una arteria formando un ángulo $\\theta = 60^\\circ$ con el flujo sanguíneo. Sabiendo que la rapidez del ultrasonido en tejido blando es $v = 1540\\ \\text{m/s}$ y que se mide un corrimiento Doppler de $\\Delta f = +1.95\\ \\text{kHz}$ (sangre acercándose), calcula la rapidez media de los glóbulos rojos.',
            steps: [
              {
                title: 'Aplicar la fórmula de doble corrimiento Doppler para $u \\ll v$',
                explanation: 'Los eritrocitos reciben la onda con corrimiento positivo y la dispersan de vuelta al transductor con un segundo corrimiento igual.',
                latex: '\\Delta f = \\frac{2\\,u\\cos\\theta}{v}\\,f_0 \\implies u = \\frac{v\\,\\Delta f}{2\\,f_0\\cos\\theta}',
              },
              {
                title: 'Sustituir valores numéricos en unidades del SI',
                explanation: 'Con $\\cos 60^\\circ = 0.500$, el factor $2\\cos\\theta$ se simplifica exactamente a $1$.',
                latex: 'u = \\frac{(1540\\ \\text{m/s})(1.95\\times 10^3\\ \\text{Hz})}{2(5.00\\times 10^6\\ \\text{Hz})(0.500)} = 0.601\\ \\text{m/s}',
              },
            ],
            finalAnswerLatex: 'u = 0.60\\ \\text{m/s}',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 9.3',
            src: '/src/assets/images/ch8_chladni_waves_tuning_1797515879306.jpg',
            alt: 'Placa metálica de Chladni con patrones nodales simétricos junto a un diapasón acústico de acero',
            caption:
              'Resonancia acústica acoplada: un diapasón de frecuencia pura transfiere energía mecánica a modos propios bidimensionales de una placa metálica, separando líneas nodales de reposo donde se acumulan los granos finos.',
          },
        ],
      },
    },
    extraSections: [
      {
        id: 'sec-9-5',
        number: '9.5',
        title: 'Acústica de recintos, absorción y reverberación',
        paragraphs: [
          'En un recinto cerrado como una sala de conciertos o un aula universitaria, el campo sonoro en el oyente combina el sonido directo (que decae como $1/r^2$) con miles de reflexiones sucesivas en paredes, techo y suelo. Wallace Clement Sabine descubrió experimentalmente en 1895 que el tiempo de reverberación $T_{60}$ (el intervalo necesario para que el nivel de presión sonora caiga $60\\ \\text{dB}$, es decir, a $10^{-6}$ de su intensidad inicial tras apagar la fuente) es proporcional al volumen $V$ de la sala e inversamente proporcional al área de absorción equivalente $A_{\\text{abs}} = \\sum \\alpha_i S_i$.',
          'Cada superficie del recinto posee un coeficiente de absorción $\\alpha_i \\in [0, 1]$ que depende de la frecuencia: el hormigón pulido o el vidrio absorben menos del $5\\%$ ($\\alpha \\approx 0.03$), mientras que la lana mineral porosa o el público sentado superan $\\alpha \\approx 0.70$. El equilibrio acústico depende del uso del espacio: un aula de palabra hablada requiere $T_{60} \\approx 0.5\\text{–}0.8\\ \\text{s}$ para evitar que las sílabas se solapen, mientras que una sala sinfónica funciona mejor entre $1.8$ y $2.2\\ \\text{s}$.',
          'A distancias mayores que el radio crítico $r_c = 0.057\\sqrt{V/T_{60}}$, la energía del campo reverberante difuso supera a la del sonido directo. Por ello, aumentar la potencia de un altavoz en un gimnasio muy reverberante no mejora la inteligibilidad de la voz: solo incrementa proporcionalmente el nivel directo y el eco de fondo.',
        ],
        equations: [
          {
            label: 'Fórmula de Sabine para el tiempo de reverberación',
            latex: 'T_{60} = 0.161\\,\\frac{V}{\\sum_i \\alpha_i S_i}',
            note: 'Con $V$ en $\\text{m}^3$ y $S_i$ en $\\text{m}^2$, la constante $0.161\\ \\text{s/m}$ proviene de $24\\ln(10)/(c_{\\text{aire}})$.',
          },
        ],
        conceptCheck: {
          id: 'chk-9-2',
          question:
            'Si una fuente sonora puntual produce $70\\ \\text{dB}$ a $2.0\\ \\text{m}$ en campo libre, ¿qué nivel aproximado se medirá a $20.0\\ \\text{m}$?',
          options: ['$35\\ \\text{dB}$', '$50\\ \\text{dB}$', '$60\\ \\text{dB}$', '$64\\ \\text{dB}$'],
          correctIndex: 1,
          explanations: [
            'La escala en decibeles es logarítmica, no proporcional a $1/r$.',
            'Correcto: aumentar la distancia un factor $10$ reduce la intensidad en $10^2 = 100$, lo que resta $10\\log_{10}(100) = 20\\ \\text{dB}$: $70 - 20 = 50\\ \\text{dB}$.',
            '$60\\ \\text{dB}$ correspondería a una caída de intensidad de solo un factor $10$.',
            'Una caída de $6\\ \\text{dB}$ ocurre al duplicar la distancia, no al multiplicarla por diez.',
          ],
        },
      },
    ],
    extraCommonErrors: [
      {
        wrong: 'Sumar algebraicamente niveles en decibeles: suponer que dos motores de $80\\ \\text{dB}$ producen $160\\ \\text{dB}$.',
        why: 'Los decibeles son logaritmos de razones de intensidad; sumar $80 + 80$ equivaldría a multiplicar las intensidades por $10^8$.',
        fix: 'Convierte primero cada nivel a intensidad lineal $I_i = I_0 10^{\\beta_i/10}$, suma $I_{\\text{tot}} = \\sum I_i$ y vuelve a aplicar $10\\log_{10}(I_{\\text{tot}}/I_0)$. Dos fuentes iguales de $80\\ \\text{dB}$ dan $83\\ \\text{dB}$.',
      },
      {
        wrong: 'Invertir los signos de $v_o$ y $v_s$ en la fórmula del efecto Doppler.',
        why: 'Una convención de signos memorizada sin criterio físico suele invertirse entre acercamiento y alejamiento.',
        fix: 'Verifica siempre el sentido físico antes de sustituir: si fuente y observador se acercan, $f\'$ debe ser mayor que $f_0$ (numerador mayor, denominador menor).',
      },
    ],
    extraReferences: [
      {
        id: 'ref-kinsler-ch9',
        citation: 'Kinsler, L. E., Frey, A. R., Coppens, A. B. & Sanders, J. V. (2000). Fundamentals of Acoustics, 4th ed., Cap. 5 y 12. Wiley.',
      },
    ],
  },

  'thermo-temperature-first-law': {
    readingMinutes: 36,
    sectionPatches: {
      'sec-10-1': {
        extraParagraphs: [
          'La termometría clásica se apoya en la Ley Cero para definir superficies isotermas, pero necesita una sustancia termométrica cuya respuesta no dependa de peculiaridades materiales. Los termómetros de gas a volumen constante resuelven esta dependencia: al extrapolar la presión de distintos gases reales hacia el límite de densidad nula ($P \\to 0$), todos convergen a una escala absoluta única donde la temperatura es estrictamente proporcional a la presión. Desde la reforma del SI de 2019, el kelvin se fija asignando el valor exacto $k_B = 1.380\\,649\\times 10^{-23}\\ \\text{J/K}$ a la constante de Boltzmann, desligándolo incluso de la composición isotópica del punto triple del agua (BIPM, 2019).',
          'Cuando un sólido o un líquido cambia de temperatura a presión constante, la asimetría del pozo de potencial interatómico hace que la separación media entre átomos crezca al aumentar la amplitud de vibración térmica. Para variaciones moderadas de temperatura, la dilatación lineal obedece $\\Delta L / L_0 = \\alpha\\,\\Delta T$ y la dilatación volumétrica de un sólido isótropo satisface $\\Delta V / V_0 = \\beta\\,\\Delta T$ con $\\beta = 3\\alpha$. Si una barra queda empotrada rígidamente entre dos muros fijos al calentarse, desarrolla un esfuerzo térmico de compresión $\\sigma = -Y\\alpha\\,\\Delta T$ capaz de pandear rieles ferroviarios si no existen juntas de dilatación.',
          'A presiones altas o temperaturas cercanas a la licuefacción, los gases reales se desvían de la ley $PV = nRT$ debido al volumen propio excluido por las moléculas ($b$) y a las fuerzas atractivas de corto alcance de van der Waals ($a$). La ecuación de estado de van der Waals $(P + a n^2 / V^2)(V - nb) = nRT$ captura cualitativamente tanto la desviación del factor de compresibilidad $Z = PV/(nRT)$ como la existencia de un punto crítico $(P_c, V_c, T_c)$ por encima del cual desaparece la distinción entre fase líquida y fase gaseosa.',
        ],
        extraEquations: [
          {
            label: 'Dilatación térmica y ecuación de estado de van der Waals',
            latex: '\\frac{\\Delta L}{L_0} = \\alpha\\,\\Delta T \\quad (\\beta = 3\\alpha), \\qquad \\left(P + \\frac{a n^2}{V^2}\\right)(V - nb) = nRT',
            note: 'El término $a n^2/V^2$ reduce la presión contra las paredes debido a la cohesión intermolecular.',
          },
        ],
      },
      'sec-10-2': {
        extraParagraphs: [
          'En un gas ideal en equilibrio térmico a temperatura $T$, las moléculas no se mueven todas a la misma rapidez sino que se reparten según la densidad de probabilidad de Maxwell-Boltzmann $f(v) = 4\\pi[m/(2\\pi k_B T)]^{3/2} v^2 \\exp[-mv^2/(2k_B T)]$. Esta curva es asimétrica porque la cola de altas velocidades decae exponencialmente mientras el factor geométrico $v^2$ anula la densidad en $v = 0$. En consecuencia, las tres rapideces características quedan ordenadas estrictamente como $v_p < \\bar{v} < v_{\\text{rms}}$, donde $v_p = \\sqrt{2k_B T/m}$ es la más probable, $\\bar{v} = \\sqrt{8k_B T/(\\pi m)}$ es la media aritmética y $v_{\\text{rms}} = \\sqrt{3k_B T/m}$ es la cuadrática media.',
          'La distribución de Maxwell-Boltzmann explica procesos físicos decisivos a escala planetaria y química. Aunque la rapidez media del hidrógeno molecular en la atmósfera superior terrestre es menor que la velocidad de escape planetaria ($11.2\\ \\text{km/s}$), una fracción pequeña pero continua de moléculas en la cola de altas energías supera ese umbral y escapa al espacio (escape de Jeans), razón por la cual la Tierra perdió casi todo su hidrógeno libre primordial mientras retuvo nitrógeno y oxígeno.',
          'La teoría de equipartición asigna $\\frac{1}{2}k_B T$ por molécula a cada grado de libertad cuadrático activo, prediciendo $C_V = \\frac{f}{2}R$. Sin embargo, a bajas temperaturas la mecánica cuántica congela los modos rotacionales y vibracionales cuya separación de niveles supera a $k_B T$. Para el hidrógeno diatómico ($\\text{H}_2$), $C_V$ pasa escalonadamente de $\\frac{3}{2}R$ por debajo de $50\\ \\text{K}$ (solo traslación), a $\\frac{5}{2}R$ a temperatura ambiente (traslación más dos rotaciones) y se acerca a $\\frac{7}{2}R$ por encima de $2000\\ \\text{K}$ al activarse la vibración del enlace (Schroeder, 2000).',
        ],
        extraEquations: [
          {
            label: 'Distribución de rapideces de Maxwell-Boltzmann',
            latex: 'f(v) = 4\\pi\\left(\\frac{m}{2\\pi k_B T}\\right)^{3/2} v^2\\exp\\!\\left(-\\frac{mv^2}{2k_B T}\\right), \\qquad v_p : \\bar{v} : v_{\\text{rms}} = 1 : 1.128 : 1.225',
            note: 'El recorrido libre medio entre colisiones moleculares es $\\ell = 1/(\\sqrt{2}\\,\\pi d^2 n_V)$, del orden de $68\\ \\text{nm}$ en aire estándar.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 10.2',
            diagram: 'diag-ch10-maxwell-boltzmann',
            alt: 'Curvas de distribución de rapideces de Maxwell-Boltzmann para nitrógeno molecular a 300 K y a 900 K',
            caption:
              'Distribución de Maxwell-Boltzmann para $\\text{N}_2$ a $300\\ \\text{K}$ y $900\\ \\text{K}$: al triplicar la temperatura absoluta, el pico se desplaza un factor $\\sqrt{3}$ hacia mayores rapideces y la curva se ensancha conservando área unitaria.',
          },
        ],
      },
      'sec-10-3': {
        extraParagraphs: [
          'La Primera Ley $\\Delta U = Q - W$ expresa la conservación de la energía incorporando las transferencias microscópicas desordenadas (calor $Q$) junto con las transferencias macroscópicas ordenadas (trabajo $W$). Desde el punto de vista del cálculo multivariable, $dU$ es una diferencial exacta porque la energía interna $U(T, V)$ depende únicamente del estado termodinámico, mientras que $\\delta Q$ y $\\delta W = P\\,dV$ son diferenciales inexactas cuyos valores integrales dependen de la trayectoria recorrida en el plano $P\\text{-}V$.',
          'En procesos a presión constante (isobáricos), como las reacciones químicas en vasos abiertos o los cambios de fase a presión atmosférica, conviene definir la entalpía $H = U + PV$. Su diferencial $dH = dU + P\\,dV + V\\,dP = \\delta Q + V\\,dP$ implica que a presión constante el calor intercambiado coincide exactamente con el cambio de entalpía: $Q_P = \\Delta H$. Para un gas ideal, como $H = U + nRT$, se obtiene directamente la relación de Mayer $C_P - C_V = R$ (Callen, 1985).',
          'En los cambios de fase (fusión, vaporización, sublimación) a presión fija, la energía térmica absorbida $Q = mL$ no incrementa la energía cinética media de las moléculas (por lo que la temperatura permanece constante) sino que aumenta la energía potencial intermolecular rompiendo la estructura de enlaces. Para el agua a $1\\ \\text{atm}$, el calor latente de vaporización ($L_v = 2.26\\times 10^6\\ \\text{J/kg}$) es casi siete veces mayor que el de fusión ($L_f = 3.34\\times 10^5\\ \\text{J/kg}$) porque separar completamente las moléculas en gas exige vencer casi toda la cohesión líquida y además realizar trabajo de expansión $P\\Delta V$ contra la atmósfera.',
        ],
        extraEquations: [
          {
            label: 'Entalpía y relación de Mayer para gases ideales',
            latex: 'H = U + PV, \\qquad dH = \\delta Q + V\\,dP, \\qquad C_P - C_V = R, \\quad \\gamma = \\frac{C_P}{C_V}',
            note: 'Para un gas ideal monoatómico $\\gamma = 5/3 \\approx 1.67$; para uno diatómico a temperatura ambiente $\\gamma = 7/5 = 1.40$.',
          },
        ],
      },
      'sec-10-4': {
        extraParagraphs: [
          'Comparar las cuatro trayectorias cuasiestáticas canónicas que parten de un mismo estado $(P_1, V_1)$ revela la estructura geométrica del diagrama $P\\text{-}V$. En una expansión isobárica ($P = \\text{const}$), el trabajo es el área rectangular máxima $W = P\\Delta V$ y la temperatura crece linealmente con $V$. En una isoterma ($PV = \\text{const}$), el gas absorbe calor igual al trabajo $W = nRT\\ln(V_2/V_1)$ para mantener $\\Delta U = 0$. En una expansión adiabática reversible ($PV^\\gamma = \\text{const}$), la ausencia de entrada de calor obliga al gas a consumir su propia energía interna, por lo que $T$ cae y la curva desciende con pendiente más empinada: $(dP/dV)_S = \\gamma(dP/dV)_T$.',
          'Todos estos casos se unifican mediante los procesos politrópicos $PV^k = \\text{const}$, donde $k = 0$ da el proceso isobárico, $k = 1$ el isotérmico, $k = \\gamma$ el adiabático y $k \\to \\infty$ el isocórico. Para cualquier exponente $k \\neq 1$, el trabajo cuasiestático vale $W = (P_1 V_1 - P_2 V_2)/(k - 1)$ y la capacidad calorífica molar efectiva resulta $C_{\\text{pol}} = C_V + R/(1 - k)$.',
          'Conviene contrastar una expansión adiabática cuasiestática contra una expansión libre de Joule al vacío ($P_{\\text{ext}} = 0$). En la expansión libre adiabática no entra calor ($Q = 0$) ni se realiza trabajo contra el entorno ($W = 0$), por lo que $\\Delta U = 0$. Para un gas ideal, la temperatura final coincide con la inicial aunque el proceso sea completamente irreversible y no pueda trazarse como una curva continua en el plano $P\\text{-}V$.',
        ],
        extraEquations: [
          {
            label: 'Trabajo politrópico y relación de pendientes en el diagrama $P\\text{-}V$',
            latex: 'W_{\\text{pol}} = \\frac{P_1 V_1 - P_2 V_2}{k - 1} \\quad (k \\neq 1), \\qquad \\left(\\frac{\\partial P}{\\partial V}\\right)_S = \\gamma\\left(\\frac{\\partial P}{\\partial V}\\right)_T',
            note: 'Como $\\gamma > 1$, la curva adiabática siempre cruza a la isoterma con mayor pendiente negativa.',
          },
        ],
        extraExamples: [
          {
            id: 'ex-10-2',
            number: 'Ejemplo 10.2',
            title: 'Trabajo y calor en un ciclo cerrado rectangular en el plano $P\\text{-}V$',
            statement:
              'Un mol de gas ideal monoatómico ($C_V = \\frac{3}{2}R$, $C_P = \\frac{5}{2}R$) recorre un ciclo horario formado por dos isobaras ($P_1 = 100\\ \\text{kPa}$ y $P_2 = 300\\ \\text{kPa}$) y dos isocoras ($V_1 = 0.010\\ \\text{m}^3$ y $V_2 = 0.030\\ \\text{m}^3$). Calcula el trabajo neto por ciclo y el calor total absorbido en las ramas de calentamiento.',
            steps: [
              {
                title: 'Calcular el trabajo neto como el área encerrada por el ciclo',
                explanation: 'Las ramas isocoras no realizan trabajo; el ciclo horario produce trabajo neto positivo igual al área del rectángulo.',
                latex: 'W_{\\text{neto}} = (P_2 - P_1)(V_2 - V_1) = (2.00\\times 10^5\\ \\text{Pa})(0.020\\ \\text{m}^3) = 4.00\\ \\text{kJ}',
              },
              {
                title: 'Sumar el calor absorbido en el calentamiento isocórico y en la expansión isobárica superior',
                explanation: 'Usamos $Q_{\\text{isoc}} = \\frac{3}{2}V_1(P_2 - P_1)$ y $Q_{\\text{isob}} = \\frac{5}{2}P_2(V_2 - V_1)$ sustituyendo $nR\\Delta T = \\Delta(PV)$.',
                latex: 'Q_{\\text{abs}} = \\frac{3}{2}(0.010)(2.00\\times 10^5) + \\frac{5}{2}(3.00\\times 10^5)(0.020) = 3.00\\ \\text{kJ} + 15.0\\ \\text{kJ} = 18.0\\ \\text{kJ}',
              },
            ],
            finalAnswerLatex: 'W_{\\text{neto}} = 4.00\\ \\text{kJ}, \\quad Q_{\\text{abs}} = 18.0\\ \\text{kJ}, \\quad \\eta = 22.2\\%',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 10.3',
            src: '/src/assets/images/home_simulators_1797507801184.jpg',
            alt: 'Aparato de laboratorio mecánico y térmico de precisión para visualización de variables de estado',
            caption:
              'Relación entre variables macroscópicas y simulación numérica: al integrar paso a paso $\\delta W = P\\,dV$ sobre la trayectoria del pistón se contrasta la conservación energética de la Primera Ley en procesos isotérmicos, isobáricos y adiabáticos.',
          },
        ],
      },
    },
    extraSections: [
      {
        id: 'sec-10-5',
        number: '10.5',
        title: 'Mecanismos de transferencia de calor: conducción, convección y radiación',
        paragraphs: [
          'La termodinámica clásica del equilibrio no especifica la rapidez con que fluye el calor entre dos cuerpos a distinta temperatura; esa tasa corresponde a la transferencia de calor. En un sólido estacionario, la conducción obedece la ley de Fourier: el flujo térmico $H = dQ/dt$ es proporcional al área transversal $A$, a la conductividad térmica $k$ del material y al gradiente de temperatura negativo $-dT/dx$. En una pared compuesta por varias capas en serie de espesor $L_i$ y conductividad $k_i$, las resistencias térmicas $R_{\\text{th}, i} = L_i / (k_i A)$ se suman exactamente como resistencias eléctricas en serie.',
          'En fluidos, el movimiento macroscópico debido a gradientes de densidad (convección natural) o a bombas y ventiladores (convección forzada) suele transportar calor mucho más rápido que la conducción pura. En la interfaz sólido-fluido, el intercambio se modela con la ley de enfriamiento de Newton $H = h A (T_s - T_\\infty)$, donde el coeficiente convectivo $h$ depende de la geometría y del régimen laminar o turbulento del flujo.',
          'Todo cuerpo con temperatura absoluta $T > 0$ emite radiación electromagnética incluso en el vacío perfecto según la ley de Stefan-Boltzmann $P_{\\text{rad}} = \\varepsilon\\sigma A T^4$, con $\\sigma = 5.670\\times 10^{-8}\\ \\text{W}/(\\text{m}^2\\cdot\\text{K}^4)$ y emisividad $\\varepsilon \\in (0, 1]$. Cuando un objeto a temperatura $T$ se encuentra dentro de un entorno a temperatura $T_0$, la tasa neta de pérdida radiativa es $P_{\\text{neta}} = \\varepsilon\\sigma A (T^4 - T_0^4)$. Este balance radiativo fija la temperatura de equilibrio de los planetas y de los satélites artificiales en órbita.',
        ],
        equations: [
          {
            label: 'Ley de conducción de Fourier y radiación neta de Stefan-Boltzmann',
            latex: 'H_{\\text{cond}} = -k A\\frac{dT}{dx} = \\frac{\\Delta T}{R_{\\text{th}}}, \\qquad P_{\\text{rad, neta}} = \\varepsilon\\sigma A\\left(T^4 - T_0^4\\right)',
            note: 'En vacío espacial, los termos Dewar emplean paredes plateadas ($\\varepsilon \\approx 0.02$) y vacío intermedio para suprimir los tres mecanismos.',
          },
        ],
        conceptCheck: {
          id: 'chk-10-2',
          question:
            'Un gas ideal se expande hasta duplicar su volumen desde el mismo estado inicial $(P_1, V_1)$ por tres caminos: isobárico, isotérmico y adiabático. ¿En cuál de ellos realiza mayor trabajo sobre el entorno?',
          options: [
            'En el proceso adiabático',
            'En el proceso isotérmico',
            'En el proceso isobárico',
            'Realiza el mismo trabajo en los tres',
          ],
          correctIndex: 2,
          explanations: [
            'En el adiabático la presión cae más rápido que en los otros dos, dando la menor área bajo la curva.',
            'En el isotérmico $P$ disminuye como $1/V$, por lo que el área es menor que en el isobárico.',
            'Correcto: en el proceso isobárico la presión permanece en su valor inicial máximo $P_1$ durante toda la expansión, encerrando la mayor área $\\int P\\,dV$.',
            'El trabajo depende explícitamente de la trayectoria en el plano $P\\text{-}V$.',
          ],
        },
      },
    ],
    extraCommonErrors: [
      {
        wrong: 'Evaluar $PV = nRT$ o $P_{\\text{rad}} = \\varepsilon\\sigma A T^4$ con temperaturas en grados Celsius en vez de kelvin.',
        why: 'El cero Celsius es arbitrario y produce presiones negativas o factores de escala erróneos en relaciones de proporcionalidad absoluta.',
        fix: 'Convierte siempre $T(\\text{K}) = T(^\\circ\\text{C}) + 273.15$ antes de operar; únicamente las diferencias $\\Delta T$ coinciden en ambas escalas.',
      },
      {
        wrong: 'Confundir el calor transferido $Q$ con el cambio de energía interna $\\Delta U$ en un proceso isobárico o isotérmico.',
        why: 'Solo en un proceso isocórico ($W = 0$) se cumple $Q = \\Delta U$; en una isoterma de gas ideal $\\Delta U = 0$ aunque $Q = W \\neq 0$.',
        fix: 'Escribe siempre la Primera Ley completa $\\Delta U = Q - W$ y calcula por separado $\\Delta U = nC_V\\Delta T$ y $W = \\int P\\,dV$.',
      },
    ],
    extraReferences: [
      {
        id: 'ref-callen-ch10',
        citation: 'Callen, H. B. (1985). Thermodynamics and an Introduction to Thermostatistics, 2nd ed., Cap. 1 y 2. Wiley.',
      },
    ],
  },

  'thermo-entropy-second-law': {
    readingMinutes: 36,
    sectionPatches: {
      'sec-11-1': {
        extraParagraphs: [
          'La Primera Ley no prohíbe que una piedra en el suelo se enfríe espontáneamente y salte hacia arriba convirtiendo su energía interna en cinética, ni que el calor fluya de un cubo de hielo hacia un café caliente. La Segunda Ley de la termodinámica identifica la dirección permitida de los procesos naturales mediante dos enunciados macroscópicos equivalentes: el de Kelvin-Planck prohíbe construir una máquina cíclica cuyo único efecto sea convertir íntegramente en trabajo el calor extraído de un solo reservorio térmico, y el de Clausius prohíbe un dispositivo cíclico cuyo único efecto sea transferir calor desde un cuerpo más frío hacia otro más caliente.',
          'La equivalencia lógica entre ambos enunciados se prueba por reducción al absurdo. Si existiera un refrigerador perfecto que violara el enunciado de Clausius bombeando $Q_C$ desde $T_C$ hacia $T_H$ sin trabajo externo, bastaría acoplarlo a una máquina térmica ordinaria que tomara $Q_H$ del foco caliente, devolviera $Q_C$ al foco frío y entregara trabajo neto $W = Q_H - Q_C$. El sistema combinado no produciría cambio neto en el foco frío y convertiría calor $Q_H - Q_C$ del foco caliente íntegramente en trabajo, violando el enunciado de Kelvin-Planck.',
          'Esta limitación no afecta solo a los motores térmicos, sino también a los refrigeradores y bombas de calor. Para un refrigerador, el desempeño se mide por el coeficiente de operación $\\text{COP}_{\\text{ref}} = |Q_C|/|W|$, acotado superiormente por el límite reversible $T_C / (T_H - T_C)$. Para una bomba de calor usada en calefacción doméstica, $\\text{COP}_{\\text{bomba}} = |Q_H|/|W| \\le T_H / (T_H - T_C) = \\text{COP}_{\\text{ref}} + 1$, valor siempre mayor que $1$: una bomba de calor eléctrica puede entregar tres o cuatro julios de calefacción por cada julio eléctrico consumido extrayendo el resto del aire exterior.',
        ],
        extraEquations: [
          {
            label: 'Coeficientes de desempeño límite de refrigeradores y bombas de calor',
            latex: '\\text{COP}_{\\text{ref}} = \\frac{|Q_C|}{|W|} \\le \\frac{T_C}{T_H - T_C}, \\qquad \\text{COP}_{\\text{bomba}} = \\frac{|Q_H|}{|W|} \\le \\frac{T_H}{T_H - T_C}',
            note: 'El denominador $(T_H - T_C)$ muestra que cuanto menor es el salto térmico, mayor es la eficiencia de la bomba.',
          },
        ],
      },
      'sec-11-2': {
        extraParagraphs: [
          'El teorema de Carnot establece dos resultados de validez universal: ninguna máquina que opere entre dos focos a temperaturas $T_H$ y $T_C$ puede superar el rendimiento de una máquina reversible entre los mismos focos, y todas las máquinas reversibles entre esos dos focos tienen exactamente el mismo rendimiento $\\eta_C = 1 - T_C/T_H$, con independencia de la sustancia de trabajo empleada (gas ideal, vapor de agua, banda elástica o sal paramagnética).',
          'En el plano temperatura-entropía ($T\\text{-}S$), el ciclo de Carnot adquiere su geometría más transparente: un rectángulo delimitado por dos isotermas horizontales ($T = T_H$ y $T = T_C$) y dos adiabáticas reversibles verticales ($S = S_1$ y $S = S_2$). Como el calor reversible es $Q = \\int T\\,dS$, el área bajo la rama superior mide el calor absorbido $Q_H = T_H\\Delta S$, el área bajo la rama inferior mide el calor cedido $|Q_C| = T_C\\Delta S$, y el área encerrada por el rectángulo mide directamente el trabajo neto $W = (T_H - T_C)\\Delta S$.',
          'En ingeniería térmica, las máquinas reales de combustión interna y las turbinas de vapor no pueden ejecutar el ciclo de Carnot por limitaciones mecánicas y de velocidad de transferencia de calor. El ciclo ideal de Otto (motores de gasolina) combina dos adiabáticas y dos isocoras con rendimiento $\\eta_{\\text{Otto}} = 1 - r^{1 - \\gamma}$, donde $r = V_{\\max}/V_{\\min}$ es la razón de compresión. Incluso con $r = 10$ y $\\gamma = 1.4$, el límite ideal de Otto es $60.2\\%$, siempre estrictamente inferior al rendimiento de Carnot entre las temperaturas extremas del cilindro porque el calor entra y sale a temperatura variable.',
        ],
        extraEquations: [
          {
            label: 'Representación $T\\text{-}S$ del ciclo de Carnot y rendimiento del ciclo ideal de Otto',
            latex: 'W_{\\text{Carnot}} = (T_H - T_C)\\,\\Delta S, \\qquad \\eta_{\\text{Otto}} = 1 - \\frac{1}{r^{\\gamma - 1}} \\quad \\left(r = \\frac{V_1}{V_2}\\right)',
            note: 'En motores de gasolina reales, $r$ queda limitada cerca de $10\\text{–}12$ para evitar la autoignición prematura de la mezcla.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 11.2',
            diagram: 'diag-ch11-carnot-ts',
            alt: 'Diagrama temperatura-entropía de un ciclo reversible de Carnot mostrado como rectángulo entre dos isotermas y dos isentrópicas',
            caption:
              'Ciclo de Carnot en el plano $T\\text{-}S$: las isotermas son segmentos horizontales y las adiabáticas reversibles son segmentos verticales isentrópicos. El área sombreada del rectángulo equivale exactamente al trabajo neto $W = (T_H - T_C)\\Delta S$.',
          },
        ],
      },
      'sec-11-3': {
        extraParagraphs: [
          'Rudolf Clausius demostró en 1865 que para cualquier ciclo termodinámico se cumple la desigualdad $\\oint \\delta Q / T_{\\text{f}} \\le 0$, donde la igualdad vale únicamente para ciclos reversibles. La anulación de la integral cerrada reversible prueba que la cantidad $dS = \\delta Q_{\\text{rev}} / T$ es una diferencial exacta y define la función de estado entropía $S$. Para calcular $\\Delta S$ entre dos estados de equilibrio de un proceso irreversible (como una expansión libre o la mezcla de dos líquidos a distinta temperatura), basta sustituir el camino real por cualquier trayectoria reversible que conecte los mismos estados inicial y final.',
          'Aplicando la identidad termodinámica fundamental $T\\,dS = dU + P\\,dV$ a un gas ideal con $C_V$ constante, se obtiene la fórmula cerrada para el cambio de entropía entre $(T_1, V_1)$ y $(T_2, V_2)$: $\\Delta S = nC_V\\ln(T_2/T_1) + nR\\ln(V_2/V_1)$. En una expansión libre adiabática al doble de volumen ($T_2 = T_1$, $V_2 = 2V_1$), el entorno no recibe calor ($\\Delta S_{\\text{ent}} = 0$), pero la entropía del gas aumenta en $\\Delta S_{\\text{gas}} = nR\\ln 2 > 0$, certificando cuantitativamente la irreversibilidad del proceso.',
          'La producción de entropía del universo $\\Delta S_{\\text{univ}} = \\Delta S_{\\text{sist}} + \\Delta S_{\\text{ent}} \\ge 0$ se relaciona directamente con la energía degradada o trabajo perdido mediante el teorema de Gouy-Stodola: $W_{\\text{perdido}} = T_0\\,\\Delta S_{\\text{univ}}$, donde $T_0$ es la temperatura del entorno ambiente. Cada rozamiento mecánico, caída de presión en una válvula o salto térmico finito en un intercambiador genera entropía y destruye capacidad utilizable para realizar trabajo mecánico (Cengel y Boles, 2015).',
        ],
        extraEquations: [
          {
            label: 'Cambio de entropía de un gas ideal y teorema de Gouy-Stodola',
            latex: '\\Delta S = n C_V\\ln\\!\\left(\\frac{T_2}{T_1}\\right) + n R\\ln\\!\\left(\\frac{V_2}{V_1}\\right), \\qquad W_{\\text{perdido}} = T_0\\,\\Delta S_{\\text{univ}}',
            note: 'En términos de presión y temperatura, la fórmula equivalente es $\\Delta S = n C_P\\ln(T_2/T_1) - n R\\ln(P_2/P_1)$.',
          },
        ],
        extraExamples: [
          {
            id: 'ex-11-2',
            number: 'Ejemplo 11.2',
            title: 'Producción de entropía al mezclar agua caliente y fría',
            statement:
              'Se mezclan en un calorímetro aislado $1.00\\ \\text{kg}$ de agua a $T_1 = 280\\ \\text{K}$ con $1.00\\ \\text{kg}$ de agua a $T_2 = 360\\ \\text{K}$ ($c = 4186\\ \\text{J/(kg}\\cdot\\text{K)}$). Calcula la temperatura final de equilibrio y el cambio total de entropía del universo.',
            steps: [
              {
                title: 'Determinar la temperatura final por conservación de energía',
                explanation: 'Con masas y calores específicos iguales en un recipiente adiabático, la temperatura final es la media aritmética.',
                latex: 'T_f = \\frac{T_1 + T_2}{2} = \\frac{280 + 360}{2} = 320\\ \\text{K}',
              },
              {
                title: 'Evaluar $\\Delta S = mc\\ln(T_f/T_i)$ para cada porción y sumar',
                explanation: 'El entorno no intercambia calor, de modo que $\\Delta S_{\\text{univ}} = \\Delta S_1 + \\Delta S_2$.',
                latex: '\\Delta S_{\\text{univ}} = (1.00)(4186)\\left[\\ln\\!\\left(\\frac{320}{280}\\right) + \\ln\\!\\left(\\frac{320}{360}\\right)\\right] = 4186\\ln\\!\\left(\\frac{320^2}{280\\times 360}\\right) = +65.6\\ \\text{J/K}',
              },
            ],
            finalAnswerLatex: 'T_f = 320\\ \\text{K}, \\quad \\Delta S_{\\text{univ}} = +65.6\\ \\text{J/K} > 0',
          },
        ],
      },
      'sec-11-4': {
        extraParagraphs: [
          'La fórmula de Boltzmann $S = k_B\\ln\\Omega$ establece el puente entre la mecánica microscópica reversible y la termodinámica irreversible. Un macroestado especificado por presión, volumen y temperatura corresponde a un número astronómico $\\Omega$ de microestados cuánticos o celdas del espacio de fases compatibles con esos valores. Al retirar la pared divisoria de un gas confinado en la mitad izquierda de una caja de volumen $V$, el número de configuraciones espaciales disponibles para $N$ moléculas crece por un factor $2^N$, dando inmediatamente $\\Delta S = k_B\\ln(2^N) = N k_B\\ln 2 = n R\\ln 2$, idéntico al resultado termodinámico de Clausius.',
          'Desde esta perspectiva estadística, la Segunda Ley no es una prohibición mecánica absoluta sino una certeza probabilística abrumadora para sistemas macroscópicos. La probabilidad de que $1\\ \\text{mol}$ de gas ($N_A \\approx 6\\times 10^{23}$) regrese espontáneamente a la mitad del recipiente es $2^{-N_A} \\approx 10^{-1.8\\times 10^{23}}$, un número tan diminuto que no ocurriría en miles de millones de veces la edad del universo. En cambio, en sistemas nanoscópicos con decenas de moléculas sí se observan fluctuaciones transitorias con $\\Delta S < 0$, cuantificadas por el teorema de fluctuación moderna de Evans-Searles y Crooks.',
          'Cuando un sistema permanece en contacto térmico con un reservorio a temperatura constante $T$ (como una célula biológica o una reacción química a volumen constante), el criterio de equilibrio espontáneo se reformula en términos de la energía libre de Helmholtz $F = U - TS$, o de la energía libre de Gibbs $G = H - TS$ cuando tanto $T$ como $P$ son constantes. Maximizar la entropía total del universo equivale matemáticamente a minimizar $F$ (a $T, V$ fijos) o $G$ (a $T, P$ fijos): un proceso es espontáneo a temperatura y presión constantes si y solo si $\\Delta G < 0$.',
        ],
        extraEquations: [
          {
            label: 'Energías libres de Helmholtz y de Gibbs',
            latex: 'F = U - TS \\quad (dF \\le 0\\ \\text{a } T,V\\ \\text{ctes}), \\qquad G = H - TS \\quad (dG \\le 0\\ \\text{a } T,P\\ \\text{ctes})',
            note: 'El descenso $-\\Delta G$ fija el trabajo útil máximo no expansivo (por ejemplo eléctrico en una pila o químico en ATP) a $T$ y $P$ constantes.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 11.3',
            src: '/src/assets/images/ch1_si_metrology_1797512403109.jpg',
            alt: 'Instrumentación metrológica de alta precisión en laboratorio oscuro simbolizando la vinculación del kelvin con la constante de Boltzmann',
            caption:
              'Escala termodinámica absoluta: desde la definición SI de 2019, el valor exacto de $k_B = 1.380\\,649\\times 10^{-23}\\ \\text{J/K}$ une la energía térmica media por grado de libertad con la definición estadística de entropía $S = k_B\\ln\\Omega$.',
          },
        ],
      },
    },
    extraSections: [
      {
        id: 'sec-11-5',
        number: '11.5',
        title: 'Tercera Ley de la termodinámica e inalcanzabilidad del cero absoluto',
        paragraphs: [
          'A comienzos del siglo XX, Walther Nernst estudió reacciones químicas a temperaturas criogénicas y observó que el cambio de entropía $\\Delta S$ entre fases en equilibrio tiende a cero conforme $T \\to 0\\ \\text{K}$. Max Planck fortaleció el postulado formulando la Tercera Ley: la entropía de un cristal puro perfecto tiende exactamente a cero en el cero absoluto ($\\lim_{T \\to 0} S = 0$), pues en el estado fundamental cuántico no degenerado existe un único microestado disponible ($\\Omega = 1$, $\\ln 1 = 0$).',
          'Una consecuencia directa de la Tercera Ley es el principio de inalcanzabilidad del cero absoluto en un número finito de pasos termodinámicos. En la desmagnetización adiabática de sales paramagnéticas (técnica capaz de alcanzar milikelvins), las curvas de entropía para campo magnético $B = 0$ y $B > 0$ convergen al mismo punto $S = 0$ cuando $T \\to 0$. Por ello cada etapa isotérmica-isentrópica reduce la temperatura en una fracción decreciente sin poder cruzar jamás el límite $T = 0\\ \\text{K}$.',
          'Asimismo, la Tercera Ley obliga a que las capacidades caloríficas $C_V$ y $C_P$ y el coeficiente de expansión térmica $\\alpha$ se anulen en $T \\to 0$; de lo contrario la integral $S(T) = \\int_0^T (C/T\')\\,dT\'$ divergería logarítmicamente, contradiciendo el carácter finito de la entropía.',
        ],
        equations: [
          {
            label: 'Postulado de Planck-Nernst y comportamiento límite de $C_V$',
            latex: '\\lim_{T \\to 0^+} S(T, X) = 0, \\qquad \\lim_{T \\to 0^+} C_V(T) = 0, \\qquad \\lim_{T \\to 0^+} \\alpha(T) = 0',
            note: 'En sólidos aislantes a muy baja temperatura, el modelo cuántico de Debye predice $C_V \\propto T^3$.',
          },
        ],
        conceptCheck: {
          id: 'chk-11-2',
          question:
            'Una máquina térmica reversible opera entre $T_H = 600\\ \\text{K}$ y $T_C = 300\\ \\text{K}$. Si queremos elevar su rendimiento de $50\\%$ a $60\\%$, ¿qué modificación requiere menor cambio absoluto de temperatura?',
          options: [
            'Subir $T_H$ manteniendo $T_C = 300\\ \\text{K}$',
            'Bajar $T_C$ manteniendo $T_H = 600\\ \\text{K}$',
            'Ambas requieren el mismo cambio absoluto de temperatura',
            'Es imposible alcanzar $60\\%$ con una máquina de Carnot',
          ],
          correctIndex: 1,
          explanations: [
            'Subir $T_H$ hasta alcanzar $\\eta = 0.60$ exige $T_H = 300/0.40 = 750\\ \\text{K}$, un incremento de $+150\\ \\text{K}$.',
            'Correcto: bajar $T_C$ requiere $T_C = 0.40 \\times 600 = 240\\ \\text{K}$, una reducción de solo $60\\ \\text{K}$ frente a $+150\\ \\text{K}$ si se sube $T_H$.',
            'La derivada $|\\partial\\eta/\\partial T_C| = 1/T_H$ es siempre mayor que $\\partial\\eta/\\partial T_H = T_C/T_H^2$ porque $T_C < T_H$.',
            'El rendimiento de Carnot puede acercarse arbitrariamente a $100\\%$ al reducir $T_C/T_H$.',
          ],
        },
      },
    ],
    extraCommonErrors: [
      {
        wrong: 'Creer que la entropía de un sistema nunca puede disminuir.',
        why: 'La Segunda Ley exige $\\Delta S_{\\text{univ}} \\ge 0$, no $\\Delta S_{\\text{sist}} \\ge 0$. Al congelar agua en un congelador, la entropía del agua baja mientras la del aire exterior sube en mayor medida.',
        fix: 'Calcula siempre la suma $\\Delta S_{\\text{sist}} + \\Delta S_{\\text{ent}}$ antes de juzgar si un proceso viola la Segunda Ley.',
      },
      {
        wrong: 'Usar la fórmula $\\Delta S = Q / T$ cuando la temperatura del cuerpo varía durante el calentamiento.',
        why: 'El cociente $Q/T$ solo vale para un reservorio isotérmico o un cambio de fase a $T$ constante.',
        fix: 'Integra $\\Delta S = \\int_{T_1}^{T_2} (mc/T)\\,dT = mc\\ln(T_2/T_1)$ siempre que la temperatura cambie durante la transferencia.',
      },
    ],
    extraReferences: [
      {
        id: 'ref-cengel-ch11',
        citation: 'Çengel, Y. A. & Boles, M. A. (2015). Thermodynamics: An Engineering Approach, 8th ed., Cap. 6 y 7. McGraw-Hill.',
      },
    ],
  },
};
