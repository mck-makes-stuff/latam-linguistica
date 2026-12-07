// Encabezado que se recoge al bajar: queda sólo el logo, pequeño y flotante;
// el menú vuelve al subir. El encabezado es fijo y su altura completa se reserva
// arriba (--alto-encabezado), así el contenido no salta al cambiar de estado.
(() => {
  const raiz = document.documentElement;
  const enc = document.querySelector(".encabezado");
  if (!enc) return;

  const medir = () => {
    const clases = enc.className;
    enc.classList.remove("compacto", "menu");
    raiz.style.setProperty("--alto-encabezado", `${enc.offsetHeight}px`);
    enc.className = clases;
  };

  let ultimo = scrollY;
  const actualizar = () => {
    const y = Math.max(0, scrollY);
    const umbral = enc.offsetHeight;
    if (y <= umbral) enc.classList.remove("compacto", "menu");
    else {
      enc.classList.add("compacto");
      if (y < ultimo - 4) enc.classList.add("menu");
      else if (y > ultimo + 4) enc.classList.remove("menu");
    }
    ultimo = y;
  };

  medir();
  actualizar();
  addEventListener("resize", medir);
  addEventListener("load", medir);
  document.fonts?.ready.then(medir);  // la tipografía web puede cambiar la altura
  addEventListener("scroll", actualizar, { passive: true });
  // Al tabular por el menú, se muestra aunque se esté bajando
  enc.addEventListener("focusin", () => enc.classList.add("menu"));
})();
