// Estado de la aplicación, sincronizado con la URL
// (#concepto=palomitas&variante=pochoclo&pais=ARG  o  #palabra=chévere)
// para que cada vista se pueda enlazar y citar. La vista (palabras u origen) la fija la página.

const oyentes = new Set();
export const estado = { modo: "concepto", vista: "palabras", concepto: null, variante: null, pais: null, palabra: null };

export function suscribir(fn) { oyentes.add(fn); }

export function actualizar(cambios, { sinURL = false } = {}) {
  Object.assign(estado, cambios);
  if (!sinURL) escribirURL();
  oyentes.forEach((fn) => fn(estado));
}

function escribirURL() {
  const p = new URLSearchParams();
  if (estado.modo === "palabra" && estado.palabra) p.set("palabra", estado.palabra);
  else {
    if (estado.concepto) p.set("concepto", estado.concepto);
    if (estado.variante) p.set("variante", estado.variante);
  }
  if (estado.pais) p.set("pais", estado.pais);
  history.replaceState(null, "", "#" + p.toString());
}

// Recuerdo de la portada durante la visita (pestaña): posición y lo elegido en el explorador
export function recordar(cambios) {
  try {
    const previo = JSON.parse(sessionStorage.getItem("portada") || "{}");
    sessionStorage.setItem("portada", JSON.stringify({ ...previo, ...cambios }));
  } catch (e) {}
}

export function leerURL() {
  const p = new URLSearchParams(location.hash.slice(1));
  return {
    concepto: p.get("concepto"),
    variante: p.get("variante"),
    pais: p.get("pais"),
    palabra: p.get("palabra"),
    modo: p.get("palabra") ? "palabra" : "concepto",
  };
}
