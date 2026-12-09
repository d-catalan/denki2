export const DEFAULT_DECKS = [
  { id: 'c2-ceros', name: '1. Ceros 1D y Derivación', desc: 'Bolzano, órdenes p, Newton, raíces múltiples, Aitken y ULP' },
  { id: 'c2-directos', name: '2. Sistemas Lineales Directos', desc: 'Gauss, pivoteo parcial, LU, Thomas, singular vs mal condicionado' },
  { id: 'c2-iterativos', name: '3. Iterativos y Normas', desc: 'Dominancia diagonal, Jacobi vs Gauss-Seidel, SOR y norma infinito' },
  { id: 'c2-nolineales', name: '4. Sistemas No Lineales n×n', desc: 'Newton n×n, Jacobiano numérico, descenso más rápido y ULP' },
  { id: 'c2-jacobi', name: '5. Diagonalización de Jacobi', desc: 'Teorema espectral, rotaciones planas, Off(A), P11 tensor inercia' },
  { id: 'c2-integ-edo', name: '6. Integración Numérica y EDOs', desc: 'Trapecio, Simpson, Gauss-Legendre, Euler, RK2 y RK4' },
  { id: 'c2-examen', name: '7. C++, cmatrix y Trampas Examen', desc: 'Errores reales UAM, setprecision(15), eps_cero e informe PDF' }
];

export const DEFAULT_CARDS = [
  // === 1. CEROS 1D Y DERIVACIÓN NUMÉRICA (12) ===
  {
    id: 'c2-001',
    deckId: 'c2-ceros',
    front: '¿Qué garantiza el Teorema de Bolzano en $[a, b]$ y por qué debes graficar $f(x)$ antes de lanzar Bisección?',
    back: 'Si $f$ es continua en $[a, b]$ y $f(a)\\cdot f(b) < 0$, existe **al menos una raíz** en $(a, b)$.\nGraficar antes evita:\n- Encerrar **varias raíces** en el mismo intervalo.\n- Confundir una **asíntota vertical** (discontinuidad con cambio de signo) con una raíz.\n- Elegir intervalos donde la raíz es tangente (multiplicidad par) sin cambio de signo.',
    hint: 'Continuidad + cambio de signo.',
    trap: 'Perturbación: si $f(x) = 1/(x-1)$ en $[0, 2]$, $f(0)f(2) < 0$, pero Bisección converge a la singularidad $x=1$, no a un cero.'
  },
  {
    id: 'c2-002',
    deckId: 'c2-ceros',
    front: 'Ordena de menor a mayor los órdenes de convergencia $p$ ($|E_{n+1}| \\approx C|E_n|^p$) de: Newton simple, Secante, Bisección, Müller, Punto Fijo y Regula Falsi.',
    back: '- **Bisección / Falsa Posición / Punto Fijo:** $p = 1$ (lineal).\n- **Secante:** $p \\approx 1.618$ (razón áurea, 1 eval/paso).\n- **Müller:** $p \\approx 1.84$ (parábola por 3 puntos).\n- **Newton-Raphson (raíz simple):** $p = 2$ (cuadrática, 2 eval/paso: $f$ y $f\'$).',
    hint: '1 < φ < 1.84 < 2.',
    trap: 'Si en tu programa de examen Newton tarda más iteraciones que Secante en una raíz simple, tienes un bug seguro (normalmente derivada mal escrita o $h=10^{-15}$).'
  },
  {
    id: 'c2-003',
    deckId: 'c2-ceros',
    front: 'En Bisección sobre $[x_1^{(0)}, x_2^{(0)}]$, ¿cuál es la cota de error tras $n$ iteraciones y cuántas hacen falta para garantizar error $< \\varepsilon$?',
    back: '$$|r - x_3^{(n)}| < \\frac{|x_2^{(0)} - x_1^{(0)}|}{2^n}$$\nDespejando $n$:\n$$n \\ge \\frac{\\ln\\left(\\frac{x_2^{(0)} - x_1^{(0)}}{\\varepsilon}\\right)}{\\ln 2}$$',
    hint: 'Cada paso parte el intervalo a la mitad.',
    trap: 'Ejemplo UAM: para ir de ancho $1$ a $\\varepsilon = 10^{-12}$, necesitas $n \\ge 40$ iteraciones sí o sí, sin importar lo suave que sea $f$.'
  },
  {
    id: 'c2-004',
    deckId: 'c2-ceros',
    front: '¿Cómo se obtiene gráficamente el orden de convergencia $p$ a partir de una tabla de iteraciones $x_n$?',
    back: 'Como $|E_{n+1}| \\approx C |E_n|^p$, tomando logaritmos:\n$$\\log|E_{n+1}| \\approx \\log C + p \\log|E_n|$$\nAl representar $\\log|E_{n+1}|$ frente a $\\log|E_n|$, la **pendiente de la recta** es $p$.',
    hint: 'Linealiza $|E_{n+1}| = C|E_n|^p$.',
    trap: 'Para calcular $E_n = |x_n - r|$ necesitas tomar como $r$ el valor final de mayor precisión (con `setprecision(15)`) y excluir el último paso donde ya toca suelo ULP.'
  },
  {
    id: 'c2-005',
    deckId: 'c2-ceros',
    front: 'En Punto Fijo $x_{n+1} = g(x_n)$, ¿cuál es la condición suficiente de convergencia y qué geometría genera el signo de $g\'(r)$?',
    back: 'Si $|g\'(x)| < 1$ en un entorno de la raíz $r$, converge para todo $x_0$ en ese entorno:\n- $0 < g\'(x) < 1$: convergencia **monótona** (escalera).\n- $-1 < g\'(x) < 0$: convergencia **oscilatoria** (telaraña/espiral).\n- $|g\'(x)| > 1$: **diverge** (monótona si $g\'>1$, oscilatoria si $g\'<-1$).',
    hint: 'Teorema del valor medio: $|x_{n+1}-r| = |g\'(\\xi)||x_n-r|$.',
    trap: 'Si $x = g(x)$ diverge, reescribe la misma ecuación despejando otra $x$ distinta (por ejemplo usando $x = \\phi^{-1}(\\dots)$) para invertir la pendiente.'
  },
  {
    id: 'c2-006',
    deckId: 'c2-ceros',
    front: '¿Cuál es la condición suficiente local de Newton-Raphson y cuáles son sus 3 fallos típicos?',
    back: 'Como $g(x) = x - \\frac{f(x)}{f\'(x)}$, su derivada es $g\'(x) = \\frac{f(x)f\'\'(x)}{[f\'(x)]^2}$. Converge si:\n$$\\left|\\frac{f(x)f\'\'(x)}{[f\'(x)]^2}\\right| < 1$$\nFallos típicos:\n1. $f\'(x_n) = 0$ (tangente horizontal).\n2. Punto de inflexión cercano (espiral divergente).\n3. Salto brusco que manda a **otra cuenca/raíz**.',
    hint: 'Aplica $|g\'(x)| < 1$ a la función de iteración de Newton.',
    trap: 'En un examen, si una semilla converge a otra raíz o tarda mucho, evalúa $f\'(x_0)$: un $|f\'(x_0)|$ minúsculo dispara $|f/f\'|$ lejísimos.'
  },
  {
    id: 'c2-007',
    deckId: 'c2-ceros',
    front: 'En una raíz múltiple ($f(r) = f\'(r) = 0$), ¿qué métodos fallan o pierden orden, y cómo recuperas $p = 2$ en Newton?',
    back: '- **Bisección / Regula Falsi:** fallan si la multiplicidad $K$ es **par** (no hay cambio de signo).\n- **Newton:** converge, pero cae a **lineal ($p=1$)** porque $g\'(r) = 1 - 1/K \\ne 0$.\nCómo recuperar $p=2$:\n1. Conociendo $K$: $x_{n+1} = x_n - K\\frac{f(x_n)}{f\'(x_n)}$.\n2. Sin conocer $K$: aplicar Newton a $f\'(x)$ (si doble) o a $u(x) = f(x)/f\'(x)$.',
    hint: 'Multiplica el paso por $K$ o reduce la multiplicidad derivando.',
    trap: 'Perturbación: si usas $u(x) = f/f\'$ cerca de $r$, ten cuidado con $0/0$ en coma flotante al acercarte mucho.'
  },
  {
    id: 'c2-008',
    deckId: 'c2-ceros',
    front: 'En Falsa Posición (Regula Falsi), ¿por qué NUNCA debes usar $|x_1 - x_0| < \\text{tol}$ como criterio de parada?',
    back: 'Porque en funciones convexas/cóncavas **uno de los extremos queda estancado** para siempre en su valor inicial mientras el otro extremo es el único que se acerca a la raíz.\nPor tanto $|x_1 - x_0|$ nunca tiende a cero: hay que parar por $|x_{n+1} - x_n| < \\text{tol}$ o $|f(x_n)| < \\text{tol}$.',
    hint: 'La cuerda siempre pivota sobre un extremo fijo.',
    trap: 'Si pones `while (fabs(x1 - x0) > tol)` en Regula Falsi, el bucle agota `iter_max` aunque ya tenga 15 cifras exactas.'
  },
  {
    id: 'c2-009',
    deckId: 'c2-ceros',
    front: '¿Para qué sirve la aceleración $\\Delta^2$ de Aitken y cuál es su fórmula con 3 iteraciones consecutivas $x_n, x_{n+1}, x_{n+2}$?',
    back: 'Acelera sucesiones de **convergencia lineal ($p=1$)** (como Punto Fijo o Bisección) extrapolando la razón geométrica constante:\n$$r \\approx x_n - \\frac{(x_{n+1} - x_n)^2}{x_{n+2} - 2x_{n+1} + x_n}$$',
    hint: 'Steffensen reinserta este valor como nuevo $x_0$.',
    trap: 'Cuidado con la división por cero cuando $x_{n+2} - 2x_{n+1} + x_n \\approx 0$ al estar muy cerca de la raíz (comprobar contra `eps_cero`).'
  },
  {
    id: 'c2-010',
    deckId: 'c2-ceros',
    front: '¿Por qué usar $h = 10^{-15}$ en una derivada numérica destruye Newton-Raphson y por qué $h \\sim 10^{-7}$ en central 3 puntos es óptimo?',
    back: 'En `double`, la distancia entre representables cerca de $x$ vale $\\text{ULP}(x) \\approx |x|\\cdot 2^{-52} \\approx 4.4\\times 10^{-16}$.\nCon $h = 10^{-15}$, $x+h$ redondea brutalmente (**cancelación catastrófica**, ~5–11% error en $f\'$) y degrada Newton a $p=1$.\nCon central 3p, equilibras truncamiento $O(h^2)$ y redondeo $O(\\varepsilon_{\\text{maq}}/h)$ en $h \\sim \\varepsilon_{\\text{maq}}^{1/3} \\approx 10^{-6}\\text{–}10^{-7}$.',
    hint: 'Balance entre error de truncamiento y error ULP.',
    trap: 'Bug real de tu parcial 2018: usar $h = 10^{-15}$ hizo que Newton perdiera la convergencia cuadrática.'
  },
  {
    id: 'c2-011',
    deckId: 'c2-ceros',
    front: '¿Cómo escalar el paso $h$ de forma segura en derivación numérica si $x$ puede ser $0$ o muy grande ($10^6$)?',
    back: '$$h_{\\text{paso}} = h_{\\text{base}} \\cdot \\max(1.0, |x|)$$\n- Si $x = 0$, evita $h_{\\text{paso}} = 0$ (división por cero / `NaN`).\n- Si $|x|$ es grande, escala $h_{\\text{paso}}$ con la ULP local para que $x + h_{\\text{paso}} \\ne x$ en `double`.',
    hint: 'Ni $h$ constante puro ni $h \\cdot |x|$ puro.',
    trap: 'En clase a veces ponen `h = 0.0001 * x`: en $x=0$ explota con `NaN`.'
  },
  {
    id: 'c2-012',
    deckId: 'c2-ceros',
    front: 'En una tabla discreta de posiciones $x(t_i)$ (Práctica 14), ¿por qué la aceleración numérica tiene mucho más error que la velocidad, y por qué hay un pico en el primer/último punto?',
    back: '1. **Extremos:** en puntos interiores usas derivada central ($O(h^2)$), pero en $t_0$ y $t_N$ usas progresiva/regresiva ($O(h)$, un orden peor).\n2. **Propagación:** al volver a derivar $v(t)$ numéricamente para sacar $a(t)$, diferencias un dato ya contaminado por el error de truncamiento/redondeo de la primera derivada (el ruido se amplifica como $1/h$).',
    hint: 'Derivada central $O(h^2)$ vs unidireccional $O(h)$.',
    trap: 'Si los pasos $\\Delta t_i$ de la tabla no son homogéneos, la fórmula $(f(x+h)-f(x-h))/(2h)$ es falsa: comprueba siempre intervalos homogéneos primero.'
  },

  // === 2. SISTEMAS LINEALES DIRECTOS (10) ===
  {
    id: 'c2-013',
    deckId: 'c2-directos',
    front: 'Compara las complejidades asintóticas de: sustitución progresiva/regresiva, Eliminación de Gauss, Gauss-Jordan, Factorización LU (con $k$ vectores $b$) y Thomas.',
    back: '- **Sustitución ($Lz=b$ o $Ux=z$):** $O(n^2)$.\n- **Gauss:** $\\sim n^3/3 = O(n^3)$.\n- **Gauss-Jordan:** $\\sim n^3/2 = O(n^3)$ (50% más caro que Gauss).\n- **LU:** $O(n^3)$ una sola vez + $O(k\\cdot n^2)$ para $k$ términos independientes.\n- **Thomas (tridiagonal):** $O(n)$ en tiempo y memoria.',
    hint: '1/3 vs 1/2 vs lineal.',
    trap: 'Para un único $b$ de matriz densa, Gauss y LU cuestan prácticamente lo mismo; LU brilla cuando $A$ es fija y cambia $b$.'
  },
  {
    id: 'c2-014',
    deckId: 'c2-directos',
    front: '¿En qué se diferencian las factorizaciones LU de Doolittle, Crout y Cholesky?',
    back: '- **Doolittle:** diagonal de $L$ unitaria ($L_{ii} = 1$).\n- **Crout:** diagonal de $U$ unitaria ($U_{ii} = 1$).\n- **Cholesky:** $A = L L^T$ ($L_{ii} = U_{ii}$); requiere que $A$ sea **simétrica y definida positiva**.',
    hint: 'Dónde van los unos (o la simetría).',
    trap: 'Si aplicas Cholesky a una matriz simétrica indefinida (con algún autovalor $\\le 0$), intentarás hacer `sqrt` de un número negativo.'
  },
  {
    id: 'c2-015',
    deckId: 'c2-directos',
    front: '¿Cuándo existe la factorización LU SIN pivoteo de una matriz $A$ invertible? ¿Qué haces si $A_{00} = 0$?',
    back: 'Existe si y solo si **todos los menores principales conductores** de $A$ son distintos de cero (equivale a $U_{ii} \\ne 0$ para todo $i$).\nSi $A_{00} = 0$ pero $\\det(A) \\ne 0$, la LU sin pivoteo falla por división por cero: debes usar **Eliminación de Gauss con pivoteo parcial** (o factorización $PA = LU$).',
    hint: 'El orden de cálculo en LU no es arbitrario.',
    trap: 'Que una matriz tenga $\\det(A) \\ne 0$ NO garantiza que tenga LU sin permutar filas. Ejemplo: $\\begin{pmatrix}0&1\\\\1&1\\end{pmatrix}$.'
  },
  {
    id: 'c2-016',
    deckId: 'c2-directos',
    front: '¿Cuál es el DOBLE objetivo del pivoteo parcial en Eliminación de Gauss y cómo afecta al cálculo de $\\det(A)$?',
    back: '1. **Evitar pivotes nulos** ($A_{jj} = 0$) si el sistema tiene solución única.\n2. **Reducir el error de redondeo** garantizando que todos los multiplicadores cumplan $|m_{ij}| \\le 1$.\nSi haces $m$ intercambios de filas:\n$$\\det(A) = (-1)^m \\prod_{i=0}^{n-1} U_{ii}$$',
    hint: 'Multiplicadores acotados y cambio de signo por permutación.',
    trap: 'Olvidar el factor $(-1)^m$ cambia el signo de $\\det(A)$ cada vez que intercambias un número impar de filas.'
  },
  {
    id: 'c2-017',
    deckId: 'c2-directos',
    front: 'Distingue con precisión: matriz **singular** frente a matriz **mal condicionada**.',
    back: '- **Singular ($\\det A = 0$):** rango $< n$, filas/columnas linealmente dependientes, no existe $A^{-1}$ y Gauss choca con pivote cero incluso tras pivotar.\n- **Mal condicionado ($\\det A \\ne 0$):** existe solución única, pero el número de condición $\\kappa(A)$ es enorme; cambios minúsculos en $b$ o redondeos producen variaciones enormes en $x$.',
    hint: 'Un determinante pequeño en valor absoluto NO basta por sí solo para medir mal condicionamiento (depende de la escala de $A$).',
    trap: 'En sistemas mal condicionados, un residuo pequeño $\\|Ax - b\\|_\\infty$ NO implica que el error $\\|x - x_{\\text{exacto}}\\|_\\infty$ sea pequeño.'
  },
  {
    id: 'c2-018',
    deckId: 'c2-directos',
    front: 'Si Gauss-Jordan cuesta $50\\%$ más operaciones que Gauss ($n^3/2$ vs $n^3/3$) y no da $L,U$, ¿cuándo compensa usarlo?',
    back: 'Cuando quieres calcular directamente la **matriz inversa $A^{-1}$** reduciendo la matriz ampliada $[A \\mid I] \\to [I \\mid A^{-1}]$ con pivoteo parcial.',
    hint: 'No hace falta fase de sustitución regresiva.',
    trap: 'Nunca calcules `!A * b` (invertir $A$ explícitamente) solo para resolver $Ax = b$: es más lento y numéricamente menos estable que Gauss o LU.'
  },
  {
    id: 'c2-019',
    deckId: 'c2-directos',
    front: '¿Qué estructura exige el algoritmo de Thomas (`LU_TrigMat`) y por qué es tan superior a Gauss estándar para $n$ grande?',
    back: 'Exige una matriz **tridiagonal** (solo diagonal principal, subdiagonal e superdiagonal no nulas).\nElimina las operaciones sobre los ceros exteriores, pasando de $O(n^3)$ en tiempo y $O(n^2)$ en memoria a **$O(n)$ en tiempo y $O(n)$ en memoria**.',
    hint: 'Discretización típica de EDOs de contorno / diferencias finitas 1D.',
    trap: 'Comprueba siempre `check_tridiag(A)` antes y vigila que los pivotes actualizados no se anulen.'
  },
  {
    id: 'c2-020',
    deckId: 'c2-directos',
    front: 'En `cmatrix` o en tu propio código LU, ¿por qué debes comprobar $|U_{ii}| > \\text{eps\\_cero}$ con umbral fijo ($10^{-14}$) y nunca contra la tolerancia de un barrido?',
    back: 'Porque la singularidad de una matriz es una propiedad algebraica fija ligada a la precisión `double` ($\\sim 10^{-16}$), no a la precisión pedida en un bucle de tolerancias (ej. `tol = 1e-3`).\nSi comparas contra `tol`, podrías rechazar falsamente una matriz invertible con $U_{ii} = 10^{-4}$.',
    hint: 'Regla fija de `herramientas_finales.cpp`.',
    trap: 'Aplica exactamente igual al comprobar `fabs(det(J)) <= eps_cero` en Newton $n \\times n$.'
  },
  {
    id: 'c2-021',
    deckId: 'c2-directos',
    front: 'Tras resolver $Ax = b$ por un método directo en un examen UAM, ¿qué comprobación numérica debes imprimir y guardar siempre?',
    back: 'El **residuo en norma infinito** (o euclídea):\n$$\\|A x - b\\|_\\infty = \\max_i \\left|\\sum_j a_{ij} x_j - b_i\\right|$$\nY si resuelves también por un método iterativo, la **diferencia entre métodos** $\\|x_{\\text{LU}} - x_{\\text{Jac}}\\|_\\infty$.',
    hint: 'Verifica que el residuo está cerca del suelo máquina (~$10^{-14}$–$10^{-16}$).',
    trap: 'En `cmatrix` puedes calcularlo directo con `norma_maxima(A*x - b)` o `(A*x - b).normI()`.'
  },
  {
    id: 'c2-022',
    deckId: 'c2-directos',
    front: '¿Por qué es un fallo almacenar una matriz tridiagonal grande ($n = 10^4$) como `matrix<double> A(n, n)` si vas a usar Thomas?',
    back: 'Porque `matrix<double>(10^4, 10^4)` reserva $10^8$ doubles ($\\approx 800\\text{ MB}$) casi todos ceros, mientras que Thomas solo necesita **3 vectores de tamaño $n$** (`Inf`, `Diag`, `Sup`, $\\sim 240\\text{ KB}$).',
    hint: 'Memoria $O(n^2)$ frente a $O(n)$.',
    trap: 'Si en el examen la matriz viene dada en fichero completo, sí la lees con `ImportMatrix` y extraes las 3 diagonales.'
  },

  // === 3. SISTEMAS LINEALES ITERATIVOS Y NORMAS (10) ===
  {
    id: 'c2-023',
    deckId: 'c2-iterativos',
    front: 'Enumera las 3 ventajas principales de los métodos iterativos (Jacobi, Gauss-Seidel, SOR) frente a los directos (Gauss, LU).',
    back: '1. Ideales para **matrices grandes y dispersas** (ej. discretización de EDPs), donde LU llena los ceros (*fill-in*).\n2. **No acumulan errores de redondeo** de una iteración a otra (el error final lo controla la tolerancia y la última iteración).\n3. Permiten **refinar soluciones** obtenidas previamente por un método directo.',
    hint: 'Dispersión, redondeo y refinamiento.',
    trap: 'Su contrapartida: NO garantizan convergencia para cualquier matriz $A$ (al contrario que Gauss con pivoteo).'
  },
  {
    id: 'c2-024',
    deckId: 'c2-iterativos',
    front: '¿Qué es la dominancia diagonal estricta por filas y qué condición lógica tiene respecto a la convergencia de Jacobi y Gauss-Seidel?',
    back: '$$|a_{ii}| > \\sum_{j \\ne i} |a_{ij}| \\quad \\forall i$$\nEs una **condición SUFICIENTE pero NO necesaria** para la convergencia global desde cualquier $X^{(0)}$.\nEn `diag_dom`, si $\\text{ratio\\_max} = \\max_i \\frac{\\sum_{j\\ne i}|a_{ij}|}{|a_{ii}|} < 1$, la convergencia está garantizada.',
    hint: 'Si se cumple -> converge seguro. Si no se cumple -> aún puede converger.',
    trap: 'Antes de descartar Jacobi/Seidel por falta de dominancia diagonal, intenta **permutar filas** (`reordenar_diag_dom`) para poner el mayor elemento en la diagonal.'
  },
  {
    id: 'c2-025',
    deckId: 'c2-iterativos',
    front: 'Descomponiendo $A = L + D + U$ (triangular inferior estricta, diagonal, triangular superior estricta), escribe la iteración matricial de Jacobi y la de Gauss-Seidel.',
    back: '- **Jacobi ($C = D$):**\n$$x^{(k+1)} = D^{-1}b - D^{-1}(L+U)x^{(k)}$$\n- **Gauss-Seidel ($C = L + D$):**\n$$x^{(k+1)} = (L+D)^{-1}b - (L+D)^{-1}U x^{(k)}$$',
    hint: 'Despeja $D x^{(k+1)}$ en Jacobi y $(L+D)x^{(k+1)}$ en GS.',
    trap: 'El requisito mínimo de despeje para poder escribir ambas fórmulas es $a_{ii} \\ne 0$ para todo $i$.'
  },
  {
    id: 'c2-026',
    deckId: 'c2-iterativos',
    front: '¿Por qué Gauss-Seidel suele converger en aproximadamente la mitad de iteraciones que Jacobi?',
    back: 'Porque usa **desplazamientos sucesivos**: en cuanto calcula el nuevo componente $x_j^{(k+1)}$ ($j < i$), lo sustituye inmediatamente en las ecuaciones siguientes de esa misma iteración $k+1$, en lugar de esperar a la siguiente pasada como Jacobi.',
    hint: 'Desplazamientos simultáneos vs sucesivos.',
    trap: 'Ojo: aunque casi siempre gana GS, existen matrices particulares donde Jacobi converge y Gauss-Seidel diverge (y viceversa).'
  },
  {
    id: 'c2-027',
    deckId: 'c2-iterativos',
    front: '¿Cuál es la cota teórica de error de un método iterativo estacionario $x^{(k+1)} = x^{(k)} + C^{-1}(b - Ax^{(k)})$ y cómo se ve en gráfica semilogarítmica?',
    back: '$$\\|x - x^{(k)}\\| \\le \\|I - C^{-1}A\\|^k \\|x - x^{(0)}\\|$$\nTomando logaritmos:\n$$\\log\\|x - x^{(k)}\\| \\le k \\log\\|I - C^{-1}A\\| + \\log\\|x - x^{(0)}\\|$$\nEs una **recta decreciente** en función de $k$ si $\\|I - C^{-1}A\\| < 1$.',
    hint: 'En examen (ej. 2018) piden graficar el error real vs esta cota teórica.',
    trap: 'La matriz de iteración es $T = I - C^{-1}A$: para Jacobi vale $-D^{-1}(L+U)$ y su norma $\\|T\\|_\\infty$ es justo `ratio_max`.'
  },
  {
    id: 'c2-028',
    deckId: 'c2-iterativos',
    front: 'En el método de relajación SOR, $x_i^{(k+1)} = x_i^{(k)} + \\frac{\\omega}{a_{ii}}\\text{residuo}_{\\text{GS}}$, ¿qué ocurre según el valor de $\\omega$?',
    back: '- $\\omega = 1$: **Gauss-Seidel exacto**.\n- $0 < \\omega < 1$: **Subrelajación** (suaviza el paso; puede hacer converger sistemas donde GS diverge).\n- $1 < \\omega < 2$: **Sobrerrelajación (SOR)** (acelera la convergencia).\n- $\\omega \\le 0$ o $\\omega \\ge 2$: **DIVERGE siempre** (radio espectral $\\ge 1$).',
    hint: 'Teorema de Kahan: necesario $0 < \\omega < 2$.',
    trap: 'Perturbación: si Gauss-Seidel oscila y diverge por poco, prueba subrelajación con $\\omega \\in (0, 1)$ antes de rendirte.'
  },
  {
    id: 'c2-029',
    deckId: 'c2-iterativos',
    front: '¿Cómo se define la norma infinito matricial $\\|A\\|_\\infty$? ¿Por filas o por columnas?',
    back: '$$\\|A\\|_\\infty = \\max_{i} \\sum_{j} |a_{ij}|$$\nEs el **máximo de la suma de valores absolutos POR FILAS**.\n(La norma 1 matricial $\\|A\\|_1$ es la suma por columnas).',
    hint: '$\infty$ -> filas; $1$ -> columnas.',
    trap: 'En `cmatrix`, `A.normI()` devuelve $\\|A\\|_\\infty$. En P8 apartado (d) comparan $\\|A_1 - A_2\\|_\\infty$ por filas.'
  },
  {
    id: 'c2-030',
    deckId: 'c2-iterativos',
    front: 'En iterativos, ¿por qué debes parar por $\\|x^{(k+1)} - x^{(k)}\\|_\\infty < \\text{tol}$ y NUNCA por $|\\|x^{(k+1)}\\| - \\|x^{(k)}\\|| < \\text{tol}$?',
    back: 'Porque **dos vectores completamente distintos pueden tener exactamente el mismo módulo/norma** (p. ej. una solución que rota u oscila entre $(1, 0)$ y $(0, 1)$).\nEntonces $|\\|x^{(k+1)}\\| - \\|x^{(k)}\\|| = 0 < \\text{tol}$ y el programa para falsamente sin haber convergido.',
    hint: 'Norma de la diferencia vs diferencia de las normas.',
    trap: 'Además, la norma del paso pequeño solo indica que cambia poco; en matrices muy lentas conviene mirar también el residuo $\\|Ax - b\\|_\\infty$.'
  },
  {
    id: 'c2-031',
    deckId: 'c2-iterativos',
    front: '¿Qué dos bugs clásicos aparecen al programar Jacobi o Gauss-Seidel en C++?',
    back: '1. Inicializar `k = 1` con `++k` al final (suma 1 iteración fantasma, ej. 45 en vez de 44 en parcial 2018).\n2. En Jacobi, sobrescribir `X(i,0)` dentro del bucle `i` en vez de guardar en un vector auxiliar `X_nuevo` (si lo sobrescribes sobre la marcha, ¡estás programando Gauss-Seidel sin querer!).',
    hint: 'Contador a 0 y vector auxiliar para desplazamientos simultáneos.',
    trap: 'Si no pones `iter_max` cuando $A$ no es diagonalmente dominante, un sistema divergente cuelga tu ejecutable en bucle infinito.'
  },
  {
    id: 'c2-032',
    deckId: 'c2-iterativos',
    front: 'Perturbación: tienes $Ax = b$ donde $a_{00} = 0$, $A$ es invertible, y te piden resolverlo por Gauss-Seidel. ¿Qué haces?',
    back: 'No se puede dividir por $a_{00} = 0$. Debes **permutar las filas de $A$ y de $b$ simultáneamente** (`reordenar_diag_dom`) colocando en cada fila $i$ la ecuación con mayor $|a_{ki}|$ disponible en esa columna.\n(Permutar filas no cambia el conjunto de soluciones de $Ax=b$, solo el orden de las ecuaciones).',
    hint: 'Permutar ecuaciones es una operación elemental válida.',
    trap: 'Si solo permutas filas de $A$ y olvidas permutar las componentes de $b$, resuelves otro sistema distinto.'
  },

  // === 4. SISTEMAS NO LINEALES n x n (8) ===
  {
    id: 'c2-033',
    deckId: 'c2-nolineales',
    front: 'En sustituciones sucesivas para sistemas $X = F(X)$ (Jacobi/Seidel no lineal), ¿cuál es la condición suficiente de convergencia local?',
    back: 'Que en un entorno de la raíz $r$ se cumpla para todas las filas $i = 1, \\dots, n$:\n$$\\sum_{j=1}^{n} \\left|\\frac{\\partial F_i}{\\partial x_j}(x)\\right| < 1$$\n(Es decir, $\\|J_F(x)\\|_\\infty < 1$).',
    hint: 'Generalización directa de $|g\'(x)| < 1$ a $n$ dimensiones.',
    trap: 'Al igual que en 1D, un mismo sistema $f(X)=0$ admite muchos despejes $X = F(X)$: unos convergen y otros divergen.'
  },
  {
    id: 'c2-034',
    deckId: 'c2-nolineales',
    front: 'Escribe un paso de Newton-Raphson $n \\times n$ y explica por qué en código profesional es mejor resolver $J\\Delta x = -f$ que calcular $J^{-1}$.',
    back: '$$J(x^{(k)}) \\Delta x^{(k)} = -f(x^{(k)}), \\qquad x^{(k+1)} = x^{(k)} + \\Delta x^{(k)}$$\nResolver el sistema lineal por Eliminación de Gauss con pivoteo parcial cuesta **$3\\times$ menos operaciones** que invertir $J$ (`!J`) y tiene **menor error de redondeo**.',
    hint: 'Linealización de Taylor de primer orden: $f(x+\\Delta x) \\approx f(x) + J\\Delta x = 0$.',
    trap: 'En `cmatrix` se ve mucho `X = X - (!J)*f`, pero `NR_sin_inversa` usando `eliminacion_gauss` evita `!J` y funciona con pivoteo parcial.'
  },
  {
    id: 'c2-035',
    deckId: 'c2-nolineales',
    front: '¿Cuál es la "firma cuantitativa" de la convergencia cuadrática de Newton $n \\times n$ al hacer un barrido de tolerancias de $10^{-3}$ a $10^{-11}$?',
    back: 'Ganar **8 órdenes de magnitud** en tolerancia ($10^{-3} \\to 10^{-11}$) solo cuesta **+2 o +3 iteraciones adicionales** (por ejemplo, pasar de 7 a 9 iteraciones), porque el número de cifras exactas se **duplica** en cada paso.',
    hint: '$\\varepsilon_{k+1} \\sim \\varepsilon_k^2$: $10^{-3} \\to 10^{-6} \\to 10^{-12}$.',
    trap: 'Esta es una de las frases clave para el informe PDF (vale 3/10): no digas "converge rápido", da los números exactos de iteraciones.'
  },
  {
    id: 'c2-036',
    deckId: 'c2-nolineales',
    front: '¿Por qué una semilla $x_0$ alejada en Newton $n \\times n$ puede tardar decenas de iteraciones en converger aunque luego termine en fase cuadrática?',
    back: 'Si $\\det J(x_0)$ es muy pequeño frente a $\\|f(x_0)\\|$ (p. ej. $\\det J = -0.12$ frente a $f_2 = -1024$), el primer paso $\\Delta x_0 = -J^{-1}f$ pega un **salto enorme** (ej. a $x \\sim 10^4$) fuera de la cuenca cuadrática.\nDesde ahí desciende en **fase lineal** ($x_{k+1} \\approx \\frac{2}{3}x_k$ o similar) hasta volver a entrar en la cuenca cuadrática.',
    hint: 'Ejemplo real del parcial UAM 2017 (56 iteraciones desde mala semilla).',
    trap: 'Si además no pones un `iter_max` suficiente (ej. 1000) o el salto manda a un punto con $\\det J \\approx 0$, el método aborta.'
  },
  {
    id: 'c2-037',
    deckId: 'c2-nolineales',
    front: '¿Qué es el "suelo de error por ULP" y por qué en sistemas con términos grandes (ej. $M \\approx 1024$) el residuo $\\|f(x)\\|_\\infty$ se estanca en $\\sim 10^{-13}$ aunque bajes la tolerancia a $10^{-15}$?',
    back: 'En `double` (53 bits de mantisa), el último bit cerca de un número de tamaño $M$ vale:\n$$\\text{ULP}(M) \\approx M \\cdot 2^{-52}$$\nPara $M = 1024 = 2^{10}$, $\\text{ULP}(1024) = 2^{-42} \\approx 2.27\\times 10^{-13}$. Ninguna resta de términos $O(10^3)$ puede resolver diferencias menores que eso.',
    hint: 'Epsilon máquina $\\varepsilon_{\\text{maq}} = 2^{-52} \\approx 2.22\\times 10^{-16}$.',
    trap: 'En tu informe PDF, explicar el estancamiento del residuo con $\\text{ULP}(M) \\approx M\\cdot 2^{-52}$ distingue un análisis de 10 de uno genérico.'
  },
  {
    id: 'c2-038',
    deckId: 'c2-nolineales',
    front: '¿Qué trampa mortal tiene calcular el Jacobiano numérico con $h = 10^{-4}\\cdot x_j$ (como en muchos guiones de clase) y cómo se arregla?',
    back: 'Si cualquier componente inicial cumple **$x_j = 0$**, entonces $h = 0$ y al dividir entre $2h$ obtienes **`NaN`** en la primera iteración.\nSolución: usar diferencias centradas con paso escalado acotado por abajo:\n$$h_j = h_{\\text{base}} \\cdot \\max(1.0, |x_j|), \\quad h_{\\text{base}} = 10^{-7}$$',
    hint: 'Perturbar $x_j \\pm h_j$ manteniendo fijas el resto de coordenadas.',
    trap: 'Aun así, en examen usa **Jacobiano analítico siempre que puedas**: es más rápido, exacto y nunca sufre error de truncamiento.'
  },
  {
    id: 'c2-039',
    deckId: 'c2-nolineales',
    front: '¿Cómo funciona el método del **Descenso más Rápido** para sistemas no lineales $f(X) = 0$ y cuál es su principal riesgo?',
    back: 'Convierte resolver $f(X) = 0$ en minimizar el funcional escalar positivo:\n$$S(X) = \\sum_{i=1}^n f_i(X)^2$$\navanzando en la dirección $-\\nabla S(X)$ con paso óptimo $\\alpha$ (por ajuste parabólico de 3 puntos).\n**Riesgo:** puede quedar atrapado en un **mínimo local** donde $\\nabla S(X) = 0$ pero $S(X) > 0$ (no es raíz).',
    hint: 'Útil para acercarse desde muy lejos antes de pasar a Newton.',
    trap: 'Tiene convergencia lineal (lenta cerca de la raíz), pero no exige estar cerca de la solución para empezar a bajar $S(X)$.'
  },
  {
    id: 'c2-040',
    deckId: 'c2-nolineales',
    front: 'En `NR`, ¿por qué es un error calcular `Jacobiano.det()` dos veces (en el `if` y dentro del cálculo) o imprimir "Convergencia" fuera del `while` cuando `detJ == 0`?',
    back: '1. Calcular `det()` cuesta $O(n^3)$: guárdalo una sola vez en `double detJ = J.det();`.\n2. Si abortas el bucle por `fabs(detJ) <= eps_cero` o por alcanzar `iter_max`, la función debe **devolver `false`** y NO imprimir el resultado como si hubiera convergido.',
    hint: 'Firma segura: `bool NR(...)`.',
    trap: 'En tu `checklist_examen.txt`: comprobar `fabs(detJ) <= 1e-14`, nunca contra `tolerancia`.'
  },

  // === 5. DIAGONALIZACIÓN DE JACOBI (9) ===
  {
    id: 'c2-041',
    deckId: 'c2-jacobi',
    front: '¿Qué dice el Teorema Espectral Real respecto al método de Jacobi? ¿Qué pasa si $A$ no es simétrica?',
    back: 'Una matriz real $A$ es **ortogonalmente diagonalizable** ($U^T A U = D$ con $U^T U = I$) **si y solo si es simétrica ($A = A^T$)**.\nSi $A \\ne A^T$, sus autovalores pueden ser complejos o no tener base ortonormal de autovectores: el método de Jacobi **no aplica** (comprobar `simetrica(A)` siempre al entrar).',
    hint: 'Base ortonormal de autovectores $\\iff A = A^T$.',
    trap: 'Si te dan una matriz ligeramente asimétrica por error de lectura, verifica tolerancia con `simetrica(A, 1e-12)`.'
  },
  {
    id: 'c2-042',
    deckId: 'c2-jacobi',
    front: 'Nombra los invariantes bajo transformación de semejanza $B = P^{-1}AP$ y las 2 comprobaciones obligatorias tras diagonalizar con Jacobi.',
    back: 'Invariantes: **rango, polinomio característico, determinante, traza y autovalores**.\nComprobaciones obligatorias tras obtener $D$ y $U$:\n1. $\\sum \\lambda_i = \\text{tr}(A)$ (`A.trace()`).\n2. Residuo matricial $\\|U^T A U - D\\|_\\infty \\approx 0$ (y $\\prod \\lambda_i = \\det(A)$).',
    hint: 'Garantizan que no perdiste ni duplicaste autovalores.',
    trap: 'Recuerda en `cmatrix`: `~U * A * U - D`, porque `.transpose()` NO existe.'
  },
  {
    id: 'c2-043',
    deckId: 'c2-jacobi',
    front: 'Tras $U^T A U = D$, ¿los autovectores están en las FILAS o en las COLUMNAS de $U$, y cómo pasas un vector de posición $r$ a ejes principales?',
    back: 'Los autovectores normalizados son las **COLUMNAS de $U$** (porque $A u_j = \\lambda_j u_j \\iff A U = U D$).\nPara expresar coordenadas $r$ (columnas) en la base propia:\n$$r\' = U^T r$$',
    hint: 'Bug clásico de P11: confundir $U$ con $U^T$.',
    trap: 'En `herramientas_finales.cpp`, `transformar_ejes(pos, U)` devuelve `(~U) * pos` si los vectores son columnas.'
  },
  {
    id: 'c2-044',
    deckId: 'c2-jacobi',
    front: 'En la rotación plana de Jacobi $R_{ij}(\\theta)$ para anular $a_{ij}$, ¿cuánto vale $\\theta$ y qué caso especial debes programar explícitamente?',
    back: '$$\\theta = \\frac{1}{2}\\arctan\\left(\\frac{2a_{ij}}{a_{ii} - a_{jj}}\\right)$$\n**Caso especial obligatorio:** si $|a_{ii} - a_{jj}| \\le 10^{-15}$ (división por cero), entonces:\n$$\\theta = \\frac{\\pi}{4}$$',
    hint: 'Cuando los elementos diagonales coinciden, $\\tan(2\\theta) \\to \\infty$.',
    trap: 'También puedes usar `0.5 * atan2(2.0 * a_ij, a_ii - a_jj)`, que maneja `a_ii == a_jj` sin explotar.'
  },
  {
    id: 'c2-045',
    deckId: 'c2-jacobi',
    front: '¿Por qué es obligatorio usar variables auxiliares (`a_ii`, `a_jj`, `a_ij`, `a_ik`, `a_jk`, `u_ki`, `u_kj`) al actualizar $A$ y $U$ en cada rotación de Jacobi?',
    back: 'Porque las fórmulas de actualización de la fila/columna $i$ y $j$ son acopladas:\n$a\'_{jj}$ necesita el valor **viejo** de $a_{ii}$, y $u\'_{kj}$ necesita el valor **viejo** de $u_{ki}$.\nSi sobrescribes `A(i,i)` o `U(k,i)` en sitio antes de calcular la pareja, corrompes la semejanza ortogonal.',
    hint: 'Regla de oro en rotaciones in-place.',
    trap: 'También recuerda que como $A$ es simétrica, al actualizar $A(i,k)$ debes actualizar $A(k,i)$ al mismo tiempo.'
  },
  {
    id: 'c2-046',
    deckId: 'c2-jacobi',
    front: 'Si las rotaciones posteriores de Jacobi vuelven a hacer no nulos elementos que ya habíamos anulado antes, ¿por qué el método SIGUE convergiendo?',
    back: 'Porque definimos $\\text{Off}(A) = \\sum_{p \\ne q} a_{pq}^2$ y la transformación ortogonal conserva la norma de Frobenius ($\\|A\'\\|_F^2 = \\|A\\|_F^2$).\nAl anular el par $(i,j)$, se demuestra que $\\text{Off}(A)$ **disminuye exactamente en $2a_{ij}^2$** en cada paso, convergiendo monótonamente a $0$.',
    hint: 'La energía sale de fuera de la diagonal hacia la diagonal.',
    trap: 'Justamente por este descenso garantizado se elige el mayor $|a_{ij}|$ fuera de la diagonal en cada paso.'
  },
  {
    id: 'c2-047',
    deckId: 'c2-jacobi',
    front: 'Al graficar $\\text{Off}(A^{(K)})/\\text{Off}(A)$ frente a la cota $(1 - \\frac{2}{n^2-n})^K$, ¿por qué se usa escala semilogarítmica y por qué la curva real cae mucho más rápido que la cota?',
    back: '1. La cota está deducida para el **peor caso de 1 rotación**, por lo que decae exponencialmente con pendiente constante (**recta en semilog**, ej. $0.9^K$ para $n=5$).\n2. Jacobi real entra pronto en **convergencia cuadrática asintótica** (cae a $\\sim 10^{-21}$ en $K=29$ frente a $0.9^{29} \\approx 0.047$).\n3. En escala lineal la curva experimental se aplasta contra el eje $X$ desde $K\\approx 12$.',
    hint: 'Pregunta típica de discusión en informe UAM.',
    trap: 'Comprueba en tu gráfica que la cota teórica queda SIEMPRE por encima de los puntos experimentales.'
  },
  {
    id: 'c2-048',
    deckId: 'c2-jacobi',
    front: 'En el tensor de inercia de un sistema de masas respecto al CM (Práctica 11), ¿qué signo llevan los productos de inercia fuera de la diagonal?',
    back: '$$I_{xx} = \\sum_k m_k (y_k^2 + z_k^2), \\qquad I_{xy} = -\\sum_k m_k x_k y_k$$\nLos productos fuera de la diagonal llevan **SIGNO NEGATIVO** (y la matriz es simétrica: $I_{yx} = I_{xy}$).',
    hint: 'Bug real corregido en `herramientas_finales.cpp`: faltaba el signo `-` y había un índice `I(2,1)` mal.',
    trap: 'No olvides restar primero el centro de masas $R_{\\text{CM}} = \\frac{\\sum m_k r_k}{\\sum m_k}$ antes de montar $I$.'
  },
  {
    id: 'c2-049',
    deckId: 'c2-jacobi',
    front: 'Bug off-by-one del Parcial 2017 Ej. 2: si Jacobi realiza $N$ rotaciones ($K = 0, 1, \\dots, N$), ¿cuántas filas debe tener el historial de $\\text{Off}(A^{(K)})$?',
    back: 'Debe tener exactamente **$N + 1$ filas**: la fila inicial $K = 0$ (antes de entrar al `while`, con $\\text{Off}(A^{(0)})/\\text{Off}(A) = 1.0$) más las $N$ rotaciones $K = 1 \\dots N$.',
    hint: 'Guardar el estado inicial ANTES del bucle.',
    trap: 'Además, el enunciado suele pedir que el historial se llene DENTRO de la función de Jacobi y devuelva el vector a `main`.'
  },

  // === 6. INTEGRACIÓN NUMÉRICA Y EDOs (11) ===
  {
    id: 'c2-050',
    deckId: 'c2-integ-edo',
    front: 'En la regla del **Trapecio compuesto** en $[a, b]$ con $n$ subintervalos ($h = (b-a)/n$), ¿cuál es su orden de error y su estimador de Richardson al duplicar $n \\to 2n$?',
    back: '- Error global: $E_T = -\\frac{b-a}{12} h^2 f\'\'(\\xi) = O(h^2)$.\n- Estimador de Richardson al duplicar $n$:\n$$|I_{\\text{exacta}} - I_{2n}| \\approx \\frac{|I_{2n} - I_n|}{3}$$',
    hint: '$2^2 - 1 = 3$.',
    trap: 'Si necesitas dividir entre 3 en Trapecio y entre 15 en Simpson, nunca los intercambies.'
  },
  {
    id: 'c2-051',
    deckId: 'c2-integ-edo',
    front: 'En **Simpson 1/3 compuesto**, ¿qué requisito estricto debe cumplir $n$, cuáles son los pesos, su orden de error y su estimador de Richardson?',
    back: '- **Requisito:** $n$ debe ser **PAR** ($h = (b-a)/n$).\n- Pesos de $\\frac{h}{3}[\\dots]$: `1, 4, 2, 4, 2, ..., 4, 1`.\n- Error global: $E_S = -\\frac{b-a}{180} h^4 f^{(4)}(\\xi) = O(h^4)$.\n- Estimador de Richardson ($n \\to 2n$):\n$$|I_{\\text{exacta}} - I_{2n}| \\approx \\frac{|I_{2n} - I_n|}{15}$$',
    hint: '$2^4 - 1 = 15$. Exacta para polinomios hasta grado 3.',
    trap: 'En `herramientas_finales.cpp`, jamás dejes factores específicos de un ejercicio (como $2/\\sqrt{\\pi}$ de `erf`) dentro de la función general `int_simpson`.'
  },
  {
    id: 'c2-052',
    deckId: 'c2-integ-edo',
    front: '¿Hasta qué grado polinómico integra de forma EXACTA la cuadratura de **Gauss-Legendre** de $n$ puntos?',
    back: 'Hasta grado **$2n - 1$**.\nPor ejemplo:\n- $n = 2 \\implies$ exacta hasta grado $3$.\n- $n = 5 \\implies$ exacta hasta grado **$9$**.',
    hint: 'Tiene $2n$ grados de libertad ($n$ nodos + $n$ pesos).',
    trap: 'Si la función tiene una discontinuidad o derivada no acotada dentro de $[a, b]$, Gauss de orden alto pierde su precisión espectral: parte el intervalo en la singularidad.'
  },
  {
    id: 'c2-053',
    deckId: 'c2-integ-edo',
    front: '¿Cómo transformas una integral en $[a, b]$ al intervalo estándar $[-1, 1]$ de Gauss-Legendre?',
    back: '$$x(t) = \\frac{(b - a)t + b + a}{2}, \\qquad dx = \\frac{b - a}{2}\\,dt$$\nPor tanto:\n$$\\int_a^b f(x)\\,dx \\approx \\frac{b - a}{2} \\sum_{k=1}^n w_k\\, f\\!\\left(\\frac{(b-a)t_k + b + a}{2}\\right)$$',
    hint: 'Comprueba los extremos: $t=-1 \\mapsto a$, $t=+1 \\mapsto b$.',
    trap: 'Error clásico de examen: olvidar el factor jacobiano $\\frac{b-a}{2}$ multiplicando la suma.'
  },
  {
    id: 'c2-054',
    deckId: 'c2-integ-edo',
    front: 'Escribe el método de **Euler explícito** para $Y\' = F(x, Y)$ y da sus órdenes de error local y global.',
    back: '$$Y_{n+1} = Y_n + h\\, F(x_n, Y_n)$$\n- **Error de truncamiento local** (1 paso): $O(h^2)$.\n- **Error global** (en $[x_0, x_f]$ con $\\sim 1/h$ pasos): **$O(h)$**.',
    hint: 'Se pierde 1 orden al acumular $\\sim (x_f - x_0)/h$ pasos.',
    trap: 'Solo usa 1 evaluación de $F$ por paso, pero exige pasos $h$ muy pequeños para ser preciso y es inestable si $h$ supera el límite de estabilidad.'
  },
  {
    id: 'c2-055',
    deckId: 'c2-integ-edo',
    front: 'En **Runge-Kutta de orden 2 (RK2)**, ¿qué condición ligan $a_1, a_2, p, q$ y qué variantes dan $a_2 = 1/2$ y $a_2 = 1$?',
    back: 'Esquema: $Y_{n+1} = Y_n + h(a_1 k_1 + a_2 k_2)$ con $k_1 = F(x_n, Y_n)$, $k_2 = F(x_n + ph, Y_n + qhk_1)$.\nCondición de orden 2: $a_1 + a_2 = 1$ y $a_2 p = a_2 q = \\frac{1}{2}$ (error global **$O(h^2)$**).\n- $a_2 = 1/2 \\implies p=q=1$ (**Método de Heun**).\n- $a_2 = 1 \\implies a_1=0, p=q=1/2$ (**Punto medio**).',
    hint: '2 evaluaciones de $F$ por paso.',
    trap: 'En `practica_15.cpp` tienes `a2 = 0.5, a1 = 1.0 - a2, q = 1/(2.0*a2)` (Heun).'
  },
  {
    id: 'c2-056',
    deckId: 'c2-integ-edo',
    front: 'Escribe las 4 pendientes $k_1, k_2, k_3, k_4$ y la fórmula de actualización de **Runge-Kutta clásico de orden 4 (RK4)**.',
    back: '$$k_1 = F(x_n, Y_n)$$\n$$k_2 = F\\!\\left(x_n + \\frac{h}{2}, Y_n + \\frac{h}{2}k_1\\right)$$\n$$k_3 = F\\!\\left(x_n + \\frac{h}{2}, Y_n + \\frac{h}{2}k_2\\right)$$\n$$k_4 = F(x_n + h, Y_n + h k_3)$$\n$$Y_{n+1} = Y_n + \\frac{h}{6}(k_1 + 2k_2 + 2k_3 + k_4)$$\nError global: **$O(h^4)$** (4 evaluaciones/paso).',
    hint: 'Fíjate en la simetría con Simpson: pesos 1, 2, 2, 1 sobre 6.',
    trap: 'En sistemas autónomos ($F$ no depende de $x$, como en P15) basta pasar `Y + 0.5*h*k1`; si depende de $x$, no olvides actualizar también $x_n + h/2$ y $x_n + h$.'
  },
  {
    id: 'c2-057',
    deckId: 'c2-integ-edo',
    front: '¿Cómo adaptas tus funciones de Euler / RK2 / RK4 (diseñadas para $Y\' = F(x, Y)$) si el examen te da una EDO de orden 2, $y\'\' + \\gamma y\' + \\omega^2 y = 0$?',
    back: 'Reduces a un **sistema vectorial de orden 1** definiendo $Y = \\begin{pmatrix} y \\\\ v \\end{pmatrix}$ con $v = y\'$:\n$$Y\' = \\begin{pmatrix} y\' \\\\ v\' \\end{pmatrix} = \\begin{pmatrix} Y(1,0) \\\\ -\\gamma Y(1,0) - \\omega^2 Y(0,0) \\end{pmatrix}$$\nBasta reescribir la función `dY(x, Y)` como un `matrix<double>(2, 1)` y el bucle de RK4 queda idéntico.',
    hint: 'Cada derivada adicional añade una componente al vector columna $Y$.',
    trap: 'Asegúrate de inicializar `Y(0,0) = y0` y `Y(1,0) = y\'0` en el orden exacto que pusiste en `dY`.'
  },
  {
    id: 'c2-058',
    deckId: 'c2-integ-edo',
    front: 'En `practica_15.cpp`, ¿por qué el bucle avanza `++i; x = x0 + h * i;` en lugar de hacer `x += h;` en cada paso?',
    back: 'Porque sumar `h` repetidamente (ej. `0.1` en binario no es exacto) **acumula error de redondeo** en `x`, pudiendo saltarse el último punto `x <= xf` cuando `x` llega a `2.0000000000000004`. Con `x = x0 + h * i` el error no se acumula.',
    hint: 'Aun así, vigila condiciones `x <= xf + 0.5*h` o contar $N = \\text{round}((x_f - x_0)/h)$ pasos.',
    trap: 'Si haces `while (x <= xf)` con `h = 0.1` y `xf = 2.0`, una milmillonésima por encima de `2.0` te deja sin imprimir `t = 2.0`.'
  },
  {
    id: 'c2-059',
    deckId: 'c2-integ-edo',
    front: 'Perturbación: ¿qué ocurre si lanzas Simpson 1/3 sobre una función suave $f$ con $n$ impar, y qué pasa si integras $|x|$ en $[-1, 1]$ con Gauss-Legendre?',
    back: '1. Con $n$ impar, el bucle por pares de Simpson **deja el último subintervalo sin integrar** o lee fuera de rango (arreglar aplicando Trapecio o 3/8 al final, o forzando $n$ par).\n2. En $|x|$ sobre $[-1, 1]$, la derivada es discontinua en $x=0$: Gauss-Legendre converge lento porque asume $f \\in C^{2n}$. Hay que partir en $[-1,0] + [0,1]$.',
    hint: 'Suavidad $C^{2n}$ en Gauss y $C^4$ en Simpson.',
    trap: 'Regla de oro antes de integrar: busca picos, discontinuidades o asíntotas integrables en $[a, b]$.'
  },
  {
    id: 'c2-060',
    deckId: 'c2-integ-edo',
    front: '¿Por qué en física computacional suele compensar **RK4** ($4$ eval/paso) frente a **Euler** ($1$ eval/paso) para alcanzar una precisión fija $\\varepsilon = 10^{-8}$?',
    back: 'Euler necesita $h \\sim 10^{-8} \\implies 10^8$ pasos ($10^8$ evals y enorme error de redondeo).\nRK4 necesita $h \\sim (10^{-8})^{1/4} = 10^{-2} \\implies 100$ pasos ($400$ evals): **250.000 veces menos trabajo** para el mismo error.',
    hint: 'Orden $O(h^4)$ aplasta el coste de 4 evaluaciones.',
    trap: 'Solo para pasos gigantes donde la función no sea suave o en problemas muy rígidos (*stiff*) cambia esta comparación.'
  },

  // === 7. C++, CMATRIX Y TRAMPAS DE EXAMEN UAM (12) ===
  {
    id: 'c2-061',
    deckId: 'c2-examen',
    front: 'Chuleta `cmatrix`: ¿cómo se escribe traspuesta, inversa, determinante, traza, norma infinito y tamaño de `matrix<double> A`?',
    back: '```cpp\n~A           // Traspuesta (NO existe .transpose()!)\n!A           // Inversa\nA.det()      // Determinante\nA.trace()    // Traza\nA.normI()    // Norma infinito (max fila)\nA.rowno(); A.colno(); // Dimensiones (0-based)\n```',
    hint: 'Tilde para traspuesta, exclamación para inversa.',
    trap: 'Escribir `A.transpose()` en el examen da error de compilación inmediato.'
  },
  {
    id: 'c2-062',
    deckId: 'c2-examen',
    front: '¿Cómo inicializas una `matrix<double>` en `cmatrix` a ceros, a la identidad, o directamente desde un array 2D de C++?',
    back: '```cpp\nmatrix<double> A(n, m); A.null();\nmatrix<double> I(n, n); I.unit();\n\ndouble datos[3][3] = {{1,2,3},{4,5,6},{7,8,9}};\nmatrix<double> M(3, 3, (double*)datos);\n```',
    hint: '`.null()`, `.unit()` y cast `(double*)datos`.',
    trap: 'Sin `.null()`, una matriz recién declarada en `cmatrix` suele inicializarse a cero, pero explicitarlo evita sustos.'
  },
  {
    id: 'c2-063',
    deckId: 'c2-examen',
    front: '¿Por qué debes fijar `cout << setprecision(15);` Y TAMBIÉN `ff << setprecision(15);` en TODOS los `ofstream` (incluida `escribir_fichero`)?',
    back: 'Porque por defecto C++ trunca la salida a **6 cifras significativas**.\nEn tus parciales 2017/2018 eso ocultaba cambios a partir de la 7ª cifra, hacía parecer iguales filas distintas en tablas de barrido y arruinaba la comparación con tolerancias de $10^{-11}$.',
    hint: 'Cada `ofstream` tiene su propio estado de formato independiente de `cout`.',
    trap: 'En las tablas del informe LaTeX, muestra **12–15 cifras** si las tolerancias bajan a $10^{-11}$ (no redondees a 9 decimales).'
  },
  {
    id: 'c2-064',
    deckId: 'c2-examen',
    front: 'Nombra 4 trampas de sintaxis numérica en C++ que te han costado puntos o bugs en prácticas.',
    back: '1. Usar `abs(x)` en lugar de `fabs(x)` para `double` (o olvidar `#include <cmath>` y `<iomanip>`).\n2. **División entera:** escribir `1/2` o `1/6` en vez de `1.0/2.0` o `1.0/6.0` (vale `0`).\n3. Poner coma decimal `1,2` o usar el operador coma sin querer.\n4. Dejar `#include` duplicados o `cout` de depuración dentro de bucles.',
    hint: 'Revisa cada división literal y cada cabecera.',
    trap: 'En `practica_15.cpp` escribiste `(1/6.0)`: funciona porque `6.0` es `double`, pero `(1/6)*h` sería `0` silenciosamente.'
  },
  {
    id: 'c2-065',
    deckId: 'c2-examen',
    front: '¿Con qué flags debes compilar en el examen para pillar bugs de variables sin usar, retornos faltantes y avisos reales sin ahogarte en ruido de `cmatrix`?',
    back: '```bash\ng++ -Wall -Wextra -Wno-volatile -Wno-reorder -Wno-unused-but-set-variable codigo.cpp -o codigo.exe\n```\nY corregir **todos los warnings** que salgan en tu propio `.cpp`.',
    hint: 'Los `-Wno-...` silencian solo las cabeceras viejas de `cmatrix`.',
    trap: 'Un warning de "control reaches end of non-void function" suele significar que olvidaste `return` en una rama de error.'
  },
  {
    id: 'c2-066',
    deckId: 'c2-examen',
    front: '¿Qué es la **Regla de Arquitectura Literal** del enunciado (lección del Parcial 2017)?',
    back: '- Si el enunciado pide que una función realice el bucle completo y devuelva un vector/historial a `main` (ej. `Off(A^(K))` en Jacobi), **NO saques el `while` a `main`**.\n- Si pide que `main` genere un fichero con columnas derivadas (ej. `K`, `Off(A^K)/Off(A)`, cota teórica), **calcúlalo entero en C++**, no lo dejes crudo para MATLAB.\n- Respeta al carácter los **nombres de ficheros** pedidos.',
    hint: 'Evalúan tanto el resultado como la estructura pedida.',
    trap: 'Si un nombre de fichero pedido es `resultados_ej1.dat` y entregas `examen20171.dat`, el script corrector puede no encontrarlo.'
  },
  {
    id: 'c2-067',
    deckId: 'c2-examen',
    front: '¿Cuándo debe llevar cabecera `"nrows ncols"` en la primera línea un fichero de matriz generado en C++, y cuándo NO?',
    back: '- **Con cabecera `"nrows ncols"` (`cabecera_cmatrix = true`):** si se va a volver a leer con `ImportMatrix(...)` de `cmatrix`.\n- **Sin cabecera (`false`):** si es una tabla de columnas para graficar en **MATLAB / Gnuplot** (o pon cabecera comentada/columnas explícitas si la piden).',
    hint: '`ImportMatrix` lee primero `nrows` y `ncols`.',
    trap: 'Si mezclas ambos formatos, `ImportMatrix` leerá la primera fila de datos como dimensiones y fallará o corromperá la matriz.'
  },
  {
    id: 'c2-068',
    deckId: 'c2-examen',
    front: '¿En qué consiste la **Regla Anti-Desfase** tras editar aunque sea 1 línea del `.cpp` en los últimos minutos de examen?',
    back: 'Si modificas aunque sea una coma o una cabecera de salida en tu `.cpp`, debes **RECOMPILAR Y VOLVER A EJECUTAR** inmediatamente para regenerar todos los `.dat`/`.txt`.\nLuego abre los `.dat` con tus propios ojos y verifica que tienen 15 cifras, las columnas pedidas y sentido físico/numérico.',
    hint: 'Fallo grave del Parcial 2017 Ej. 1: el código final no correspondía con el `.dat` entregado.',
    trap: 'Nunca entregues un `.dat` generado por una versión anterior del `.cpp`.'
  },
  {
    id: 'c2-069',
    deckId: 'c2-examen',
    front: '¿Cuáles son los 5 puntos de una **discusión cuantitativa de 10** en el informe PDF (3,0 / 10 puntos de la nota total)?',
    back: '1. **Orden de convergencia con números:** p. ej. 8 órdenes en `tol` $\\implies +2$ iteraciones ($p=2$).\n2. **Por qué falla/tarda una semilla:** evaluar $\\det(J)$ o $f\'(x_0)$ en $x_0$.\n3. **Suelo de error ULP:** explicar saturación en $\\sim M\\cdot 2^{-52}$.\n4. **Justificar convergencia lineal:** dominancia diagonal (`ratio_max < 1`), GS vs Jacobi, $\\|x_{\\text{LU}}-x_{\\text{Jac}}\\|_\\infty$.\n5. **Gráficas y escala log:** por qué la cota es recta en semilog y por qué la escala lineal aplasta la curva.',
    hint: 'Responder POR QUÉ con números, no solo QUÉ salió.',
    trap: 'Dejar el informe para los últimos 3 minutos por falta de tiempo te regala un 6,9 cuando el código era de 9,5.'
  },
  {
    id: 'c2-070',
    deckId: 'c2-examen',
    front: 'En Newton 1D, ¿por qué debes evitar inicializar `double x_nuevo = 0;` y entrar a un `while (fabs(G(x_nuevo)) > tol)`?',
    back: '1. Evalúas **`G(0)` en frío** (si $x=0$ está fuera del dominio, como $\\ln(x)$ o $1/x$, produces `NaN` antes de empezar).\n2. Parar solo por `|G(x)| > tol` falla en raíces muy planas o funciones de escala enorme: usa criterio de paso `fabs(x_new - x_old) > tol` con evaluación inicial en `x0`.',
    hint: 'Evalúa siempre en `x0` o usa `do { ... } while (...)` protegido.',
    trap: 'También pon `num_iteraciones = 0;` al inicio de la función para que los barridos en bucle no acumulen el contador.'
  },
  {
    id: 'c2-071',
    deckId: 'c2-examen',
    front: 'Si trabajas en una variable adimensional $x = r / r_0$ para evitar exponentes extremos en C++, ¿qué debes comprobar obligatoriamente al imprimir y escribir el informe?',
    back: '1. **Deshacer el cambio de variable** al entregar la magnitud física ($r = x \\cdot r_0$).\n2. Indicar explícitamente las **unidades físicas** (ej. fm, m, MeV) tanto en `cout`/tablas como en el PDF.',
    hint: 'Comprueba unidades y potencias de 10 ($r_0 = 1.5\\times 10^{-15}$ vs $1.2\\times 10^{-15}$).',
    trap: 'Adimensionalizar estabiliza Newton y el Jacobiano, pero entregar $x = 2.4$ en vez de $r$ en metros/fm cuesta puntos tontos.'
  },
  {
    id: 'c2-072',
    deckId: 'c2-examen',
    front: 'Checklist rápido de los 10 minutos finales de revisión del PDF LaTeX antes de entregar:',
    back: '- Cero huecos de plantilla sin rellenar (`"contenidos..."`) ni nombres de otro examen (`examen2018.dat`).\n- Cero referencias rotas (`Figura 11` en vez de `Figura 1`).\n- Cero palabras duplicadas (`"el el while"`).\n- Correspondencia exacta entre símbolos/colores de la gráfica y el texto.\n- Exponentes correctos ($e^{-r/r_0}$ vs $e^{-r_0/r}$) y coherencia dimensional ("fuerza", no "potencial").',
    hint: 'Leer el PDF compilado entero de principio a fin.',
    trap: 'Un error tipográfico en una fórmula o figura invertida da mala impresión inmediata al corregir.'
  }
];
