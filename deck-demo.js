export const DEFAULT_DECKS = [
  {
    id: 'demo-starter',
    name: 'Mazo de prueba',
    desc: 'Tarjetas de ejemplo (puedes eliminar este mazo cuando quieras)'
  }
];

export const DEFAULT_CARDS = [
  {
    id: 'demo-001',
    deckId: 'demo-starter',
    front: '¿Cómo funciona la **repetición espaciada (SM-2)** en esta app?',
    back: 'Cada tarjeta programa su siguiente repaso según tu respuesta:\n- **Otra vez:** reinicia el paso de aprendizaje.\n- **Difícil / Bien / Fácil:** ajusta el intervalo en días y el factor de facilidad.\n\nTodo se guarda en local (offline) y puedes sincronizarlo con tu propio **Google Drive** en la pestaña **Sincronizar**.',
    hint: 'Cuanto mejor recuerdas una tarjeta, más crece su intervalo.',
    trap: 'Si solo quieres repasar sin alterar las fechas del algoritmo SM-2, usa **Repaso libre (Cram)**.'
  },
  {
    id: 'demo-002',
    deckId: 'demo-starter',
    front: 'Ejemplo de **LaTeX** inline y en bloque: escribe la identidad de Euler y la integral gaussiana.',
    back: 'Inline: $e^{i\\pi} + 1 = 0$.\nEn bloque:\n$$\\int_{-\\infty}^{\\infty} e^{-x^2}\\,dx = \\sqrt{\\pi}$$\nUsa `$ ... $` para fórmulas en línea y `$$ ... $$` para ecuaciones centradas.',
    hint: 'KaTeX se cachea para funcionar también sin conexión.',
    trap: 'Al generar tarjetas en formato **JSON** (por ejemplo con IA), recuerda escapar las barras invertidas como `\\\\frac`, `\\\\pi`, `\\\\int`.'
  },
  {
    id: 'demo-003',
    deckId: 'demo-starter',
    front: 'Ejemplo de **código** en tarjetas y cómo limpiar este mazo de prueba.',
    back: 'Puedes usar código en línea como `O(n log n)` o bloques con triple acento grave:\n```python\ndef sm2_next(interval, ease):\n    return max(1, round(interval * ease))\n```\nCuando quieras empezar de cero, pulsa el icono **⚙** de este mazo y elige **Eliminar mazo**.',
    hint: 'También puedes importar mazos `.json` desde **Importar archivo** o `AnkiC2/mazos` en Drive.',
    trap: 'Si editas o añades tarjetas manualmente, usa el botón **Añadir** de la barra superior para previsualizar el LaTeX en vivo.'
  }
];
