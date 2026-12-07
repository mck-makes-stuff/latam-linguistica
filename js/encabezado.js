// Encabezado «fluido»: se queda un rato al bajar, luego se esconde,
// y reaparece de inmediato en cuanto se sube.
(() => {
  const enc = document.querySelector(".encabezado");
  if (!enc) return;
  const raiz = document.documentElement;
  const DISTANCIA = 150; // píxeles que se desplaza antes de esconderse al bajar
  const TOLERANCIA = 2;  // movimiento mínimo hacia arriba para mostrarse
  let oculto = false;
  let ultimo = Math.max(scrollY, 0);
  let pendiente = false;

  const fijar = () => raiz.style.setProperty("--alto-visible", oculto ? "0px" : `${enc.offsetHeight}px`);
  const medir = () => { raiz.style.setProperty("--alto-encabezado", `${enc.offsetHeight}px`); fijar(); };
  const poner = (valor) => {
    if (valor === oculto) return;
    oculto = valor;
    enc.classList.toggle("oculto", valor);
    fijar();
  };

  const revisar = () => {
    pendiente = false;
    const y = Math.max(scrollY, 0); // en iOS el rebote puede dar valores negativos
    const dy = y - ultimo;
    ultimo = y;
    if (y <= 0) poner(false);
    else if (dy < -TOLERANCIA) poner(false);
    else if (dy > 0 && y > DISTANCIA && !enc.contains(document.activeElement)) poner(true);
  };

  addEventListener("scroll", () => {
    if (!pendiente) { pendiente = true; requestAnimationFrame(revisar); }
  }, { passive: true });
  enc.addEventListener("focusin", () => poner(false));
  addEventListener("resize", medir);
  medir();
})();
