import type { ChapterPatch } from './expandChapter';

export const PART1_EXPANSIONS: Record<string, ChapterPatch> = {
  /* ==========================================================================
   * CAPÍTULO 02 — EXPANSIÓN (≥ 2× contenido + figuras adicionales)
   * ========================================================================== */
  'kinematics-2d': {
    readingMinutes: 36,
    sectionPatches: {
      'sec-2-1': {
        extraParagraphs: [
          'La distinción entre distancia recorrida $s(t)$ y desplazamiento $\\Delta\\vec{r} = \\vec{r}(t_2) - \\vec{r}(t_1)$ se vuelve explícita cuando la trayectoria se curva o retrocede. La longitud de arco acumulada entre $t_1$ y $t_2$ se calcula integrando la norma euclidiana de la velocidad instantánea: $s = \\int_{t_1}^{t_2} \\sqrt{\\dot{x}^2 + \\dot{y}^2 + \\dot{z}^2}\\,dt$. Como la norma de una suma vectorial nunca supera la suma de las normas (desigualdad triangular), se cumple siempre $|\\Delta\\vec{r}| \\le s$, con igualdad únicamente cuando la partícula se mueve en línea recta sin invertir el sentido.',
          'Al derivar el vector velocidad $\\vec{v} = v\\,\\hat{u}_T$ respecto al tiempo mediante la regla del producto, la aceleración se separa de manera intrínseca en dos componentes ortogonales: $\\vec{a} = (dv/dt)\\,\\hat{u}_T + (v^2/\\rho)\\,\\hat{u}_N$, donde $\\hat{u}_T$ es el versor tangente a la curva, $\\hat{u}_N$ es el versor normal principal dirigido hacia el centro del círculo osculador y $\\rho$ es el radio de curvatura local. Esta descomposición de Frenet-Serret muestra que una aceleración nula en módulo exige simultáneamente rapidez constante ($a_t = 0$) y curvatura nula ($1/\\rho = 0$, trayectoria recta).',
          'En problemas donde la aceleración depende de la posición $a(x)$ o de la velocidad $a(v)$ en lugar del tiempo explícito, conviene reescribir $dv/dt$ mediante la regla de la cadena como $v\\,dv/dx$. Separando variables e integrando se obtiene $\\frac{1}{2}(v^2 - v_0^2) = \\int_{x_0}^{x} a(x\')\\,dx\'$, generalización exacta de la ecuación de Torricelli para aceleraciones variables. De forma análoga, si se conoce $a(v)$, el tiempo transcurrido se obtiene integrando $dt = dv / a(v)$ y el desplazamiento mediante $dx = v\\,dv / a(v)$ (Kleppner y Kolenkow, 2014).',
          'Cuando el cambio de aceleración en el tiempo importa en ingeniería de transporte, robótica o diseño de levas, se analiza la tercera derivada de la posición, llamada tirón o sobreaceleración ($\\vec{j} = d\\vec{a}/dt$, en $\\text{m/s}^3$). Limitar $|\\vec{j}|$ en ascensores y trenes de alta velocidad evita sacudidas bruscas porque permite a los pasajeros ajustar la postura muscular de forma gradual ante cambios de aceleración.',
        ],
        extraEquations: [
          {
            label: 'Longitud de arco y relación sin tiempo para $a(x)$',
            latex: 's = \\int_{t_1}^{t_2} |\\vec{v}(t)|\\,dt,\\qquad \\frac{1}{2}\\left(v^2 - v_0^2\\right) = \\int_{x_0}^{x} a(x\')\\,dx\'',
            note: 'La segunda identidad reduce a $v^2 = v_0^2 + 2 a (x - x_0)$ en el caso particular de aceleración constante.',
          },
          {
            label: 'Descomposición intrínseca de Frenet-Serret',
            latex: '\\vec{a}(t) = \\frac{dv}{dt}\\,\\hat{u}_T + \\frac{v^2}{\\rho}\\,\\hat{u}_N,\\qquad \\frac{1}{\\rho} = \\frac{|\\vec{v}\\times\\vec{a}|}{|\\vec{v}|^3}',
            note: 'El radio de curvatura $\\rho$ coincide con el radio del círculo que mejor aproxima la trayectoria en ese punto.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 2.4',
            diagram: 'diag-ch2-curvilinear',
            alt: 'Descomposición intrínseca de la aceleración en componentes tangencial y normal sobre una trayectoria curva',
            caption:
              'Base móvil de Frenet-Serret: la componente tangencial $a_t = dv/dt$ cambia la rapidez, mientras la componente normal $a_n = v^2/\\rho$ apunta hacia el centro osculador y curva la dirección del vector velocidad.',
          },
        ],
        extraExamples: [
          {
            id: 'ex-2-1b',
            number: 'Ejemplo 2.1B',
            title: 'Integración de una aceleración dependiente de la velocidad',
            statement:
              'Una lancha apaga su motor a $t = 0$ con rapidez $v_0 = 8.0\\ \\text{m/s}$ y frena en el agua con aceleración $a(v) = -c v^2$, donde $c = 0.050\\ \\text{m}^{-1}$. Calcula la rapidez $v(t)$ y la distancia recorrida hasta reducir su rapidez a la mitad ($4.0\\ \\text{m/s}$).',
            steps: [
              {
                title: 'Separar variables para obtener $v(t)$',
                explanation: 'Integrando $dv / v^2 = -c\\,dt$ desde $v_0$ hasta $v$ entre $0$ y $t$.',
                latex: '-\\frac{1}{v} + \\frac{1}{v_0} = -c t \\implies v(t) = \\frac{v_0}{1 + c v_0 t}',
              },
              {
                title: 'Usar $a = v\\,dv/dx$ para hallar la distancia',
                explanation: 'Se simplifica un factor $v$ y se integra $dv/v = -c\\,dx$.',
                latex: '\\int_{v_0}^{v_0/2} \\frac{dv}{v} = -c x \\implies x = \\frac{\\ln 2}{c} = \\frac{0.6931}{0.050} \\approx 13.9\\ \\text{m}',
              },
            ],
            finalAnswerLatex: 'v(t) = \\frac{8.0}{1 + 0.40\\,t}\\ \\text{m/s},\\quad x = 13.9\\ \\text{m}',
          },
        ],
      },
      'sec-2-2': {
        extraParagraphs: [
          'En mediciones de alta precisión sobre la superficie terrestre, la aceleración de caída libre $g$ no es estrictamente idéntica en todas las latitudes ni altitudes. La rotación terrestre alrededor de su eje introduce una pequeña aceleración centrífuga hacia afuera máxima en el ecuador ($\\omega_\\oplus^2 R_\\oplus \\approx 0.034\\ \\text{m/s}^2$), y el achatamiento polar coloca a los polos unos $21\\ \\text{km}$ más cerca del centro de masa terrestre. Combinados, ambos efectos hacen que $g$ varíe desde $9.780\\ \\text{m/s}^2$ en el ecuador hasta $9.832\\ \\text{m/s}^2$ en los polos (un cambio de $0.53\\%$). Asimismo, al elevarse una altura $h$ sobre la superficie, la ley de gravitación universal reduce el campo como $g(h) = g_0 (1 + h/R_\\oplus)^{-2} \\approx g_0(1 - 2h/R_\\oplus)$: a $10\\ \\text{km}$ de altitud (vuelo comercial), $g$ disminuye apenas $0.31\\%$, mientras que a $400\\ \\text{km}$ (Estación Espacial Internacional) todavía conserva el $88.5\\%$ de su valor superficial.',
          'En caídas desde varios cientos de metros aparece además una desviación muy pequeña hacia el este debido a la rotación terrestre (efecto Coriolis), porque un objeto liberado a altura $h$ parte con mayor rapidez tangencial hacia el este que el suelo situado debajo. Para $h = 100\\ \\text{m}$ en el ecuador, ese corrimiento oriental es de apenas $2.2\\ \\text{cm}$, demostrando por qué la hipótesis de verticalidad es excelente en experimentos de laboratorio de pocos metros.',
          'Al analizar dos cuerpos lanzados en instantes distintos o desde alturas diferentes en caída libre simultánea, su aceleración relativa es idéntica a cero ($\\vec{a}_{12} = \\vec{g} - \\vec{g} = \\vec{0}$). Por esta razón, la posición relativa $\\vec{r}_1(t) - \\vec{r}_2(t)$ evoluciona con velocidad constante, simplificando problemas clásicos de encuentro o interceptación en el aire. En seguridad vial, el movimiento rectilíneo por tramos combina un intervalo de reacción $t_r$ a velocidad constante $v_0$ con un intervalo de frenado uniformemente desacelerado a ritmo $-a_f$, produciendo una distancia total de detención $d_{\\text{det}} = v_0 t_r + v_0^2/(2a_f)$. El término cuadrático explica por qué duplicar la rapidez de un automóvil casi cuadruplica la distancia necesaria para detenerse ante un obstáculo.',
        ],
        extraEquations: [
          {
            label: 'Variación altitudinal de $g(h)$ y distancia total de detención vehicular',
            latex: 'g(h) = \\frac{g_0}{(1 + h/R_\\oplus)^2} \\approx g_0\\left(1 - \\frac{2h}{R_\\oplus}\\right), \\qquad d_{\\text{det}} = v_0 t_r + \\frac{v_0^2}{2 a_f}',
            note: 'El radio medio terrestre es $R_\\oplus \\approx 6.371\\times 10^6\\ \\text{m}$.',
          },
        ],
      },
      'sec-2-3': {
        extraParagraphs: [
          'Eliminando el parámetro $t$ entre $x(t)$ e $y(t)$ se obtiene la ecuación cartesiana de la parábola de disparo, que puede reescribirse en función de $u = \\tan\\theta$ usando la identidad $1/\\cos^2\\theta = 1 + \\tan^2\\theta$. Esta forma cuadrática en $\\tan\\theta$ revela de inmediato que todo blanco accesible dentro de la región de alcance puede alcanzarse mediante dos ángulos de tiro distintos (trayectoria tensa y trayectoria elevada), salvo en la frontera exacta donde el discriminante se anula.',
          'El lugar geométrico de los puntos límite donde el discriminante cuadrático vale cero define la llamada parábola de seguridad: $y_{\\text{env}}(x) = v_0^2/(2g) - g x^2 / (2 v_0^2)$. Ningún proyectil lanzado desde el origen con rapidez $v_0$ en vacío puede cruzar por encima de esa envolvente parabólica, cualquiera que sea el ángulo de elevación elegido.',
          'Cuando el proyectil se dispara desde un terreno con pendiente constante $\\alpha$ (o desde una plataforma de altura $h > 0$), el ángulo que maximiza el alcance sobre el plano ya no es $45^\\circ$: sobre una cuesta ascendente de ángulo $\\alpha$, el óptimo geométrico se desplaza a $\\theta_{\\text{opt}} = 45^\\circ + \\alpha/2$ medido desde la horizontal; en un disparo desde un acantilado de altura $h$ hacia el llano inferior, el ángulo óptimo disminuye por debajo de $45^\\circ$ según $\\tan\\theta_{\\text{opt}} = v_0 / \\sqrt{v_0^2 + 2 g h}$ (Halliday, Resnick y Krane, 2002). La forma más directa de deducir el alcance sobre una pendiente $\\alpha$ consiste en rotar los ejes coordenados un ángulo $\\alpha$ para alinear $x\'$ con la cuesta y $y\'$ perpendicular a ella: la gravedad adquiere entonces componentes constantes $a_{x\'} = -g\\sin\\alpha$ y $a_{y\'} = -g\\cos\\alpha$, de modo que el tiempo de vuelo resulta inmediatamente $T = 2v_0\\sin(\\theta - \\alpha)/(g\\cos\\alpha)$.',
          'Una consecuencia cinemática de la independencia de ejes aparece en el problema clásico de la diana en caída libre: si un proyectil apunta en línea recta hacia un blanco suspendido y el blanco se suelta desde el reposo en el instante exacto del disparo, ambos caen exactamente la misma distancia vertical $\\frac{1}{2}gt^2$ respecto a la línea recta de mira y colisionan en el aire independientemente de la rapidez inicial $v_0$ (siempre que el impacto ocurra antes de llegar al suelo). Si en cambio actúa un viento horizontal constante que produce una aceleración $a_w$ en el eje $x$, la trayectoria sigue siendo una sección cónica (una parábola inclinada), pero la simetría entre ascenso y descenso desaparece y el alcance se modifica en $\\frac{1}{2}a_w T^2$.',
        ],
        extraEquations: [
          {
            label: 'Parábola de seguridad (envolvente de alcance en vacío)',
            latex: 'y_{\\text{env}}(x) = \\frac{v_0^2}{2 g} - \\frac{g}{2 v_0^2}\\,x^2',
            note: 'Cada trayectoria individual es tangente en un único punto a esta curva envolvente.',
          },
          {
            label: 'Ángulo óptimo desde altura $h > 0$',
            latex: '\\theta_{\\text{opt}} = \\arctan\\!\\left(\\frac{v_0}{\\sqrt{v_0^2 + 2 g h}}\\right) < 45^\\circ',
            note: 'Cuando $h = 0$ se recupera exactamente $\\arctan(1) = 45^\\circ$.',
          },
        ],
        extraExamples: [
          {
            id: 'ex-2-3b',
            number: 'Ejemplo 2.3B',
            title: 'Disparo desde un acantilado con ángulo óptimo',
            statement:
              'Un proyectil se lanza desde un acantilado de altura $h = 45.0\\ \\text{m}$ con rapidez $v_0 = 20.0\\ \\text{m/s}$ ($g = 9.81\\ \\text{m/s}^2$, sin aire). Determina el ángulo óptimo $\\theta_{\\text{opt}}$ que maximiza el alcance horizontal y calcula ese alcance máximo.',
            steps: [
              {
                title: 'Evaluar el ángulo óptimo desde altura $h$',
                explanation: 'Con $v_0^2 = 400\\ \\text{m}^2/\\text{s}^2$ y $2 g h = 882.9\\ \\text{m}^2/\\text{s}^2$, el ángulo óptimo baja considerablemente de $45^\\circ$.',
                latex: '\\theta_{\\text{opt}} = \\arctan\\!\\left(\\frac{20.0}{\\sqrt{400 + 882.9}}\\right) = \\arctan(0.5584) \\approx 29.2^\\circ',
              },
              {
                title: 'Calcular el alcance máximo correspondiente',
                explanation: 'El alcance máximo desde altura $h$ admite la forma compacta $R_{\\max} = (v_0/g)\\sqrt{v_0^2 + 2 g h}$.',
                latex: 'R_{\\max} = \\frac{20.0}{9.81}\\sqrt{1282.9} \\approx 73.0\\ \\text{m}',
              },
            ],
            finalAnswerLatex: '\\theta_{\\text{opt}} \\approx 29.2^\\circ,\\quad R_{\\max} \\approx 73.0\\ \\text{m}',
          },
        ],
      },
      'sec-2-4': {
        extraParagraphs: [
          'En coordenadas polares planas $(r, \\theta)$ con versores ortonormales móviles $\\hat{e}_r$ y $\\hat{e}_\\theta$, las derivadas temporales cumplen $\\dot{\\hat{e}}_r = \\dot{\\theta}\\,\\hat{e}_\\theta$ y $\\dot{\\hat{e}}_\\theta = -\\dot{\\theta}\\,\\hat{e}_r$. Diferenciando $\\vec{r} = r\\,\\hat{e}_r$ dos veces respecto al tiempo emerge la expresión polar completa de la aceleración: $\\vec{a} = (\\ddot{r} - r\\dot{\\theta}^2)\\hat{e}_r + (r\\ddot{\\theta} + 2\\dot{r}\\dot{\\theta})\\hat{e}_\\theta$. Cuando el radio es fijo ($\\dot{r} = \\ddot{r} = 0$), esta fórmula general se reduce exactamente al movimiento circular ($a_r = -r\\omega^2$ y $a_\\theta = r\\alpha$).',
          'En trayectorias planas especificadas como función explícita $y = f(x)$ (como la parábola balística o el perfil de una pista), el radio de curvatura local puede calcularse directamente sin parametrizar por tiempo mediante $\\rho = [1 + (y\')^2]^{3/2} / |y\'\'|$. En el vértice superior de un tiro parabólico se cumple $y\' = 0$ y $|y\'\'| = g / v_{0x}^2$, de modo que el radio de curvatura mínimo en la cúspide vale $\\rho_{\\min} = v_{0x}^2 / g$, resultado que coincide inmediatamente con $a_n = g = v_{0x}^2 / \\rho_{\\min}$.',
          'Las transformaciones de velocidad relativa de Galileo conectan las mediciones entre dos observadores inerciales $S$ y $S\'$ que se trasladan entre sí con velocidad $\\vec{V}_{S\'/S}$: $\\vec{v}_{P/S} = \\vec{v}_{P/S\'} + \\vec{V}_{S\'/S}$. Al derivar esta igualdad respecto al tiempo cuando $\\vec{V}_{S\'/S}$ es constante, se verifica que todos los observadores inerciales miden exactamente la misma aceleración $\\vec{a}_{P/S} = \\vec{a}_{P/S\'}$, propiedad que prepara el terreno para las leyes de Newton del Capítulo 3.',
        ],
        extraEquations: [
          {
            label: 'Aceleración en coordenadas polares y radio de curvatura de $y(x)$',
            latex: '\\vec{a} = (\\ddot{r} - r\\dot{\\theta}^2)\\hat{e}_r + (r\\ddot{\\theta} + 2\\dot{r}\\dot{\\theta})\\hat{e}_\\theta,\\qquad \\rho = \\frac{\\left[1 + (dy/dx)^2\\right]^{3/2}}{|d^2 y / dx^2|}',
            note: 'El término $2\\dot{r}\\dot{\\theta}$ es la aceleración cinemática de Coriolis cuando cambia simultáneamente el radio y el ángulo.',
          },
        ],
      },
      'sec-2-5': {
        extraParagraphs: [
          'La elección entre arrastre lineal ($F_d = b v$, ley de Stokes $b = 6\\pi\\eta R$ para esferas pequeñas en flujo laminar) y arrastre cuadrático ($F_d = \\frac{1}{2}\\rho C_d A v^2$ en flujo turbulento) viene determinada por el número de Reynolds adimensional $\\text{Re} = \\rho v D / \\eta$, que compara las fuerzas inerciales del fluido con las fuerzas viscosas. Para gotas de niebla o bacterias ($\\text{Re} \\ll 1$) domina el régimen de Stokes; para pelotas deportivas, paracaidistas y vehículos ($\\text{Re} > 10^3$) domina el arrastre cuadrático.',
          'Alrededor de $\\text{Re} \\approx 2\\times 10^5$ ocurre un fenómeno fluidodinámico notable conocido como crisis de arrastre: la capa límite sobre una esfera lisa pasa de laminar a turbulenta, permanece adherida más lejos hacia la parte trasera y estrecha la estela de baja presión, reduciendo bruscamente $C_d$ desde $0.47$ hasta casi $0.10$. Los hoyuelos de una pelota de golf provocan deliberadamente esta transición a rapideces menores, duplicando su alcance respecto a una esfera lisa.',
          'Para simular trayectorias balísticas 2D con arrastre cuadrático donde las ecuaciones en $x$ e $y$ quedan acopladas a través del módulo $|\\vec{v}| = \\sqrt{v_x^2 + v_y^2}$, no existe solución elemental en funciones cerradas. Métodos numéricos paso a paso como Runge-Kutta de cuarto orden (RK4) evalúan cuatro pendientes intermedias por intervalo $\\Delta t$ logrando un error global proporcional a $(\\Delta t)^4$, exactamente el esquema implementado en el simulador de proyectiles de ArtPhysics. Además del arrastre opuesto a $\\vec{v}$, un proyectil esférico que gira con velocidad angular $\\vec{\\omega}$ experimenta una fuerza lateral de sustentación llamada efecto Magnus, proporcional a $\\vec{\\omega}\\times\\vec{v}$, responsable de la curva en tiros libres de fútbol y del efecto retroceso (*backspin*) que sostiene en vuelo a una pelota de golf.',
          'Al expandir en serie de Taylor la solución exponencial exacta del arrastre lineal $y(t) = v_t t - v_t \\tau(1 - e^{-t/\\tau})$ para tiempos breves ($t \\ll \\tau = m/b$), el término lineal se cancela, el cuadrático recupera exactamente la caída libre $\\frac{1}{2}gt^2$ y el primer término correctivo resulta $-\\frac{1}{6}(g/\\tau)t^3$. Esta expansión cúbica explica por qué los residuales respecto a un ajuste parabólico en el Laboratorio revelan inmediatamente si el aire afectó la caída de un objeto liviano.',
          'Desde el punto de vista del escalamiento geométrico, la velocidad terminal cuadrática $v_t = \\sqrt{2 m g / (\\rho C_d A)}$ crece proporcionalmente a la raíz cuadrada del tamaño lineal $L$ para objetos geométricamente semejantes de igual densidad, ya que la masa escala con el volumen ($L^3$) mientras el área frontal escala con la superficie ($L^2$). Por esta ley de escala ($v_t \\propto \\sqrt{L}$), una hormiga o un ratón que caen desde un edificio alcanzan velocidades terminales muy bajas y sobreviven ilesos al impacto, mientras que una gota de lluvia grande ($D \\approx 5\\ \\text{mm}$) cae a casi $9\\ \\text{m/s}$ y se fragmenta aerodinámicamente si supera los $6\\ \\text{mm}$ de diámetro.',
          'Cuando un paracaidista abre su paracaídas, el área efectiva $A$ aumenta bruscamente por un factor cercano a cien y la fuerza de arrastre instantánea supera temporalmente al peso ($F_d > mg$). En ese instante la aceleración apunta hacia arriba (desaceleración en descenso) y la rapidez decrece exponencialmente desde la antigua velocidad terminal de caída libre ($\\sim 55\\ \\text{m/s}$) hacia la nueva velocidad terminal de aterrizaje ($\\sim 5\\ \\text{m/s}$), sin que el paracaidista suba realmente en ningún momento respecto al suelo.',
        ],
        extraEquations: [
          {
            label: 'Número de Reynolds, ley de Stokes y expansión a tiempos cortos',
            latex: '\\text{Re} = \\frac{\\rho v D}{\\eta},\\qquad F_{\\text{Stokes}} = 6\\pi\\eta R v,\\qquad y(t) \\approx \\frac{1}{2}gt^2 - \\frac{g}{6\\tau}t^3 + \\cdots',
            note: 'En aire a $20\\ ^\\circ\\text{C}$, la viscosidad dinámica es $\\eta \\approx 1.81\\times 10^{-5}\\ \\text{Pa}\\cdot\\text{s}$.',
          },
        ],
      },
    },
    extraSections: [
      {
        id: 'sec-2-6',
        number: '2.6',
        title: 'Movimiento relativo, navegación y análisis gráfico de curvas cinemáticas',
        paragraphs: [
          'En experimentos de laboratorio y cinemática de vehículos, la lectura directa de gráficas $x(t)$, $v_x(t)$ y $a_x(t)$ proporciona información complementaria a las ecuaciones analíticas. La pendiente de la recta tangente a $x(t)$ entrega la velocidad instantánea, mientras la concavidad ($d^2x/dt^2$) indica el signo de la aceleración: cóncava hacia arriba implica $a_x > 0$ y cóncava hacia abajo implica $a_x < 0$, con puntos de inflexión donde la aceleración cambia de signo.',
          'En sentido inverso, el área algebraica bajo la curva $v_x(t)$ entre $t_1$ y $t_2$ iguala exactamente el desplazamiento neto $\\Delta x$, mientras que la suma de las áreas en valor absoluto iguala la distancia total recorrida. Cuando un sensor entrega datos discretos con ruido, diferenciar numéricamente con diferencias centradas $(x_{i+1} - x_{i-1})/(2\\Delta t)$ reduce el error de truncamiento respecto a las diferencias hacia adelante, aunque amplifica el ruido de alta frecuencia y exige filtrado o ajuste polinómico suave.',
          'Para resolver problemas de movimiento relativo en dos dimensiones (como un avión enfrentando viento lateral o un nadador cruzando un río de corriente $u$), se descomponen $\\vec{v}_{P/\\text{fluido}}$ y $\\vec{v}_{\\text{fluido}/\\text{tierra}}$ en ejes paralelos y perpendiculares a la orilla. Cruzar en el menor tiempo posible exige apuntar perpendicularmente a la corriente (aunque el río arrastre aguas abajo); cruzar en línea recta hacia el punto opuesto exige inclinarse contra la corriente con $\\sin\\phi = u / v_{\\text{nad}}$, solución posible solo si $v_{\\text{nad}} > u$.',
        ],
        equations: [
          {
            label: 'Diferencia centrada y condición de cruce recto en río',
            latex: 'v_i \\approx \\frac{x_{i+1} - x_{i-1}}{2\\,\\Delta t},\\qquad \\sin\\phi = \\frac{u}{v_{\\text{nad}}}\\quad (v_{\\text{nad}} > u)',
            note: 'El error de truncamiento de la diferencia centrada escala con $(\\Delta t)^2$.',
          },
        ],
        figure: {
          number: 'Figura 2.5',
          src: '/src/assets/images/home_lab_1797507802459.jpg',
          alt: 'Trayectoria estroboscópica de un proyectil sobre fondo cuadriculado y regla de calibración',
          caption:
            'Captura estroboscópica a intervalos constantes $\\Delta t$: la separación horizontal uniforme entre imágenes sucesivas evidencia $a_x \\approx 0$, mientras el crecimiento progresivo de los saltos verticales refleja la aceleración gravitatoria constante.',
        },
        example: {
          id: 'ex-2-6',
          number: 'Ejemplo 2.6',
          title: 'Cruce perpendicular de un río con corriente uniforme',
          statement:
            'Un bote capaz de navegar a $v_b = 5.0\\ \\text{m/s}$ respecto al agua debe cruzar un río de ancho $W = 120\\ \\text{m}$ cuya corriente fluye a $u = 3.0\\ \\text{m/s}$. Determina el ángulo aguas arriba necesario para desembarcar justo enfrente y el tiempo de cruce.',
          steps: [
            {
              title: 'Anular la componente de velocidad paralela a la orilla',
              explanation: 'Para que la velocidad resultante apunte directo al otro lado, $v_b\\sin\\phi = u$.',
              latex: '\\sin\\phi = \\frac{3.0}{5.0} = 0.60 \\implies \\phi \\approx 36.9^\\circ\\ \\text{aguas arriba}',
            },
            {
              title: 'Calcular la velocidad neta transversal y el tiempo',
              explanation: 'La componente perpendicular a la orilla vale $v_\\perp = v_b\\cos\\phi = 4.0\\ \\text{m/s}$.',
              latex: 't = \\frac{W}{v_\\perp} = \\frac{120\\ \\text{m}}{4.0\\ \\text{m/s}} = 30.0\\ \\text{s}',
            },
          ],
          finalAnswerLatex: '\\phi = 36.9^\\circ,\\quad t = 30.0\\ \\text{s}',
        },
        conceptCheck: {
          id: 'cc-2-6',
          question:
            'En el problema del río anterior, si el piloto desea cruzar en el tiempo mínimo posible sin importar dónde desembarque en la otra orilla, ¿qué rumbo debe tomar?',
          options: [
            'Inclinarse $36.9^\\circ$ aguas arriba para vencer la corriente.',
            'Apuntar perpendicularmente a la orilla ($\\phi = 0^\\circ$), cruzando en $24.0\\ \\text{s}$.',
            'Inclinarse $45^\\circ$ aguas abajo para aprovechar la corriente.',
            'El tiempo de cruce es el mismo para cualquier rumbo.',
          ],
          correctIndex: 1,
          explanations: [
            'Inclinarse aguas arriba reduce la componente perpendicular $v_b\\cos\\phi$ y aumenta el tiempo a $30\\ \\text{s}$.',
            'Correcto. Como la corriente no tiene componente perpendicular a la orilla, apuntar con $\\phi = 0^\\circ$ maximiza $v_\\perp = 5.0\\ \\text{m/s}$ y da $t_{\\min} = 120/5 = 24.0\\ \\text{s}$.',
            'Apuntar aguas abajo también reduce $\\cos\\phi < 1$ y tarda más.',
            'El tiempo depende inversamente de $v_b\\cos\\phi$.',
          ],
        },
      },
      {
        id: 'sec-2-7',
        number: '2.7',
        title: 'Integración numérica, coordenadas cilíndricas y balística comparada',
        paragraphs: [
          'En problemas realistas de cinemática donde la aceleración varía de manera compleja con la posición, la velocidad o la altitud (como la caída de un paracaidista con densidad atmosférica variable $\\rho(y) = \\rho_0 e^{-y/H}$), la integración analítica en funciones elementales resulta imposible. El método numérico más simple es el esquema de Euler explícito ($v_{n+1} = v_n + a_n\\Delta t$, $x_{n+1} = x_n + v_n\\Delta t$), pero acumula un error global proporcional a $\\Delta t$ (primer orden) y deriva rápidamente en energía en trayectorias largas.',
          'Para mejorar la precisión sin disminuir excesivamente $\\Delta t$, se utilizan integradores de orden superior como el método de velocidad-Verlet (de segundo orden y simpléctico, ideal para órbitas y osciladores porque conserva acotada la energía) y el método clásico de Runge-Kutta de cuarto orden (RK4). En RK4, cada paso temporal evalúa la derivada al inicio del intervalo ($k_1$), en dos estimaciones del punto medio ($k_2, k_3$) y al final del intervalo ($k_4$), combinándolas con pesos $(k_1 + 2k_2 + 2k_3 + k_4)/6$. Reducir $\\Delta t$ a la mitad disminuye el error global de RK4 en un factor $2^4 = 16$.',
          'Cuando el movimiento es tridimensional con simetría axial (como una hélice en un campo magnético o un cuerpo deslizándose por un tobogán helicoidal), las coordenadas cilíndricas $(r, \\theta, z)$ extienden las coordenadas polares añadiendo el eje vertical $\\hat{e}_z$ fijo: $\\vec{r} = r\\hat{e}_r + z\\hat{e}_z$, $\\vec{v} = \\dot{r}\\hat{e}_r + r\\dot{\\theta}\\hat{e}_\\theta + \\dot{z}\\hat{e}_z$ y $\\vec{a} = (\\ddot{r} - r\\dot{\\theta}^2)\\hat{e}_r + (r\\ddot{\\theta} + 2\\dot{r}\\dot{\\theta})\\hat{e}_\\theta + \\ddot{z}\\hat{e}_z$. El parámetro de paso vertical por revolución $p_h = 2\\pi v_z / \\omega$ y el ángulo de inclinación de la hélice $\\tan\\psi = v_z / (r\\omega)$ describen por completo la geometría espacial de la curva.',
          'Comparar sistemáticamente el tiro en vacío con el tiro real en aire permite cuantificar el peso de cada hipótesis física. En el vacío, el tiempo de ascenso iguala al de descenso y el ángulo de impacto coincide con el ángulo de lanzamiento; con arrastre cuadrático, el proyectil tarda menos en subir que en bajar, alcanza una altura menor, cae con una pendiente final mucho más vertical que la de salida y presenta un alcance máximo a un ángulo inferior a $45^\\circ$ (entre $32^\\circ$ y $42^\\circ$ para pelotas de béisbol o fútbol).',
        ],
        equations: [
          {
            label: 'Paso de integración de Runge-Kutta de cuarto orden (RK4) para $\\dot{\\mathbf{y}} = \\mathbf{f}(t, \\mathbf{y})$',
            latex: '\\mathbf{y}_{n+1} = \\mathbf{y}_n + \\frac{\\Delta t}{6}\\left(\\mathbf{k}_1 + 2\\mathbf{k}_2 + 2\\mathbf{k}_3 + \\mathbf{k}_4\\right)',
            note: 'El error local por paso es $O(\\Delta t^5)$ y el error acumulado global es $O(\\Delta t^4)$.',
          },
          {
            label: 'Cinemática en coordenadas cilíndricas $(r, \\theta, z)$',
            latex: '\\vec{v} = \\dot{r}\\hat{e}_r + r\\dot{\\theta}\\hat{e}_\\theta + \\dot{z}\\hat{e}_z, \\qquad \\vec{a} = (\\ddot{r} - r\\dot{\\theta}^2)\\hat{e}_r + (r\\ddot{\\theta} + 2\\dot{r}\\dot{\\theta})\\hat{e}_\\theta + \\ddot{z}\\hat{e}_z',
            note: 'Para una hélice circular uniforme ($\\dot{r} = 0$, $\\dot{\\theta} = \\omega$, $\\dot{z} = v_z$), la aceleración es puramente centrípeta.',
          },
        ],
        table: {
          caption: 'Tabla 2.1 · Comparación de sistemas de coordenadas y modelos cinemáticos',
          headers: ['Modelo / Base', 'Vector posición o ecuación', 'Aceleración característica', 'Aplicación típica'],
          latexColumns: [1, 2],
          rows: [
            ['Cartesiana fija', '\\vec{r} = x\\hat{i} + y\\hat{j} + z\\hat{k}', '\\ddot{x}\\hat{i} + \\ddot{y}\\hat{j} + \\ddot{z}\\hat{k}', 'Proyectiles en vacío y movimiento 3D libre'],
            ['Intrínseca (Frenet)', 's(t) = \\int v\\,dt', '\\dot{v}\\hat{u}_T + (v^2/\\rho)\\hat{u}_N', 'Pistas curvas, montañas rusas y carreteras'],
            ['Polar plana', '\\vec{r} = r\\hat{e}_r', '(\\ddot{r} - r\\dot{\\theta}^2)\\hat{e}_r + (r\\ddot{\\theta} + 2\\dot{r}\\dot{\\theta})\\hat{e}_\\theta', 'Órbitas centrales, radares y péndulos'],
            ['Arrastre cuadrático', 'm\\dot{\\vec{v}} = m\\vec{g} - c|\\vec{v}|\\vec{v}', 'a_t \\to 0\\ \\text{cuando}\\ v \\to v_t', 'Balística deportiva, paracaidismo y meteoros'],
          ],
        },
        example: {
          id: 'ex-2-7',
          number: 'Ejemplo 2.7',
          title: 'Radio de curvatura y aceleración en una espiral polar',
          statement:
            'Un brazo robótico extiende un sensor según $r(t) = 0.20 + 0.40\\,t$ (en metros) mientras gira a velocidad angular constante $\\omega = 2.0\\ \\text{rad/s}$. Calcula las componentes radial y transversal de la velocidad y de la aceleración en $t = 1.5\\ \\text{s}$.',
          steps: [
            {
              title: 'Evaluar $r$, $\\dot{r}$, $\\ddot{r}$ y $\\dot{\\theta}$ en $t = 1.5\\ \\text{s}$',
              explanation: 'Como la extensión es lineal y el giro es uniforme, se cumplen $\\ddot{r} = 0$ y $\\ddot{\\theta} = 0$.',
              latex: 'r = 0.20 + 0.40(1.5) = 0.80\\ \\text{m}, \\qquad \\dot{r} = 0.40\\ \\text{m/s}, \\qquad \\dot{\\theta} = 2.0\\ \\text{rad/s}',
            },
            {
              title: 'Sustituir en las fórmulas polares de velocidad y aceleración',
              explanation: 'Aunque $\\ddot{\\theta} = 0$, la componente transversal de la aceleración no es cero debido al término $2\\dot{r}\\dot{\\theta}$.',
              latex: '\\vec{v} = 0.40\\,\\hat{e}_r + 1.60\\,\\hat{e}_\\theta\\ \\text{m/s}, \\qquad \\vec{a} = -3.20\\,\\hat{e}_r + 1.60\\,\\hat{e}_\\theta\\ \\text{m/s}^2',
            },
          ],
          finalAnswerLatex: '|\\vec{v}| = 1.65\\ \\text{m/s}, \\quad |\\vec{a}| = 3.58\\ \\text{m/s}^2',
        },
        conceptCheck: {
          id: 'cc-2-7',
          question:
            'Un proyectil se dispara con rapidez inicial $v_0$ y ángulo $\\theta = 45^\\circ$ en presencia de arrastre aerodinámico cuadrático. ¿Cómo se compara el tiempo de subida $t_{\\text{sub}}$ con el tiempo de bajada $t_{\\text{baj}}$ hasta el mismo nivel?',
          options: [
            '$t_{\\text{sub}} > t_{\\text{baj}}$',
            '$t_{\\text{sub}} = t_{\\text{baj}}$',
            '$t_{\\text{sub}} < t_{\\text{baj}}$',
            'Depende solo de la masa y puede invertirse',
          ],
          correctIndex: 2,
          explanations: [
            'Durante la subida tanto la gravedad como el arrastre apuntan hacia abajo, frenando la componente vertical más rápido.',
            'La igualdad exacta solo ocurre en ausencia total de aire.',
            'Correcto: al subir, la gravedad y el arrastre se suman produciendo $|a_y| > g$; al bajar, se oponen dando $|a_y| < g$. Recorrer la misma altura máxima con menor aceleración media toma más tiempo en la bajada ($t_{\\text{sub}} < t_{\\text{baj}}$).',
            'Para cualquier cuerpo con arrastre positivo, siempre se cumple $t_{\\text{sub}} < t_{\\text{baj}}$.',
          ],
        },
      },
    ],
    extraCommonErrors: [
      {
        wrong: 'Creer que el ángulo de alcance máximo con resistencia del aire o desde una altura $h > 0$ sigue siendo $45^\\circ$.',
        why: 'Tanto el arrastre aerodinámico como una altura inicial positiva reducen el ángulo óptimo por debajo de $45^\\circ$ para evitar pasar demasiado tiempo en el aire o perder energía horizontal.',
        fix: 'Reserva $\\theta = 45^\\circ$ exclusivamente para lanzamientos en vacío al mismo nivel de salida y llegada.',
      },
      {
        wrong: 'Anular la aceleración transversal $a_\\theta$ en coordenadas polares solo porque la velocidad angular $\\dot{\\theta}$ sea constante.',
        why: 'Si el radio cambia ($\\dot{r} \\neq 0$), el término $2\\dot{r}\\dot{\\theta}$ aporta una aceleración transversal no nula incluso cuando $\\ddot{\\theta} = 0$.',
        fix: 'Escribe siempre la expresión completa $a_\\theta = r\\ddot{\\theta} + 2\\dot{r}\\dot{\\theta}$ antes de cancelar términos.',
      },
    ],
    extraReferences: [
      { id: 'ref-2-extra-1', citation: 'Batchelor, G. K. (2000). An Introduction to Fluid Dynamics. Cambridge University Press.' },
      { id: 'ref-2-extra-2', citation: 'de Mestre, N. (1990). The Mathematics of Projectiles in Sport. Cambridge University Press.' },
      { id: 'ref-2-extra-3', citation: 'Press, W. H., Teukolsky, S. A., Vetterling, W. T. & Flannery, B. P. (2007). Numerical Recipes, 3rd ed., Cap. 17 (ODE Integration). Cambridge University Press.' },
    ],
  },

  /* ==========================================================================
   * CAPÍTULO 03 — EXPANSIÓN (≥ 2× contenido + figuras adicionales)
   * ========================================================================== */
  'mech-newton-laws': {
    readingMinutes: 36,
    sectionPatches: {
      'sec-3-1': {
        extraParagraphs: [
          'La Primera Ley de Newton no es un caso trivial de la Segunda Ley con $\\vec{F} = \\vec{0}$, sino el postulado operativo que define la clase de sistemas de referencia (marcos inerciales) en los cuales las leyes dinámicas adoptan su forma estándar sin fuerzas ficticias. Si una partícula libre suficientemente alejada de toda interacción externa se observa moviéndose con velocidad constante, el marco es inercial; cualquier otro marco que se traslade con velocidad constante respecto a él también es inercial (principio de relatividad de Galileo).',
          'La masa inercial $m_I$ cuantifica la resistencia de un cuerpo a ser acelerado por una interacción dada: aplicando el mismo resorte estirado una distancia fija a dos masas $m_1$ y $m_2$ sobre un riel sin fricción, la razón de sus masas queda definida operacionalmente como la razón inversa de sus aceleraciones ($m_2/m_1 = a_1/a_2$). La igualdad proporcional entre masa inercial y masa gravitatoria $m_G$, confirmada hasta una parte en $10^{15}$ por la misión espacial MICROSCOPE (2022), constituye el punto de partida del principio de equivalencia de la relatividad general.',
          'Desde el punto de vista de la teoría cuántica de campos, todas las fuerzas macroscópicas que aparecen en mecánica clásica (tensiones en cuerdas, fuerzas normales, fricción, elasticidad y viscosidad) son manifestaciones emergentes a escala atómica de la interacción electromagnética entre nubes electrónicas y del principio de exclusión de Pauli, sumadas a la gravedad (Kleppner y Kolenkow, 2014).',
          'En rigor astronómico, la superficie de la Tierra no es un marco estrictamente inercial porque rota sobre su eje con periodo sidéreo de $86\\,164\\ \\text{s}$ y orbita alrededor del Sol a $30\\ \\text{km/s}$. Sin embargo, la aceleración centrípeta orbital terrestre vale apenas $0.006\\ \\text{m/s}^2$ y la aceleración centrífuga ecuatorial vale $0.034\\ \\text{m/s}^2$ (alrededor de $0.35\\%$ de $g$). Por ello el laboratorio terrestre funciona como un marco inercial excelente para experimentos de segundos de duración, mientras que el marco de referencia celeste internacional (ICRF), anclado a cuásares extragalácticos lejanos, define el marco inercial de mayor precisión conocido.',
        ],
      },
      'sec-3-2': {
        extraParagraphs: [
          'En sistemas de masa variable (como un cohete que expulsa propelente a velocidad relativa $u_{\\text{ex}}$ respecto a la nave, o una cinta transportadora que recibe arena) aplicar ingenuamente $\\vec{F} = m\\vec{a}$ o $\\vec{F} = d(m\\vec{v})/dt$ sobre un volumen de control abierto conduce a errores graves porque no satisface la invariancia galileana. El procedimiento riguroso analiza un sistema cerrado de masa constante entre $t$ y $t + dt$ (cohete más gas expulsado en $dt$), obteniendo la ecuación de Tsiolkovski: $m\\,dv/dt = F_{\\text{ext}} - u_{\\text{ex}}\\,dm/dt$.',
          'En sistemas con poleas móviles y cuerdas inextensibles, el número de incógnitas supera a las ecuaciones de Newton hasta que se imponen las ligaduras geométricas. El método sistemático escribe la longitud total fija $L$ de cada cuerda en términos de las coordenadas de todos los bloques y deriva dos veces respecto al tiempo ($\\ddot{L} = 0$). Si una polea móvil asciende una distancia $y$, ambos tramos de cuerda que la rodean se acortan en $y$, de modo que el extremo libre desciende $2 y$ y su aceleración es exactamente el doble.',
          'Las fuerzas normales y de tensión pertenecen a la categoría de fuerzas de ligadura: no poseen una ley constitutiva propia como $F = -k x$, sino que ajustan instantáneamente su magnitud al valor exacto necesario para impedir que un sólido penetre a otro o que una cuerda se estire, hasta alcanzar su límite de rotura. Cuando una cuerda posee masa no despreciable $m_c$ y se acelera horizontalmente tirando de un bloque $m$, la tensión deja de ser uniforme a lo largo de la cuerda: crece linealmente desde $T(0) = m a$ en el extremo unido al bloque hasta $T(L) = (m + m_c)a$ en el extremo donde se aplica la fuerza.',
        ],
        extraEquations: [
          {
            label: 'Ecuación del cohete (Tsiolkovski)',
            latex: 'm\\frac{dv}{dt} = F_{\\text{ext}} + u_{\\text{ex}}\\left|\\frac{dm}{dt}\\right|,\\qquad \\Delta v = u_{\\text{ex}}\\ln\\!\\left(\\frac{m_i}{m_f}\\right)',
            note: 'El término $u_{\\text{ex}}|dm/dt|$ representa el empuje generado por la eyección de gases.',
          },
        ],
        extraExamples: [
          {
            id: 'ex-3-2b',
            number: 'Ejemplo 3.2B',
            title: 'Sistema con polea móvil y ligadura cinemática',
            statement:
              'Un bloque $m_1 = 4.0\\ \\text{kg}$ descansa sobre una mesa horizontal sin fricción unido a una cuerda que pasa por una polea fija y luego rodea una polea móvil sin masa de la cual cuelga $m_2 = 6.0\\ \\text{kg}$ (el otro extremo de la cuerda está anclado al techo). Calcula las aceleraciones $a_1$ y $a_2$ y la tensión $T$.',
            steps: [
              {
                title: 'Establecer la ligadura geométrica de la cuerda',
                explanation: 'Cuando $m_2$ baja una distancia $y_2$, los dos tramos verticales se alargan $y_2$ cada uno, por lo que $m_1$ avanza $x_1 = 2 y_2$ y cumple $a_1 = 2 a_2$.',
                latex: 'x_1 + 2 y_2 = L \\implies a_1 = 2 a_2',
              },
              {
                title: 'Escribir las ecuaciones de Newton y resolver',
                explanation: 'Sobre $m_1$ actúa $T = m_1 a_1 = 2 m_1 a_2$; sobre $m_2$ actúan dos tramos de tensión hacia arriba: $m_2 g - 2 T = m_2 a_2$.',
                latex: 'm_2 g - 4 m_1 a_2 = m_2 a_2 \\implies a_2 = \\frac{m_2 g}{m_2 + 4 m_1} = \\frac{6.0(9.81)}{22.0} \\approx 2.68\\ \\text{m/s}^2',
              },
            ],
            finalAnswerLatex: 'a_2 = 2.68\\ \\text{m/s}^2,\\quad a_1 = 5.35\\ \\text{m/s}^2,\\quad T = 21.4\\ \\text{N}',
          },
        ],
      },
      'sec-3-3': {
        extraParagraphs: [
          'El modelo microscópico de Bowden y Tabor (1950) explica por qué la fricción seca es casi independiente del área aparente de contacto: a escala micrométrica, las superficies metálicas o cerámicas son rugosas y solo se tocan en las cumbres de sus asperezas. En esas microjuntas la presión local iguala el límite de fluencia plástica $\\sigma_Y$ del material más blando, de modo que el área *real* de contacto es $A_{\\text{real}} = N / \\sigma_Y$, proporcional a la fuerza normal $N$ e independiente del área macroscópica de la cara del bloque.',
          'Cuando un bloque desliza sobre una correa o sobre otro bloque apilado encima, conviene dibujar un diagrama de cuerpo libre separado para cada objeto aplicando la Tercera Ley: si la fricción del bloque inferior empuja al superior hacia la derecha, el bloque superior ejerce una fricción de igual módulo hacia la izquierda sobre el bloque inferior. Determinar la aceleración máxima sin deslizamiento relativo se reduce a exigir $f_s \\le \\mu_s N$ en la interfaz.',
          'Otra aplicación importante de la fricción estática es la ecuación del cabrestante (Euler-Eytelwein): al enrollar una cuerda un ángulo $\\theta$ (en radianes) alrededor de un poste cilíndrico rugoso con coeficiente $\\mu_s$, la tensión que puede sostenerse crece exponencialmente según $T_{\\text{alta}} = T_{\\text{baja}}\\,e^{\\mu_s\\theta}$. Con apenas tres vueltas ($\\theta = 6\\pi$) y $\\mu_s = 0.25$, una fuerza manual de $10\\ \\text{N}$ sostiene más de $1100\\ \\text{N}$. En mecánica vehicular también interviene la resistencia a la rodadura $f_r = C_{rr} N$, causada por la histéresis viscoelástica del neumático al deformarse continuamente contra el pavimento; su coeficiente ($C_{rr} \\approx 0.008\\text{–}0.015$ en neumáticos de automóvil y $0.001\\text{–}0.002$ en ruedas de acero ferroviarias) es casi cien veces menor que $\\mu_k$ por deslizamiento.',
          'En el laboratorio, el método del ángulo de reposo permite medir $\\mu_s$ sin usar dinamómetros: se inclina gradualmente una rampa hasta el ángulo crítico $\\theta_c$ en que el bloque inicia el deslizamiento, momento en que $mg\\sin\\theta_c = \\mu_s mg\\cos\\theta_c$ y se obtiene directamente $\\mu_s = \\tan\\theta_c$, independiente de la masa del bloque. Una vez iniciado el movimiento, si se reduce el ángulo hasta $\\theta_k < \\theta_c$ de modo que el bloque baje a velocidad constante tras un pequeño impulso inicial, se mide igualmente $\\mu_k = \\tan\\theta_k$.',
          'Cuando existe un fluido lubricante entre dos superficies en movimiento relativo, el comportamiento friccional queda descrito por la curva de Stribeck en función del parámetro adimensional $\\eta v / p$ (viscosidad por rapidez dividido por presión de contacto). En el régimen de lubricación límite a bajas rapideces todavía existe contacto entre asperezas y $\\mu \\approx 0.05\\text{–}0.15$; al crecer la rapidez se forma una película continua presurizada (lubricación hidrodinámica) que separa completamente los sólidos y reduce el coeficiente efectivo por debajo de $0.005$, principio operativo de los cojinetes de cigüeñal y las articulaciones sinoviales humanas.',
          'La diferencia estricta entre fricción estática máxima y fricción cinética ($\\mu_s > \\mu_k$) genera oscilaciones periódicas autoexcitadas denominadas movimiento de adherencia-deslizamiento (*stick-slip*). Al arrastrar un bloque con un resorte a baja velocidad constante, la tensión crece hasta superar $\\mu_s N$; en ese instante el bloque salta bruscamente hacia adelante porque la resistencia cae de golpe a $\\mu_k N$, relajando el resorte hasta volver a adherirse y repetir el ciclo. Este mecanismo produce desde el sonido sostenido de una cuerda de violín frotada con resina hasta la liberación súbita de energía acumulada a lo largo de fallas tectónicas durante un terremoto.',
        ],
        extraEquations: [
          {
            label: 'Ecuación del cabrestante y medición del coeficiente por ángulo crítico',
            latex: 'T_{\\text{máx}} = T_0\\,e^{\\mu_s\\theta}, \\qquad \\mu_s = \\tan\\theta_c, \\qquad \\mu_k = \\tan\\theta_k',
            note: 'El crecimiento exponencial explica cómo los marineros amarran barcos pesados dando unas pocas vueltas a un noray.',
          },
        ],
      },
      'sec-3-4': {
        extraParagraphs: [
          'En un rizo vertical (como un carro de montaña rusa o una cubeta con agua girada en plano vertical), la tensión o la fuerza normal varía en cada punto del círculo. En la cima del bucle de radio $R$, tanto el peso como la normal apuntan hacia abajo hacia el centro: $N_{\\text{cima}} + m g = m v_{\\text{cima}}^2 / R$. La condición límite para no perder contacto ($N_{\\text{cima}} = 0$) exige una rapidez mínima $v_{\\min} = \\sqrt{g R}$ en el punto más alto. Si un carro parte del reposo sin fricción desde una altura $H$ para entrar en un bucle de radio $R$, la conservación de energía exige $H \\ge 2.5\\,R$ (no $2.0\\,R$), porque en la cima todavía debe conservar energía cinética $\\frac{1}{2}m(gR)$ para no desprenderse.',
          'En una curva peraltada de radio $R$ y ángulo $\\theta$ con fricción estática $\\mu_s$, el rango completo de rapideces seguras $[v_{\\min}, v_{\\max}]$ se obtiene invirtiendo el sentido de la fricción lateral: a velocidades altas el vehículo tiende a derrapar hacia arriba del peralte (la fricción apunta cuesta abajo); a velocidades bajas tiende a deslizar hacia el interior (la fricción apunta cuesta arriba). En el límite sin fricción ($\\mu_s = 0$), existe una única rapidez de diseño $v_0 = \\sqrt{gR\\tan\\theta}$ para la cual el vehículo toma la curva únicamente gracias a la componente horizontal de la fuerza normal.',
          'Las ultracentrífugas bioquímicas llevan la dinámica circular a extremos tecnológicos: girando a $60\\,000\\ \\text{rpm}$ ($\\omega \\approx 6283\\ \\text{rad/s}$) en un rotor de radio $R = 8.0\\ \\text{cm}$, la aceleración centrípeta alcanza $\\omega^2 R \\approx 3.16\\times 10^6\\ \\text{m/s}^2$, más de $320\\,000\\,g$. Este campo efectivo intenso separa macromoléculas, ribosomas y virus según su masa y densidad en cuestión de minutos en lugar de semanas bajo la gravedad terrestre.',
        ],
        extraEquations: [
          {
            label: 'Rapidez máxima en curva peraltada con fricción y rapidez de diseño',
            latex: 'v_{\\max} = \\sqrt{g R\\,\\frac{\\sin\\theta + \\mu_s\\cos\\theta}{\\cos\\theta - \\mu_s\\sin\\theta}}, \\qquad v_0 = \\sqrt{g R\\tan\\theta}',
            note: 'Cuando $\\mu_s\\tan\\theta \\ge 1$, el denominador se anula o vuelve negativo y el vehículo no puede derrapar hacia afuera (volcaría antes).',
          },
        ],
      },
      'sec-3-5': {
        extraParagraphs: [
          'Para un sistema de referencia que gira con velocidad angular constante $\\vec{\\omega}$ respecto a un marco inercial, la regla de transporte vectorial relaciona la derivada temporal en ambos marcos mediante $(d\\vec{A}/dt)_{\\text{iner}} = (d\\vec{A}/dt)_{\\text{rot}} + \\vec{\\omega}\\times\\vec{A}$. Aplicando esta identidad dos veces al vector posición $\\vec{r}$ se deduce exactamente la ecuación de movimiento en el marco rotante con tres términos inerciales: la fuerza centrífuga $-m\\vec{\\omega}\\times(\\vec{\\omega}\\times\\vec{r})$, la fuerza de Coriolis $-2 m(\\vec{\\omega}\\times\\vec{v}\')$ y, si $\\dot{\\vec{\\omega}} \\ne \\vec{0}$, la fuerza de Euler $-m\\dot{\\vec{\\omega}}\\times\\vec{r}$ (Taylor, 2005).',
          'En marcos en traslación rectilínea acelerada $\\vec{A}_0$ (como un ascensor o un vagón que frena), aparece una única fuerza inercial uniforme $-m\\vec{A}_0$ que se combina con el peso real formando una gravedad efectiva $\\vec{g}_{\\text{ef}} = \\vec{g} - \\vec{A}_0$. Una plomada colgada del techo de un tren que acelera horizontalmente a $a_0$ se inclina hacia atrás un ángulo exacto $\\tan\\theta = a_0/g$, convirtiendo un péndulo simple en un acelerómetro mecánico directo. Dentro de un ascensor que cae libremente ($\\vec{A}_0 = \\vec{g}$), $\\vec{g}_{\\text{ef}} = \\vec{0}$ y todos los objetos flotan en ingravidez aparente, exactamente la situación de los astronautas en la Estación Espacial Internacional.',
          'A escala geofísica, la fuerza de Coriolis organiza la circulación atmosférica y oceánica: en el hemisferio norte desvía los vientos que convergen hacia un centro de baja presión hacia la derecha, produciendo rotación antihoraria en ciclones y huracanes; en el hemisferio sur el sentido se invierte a horario. En un péndulo de Foucault situado a latitud $\\lambda$, el plano de oscilación precesa a razón de $\\Omega_F = \\omega_\\oplus\\sin\\lambda$ ($15^\\circ\\sin\\lambda$ por hora). Para artillería de largo alcance o cohetes meteorológicos, ignorar el término de Coriolis introduce desviaciones laterales de decenas de metros tras medio minuto de vuelo.',
        ],
        extraFigures: [
          {
            number: 'Figura 3.4',
            diagram: 'diag-ch3-noninertial',
            alt: 'Fuerza centrífuga y fuerza de Coriolis actuando sobre una partícula en un disco rotante',
            caption:
              'Vista desde un marco rotante con velocidad angular $\\vec{\\omega}$: un proyectil libre sigue una línea recta en el laboratorio inercial, pero un observador sobre la plataforma registra una trayectoria curvada atribuida a las fuerzas centrífuga y de Coriolis.',
          },
        ],
        extraExamples: [
          {
            id: 'ex-3-5b',
            number: 'Ejemplo 3.5B',
            title: 'Precesión de un péndulo de Foucault a latitud intermedia',
            statement:
              'Un péndulo de Foucault se instala en un observatorio ubicado a latitud $\\lambda = 34.6^\\circ\\ \\text{S}$ (Buenos Aires). Calcula el periodo necesario para que su plano de oscilación complete una vuelta de $360^\\circ$.',
            steps: [
              {
                title: 'Aplicar la ley del seno de Foucault',
                explanation: 'Con el día sidéreo terrestre $T_{\\oplus} = 23.93\\ \\text{h}$, la tasa angular es $\\Omega_F = (360^\\circ / T_\\oplus)\\sin|\\lambda|$.',
                latex: 'T_F = \\frac{T_\\oplus}{\\sin(34.6^\\circ)} = \\frac{23.93\\ \\text{h}}{0.5678}',
              },
            ],
            finalAnswerLatex: 'T_F \\approx 42.1\\ \\text{h}\\quad (\\text{sentido antihorario en el hemisferio sur})',
          },
        ],
      },
    },
    extraSections: [
      {
        id: 'sec-3-6',
        number: '3.6',
        title: 'Equilibrio estático, sistemas acoplados y dinámica de bloques apilados',
        paragraphs: [
          'En ingeniería estructural y física experimental, el equilibrio estático traslacional exige $\\sum \\vec{F} = \\vec{0}$ en los tres ejes cartesianos simultáneamente. En armaduras articuladas y cables suspendidos, elegir los ejes paralelos a la mayor cantidad posible de fuerzas desconocidas desacopla el sistema lineal y evita inversiones matriciales innecesarias.',
          'Consideremos dos bloques apilados: $m_1$ apoyado sobre $m_2$ con fricción estática $\\mu_s$ entre ellos, mientras $m_2$ descansa sobre una mesa lisa. Si se aplica una fuerza horizontal externa $F$ al bloque inferior $m_2$, la única fuerza capaz de acelerar al bloque superior $m_1$ es la fricción estática $f_s$ que $m_2$ ejerce hacia adelante sobre $m_1$. Mientras no haya deslizamiento, ambos comparten la aceleración $a = F / (m_1 + m_2)$, exigiendo $f_s = m_1 a \\le \\mu_s m_1 g$, de donde resulta la fuerza crítica $F_{\\max} = \\mu_s (m_1 + m_2) g$.',
          'Si en cambio la fuerza externa $F$ se aplica directamente al bloque superior $m_1$, la fricción hacia adelante acelera a $m_2$, imponiendo $m_2 a \\le \\mu_s m_1 g$ y cambiando la fuerza límite a $F_{\\max}\' = \\mu_s (m_1/m_2)(m_1 + m_2) g$. Comparar ambos resultados ilustra por qué aislar cada cuerpo y marcar el sentido correcto de las parejas de acción y reacción es indispensable antes de sustituir números.',
          'Un segundo caso paradigmático de sistemas acoplados es una cuña lisa de masa $M$ y ángulo $\\alpha$ que puede deslizar libremente sobre una mesa horizontal sin fricción mientras un bloque pequeño $m$ desciende por su cara inclinada. Como la cuña no está fija al suelo, la componente horizontal de la fuerza normal $N\\sin\\alpha$ empuja la cuña hacia atrás con aceleración $A$, de modo que la trayectoria del bloque $m$ en el laboratorio deja de seguir el ángulo $\\alpha$ de la cuña. Escribir la ligadura cinemática entre la aceleración relativa del bloque sobre la rampa y la aceleración horizontal de la cuña permite resolver exactamente $A$ y $N$: en el límite $M \\gg m$ se recupera $A \\to 0$ y $N \\to mg\\cos\\alpha$, mientras que para $M \\ll m$ la cuña escapa rápidamente de debajo del bloque y este cae casi verticalmente con $a_y \\to g$.',
          'En problemas de máquinas de Atwood compuestas donde una cuerda conecta $m_1$ con una polea móvil de masa despreciable de la que cuelga otra máquina de Atwood secundaria con masas $m_2$ y $m_3$, la condición de masa nula de la polea móvil exige $T_1 = 2 T_2$ en todo instante (de lo contrario una fuerza neta finita sobre una masa cero produciría aceleración infinita). Resolver el sistema demuestra que la máquina secundaria se comporta respecto a la cuerda principal exactamente como una única masa efectiva reducida $m_{\\text{ef}} = 4 m_2 m_3 / (m_2 + m_3)$, que siempre es estrictamente menor que la suma estática $m_2 + m_3$ siempre que $m_2 \\neq m_3$.',
          'Esta reducción de peso aparente cuando las masas internas aceleran se observa directamente colgando una máquina de Atwood de un dinamómetro de resorte: mientras el sistema está trabado en reposo, el dinamómetro marca $(m_1 + m_2)g$; al soltar la polea, el centro de masa conjunto acelera hacia abajo porque la masa mayor desciende y la menor asciende a igual ritmo, de modo que la lectura dinámica del dinamómetro cae a $2T = 4 m_1 m_2 g / (m_1 + m_2) < (m_1 + m_2)g$.',
          'En el diseño de cables colgantes (líneas de transmisión eléctrica o puentes colgantes), el equilibrio estático de un segmento diferencial sometido a su propio peso uniforme por unidad de longitud $\\lambda g$ demuestra que la componente horizontal de la tensión $T_H$ es constante en toda la curva, mientras la pendiente crece linealmente con la longitud de arco $s$ según $dy/dx = \\lambda g s / T_H$. Integrar esta ecuación conduce a la curva catenaria $y(x) = a\\cosh(x/a)$ con $a = T_H/(\\lambda g)$; solo cuando la carga se distribuye uniformemente en horizontal (como el tablero de un puente colgante), la forma de equilibrio se convierte en una parábola.',
        ],
        equations: [
          {
            label: 'Fuerza máxima sin deslizamiento en bloques apilados y masa efectiva en Atwood',
            latex: 'F_{\\text{abajo},\\max} = \\mu_s(m_1 + m_2)g,\\qquad m_{\\text{ef}} = \\frac{4 m_2 m_3}{m_2 + m_3} \\le m_2 + m_3',
            note: 'La igualdad $m_{\\text{ef}} = m_2 + m_3$ se alcanza únicamente cuando $m_2 = m_3$ y la polea secundaria no acelera.',
          },
          {
            label: 'Ecuación diferencial y perfil de equilibrio de la catenaria',
            latex: 'T(x)\\cos\\theta(x) = T_H, \\qquad y(x) = a\\cosh\\!\\left(\\frac{x}{a}\\right) \\quad \\left(a = \\frac{T_H}{\\lambda g}\\right)',
            note: 'La tensión máxima ocurre en los apoyos extremos y vale $T_{\\max} = T_H\\cosh(L/(2a))$.',
          },
        ],
        example: {
          id: 'ex-3-6',
          number: 'Ejemplo 3.6',
          title: 'Lectura de un dinamómetro que sostiene una máquina de Atwood',
          statement:
            'Una máquina de Atwood con polea ideal sin masa y masas $m_1 = 2.0\\ \\text{kg}$ y $m_2 = 6.0\\ \\text{kg}$ cuelga de un dinamómetro fijado al techo. Compara la lectura del dinamómetro cuando la polea está frenada (reposo) con su lectura mientras las masas aceleran libremente ($g = 9.81\\ \\text{m/s}^2$).',
          steps: [
            {
              title: 'Evaluar la lectura estática en reposo',
              explanation: 'Sin aceleración, el dinamómetro sostiene la suma total de los pesos.',
              latex: 'F_{\\text{est}} = (m_1 + m_2)g = (8.0\\ \\text{kg})(9.81\\ \\text{m/s}^2) = 78.5\\ \\text{N}',
            },
            {
              title: 'Evaluar la lectura dinámica $2T$ durante el movimiento',
              explanation: 'Con $T = 2 m_1 m_2 g / (m_1 + m_2)$, la fuerza sobre el eje de la polea es $2T = m_{\\text{ef}} g$.',
              latex: 'F_{\\text{din}} = \\frac{4 m_1 m_2}{m_1 + m_2}g = \\frac{4(2.0)(6.0)}{8.0}(9.81) = 6.0(9.81) = 58.9\\ \\text{N}',
            },
          ],
          finalAnswerLatex: 'F_{\\text{est}} = 78.5\\ \\text{N} \\longrightarrow F_{\\text{din}} = 58.9\\ \\text{N}\\ (-25\\%)',
        },
        figure: {
          number: 'Figura 3.5',
          src: '/src/assets/images/ch1_vector_torque_1797512404873.jpg',
          alt: 'Dispositivo mecánico con brazos de palanca, dinamómetros y pesas calibradas en equilibrio',
          caption:
            'Equilibrio de fuerzas concurrentes y momentos en banco de laboratorio: las lecturas vectoriales de tensión compensan exactamente el peso suspendido.',
        },
        conceptCheck: {
          id: 'cc-3-6',
          question:
            'Un bloque pequeño $m_1 = 1\\ \\text{kg}$ descansa sobre un tablón pesado $m_2 = 5\\ \\text{kg}$ apoyado en hielo sin fricción. ¿En qué caso puedes aplicar una fuerza horizontal mayor sin que $m_1$ resbale sobre $m_2$?',
          options: [
            'Tirando del bloque pequeño superior $m_1$.',
            'Tirando del tablón inferior $m_2$.',
            'La fuerza máxima es idéntica en ambos casos.',
            'Resbala con cualquier fuerza distinta de cero.',
          ],
          correctIndex: 1,
          explanations: [
            'Al tirar de $m_1$, la fricción máxima $\\mu_s m_1 g$ debe acelerar al tablón pesado $m_2$, limitando severamente la aceleración a $\\mu_s g / 5$.',
            'Correcto. Al tirar de $m_2$, la fricción solo necesita acelerar a $m_1$, permitiendo $a_{\\max} = \\mu_s g$ y una fuerza $5$ veces mayor.',
            'El factor $m_1/m_2 = 1/5$ rompe la simetría cuando las masas son diferentes.',
            'Mientras $f_s \\le \\mu_s m_1 g$, ambos bloques se mueven solidariamente.',
          ],
        },
      },
      {
        id: 'sec-3-7',
        number: '3.7',
        title: 'Dinámica de cadenas, chorros de fluido y síntesis del método newtoniano',
        paragraphs: [
          'Los problemas de flujos continuos de materia (cadenas que caen sobre una balanza, chorros de agua que golpean una paleta de turbina o tolvas que descargan grano sobre una cinta móvil) constituyen la prueba más exigente de la Segunda Ley escrita en forma de flujo de momento lineal $\\vec{F}_{\\text{ext}} = d\\vec{P}/dt$. Considérese una cadena flexible uniforme de longitud $L$ y masa total $M$ (densidad lineal $\\lambda = M/L$) sostenida verticalmente con su extremo inferior rozando el platillo de una balanza y liberada desde el reposo.',
          'Cuando ha caído una longitud $y$ sobre el platillo, la fuerza que registra la balanza suma dos contribuciones: el peso estático de la fracción ya acumulada ($\\lambda y g$) más el empuje impulsivo necesario para frenar instantáneamente a reposo el elemento $dm = \\lambda\\,dy$ que llega con rapidez $v = \\sqrt{2gy}$. Como ese flujo de momento vale $v\\,(dm/dt) = \\lambda v^2 = 2\\lambda g y$, la lectura instantánea de la balanza resulta $N(y) = 3\\lambda g y$: justo antes de que caiga el último eslabón ($y \\to L$), la balanza marca exactamente el triple del peso total de la cadena ($3Mg$) y cae bruscamente a $Mg$ un instante después.',
          'Un análisis análogo rige las turbinas hidráulicas Pelton: un chorro de agua de caudal másico $\\dot{m} = \\rho A v$ que choca contra una paleta fija plana y se dispersa lateralmente ejerce una fuerza $F = \\dot{m}v$; si la paleta tiene forma de cazo doble que invierte el chorro $180^\\circ$, el cambio de momento se duplica y la fuerza sobre la paleta fija asciende a $F = 2\\dot{m}v$. Cuando la paleta se mueve a velocidad $u$ en el sentido del chorro, la velocidad relativa es $v - u$ y la potencia mecánica extraída $P = F u = 2\\dot{m}(v - u)u$ alcanza su máximo teórico cuando la rueda gira exactamente a la mitad de la rapidez del chorro ($u = v/2$).',
          'Al abordar cualquier problema de dinámica newtoniana compleja conviene seguir un protocolo disciplinado de cinco etapas: (1) aislar cada cuerpo en un diagrama de cuerpo libre propio, (2) incluir únicamente interacciones físicas con agente identificable y emparejar las fuerzas de contacto por Tercera Ley, (3) elegir un sistema de ejes ortogonales por cuerpo alineado con su aceleración prevista, (4) escribir las ligaduras geométricas de cuerdas o superficies de contacto y (5) verificar siempre los casos límite extremos ($m_1 = m_2$, $\\theta \\to 0$, $\\mu \\to 0$ o $m_1 \\gg m_2$) en la expresión simbólica final antes de evaluar cifras numéricas.',
        ],
        equations: [
          {
            label: 'Fuerza de una cadena cayendo sobre una balanza y fuerza de un chorro',
            latex: 'N(y) = \\lambda g y + \\lambda v^2 = 3\\,\\lambda g y \\quad (0 \\le y < L), \\qquad F_{\\text{chorro}} = \\dot{m}(v_{\\text{ent}} - v_{\\text{sal}})',
            note: 'Para una cinta transportadora que acelera arena depositada a tasa $\\dot{m}$ hasta rapidez $v$, la fuerza motriz es $F = \\dot{m}v$ y la mitad de la potencia $Fv = \\dot{m}v^2$ se disipa en fricción.',
          },
        ],
        table: {
          caption: 'Tabla 3.1 · Fuerzas mecánicas clásicas, leyes constitutivas y carácter dinámico',
          headers: ['Fuerza', 'Expresión o regla', 'Carácter', 'Comentarios de modelado'],
          latexColumns: [1],
          rows: [
            ['Peso cerca de la superficie', '\\vec{P} = m\\vec{g}', 'Constitutiva externa', 'Aproxima $GMm/r^2$ cuando $h \\ll R_\\oplus$'],
            ['Normal y tensión ideal', '\\text{Determinada por } \\sum\\vec{F} = m\\vec{a}', 'Ligadura holónoma', 'Se anula si el cuerpo despega o la cuerda afloja'],
            ['Fricción estática', 'f_s \\le \\mu_s N', 'Ligadura de contacto', 'Sentido opuesto a la tendencia de deslizamiento'],
            ['Fricción cinética', 'f_k = \\mu_k N', 'Disipativa', 'Siempre opuesta a $\\vec{v}_{\\text{rel}}$ entre superficies'],
            ['Elástica lineal (Hooke)', '\\vec{F} = -k\\Delta\\vec{x}', 'Conservativa', 'Válida dentro del límite elástico del material'],
            ['Fuerza de Coriolis', '-2m(\\vec{\\omega}\\times\\vec{v}\')', 'Inercial (marco rotante)', 'No tiene par de acción-reacción en el marco rotante'],
          ],
        },
        example: {
          id: 'ex-3-7',
          number: 'Ejemplo 3.7',
          title: 'Fuerza motriz y potencia en una cinta transportadora con carga continua',
          statement:
            'Una tolva deja caer arena verticalmente a razón constante $\\dot{m} = 18.0\\ \\text{kg/s}$ sobre una cinta transportadora horizontal que avanza a rapidez constante $v = 2.50\\ \\text{m/s}$. Despreciando la fricción de los rodillos, calcula la fuerza horizontal que debe ejercer el motor, la potencia suministrada por el motor y la tasa de incremento de energía cinética de la arena.',
          steps: [
            {
              title: 'Aplicar la Segunda Ley en forma de flujo de momento',
              explanation: 'Cada segundo entra arena con velocidad horizontal nula y sale a $v = 2.50\\ \\text{m/s}$.',
              latex: 'F = \\frac{dp_x}{dt} = \\dot{m}\\,v = (18.0\\ \\text{kg/s})(2.50\\ \\text{m/s}) = 45.0\\ \\text{N}',
            },
            {
              title: 'Comparar potencia mecánica del motor con $dK/dt$',
              explanation: 'El motor realiza trabajo a tasa $P = Fv$, mientras la energía cinética de la arena crece a tasa $\\frac{1}{2}\\dot{m}v^2$.',
              latex: 'P_{\\text{motor}} = F v = 112.5\\ \\text{W}, \\qquad \\frac{dK}{dt} = \\frac{1}{2}\\dot{m}v^2 = 56.25\\ \\text{W}',
            },
          ],
          finalAnswerLatex: 'F = 45.0\\ \\text{N}, \\quad P_{\\text{motor}} = 112.5\\ \\text{W}\\ (50\\%\\ \\text{se disipa en calor por fricción})',
        },
        conceptCheck: {
          id: 'cc-3-7',
          question:
            'Una cadena uniforme de masa $M = 1.2\\ \\text{kg}$ y longitud $L = 2.0\\ \\text{m}$ cae verticalmente desde el reposo sobre una balanza digital. ¿Cuál es la lectura máxima de peso aparente registrada justo antes de que caiga el último eslabón?',
          options: [
            '$Mg = 11.8\\ \\text{N}$',
            '$2Mg = 23.5\\ \\text{N}$',
            '$3Mg = 35.3\\ \\text{N}$',
            '$4Mg = 47.1\\ \\text{N}$',
          ],
          correctIndex: 2,
          explanations: [
            '$Mg$ es la lectura estática final una vez que toda la cadena reposa quieta.',
            '$2Mg$ corresponde únicamente al impulso dinámico del flujo de eslabones, sin sumar el peso ya acumulado.',
            'Correcto: la lectura combina el peso acumulado ($Mg$) con el flujo de momento detenido ($\\lambda v^2 = 2Mg$), totalizando $3Mg = 35.3\\ \\text{N}$.',
            'Sobreestima la contribución del impacto.',
          ],
        },
      },
    ],
    extraCommonErrors: [
      {
        wrong: 'Tratar la fuerza centrípeta como una fuerza física adicional independiente que se dibuja aparte en el diagrama de cuerpo libre.',
        why: 'La aceleración centrípeta $v^2/R$ es el resultado cinemático de fuerzas reales existentes (tensión, normal, gravedad o fricción), no una fuerza nueva.',
        fix: 'Dibuja únicamente fuerzas con agente físico identificable y luego iguala su suma radial a $m v^2 / R$.',
      },
      {
        wrong: 'Escribir automáticamente $f_s = \\mu_s N$ en cualquier problema con fricción estática.',
        why: '$\\mu_s N$ es únicamente el valor máximo antes del deslizamiento; en reposo ordinario $f_s$ adopta el valor menor que exige el equilibrio.',
        fix: 'Resuelve primero $f_s$ desde $\\sum F = 0$ (o $ma$) y verifica al final que el resultado cumpla $|f_s| \\le \\mu_s N$.',
      },
    ],
    extraReferences: [
      { id: 'ref-3-extra-1', citation: 'Persson, A. (1998). How Do We Understand the Coriolis Force? Bull. Am. Meteorol. Soc., 79(7), 1373–1385.' },
      { id: 'ref-3-extra-2', citation: 'Calkin, M. G. & March, R. H. (1989). The dynamics of a falling chain: I. Am. J. Phys., 57(2), 154–157.' },
    ],
  },

  /* ==========================================================================
   * CAPÍTULO 04 — EXPANSIÓN (≥ 2.2× contenido + 3 figuras)
   * ========================================================================== */
  'mech-work-energy': {
    readingMinutes: 30,
    sectionPatches: {
      'sec-4-1': {
        extraParagraphs: [
          'Al parametrizar una curva suave $\\mathcal{C}$ mediante el tiempo $\\vec{r}(t)$ para $t \\in [t_1, t_2]$, el elemento de desplazamiento es $d\\vec{r} = \\vec{v}(t)\\,dt$ y la integral de línea se transforma en una integral ordinaria en una variable: $W = \\int_{t_1}^{t_2} \\vec{F}(\\vec{r}(t))\\cdot\\vec{v}(t)\\,dt$. En coordenadas cartesianas esto equivale a sumar tres integrales separadas $\\int F_x\\,dx + \\int F_y\\,dy + \\int F_z\\,dz$.',
          'En un sistema de varias partículas o en un cuerpo deformable, conviene distinguir entre el trabajo realizado sobre el centro de masa (denominado a veces pseudotrabajo: $\\int (\\sum \\vec{F}_{\\text{ext}})\\cdot d\\vec{R}_{\\text{cm}} = \\Delta K_{\\text{cm}}$) y el trabajo termodinámico real, que se evalúa con el desplazamiento del punto exacto donde se aplica cada fuerza. Cuando una persona salta verticalmente, la fuerza normal del suelo no se desplaza ($W_{\\text{real}} = 0$), pero el centro de masa sí sube gracias a la conversión interna de energía química muscular en energía cinética y potencial (Sherwood y Bernard, 1984).',
          'Para fuerzas elásticas no lineales (como cables poliméricos o resortes progresivos de suspensión donde $F_x = -k_1 x - k_3 x^3$), el principio integral sigue intacto: el área bajo la curva $F_x(x)$ entrega el trabajo almacenado sin requerir linealidad.',
        ],
        extraEquations: [
          {
            label: 'Integral cartesiana y trabajo sobre el centro de masa',
            latex: 'W = \\int_{\\mathcal{C}} (F_x\\,dx + F_y\\,dy + F_z\\,dz),\\qquad \\int \\left(\\sum\\vec{F}_{\\text{ext}}\\right)\\cdot d\\vec{R}_{\\text{cm}} = \\Delta\\!\\left(\\tfrac{1}{2}M v_{\\text{cm}}^2\\right)',
            note: 'El teorema del centro de masa no contabiliza cambios de energía interna o rotacional.',
          },
        ],
      },
      'sec-4-2': {
        extraParagraphs: [
          'Aunque la energía cinética $K = \\frac{1}{2}m v^2$ es un escalar siempre no negativo, su valor depende del marco de referencia inercial desde el que se mide la velocidad. En el tren de un observador en movimiento, una maleta sobre el asiento tiene $K\' = 0$, mientras desde el andén posee $K = \\frac{1}{2}m V^2$. Sin embargo, la validez del teorema $W_{\\text{neto}} = \\Delta K$ es invariante ante transformaciones de Galileo: tanto $W_{\\text{neto}}$ como $\\Delta K$ cambian en exactamente la misma cantidad $\\vec{V}\\cdot\\Delta\\vec{p}$ al cambiar de observador inercial.',
          'En la física de partículas y aceleradores, cuando la rapidez supera el $10\\%$ de la velocidad de la luz ($v > 0.1\\,c$), la fórmula newtoniana $\\frac{1}{2}m v^2$ subestima la energía cinética y debe sustituirse por la forma relativista $K = (\\gamma - 1) m c^2$ que se desarrolla en el Capítulo 17.',
          'El teorema trabajo-energía ofrece una ventaja metodológica inmediata frente a la Segunda Ley vectorial cuando la fuerza varía con la posición a lo largo de una trayectoria curva sin fricción (como una cuenta que desliza por un alambre parabólico o un péndulo): las fuerzas normales de ligadura son siempre perpendiculares al desplazamiento instantáneo $d\\vec{r}$ y realizan trabajo exactamente nulo. De este modo, el problema vectorial con aceleración variable se convierte en una ecuación escalar algebraica que relaciona directamente las rapideces inicial y final sin necesidad de calcular en ningún paso la fuerza normal desconocida.',
        ],
        extraExamples: [
          {
            id: 'ex-4-2b',
            number: 'Ejemplo 4.1B',
            title: 'Trabajo a lo largo de dos caminos distintos para una fuerza no conservativa',
            statement:
              'Sobre una partícula en el plano $xy$ actúa el campo de fuerzas $\\vec{F}(x, y) = (2 y\\,\\hat{i} + x\\,\\hat{j})\\ \\text{N/m}$. Calcula el trabajo para ir del origen $(0, 0)$ al punto $(2, 2)\\ \\text{m}$ por dos caminos: (a) la diagonal recta $y = x$, y (b) el camino quebrado $(0, 0) \\to (2, 0) \\to (2, 2)$.',
            steps: [
              {
                title: 'Evaluar la integral sobre la diagonal $y = x$',
                explanation: 'Sobre $y = x$ se tiene $dy = dx$, por lo que $\\vec{F}\\cdot d\\vec{r} = (2 x + x)\\,dx = 3 x\\,dx$.',
                latex: 'W_a = \\int_0^2 3 x\\,dx = \\left[\\frac{3}{2}x^2\\right]_0^2 = 6.0\\ \\text{J}',
              },
              {
                title: 'Evaluar la integral sobre el camino quebrado',
                explanation: 'En el tramo horizontal $y = 0 \\implies F_x = 0$ ($W_1 = 0$). En el tramo vertical $x = 2$, $F_y = 2\\ \\text{N}$ a lo largo de $\\Delta y = 2\\ \\text{m}$.',
                latex: 'W_b = 0 + \\int_0^2 2\\,dy = 4.0\\ \\text{J} \\neq W_a',
              },
            ],
            finalAnswerLatex: 'W_a = 6.0\\ \\text{J} \\neq W_b = 4.0\\ \\text{J}\\quad (\\vec{F}\\ \\text{es no conservativa})',
          },
        ],
      },
      'sec-4-3': {
        extraParagraphs: [
          'En cálculo vectorial, la condición necesaria y suficiente para que un campo de fuerzas diferenciable $\\vec{F}(\\vec{r})$ definido en una región simplemente conexa sea conservativo es que su rotacional sea idénticamente nulo: $\\nabla\\times\\vec{F} = \\vec{0}$. En dos dimensiones, esta condición se verifica comprobando en un solo paso que $\\partial F_x / \\partial y = \\partial F_y / \\partial x$. En el Ejemplo 4.1B, $\\partial F_x/\\partial y = 2 \\neq \\partial F_y/\\partial x = 1$, anticipando inmediatamente que el trabajo depende del camino.',
          'Las gráficas de energía potencial $U(x)$ permiten predecir cualitativamente toda la dinámica unidimensional sin resolver ninguna ecuación diferencial. Para una energía mecánica fija $E$, la energía cinética disponible es la distancia vertical $K(x) = E - U(x) \\ge 0$. Las intersecciones donde $U(x) = E$ son los puntos de retorno donde la partícula se detiene instantáneamente e invierte su marcha; las regiones con $U(x) > E$ son barreras clásicamente prohibidas.',
          'Los puntos estacionarios donde $dU/dx = 0$ representan posiciones de equilibrio: si $d^2U/dx^2 > 0$ (mínimo local), un pequeño desplazamiento origina una fuerza restauradora que devuelve la partícula al equilibrio (equilibrio estable, base de las oscilaciones armónicas del Capítulo 7); si $d^2U/dx^2 < 0$ (máximo local), cualquier perturbación aleja el cuerpo (equilibrio inestable); si $U$ es plana, el equilibrio es indiferente.',
        ],
        extraEquations: [
          {
            label: 'Criterio del rotacional y estabilidad de equilibrio',
            latex: '\\nabla\\times\\vec{F} = \\vec{0},\\qquad \\left.\\frac{dU}{dx}\\right|_{x_0} = 0,\\quad \\left.\\frac{d^2 U}{dx^2}\\right|_{x_0} > 0\\ \\text{(estable)}',
            note: 'El potencial interatómico de Lennard-Jones $U(r) = 4\\varepsilon[(\\sigma/r)^{12} - (\\sigma/r)^6]$ modela enlaces moleculares mediante un pozo estable asimétrico.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 4.2',
            diagram: 'diag-ch4-potential-well',
            alt: 'Curva de energía potencial unidimensional con pozos estables, máximo inestable y puntos de retorno',
            caption:
              'Lectura dinámica de un paisaje de potencial $U(x)$: para una energía total $E$ dada, la partícula oscila atrapada entre dos puntos de retorno donde $E = U(x)$ y no puede penetrar las regiones donde $U(x) > E$.',
          },
        ],
      },
      'sec-4-4': {
        extraParagraphs: [
          'En sistemas de transporte y generación eléctrica también se utiliza con frecuencia el kilowatt-hora ($1\\ \\text{kWh} = 3.6 \\times 10^6\\ \\text{J}$), unidad de energía (no de potencia) que resulta de sostener $1000\\ \\text{W}$ durante $3600\\ \\text{s}$. En motores térmicos y maquinaria industrial se mantiene asimismo el caballo de vapor ($1\\ \\text{hp} \\approx 745.7\\ \\text{W}$).',
          'Cuando un motor entrega potencia constante $P_0$ a un vehículo de masa $m$ partiendo del reposo sin resistencias, la integración de $P_0\\,dt = m v\\,dv$ demuestra que la rapidez crece con la raíz cuadrada del tiempo, $v(t) = \\sqrt{2 P_0 t / m}$, mientras la aceleración $a(t) = P_0 / (m v)$ decrece conforme aumenta la velocidad, explicando por qué la aceleración inicial de un automóvil está limitada por la tracción de los neumáticos y a altas velocidades por la potencia del motor.',
          'En presencia de resistencia aerodinámica cuadrática ($F_d = \\frac{1}{2}\\rho C_d A v^2$), mantener una velocidad de crucero constante $v$ requiere una potencia proporcional al cubo de la rapidez: $P_{\\text{aire}} = F_d v = \\frac{1}{2}\\rho C_d A v^3$. Reducir la velocidad en autopista de $120\\ \\text{km/h}$ a $95\\ \\text{km/h}$ disminuye la potencia aerodinámica requerida a casi la mitad, ilustrando el impacto directo de la física mecánica sobre el consumo de combustible y la autonomía de vehículos eléctricos.',
        ],
        extraFigures: [
          {
            number: 'Figura 4.3',
            src: '/src/assets/images/ch7_harmonic_oscillator_1797518377557.jpg',
            alt: 'Resorte helicoidal de acero suspendiendo pesas calibradas de latón sobre soporte oscuro',
            caption:
              'Almacenamiento de energía potencial elástica $U_e = \\frac{1}{2}k x^2$ en un resorte metálico helicoidal dentro del régimen lineal de Hooke.',
          },
        ],
      },
    },
    extraSections: [
      {
        id: 'sec-4-5',
        number: '4.5',
        title: 'Potenciales moleculares, balance con disipación y eficiencia mecánica',
        paragraphs: [
          'El formalismo de energía potencial trasciende los resortes y planos inclinados para describir enlaces químicos y propiedades mecánicas de los sólidos. El potencial de Lennard-Jones $U(r) = 4\\varepsilon[(\\sigma/r)^{12} - (\\sigma/r)^6]$ modela la interacción entre dos átomos neutros (como argón): el término atractivo $-(\\sigma/r)^6$ refleja las fuerzas de dispersión de van der Waals y el término repulsivo $+(\\sigma/r)^{12}$ impide el solapamiento de las capas electrónicas. Al igualar $dU/dr = 0$ se obtiene la distancia de equilibrio $r_0 = 2^{1/6}\\sigma \\approx 1.122\\,\\sigma$ y la energía de disociación $-U(r_0) = \\varepsilon$.',
          'Desarrollar $U(r)$ alrededor de $r_0$ explica tanto la elasticidad lineal de los metales (la curvatura $U\'\'(r_0)$ determina el módulo de Young) como la dilatación térmica del Capítulo 10: como la pared repulsiva para $r < r_0$ es mucho más empinada que la cola atractiva para $r > r_0$, al aumentar la energía vibratoria $E$ el punto medio entre los dos puntos de retorno se desplaza hacia radios mayores, expandiendo el cristal.',
          'Cuando actúan simultáneamente fuerzas conservativas y fuerzas disipativas (como la fricción cinética o el arrastre viscoso), el balance energético completo adopta la forma $K_f + U_f = K_i + U_i + W_{\\text{ext}} - \\Delta E_{\\text{th}}$, donde $\\Delta E_{\\text{th}} = \\int f_k\\,ds > 0$ cuantifica la energía mecánica convertida irreversiblemente en energía térmica en las superficies de contacto. En ingeniería, la eficiencia mecánica $\\eta = W_{\\text{útil}} / W_{\\text{ent}} \\in (0, 1)$ mide la fracción de energía aportada que sobrevive a esas pérdidas disipativas.',
        ],
        equations: [
          {
            label: 'Potencial de Lennard-Jones y balance energético completo con fricción',
            latex: 'U(r) = 4\\varepsilon\\left[\\left(\\frac{\\sigma}{r}\\right)^{12} - \\left(\\frac{\\sigma}{r}\\right)^6\\right], \\qquad \\Delta K + \\Delta U + \\Delta E_{\\text{th}} = W_{\\text{ext}}',
            note: 'El mínimo estable se encuentra en $r_0 = 2^{1/6}\\sigma$ con profundidad $\\varepsilon$.',
          },
        ],
        table: {
          caption: 'Tabla 4.1 · Campos conservativos frecuentes y sus funciones de energía potencial',
          headers: ['Interacción', 'Fuerza $\\vec{F}$', 'Energía potencial $U$', 'Nivel de referencia $U = 0$'],
          latexColumns: [1, 2],
          rows: [
            ['Gravedad uniforme', '-m g\\,\\hat{j}', 'm g y', 'Plano arbitrario $y = 0$'],
            ['Resorte lineal (Hooke)', '-k x\\,\\hat{i}', '\\frac{1}{2}k x^2', 'Longitud natural sin deformar'],
            ['Gravitación universal', '-\\frac{G M m}{r^2}\\hat{e}_r', '-\\frac{G M m}{r}', 'Separación infinita $r \\to \\infty$'],
            ['Interacción de Coulomb', '\\frac{k_e q_1 q_2}{r^2}\\hat{e}_r', '\\frac{k_e q_1 q_2}{r}', 'Separación infinita $r \\to \\infty$'],
          ],
        },
        example: {
          id: 'ex-4-5',
          number: 'Ejemplo 4.5',
          title: 'Compresión de un resorte tras descender por una rampa con fricción',
          statement:
            'Un bloque de $m = 2.0\\ \\text{kg}$ se suelta desde el reposo en una rampa lisa desde una altura $h = 1.50\\ \\text{m}$, recorre un tramo plano rugoso de longitud $d = 2.00\\ \\text{m}$ con $\\mu_k = 0.25$ y comprime un resorte horizontal de rigidez $k = 400\\ \\text{N/m}$ (en zona lisa). Calcula la compresión máxima $x_{\\max}$ del resorte.',
          steps: [
            {
              title: 'Plantear el balance energético entre la cima y la compresión máxima',
              explanation: 'En ambos extremos la rapidez es nula ($K_i = K_f = 0$), por lo que $mgh = \\mu_k m g d + \\frac{1}{2}k x_{\\max}^2$.',
              latex: 'm g h - \\mu_k m g d = \\frac{1}{2}k x_{\\max}^2',
            },
            {
              title: 'Evaluar las energías y despejar $x_{\\max}$',
              explanation: 'La energía inicial vale $29.43\\ \\text{J}$ y la disipación por fricción vale $9.81\\ \\text{J}$, dejando $19.62\\ \\text{J}$ para el resorte.',
              latex: 'x_{\\max} = \\sqrt{\\frac{2(19.62\\ \\text{J})}{400\\ \\text{N/m}}} = 0.313\\ \\text{m} = 31.3\\ \\text{cm}',
            },
          ],
          finalAnswerLatex: 'x_{\\max} = 31.3\\ \\text{cm}',
        },
        conceptCheck: {
          id: 'cc-4-5',
          question:
            'Si un automóvil duplica su rapidez de crucero en carretera plana y el arrastre aerodinámico cuadrático domina sobre la resistencia a la rodadura, ¿por qué factor aumenta la potencia requerida para mantener esa rapidez?',
          options: ['Por un factor $2$', 'Por un factor $4$', 'Por un factor $6$', 'Por un factor $8$'],
          correctIndex: 3,
          explanations: [
            'Un factor $2$ correspondería a una fuerza resistente constante independiente de $v$.',
            'Un factor $4$ es el incremento de la fuerza de arrastre $F_d \\propto v^2$, pero no de la potencia.',
            'No existe dependencia de factor $6$.',
            'Correcto: como $F_d \\propto v^2$ y $P = F_d v \\propto v^3$, duplicar la rapidez multiplica la potencia por $2^3 = 8$.',
          ],
        },
      },
    ],
    extraCommonErrors: [
      {
        wrong: 'Confundir el kilowatt-hora (kWh) con una unidad de potencia.',
        why: 'El kilowatt es potencia (J/s); al multiplicarlo por horas (s) se cancela el tiempo y queda energía en joules ($3.6\\ \\text{MJ}$).',
        fix: 'Comprueba las dimensiones: potencia $= [\\text{M L}^2\\text{T}^{-3}]$ (W); energía $= [\\text{M L}^2\\text{T}^{-2}]$ (J o kWh).',
      },
      {
        wrong: 'Olvidar que la energía potencial elástica $U_e = \\frac{1}{2}k x^2$ se mide siempre desde la longitud natural del resorte, no desde una posición arbitraria.',
        why: 'A diferencia de $mgy$ (que es lineal), cambiar el origen en una función cuadrática modifica las diferencias $\\Delta U_e$.',
        fix: 'Mide $x$ estrictamente como el estiramiento o compresión respecto a la longitud sin tensión $L_0$.',
      },
    ],
    extraReferences: [
      { id: 'ref-4-7', citation: 'Sherwood, B. A., & Bernard, W. H. (1984). Work and heat transfer in the presence of sliding friction. Am. J. Phys., 52(11), 1001–1007.' },
      { id: 'ref-4-8', citation: 'French, A. P. (1971). Newtonian Mechanics, Cap. 10 (Work and Energy). W. W. Norton.' },
    ],
  },

  /* ==========================================================================
   * CAPÍTULO 05 — EXPANSIÓN (≥ 2.3× contenido + 3 figuras incl. giroscopio)
   * ========================================================================== */
  'mech-momentum-rotation': {
    readingMinutes: 32,
    sectionPatches: {
      'sec-5-1': {
        extraParagraphs: [
          'En colisiones bidimensionales entre dos cuerpos (como bolas de billar o dispersión de partículas subatómicas), la conservación del momento lineal aporta dos ecuaciones escalares independientes ($\\sum p_{x,i} = \\sum p_{x,f}$ y $\\sum p_{y,i} = \\sum p_{y,f}$). Si la colisión es elástica entre dos masas iguales con una inicialmente en reposo ($m_1 = m_2$, $\\vec{v}_2 = \\vec{0}$), elevar al cuadrado $\\vec{v}_1 = \\vec{v}_1\' + \\vec{v}_2\'$ y compararlo con $v_1^2 = v_1\'^2 + v_2\'^2$ implica $\\vec{v}_1\'\\cdot\\vec{v}_2\' = 0$: las trayectorias salientes forman siempre exactamente $90^\\circ$ salvo en un choque frontal exacto.',
          'El concepto de impulso explica el diseño de zonas de deformación programada en automóviles, cascos y bolsas de aire. En un choque frontal desde una rapidez dada hasta el reposo, el cambio de momento $\\Delta\\vec{p}$ está fijado por la masa y la velocidad inicial; alargar la duración del impacto $\\Delta t$ de $10\\ \\text{ms}$ a $100\\ \\text{ms}$ reduce la fuerza media $F_{\\text{prom}} = |\\Delta p| / \\Delta t$ por un factor de diez, manteniéndola por debajo del umbral de lesión.',
          'En el marco del centro de masa, la energía cinética total del sistema de dos cuerpos se separa exactamente en dos términos según el teorema de König: $K_{\\text{tot}} = \\frac{1}{2}(m_1 + m_2)V_{\\text{cm}}^2 + \\frac{1}{2}\\mu v_{\\text{rel}}^2$, donde $\\mu = m_1 m_2 / (m_1 + m_2)$ es la masa reducida. El primer término jamás puede disiparse en un choque aislado porque $V_{\\text{cm}}$ es constante; la máxima energía convertible en calor o deformación es exactamente $\\frac{1}{2}\\mu v_{\\text{rel}}^2$, y se pierde entera cuando $e = 0$ (Kleppner y Kolenkow, 2014).',
        ],
        extraEquations: [
          {
            label: 'Teorema de König y disipación exacta en colisión 1D',
            latex: '\\Delta K = -\\frac{1}{2}\\mu(1 - e^2)(v_1 - v_2)^2,\\qquad \\mu = \\frac{m_1 m_2}{m_1 + m_2}',
            note: 'Muestra de inmediato que $\\Delta K = 0$ si y solo si $e = 1$ o $v_1 = v_2$.',
          },
        ],
      },
      'sec-5-2': {
        extraParagraphs: [
          'Para cuerpos compuestos formados por subpiezas geométricas o piezas con cavidades perforadas, el centro de masa se calcula por superposición asignando masa negativa a los huecos recortados respecto a la pieza maciza original. Este recurso evita integrales de volumen sobre fronteras irregulares.',
          'Cuando un proyectil explota en vuelo por acción de una carga interna, los fragmentos se dispersan en todas direcciones, pero el centro de masa conjunto continúa recorriendo exactamente la misma parábola original hasta que el primer fragmento golpea el suelo y aparecen nuevas fuerzas externas.',
          'En biomecánica del salto de altura (técnica Fosbury), el atleta arquea la espalda al pasar sobre el listón de manera que su centro de masa pasa realmente varios centímetros por debajo de la barra mientras cada segmento corporal cruza por encima. Este ejemplo ilustra que el centro de masa es un promedio geométrico ponderado que no tiene por qué coincidir con ningún punto material del cuerpo, igual que ocurre en un anillo hueco o en una escuadra metálica en forma de L.',
        ],
        extraExamples: [
          {
            id: 'ex-5-2b',
            number: 'Ejemplo 5.2',
            title: 'Centro de masa de una placa semicircular homogénea',
            statement:
              'Calcula la posición del centro de masa de una lámina delgada semicircular uniforme de radio $R$ situada en el semiplano $y \\ge 0$.',
            steps: [
              {
                title: 'Usar simetría en $x$ e integrar en coordenadas polares para $y$',
                explanation: 'Por simetría $x_{\\text{cm}} = 0$. Con densidad superficial $\\sigma = M / (\\frac{1}{2}\\pi R^2)$, el elemento de área es $dA = r\\,dr\\,d\\theta$ y $y = r\\sin\\theta$.',
                latex: 'y_{\\text{cm}} = \\frac{1}{\\frac{1}{2}\\pi R^2}\\int_0^\\pi \\sin\\theta\\,d\\theta \\int_0^R r^2\\,dr = \\frac{2}{\\pi R^2}(2)\\left(\\frac{R^3}{3}\\right)',
              },
            ],
            finalAnswerLatex: 'x_{\\text{cm}} = 0,\\quad y_{\\text{cm}} = \\frac{4 R}{3\\pi} \\approx 0.424\\,R',
          },
        ],
      },
      'sec-5-3': {
        extraParagraphs: [
          'En una rueda que rueda sin deslizar, la velocidad de cualquier punto sobre el borde es la suma vectorial de la traslación del centro $\\vec{v}_{\\text{cm}}$ y la rotación $\\vec{\\omega}\\times\\vec{r}\'$ respecto al centro. Como consecuencia, el punto más bajo en contacto con el suelo tiene velocidad instantánea cero, el centro avanza a $v_{\\text{cm}}$ y el punto superior de la llanta avanza a $2 v_{\\text{cm}}$, hecho visible en fotografías con obturación lenta donde los radios superiores salen más borrosos que los inferiores.',
          'Existe también el teorema de los ejes perpendiculares, válido exclusivamente para láminas planas delgadas situadas en el plano $xy$: $I_z = I_x + I_y$. Por ejemplo, para un disco plano uniforme con $I_z = \\frac{1}{2}M R^2$, la simetría $I_x = I_y$ entrega en un paso el momento de inercia respecto a un diámetro: $I_x = \\frac{1}{4}M R^2$.',
          'Si un cuerpo rígido gira bajo un torque neto $\\tau_z(\\theta)$, el trabajo rotacional es $W = \\int_{\\theta_1}^{\\theta_2} \\tau_z\\,d\\theta = \\Delta(\\frac{1}{2}I\\omega^2)$ y la potencia instantánea entregada a un eje rotatorio es $P = \\tau_z\\omega_z$, ecuación fundamental en el diseño de cajas de cambios y transmisiones mecánicas.',
        ],
        extraEquations: [
          {
            label: 'Teorema de ejes perpendiculares y potencia rotacional',
            latex: 'I_z = I_x + I_y\\ \\text{(lámina plana)},\\qquad P = \\tau_z\\,\\omega_z',
            note: 'En transmisiones con relación de engranajes, reducir $\\omega$ multiplica proporcionalmente el torque disponible $\\tau$.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 5.2',
            diagram: 'diag-ch5-cm-rolling',
            alt: 'Descomposición del campo de velocidades en rodadura sin deslizamiento: traslación pura más rotación pura',
            caption:
              'Superposición cinemática en rodadura pura ($v_{\\text{cm}} = \\omega R$): el punto de contacto queda instantáneamente en reposo (actuando como eje instantáneo de rotación) mientras la cima del aro se desplaza a $2 v_{\\text{cm}}$.',
          },
        ],
      },
      'sec-5-4': {
        extraParagraphs: [
          'El carácter vectorial de $\\vec{L}$ produce efectos contraintuitivos en tres dimensiones como la precesión giroscópica. Si un volante de inercia $I$ gira rápidamente a velocidad angular $\\vec{\\omega}_s$ alrededor de su eje horizontal apoyado en un pivote a distancia $d$ de su centro de masa, el peso genera un torque horizontal $\\vec{\\tau} = \\vec{d}\\times m\\vec{g}$ perpendicular a $\\vec{L}$. En lugar de caer verticalmente, el vector $\\vec{L}$ cambia de dirección siguiendo $d\\vec{L} = \\vec{\\tau}\\,dt$ y el eje del giroscopio describe un cono horizontal con velocidad angular de precesión $\\Omega_p = m g d / (I \\omega_s)$ (en la aproximación de giro rápido $I\\omega_s \\gg I_\\perp\\Omega_p$).',
          'Esta estabilidad direccional del momento angular se utiliza en volantes de reacción de satélites, brújulas giroscópicas náuticas y sistemas inerciales de navegación aeronáutica. Incluso una partícula en movimiento rectilíneo uniforme posee un momento angular constante no nulo respecto a cualquier origen fuera de su recta de trayectoria: $L = m v b$, donde $b$ es el parámetro de impacto perpendicular.',
        ],
        extraEquations: [
          {
            label: 'Precesión giroscópica de giro rápido',
            latex: '\\Omega_p = \\frac{m g d}{I\\,\\omega_s}',
            note: 'Cuanto mayor es la rapidez de giro $\\omega_s$, menor es la tasa de precesión y más rígido resulta el eje del giroscopio.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 5.3',
            src: '/src/assets/images/ch5_gyroscope_rotation_1797518373642.jpg',
            alt: 'Giroscopio de laboratorio en latón mecanizado montado en anillos cardán de acero',
            caption:
              'Giroscopio de precisión montado en suspensión cardánica de baja fricción: en ausencia de torques externos netos, la conservación de $\\vec{L}$ mantiene fija en el espacio la orientación del eje del rotor.',
          },
        ],
      },
    },
    extraSections: [
      {
        id: 'sec-5-5',
        number: '5.5',
        title: 'Equilibrio de cuerpos rígidos, transición a rodadura pura y estabilidad rotacional',
        paragraphs: [
          'Para que un cuerpo rígido permanezca en equilibrio estático completo deben cumplirse simultáneamente seis ecuaciones escalares: tres de equilibrio traslacional ($\\sum \\vec{F} = \\vec{0}$) y tres de equilibrio rotacional ($\\sum \\vec{\\tau}_O = \\vec{0}$). Un teorema útil simplifica la elección del pivote: cuando $\\sum \\vec{F} = \\vec{0}$, el torque neto respecto a cualquier origen $O\'$ es idéntico al torque respecto a $O$, por lo que conviene elegir el punto de momentos justo donde concurren varias fuerzas desconocidas (como una bisagra o articulación) para eliminarlas de un solo paso.',
          'Al lanzar una bola de boliche por una pista horizontal con rapidez inicial $v_0$ sin rotación ($\\omega_0 = 0$), el contacto inicialmente desliza y la fricción cinética $f_k = \\mu_k M g$ cumple un doble papel simultáneo: frena la traslación del centro de masa ($a_{\\text{cm}} = -\\mu_k g$) y ejerce un torque positivo alrededor del centro que acelera la rotación angular ($\\alpha = \\mu_k M g R / I_{\\text{cm}}$). El deslizamiento cesa en el instante exacto en que $v_{\\text{cm}}(t) = \\omega(t)R$. Para una esfera maciza ($I = \\frac{2}{5}MR^2$), esto ocurre en $t_r = 2 v_0 / (7\\mu_k g)$ con rapidez final $v_f = \\frac{5}{7}v_0$, disipando exactamente $2/7$ de la energía cinética inicial sin importar el valor de $\\mu_k$.',
          'En tres dimensiones, todo sólido rígido posee tres ejes principales ortogonales con momentos de inercia $I_1 < I_2 < I_3$. Las ecuaciones de Euler para un cuerpo libre de torques demuestran el teorema del eje intermedio (efecto Dzhanibekov): la rotación alrededor del eje de menor inercia ($I_1$) y del eje de mayor inercia ($I_3$) es dinámicamente estable, mientras que girar alrededor del eje intermedio ($I_2$) es exponencialmente inestable y hace que el cuerpo vuelque periódicamente $180^\\circ$ en el aire (observable al lanzar una raqueta de tenis o un teléfono móvil en el aire).',
        ],
        equations: [
          {
            label: 'Transición de deslizamiento a rodadura pura en una bola ($I = c M R^2$)',
            latex: 'v_f = \\frac{v_0}{1 + c}, \\qquad t_r = \\frac{c\\,v_0}{(1 + c)\\mu_k g}, \\qquad \\frac{|\\Delta K|}{K_0} = \\frac{c}{1 + c}',
            note: 'Para un aro ($c = 1$) se pierde el $50\\%$ de $K_0$; para una esfera maciza ($c = 2/5$) se pierde el $28.6\\%$.',
          },
        ],
        example: {
          id: 'ex-5-5',
          number: 'Ejemplo 5.5',
          title: 'Escalera apoyada contra una pared lisa y suelo rugoso',
          statement:
            'Una escalera uniforme de masa $M = 12\\ \\text{kg}$ y longitud $L = 4.0\\ \\text{m}$ se apoya formando un ángulo $\\theta = 60^\\circ$ con el suelo horizontal ($\\mu_s = 0.40$) contra una pared vertical sin fricción. Determina la fuerza normal de la pared $N_p$ y comprueba si la escalera resbala.',
          steps: [
            {
              title: 'Aplicar equilibrio rotacional respecto al apoyo en el suelo',
              explanation: 'Elegir el pie de la escalera como pivote elimina la normal del suelo $N_s$ y la fricción estática $f_s$.',
              latex: 'N_p (L\\sin\\theta) - M g\\left(\\frac{L}{2}\\cos\\theta\\right) = 0 \\implies N_p = \\frac{M g}{2\\tan\\theta}',
            },
            {
              title: 'Comparar $f_s = N_p$ con el límite máximo $\\mu_s N_s = \\mu_s M g$',
              explanation: 'Evaluamos $N_p$ con $\\tan 60^\\circ = 1.732$ y verificamos $f_s \\le \\mu_s M g$.',
              latex: 'f_s = N_p = \\frac{12(9.81)}{2(1.732)} = 34.0\\ \\text{N} \\le \\mu_s M g = 0.40(117.7) = 47.1\\ \\text{N}',
            },
          ],
          finalAnswerLatex: 'N_p = 34.0\\ \\text{N} < 47.1\\ \\text{N}\\quad (\\text{no resbala})',
        },
        conceptCheck: {
          id: 'cc-5-5',
          question:
            'Un aro hueco, un cilindro macizo y una esfera maciza (todos con la misma masa y radio) se sueltan simultáneamente desde el reposo por un plano inclinado rodando sin deslizar. ¿Cuál llega primero a la base?',
          options: [
            'El aro hueco ($c = 1$)',
            'El cilindro macizo ($c = 1/2$)',
            'La esfera maciza ($c = 2/5$)',
            'Llegan exactamente al mismo tiempo',
          ],
          correctIndex: 2,
          explanations: [
            'El aro concentra toda su masa en el borde ($c = 1$), reteniendo la mayor fracción en energía rotacional y acelerando menos.',
            'El cilindro macizo ($c = 1/2$) acelera como $\\frac{2}{3}g\\sin\\theta$, menos que la esfera.',
            'Correcto: la aceleración traslacional es $a = g\\sin\\theta / (1 + c)$. Como la esfera maciza tiene el menor factor geométrico $c = 2/5$, obtiene la mayor aceleración ($\\frac{5}{7}g\\sin\\theta$) y llega primero.',
            'La masa y el radio se cancelan, pero el factor de distribución geométrica $c = I/(MR^2)$ sí decide la carrera.',
          ],
        },
      },
    ],
    extraCommonErrors: [
      {
        wrong: 'Aplicar el teorema de ejes perpendiculares $I_z = I_x + I_y$ a una esfera o cilindro tridimensional.',
        why: 'La prueba requiere $z = 0$ para todos los elementos de masa, lo cual solo se cumple en una lámina plana delgada.',
        fix: 'Usa $I_z = I_x + I_y$ exclusivamente para placas planas y recurre a integración directa o tablas para sólidos 3D.',
      },
      {
        wrong: 'Suponer que la fricción estática en rodadura pura sin deslizar disipa energía mecánica.',
        why: 'El punto de contacto tiene velocidad instantánea cero respecto al suelo, de modo que la potencia instantánea $\\vec{f}_s\\cdot\\vec{v}_{\\text{contacto}} = 0$ y la energía mecánica se conserva.',
        fix: 'Distingue la fricción estática de rodadura (conserva $E$ y transfiere energía entre traslación y rotación) de la fricción cinética con deslizamiento (disipa calor).',
      },
    ],
    extraReferences: [
      { id: 'ref-5-extra-1', citation: 'Cross, R. (2016). Rolling without slipping and sliding to rolling transitions. Eur. J. Phys., 37(5), 055001.' },
    ],
  },

  /* ==========================================================================
   * CAPÍTULO 06 — EXPANSIÓN (≥ 2.3× contenido + 3 figuras)
   * ========================================================================== */
  'gravitation-orbits': {
    readingMinutes: 30,
    sectionPatches: {
      'sec-6-1': {
        extraParagraphs: [
          'Dentro de una esfera maciza de densidad uniforme $\\rho$ y radio $R$, el teorema de la corteza implica que la capa exterior a un radio $r < R$ no ejerce fuerza neta, mientras la esfera interior de masa $M_{\\text{int}} = M (r/R)^3$ atrae como una masa puntual en el centro. Por tanto, el campo gravitatorio interno crece linealmente desde cero en el centro: $g(r) = (G M / R^3)\\,r$. Un túnel rectilíneo ideal sin fricción a través de un planeta homogéneo produciría un movimiento armónico simple de periodo $T = 2\\pi\\sqrt{R^3 / (G M)} \\approx 84.4\\ \\text{min}$ en la Tierra, idéntico al de una órbita rasante superficial.',
          'Las mareas oceánicas no se deben a la intensidad absoluta de la gravedad lunar sino a su *gradiente* espacial a través del diámetro terrestre: el agua en el hemisferio más cercano a la Luna experimenta una atracción mayor que el centro terrestre, y el agua en el lado opuesto experimenta una atracción menor, generando dos protuberancias de marea opuestas cuya aceleración diferencial escala como $2 G M_{\\text{Luna}} R_\\oplus / d^3$. Por esta dependencia cúbica inversa $1/d^3$, las mareas lunares duplican en amplitud a las mareas solares aunque el Sol ejerza una fuerza gravitatoria global mucho mayor sobre la Tierra.',
        ],
        extraEquations: [
          {
            label: 'Campo gravitatorio interno y aceleración de marea',
            latex: 'g_{\\text{int}}(r) = \\frac{G M}{R^3}\\,r\\ (r \\le R),\\qquad a_{\\text{marea}} \\approx \\frac{2 G M_{\\text{ext}} R_\\oplus}{d^3}',
            note: 'El límite de Roche marca la distancia donde la fuerza de marea supera la autogravedad de un satélite, originando anillos planetarios.',
          },
        ],
      },
      'sec-6-2': {
        extraParagraphs: [
          'En rigor, dos cuerpos de masas comparables $m_1$ y $m_2$ (como una estrella binaria o el sistema Plutón-Caronte) orbitan ambos alrededor de su centro de masa común. Reducir el problema de dos cuerpos al problema equivalente de un solo cuerpo mediante la masa reducida $\\mu_r = m_1 m_2 / (m_1 + m_2)$ corrige la tercera ley de Kepler reemplazando $M$ por la masa total: $T^2 = \\frac{4\\pi^2}{G(m_1 + m_2)}a^3$.',
          'En el problema central inverso al cuadrado existe además una constante vectorial adicional conservada (el vector de Laplace-Runge-Lenz) que fija la orientación del eje mayor en el espacio y explica por qué las órbitas newtonianas de dos cuerpos se cierran exactamente sobre sí mismas sin precesión. Pequeñas desviaciones del potencial $1/r$, como las perturbaciones planetarias y la curvatura relativista del espacio-tiempo de Einstein, producen la precesión secular del perihelio de Mercurio ($43\'\'$ por siglo atribuibles a la relatividad general).',
        ],
        extraEquations: [
          {
            label: 'Tercera ley exacta para sistema binario de dos cuerpos',
            latex: 'T^2 = \\frac{4\\pi^2}{G(m_1 + m_2)}\\,a^3',
            note: 'Aquí $a = a_1 + a_2$ es el semieje mayor de la órbita relativa.',
          },
        ],
      },
      'sec-6-3': {
        extraParagraphs: [
          'Combinando la energía mecánica con la conservación del momento angular $L = m r^2 \\dot{\\theta}$ se puede proyectar todo el movimiento orbital a una ecuación radial unidimensional controlada por el potencial efectivo $U_{\\text{eff}}(r) = -G M m / r + L^2 / (2 m r^2)$. El segundo término actúa como una barrera centrífuga repulsiva $1/r^2$ que impide que una partícula con $L \\neq 0$ colapse al origen; el mínimo de $U_{\\text{eff}}(r)$ corresponde exactamente a la órbita circular estable $r_c = L^2 / (G M m^2)$.',
          'El teorema del virial establece que para cualquier sistema ligado bajo un potencial $1/r$, el promedio temporal de la energía cinética cumple $\\langle K \\rangle = -\\frac{1}{2}\\langle U \\rangle$, y la energía total promedio es $E = -\\langle K \\rangle$. Este resultado explica por qué las estrellas en contracción gravitatoria se calientan al irradiar energía hacia el espacio (capacidad calorífica gravitatoria negativa) y permite estimar la masa total de cúmulos de galaxias a partir de la dispersión de velocidades estelares, una de las evidencias originales de la materia oscura.',
        ],
        extraEquations: [
          {
            label: 'Potencial efectivo radial y teorema del virial',
            latex: 'U_{\\text{eff}}(r) = -\\frac{G M m}{r} + \\frac{L^2}{2 m r^2},\\qquad \\langle K \\rangle = -\\frac{1}{2}\\langle U \\rangle',
            note: 'Para cualquier energía negativa por encima del mínimo de $U_{\\text{eff}}$, las dos intersecciones fijan periastro $r_{\\min}$ y apoastro $r_{\\max}$.',
          },
        ],
      },
      'sec-6-4': {
        extraParagraphs: [
          'El coste total de velocidad $\\Delta v = \\Delta v_1 + \\Delta v_2$ de una transferencia de Hohmann entre dos órbitas circulares de radios $r_1$ y $r_2$ se calcula aplicando dos veces la ecuación vis-viva en el periastro y el apoastro de la elipse de transferencia de semieje $a_t = (r_1 + r_2)/2$. El tiempo de vuelo equivale exactamente a medio periodo kepleriano de esa elipse: $t_H = \\pi\\sqrt{a_t^3 / \\mu}$ (cerca de $8.5\\ \\text{meses}$ para un viaje Tierra-Marte).',
          'En el problema restringido de tres cuerpos (como Sol-Tierra-satélite) existen cinco puntos de equilibrio rotante llamados puntos de Lagrange ($L_1$ a $L_5$), donde la suma de las atracciones gravitatorias de ambos astros proporciona exactamente la aceleración centrípeta necesaria para co-rotar con el mismo periodo orbital. El telescopio espacial James Webb opera en una órbita de halo alrededor del punto $L_2$, situado a $1.5\\ \\text{millones de km}$ detrás de la Tierra.',
        ],
        extraEquations: [
          {
            label: 'Impulsos y tiempo de vuelo en transferencia de Hohmann',
            latex: '\\Delta v_1 = \\sqrt{\\frac{\\mu}{r_1}}\\left(\\sqrt{\\frac{2 r_2}{r_1 + r_2}} - 1\\right),\\qquad t_H = \\pi\\sqrt{\\frac{(r_1 + r_2)^3}{8\\mu}}',
            note: 'El segundo impulso en $r_2$ circulariza la órbita final elevando la rapidez hasta $\\sqrt{\\mu/r_2}$.',
          },
        ],
        extraFigures: [
          {
            number: 'Figura 6.2',
            diagram: 'diag-ch6-hohmann-kepler',
            alt: 'Esquema de órbita de transferencia de Hohmann entre dos órbitas circulares coplanares',
            caption:
              'Transferencia orbital de Hohmann: un primer encendido tangencial $\\Delta v_1$ inyecta la nave en una semielipse tangente a ambas órbitas y un segundo impulso $\\Delta v_2$ en el apoastro circulariza la trayectoria en $r_2$.',
          },
          {
            number: 'Figura 6.3',
            src: '/src/assets/images/home_simulators_1797507801184.jpg',
            alt: 'Instrumentos de física clásica y mecánica celeste sobre mesa de laboratorio',
            caption:
              'Modelado gravitatorio: las mismas leyes de conservación de $\\varepsilon$ y $\\vec{h}$ gobiernan tanto satélites artificiales en órbita baja como sondas interplanetarias.',
          },
        ],
        extraExamples: [
          {
            id: 'ex-6-2',
            number: 'Ejemplo 6.2',
            title: 'Transferencia de Hohmann desde órbita baja a geoestacionaria',
            statement:
              'Un satélite orbita circularmente la Tierra a $r_1 = 6671\\ \\text{km}$ ($h_1 = 300\\ \\text{km}$) y debe transferirse a órbita geoestacionaria $r_2 = 42\\,164\\ \\text{km}$ ($\\mu_\\oplus = 3.986\\times 10^{14}\\ \\text{m}^3/\\text{s}^2$). Calcula el primer impulso $\\Delta v_1$ y el tiempo de transferencia $t_H$.',
            steps: [
              {
                title: 'Evaluar la rapidez circular inicial y la rapidez en el perigeo de la elipse',
                explanation: 'Con $v_{c1} = \\sqrt{\\mu_\\oplus/r_1} \\approx 7.730\\ \\text{km/s}$ y $a_t = (r_1 + r_2)/2 = 24\\,417.5\\ \\text{km}$.',
                latex: 'v_{p,t} = \\sqrt{\\mu_\\oplus\\left(\\frac{2}{r_1} - \\frac{1}{a_t}\\right)} \\approx 10.16\\ \\text{km/s} \\implies \\Delta v_1 \\approx 2.43\\ \\text{km/s}',
              },
              {
                title: 'Calcular el tiempo de semielipse',
                explanation: 'Sustituyendo $a_t = 2.44175\\times 10^7\\ \\text{m}$ en $t_H = \\pi\\sqrt{a_t^3 / \\mu_\\oplus}$.',
                latex: 't_H = \\pi\\sqrt{\\frac{(2.44175\\times 10^7)^3}{3.986\\times 10^{14}}} \\approx 18\\,980\\ \\text{s} \\approx 5.27\\ \\text{h}',
              },
            ],
            finalAnswerLatex: '\\Delta v_1 \\approx 2.43\\ \\text{km/s},\\quad t_H \\approx 5.27\\ \\text{h}',
          },
        ],
      },
    },
    extraSections: [
      {
        id: 'sec-6-5',
        number: '6.5',
        title: 'Límite de Roche, asistencia gravitatoria y dinámica galáctica',
        paragraphs: [
          'Cuando un satélite mantenido unido únicamente por su propia gravedad (como un cometa o un satélite fluido de densidad $\\rho_s$) se acerca a un planeta de radio $R_p$ y densidad $\\rho_p$, la fuerza diferencial de marea estira al satélite a lo largo de la recta que une sus centros. Édouard Roche demostró en 1848 que por debajo de la distancia crítica $d_{\\text{Roche}} \\approx 2.44\\,R_p (\\rho_p / \\rho_s)^{1/3}$ la tracción de marea vence la autogravedad y desintegra el cuerpo en un anillo de fragmentos. Los anillos principales de Saturno se extienden precisamente dentro de su límite de Roche, y el cometa Shoemaker-Levy 9 se fragmentó en 21 trozos al cruzar el límite de Roche de Júpiter en 1992.',
          'Las misiones interplanetarias hacia los planetas exteriores (Voyager, Cassini, Juno) emplean maniobras de asistencia gravitatoria (efecto honda) para ganar o perder energía heliocéntrica sin gastar propelente. En el marco de referencia del planeta sobrevolado, el encuentro es una órbita hiperbólica elástica que conserva la rapidez relativa $v_{\\infty}$ pero gira su dirección un ángulo $\\delta$. Al volver al marco del Sol sumando vectorialmente la velocidad orbital del planeta $\\vec{V}_p$, la rapidez final de la sonda puede crecer hasta en $2V_p$, extrayendo una fracción infinitesimal del momento angular orbital del planeta.',
          'Al medir mediante efecto Doppler la rapidez orbital $v(r)$ de estrellas y gas hidrógeno neutro en las afueras de galaxias espirales, Vera Rubin y sus colaboradores descubrieron en la década de 1970 que las curvas de rotación permanecen casi planas ($v(r) \\approx \\text{const}$) lejos del núcleo luminoso, en lugar de decaer según la ley kepleriana $v(r) = \\sqrt{GM/r}$. Para reconciliar esa observación con la gravitación newtoniana es necesario postular un halo esférico extenso de materia oscura cuya masa encerrada crezca linealmente con el radio ($M(r) \\propto r$) y domine el presupuesto gravitatorio galáctico.',
        ],
        equations: [
          {
            label: 'Límite de Roche fluido y curva de rotación galáctica',
            latex: 'd_{\\text{Roche}} \\approx 2.44\\,R_p\\left(\\frac{\\rho_p}{\\rho_s}\\right)^{1/3}, \\qquad v_{\\text{circ}}(r) = \\sqrt{\\frac{G M(r)}{r}}',
            note: 'Una curva plana ($v = \\text{const}$) implica una densidad de halo $\\rho(r) \\propto 1/r^2$ a radios grandes.',
          },
        ],
        table: {
          caption: 'Tabla 6.1 · Parámetros orbitales de referencia en el sistema Tierra-Sol',
          headers: ['Órbita o parámetro', 'Altitud / Radio típico', 'Rapidez orbital', 'Periodo'],
          latexColumns: [1, 2, 3],
          rows: [
            ['Órbita baja terrestre (LEO)', 'h \\approx 400\\ \\text{km}', '7.67\\ \\text{km/s}', '92.6\\ \\text{min}'],
            ['Órbita GPS (MEO)', 'h \\approx 20\\,200\\ \\text{km}', '3.87\\ \\text{km/s}', '11.97\\ \\text{h}'],
            ['Órbita geoestacionaria (GEO)', 'r = 42\\,164\\ \\text{km}', '3.07\\ \\text{km/s}', '23.93\\ \\text{h}'],
            ['Traslación terrestre alrededor del Sol', '1\\ \\text{UA} = 1.496\\times 10^{11}\\ \\text{m}', '29.78\\ \\text{km/s}', '365.25\\ \\text{días}'],
          ],
        },
        example: {
          id: 'ex-6-5',
          number: 'Ejemplo 6.5',
          title: 'Velocidad de escape y masa encerrada en la órbita solar de la Vía Láctea',
          statement:
            'El Sol orbita el centro galáctico a una distancia $r \\approx 2.5\\times 10^{20}\\ \\text{m}$ con rapidez circular $v \\approx 220\\ \\text{km/s}$. Estima la masa galáctica total $M_{\\text{enc}}$ contenida dentro de la órbita solar expresada en masas solares ($M_\\odot = 1.99\\times 10^{30}\\ \\text{kg}$).',
          steps: [
            {
              title: 'Despejar $M_{\\text{enc}}$ de la velocidad orbital circular',
              explanation: 'Igualamos la atracción gravitatoria de la masa interior a la fuerza centrípeta.',
              latex: 'M_{\\text{enc}} = \\frac{v^2 r}{G} = \\frac{(2.20\\times 10^5\\ \\text{m/s})^2 (2.5\\times 10^{20}\\ \\text{m})}{6.674\\times 10^{-11}\\ \\text{m}^3/(\\text{kg}\\cdot\\text{s}^2)} = 1.81\\times 10^{41}\\ \\text{kg}',
            },
            {
              title: 'Expresar en unidades de masas solares',
              explanation: 'Dividimos por $M_\\odot = 1.99\\times 10^{30}\\ \\text{kg}$.',
              latex: '\\frac{M_{\\text{enc}}}{M_\\odot} \\approx 9.1\\times 10^{10}\\ M_\\odot',
            },
          ],
          finalAnswerLatex: 'M_{\\text{enc}} \\approx 9.1\\times 10^{10}\\ M_\\odot',
        },
        conceptCheck: {
          id: 'cc-6-5',
          question:
            'Un satélite en órbita circular de radio $r$ posee energía cinética $K_0$. ¿Cuál es su energía mecánica total $E$ y cuánta energía adicional mínima requiere para escapar al infinito?',
          options: [
            '$E = -K_0$ y requiere $+K_0$ para escapar',
            '$E = -2K_0$ y requiere $+2K_0$ para escapar',
            '$E = +K_0$ y ya se encuentra escapando',
            '$E = -\\frac{1}{2}K_0$ y requiere $+\\frac{1}{2}K_0$ para escapar',
          ],
          correctIndex: 0,
          explanations: [
            'Correcto: en órbita circular $U = -2K_0$, luego $E = K_0 + U = -K_0$. Para alcanzar $E = 0$ (escape) debe recibir exactamente $+K_0$ (multiplicando su rapidez por $\\sqrt{2}$).',
            '$-2K_0$ es la energía potencial $U$, no la energía total $E$.',
            'Una órbita ligada tiene siempre energía total negativa.',
            'Revisa el teorema del virial: $K = -U/2$, de donde $E = -K$.',
          ],
        },
      },
    ],
    extraCommonErrors: [
      {
        wrong: 'Suponer que para alcanzar un satélite que va adelante en la misma órbita circular basta con acelerar hacia adelante.',
        why: 'Acelerar eleva el semieje mayor $a$ y aumenta el periodo orbital $T \\propto a^{3/2}$, haciendo que la nave se atrase respecto al blanco.',
        fix: 'En maniobras de cita orbital (*rendezvous*), para alcanzar a un objetivo adelante hay que frenar brevemente para bajar a una órbita interior de menor periodo.',
      },
      {
        wrong: 'Afirmar que los astronautas en órbita baja flotan porque allí la gravedad terrestre vale cero.',
        why: 'A $400\\ \\text{km}$ de altitud, $g$ sigue valiendo unos $8.7\\ \\text{m/s}^2$ ($89\\%$ del valor superficial).',
        fix: 'Explica la ingravidez como caída libre perpetua: la estación y los astronautas caen continuamente alrededor de la Tierra con la misma aceleración centrípeta.',
      },
    ],
    extraReferences: [
      { id: 'ref-6-extra-1', citation: 'Bate, R. R., Mueller, D. D., White, J. E. & Saylor, W. W. (2020). Fundamentals of Astrodynamics, 2nd ed., Cap. 3 y 4. Dover.' },
      { id: 'ref-6-extra-2', citation: 'Rubin, V. C., Ford, W. K. & Thonnard, N. (1980). Rotational properties of 21 Sc galaxies. Astrophys. J., 238, 471–487.' },
    ],
  },
};
