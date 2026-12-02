// Apertura y relato de la portada: una palabra primero, luego todas, luego su origen.
import { cargarTodo, vistaConcepto, colorTono, colorOrigen, grupoDe, ORIGENES } from "./datos.js";
import { crearMapa } from "./mapa.js";
import { esc } from "./panel.js";
import { recordar } from "./estado.js";

const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;

// La altura del encabezado fijo define dónde se pega el mapa del relato
const encabezado = document.querySelector(".encabezado");
const medir = () => document.documentElement.style.setProperty("--alto-encabezado", `${encabezado.offsetHeight}px`);
medir();
addEventListener("resize", medir);

// La primera visita empieza por la apertura (el navegador no debe restaurar el desplazamiento).
// Si la persona ya estuvo en la portada en esta pestaña, vuelve a donde estaba, sin la animación.
history.scrollRestoration = "manual";
const deVuelta = document.documentElement.classList.contains("de-vuelta");
let guardado = null;
try { guardado = JSON.parse(sessionStorage.getItem("portada") || "null"); } catch (e) {}
let pendiente = false;
const guardarPosicion = () => {
  if (pendiente) return;
  pendiente = true;
  setTimeout(() => { pendiente = false; recordar({ y: scrollY }); }, 200);
};
if (deVuelta) scrollTo({ top: guardado?.y || 0, behavior: "instant" });
else scrollTo(0, 0);

// --- Logo sobre el telón ------------------------------------------------------------
// Aparece grande en crema sobre las cortinas cerradas y, mientras se abren, vuela a su
// sitio en el encabezado, encogiéndose y tomando el color de la tinta.
const telon = document.querySelector(".logo-telon");
const logoFijo = document.querySelector(".marca .logo");
if (telon && !deVuelta && !reducido) {
  const T = 2250; // ms desde que empieza a cargar la página: aparece 0,15–0,65 s, vuela 1,1–2,25 s
  const ahora = performance.now();
  if (ahora < 1000) {
    Object.assign(logoFijo.style, { animation: "none", opacity: "0" }); // lo sustituye el logo en vuelo hasta que aterriza
    const fin = logoFijo.getBoundingClientRect();
    const ini = telon.getBoundingClientRect();
    const desde = `translate(${ini.left - fin.left}px, ${ini.top - fin.top}px) scale(${ini.width / fin.width})`;
    Object.assign(telon.style, { animation: "none", translate: "none", left: `${fin.left}px`, top: `${fin.top}px`,
      width: `${fin.width}px`, height: `${fin.height}px`, transformOrigin: "0 0" });
    const crema = getComputedStyle(document.documentElement).getPropertyValue("--crema").trim();
    const tinta = getComputedStyle(document.documentElement).getPropertyValue("--tinta").trim();
    const o = (ms) => ms / T;
    const vuelo = telon.animate([
      { offset: 0, opacity: 0, transform: desde, backgroundColor: crema },
      { offset: o(150), opacity: 0, transform: desde, backgroundColor: crema, easing: "ease-out" },
      { offset: o(650), opacity: 1, transform: desde, backgroundColor: crema },
      { offset: o(1100), opacity: 1, transform: desde, backgroundColor: crema, easing: "cubic-bezier(.65, 0, .25, 1)" },
      { offset: o(1550), backgroundColor: crema }, // sigue en crema mientras pasa sobre las cortinas
      { offset: o(1850), backgroundColor: tinta },
      { offset: 1, opacity: 1, transform: "none", backgroundColor: tinta },
    ], { duration: T, delay: -ahora, fill: "forwards" });
    vuelo.finished.then(() => { logoFijo.style.animation = "none"; logoFijo.style.opacity = "1"; telon.remove(); });
  }
} else telon?.remove();

// --- Apertura: la palabra cambia de país en país ----------------------------------
// No depende de los datos: las palabras salen a su hora aunque el mapa tarde en descargarse.
const giro = [["cabrita", "CHL", "Chile"], ["pochoclo", "ARG", "Argentina"], ["pororó", "PRY", "Paraguay"], ["cancha", "PER", "Perú"],
  ["canguil", "ECU", "Ecuador"], ["crispeta", "COL", "Colombia"], ["cotufa", "VEN", "Venezuela"], ["poporopo", "GTM", "Guatemala"],
  ["pipoca", "BOL", "Bolivia"], ["palomitas", "ESP", "España"]];
let color = () => "var(--var-otras)"; // se completa cuando llegan los datos
let iluminar = () => {};
const caja = document.querySelector(".apertura-palabra");
const palabra = document.getElementById("palabra-giratoria");
const pais = document.getElementById("pais-giratorio");
const bajar = document.querySelector(".apertura-bajar");
let indice = 0;
const mostrar = () => {
  const [f, , nombre] = giro[indice];
  palabra.textContent = f;
  pais.textContent = nombre;
  caja.style.setProperty("--c", color(f));
};
function siguientePalabra() {
  caja.classList.add("cambiando");
  setTimeout(() => {
    indice = (indice + 1) % giro.length;
    mostrar();
    caja.classList.remove("cambiando");
    iluminar();
  }, 260);
}
mostrar();

// La pregunta termina de aparecer a los ~2,3 s; luego 2 s para pensar la respuesta propia
const PAUSA = deVuelta ? 0 : 4850, INTERVALO = 1500;
if (deVuelta) bajar.classList.add("visible");
if (!reducido) {
  let reloj = null;
  setTimeout(() => {
    caja.classList.remove("esperando");
    iluminar();
    reloj = setInterval(() => {
      siguientePalabra();
      bajar.classList.add("visible"); // «Descúbrelo» aparece tras el primer cambio de palabra
    }, INTERVALO);
  }, Math.max(0, PAUSA - performance.now()));
  // Si la persona no se ha movido, la página «rebota» para sugerir que hay más abajo (sin desplazarse sola)
  let tocado = false;
  for (const ev of ["wheel", "touchstart", "keydown", "mousedown", "scroll"]) addEventListener(ev, () => { tocado = true; }, { once: true, passive: true });
  const rebotar = () => {
    if (tocado || scrollY > 40 || document.body.classList.contains("sin-apertura")) return;
    document.body.animate([
      { transform: "translateY(0)" },
      { transform: "translateY(-56px)", offset: 0.35 },
      { transform: "translateY(0)", offset: 0.7 },
      { transform: "translateY(-16px)", offset: 0.85 },
      { transform: "translateY(0)" },
    ], { duration: 1300, easing: "ease-in-out" });
  };
  const primerRebote = Math.max(0, PAUSA - performance.now()) + INTERVALO * 3;
  if (!deVuelta) {
    setTimeout(rebotar, primerRebote);
    setTimeout(rebotar, primerRebote + 9000);
  }
  addEventListener("scroll", () => { if (scrollY > innerHeight) clearInterval(reloj); }, { passive: true });
} else {
  caja.classList.remove("esperando");
  bajar.classList.add("visible");
}

// --- Datos: colores de las palabras y mapa tenue detrás de la pregunta ---------------
const { paises, conceptos } = await cargarTodo();
const concepto = conceptos.find((c) => c.id === "palomitas");
const vista = vistaConcepto(concepto);
const porForma = new Map(vista.variantes.map((v) => [v.forma, v]));
color = (forma) => (porForma.has(forma) ? colorTono(porForma.get(forma).tono) : "var(--var-otras)");
caja.style.setProperty("--c", color(giro[indice][0]));

const mapaApertura = crearMapa(paises, { svg: "#mapa-apertura", info: "#info-apertura", contenedor: "#apertura", id: "a" });
mapaApertura.pintar({ relleno: () => "var(--crema-2)", etiqueta: () => null });
iluminar = () => {
  if (caja.classList.contains("esperando")) return;
  const [f, iso] = giro[indice];
  const lugares = new Set([iso]);
  mapaApertura.pintar({ relleno: (p) => (lugares.has(p) ? color(f) : "var(--crema-2)"), etiqueta: () => null, recuadroDestacado: iso === "ESP" });
};
iluminar();

// --- Relato -------------------------------------------------------------------
document.querySelectorAll(".palabra-marcada").forEach((s) => s.style.setProperty("--c", color(s.dataset.forma)));

const mapa = crearMapa(paises, { svg: "#mapa-relato", info: "#info-relato", contenedor: "#relato-caja", id: "r" });
const leyenda = document.getElementById("relato-leyenda");
const NEUTRO = "var(--crema-2)";
const sinRayas = (fn) => (iso) => fn(iso) ?? NEUTRO;
let pasoActual = -1;

mapa.definirInfo(({ iso3, nombre }) => {
  const vs = vista.porPais.get(iso3) || [];
  return `<strong>${esc(nombre)}</strong><br>${vs.map((v) => esc(v.forma)).join(", ") || "sin palabra regional registrada"}`;
});

function soloFormas(formas) {
  return (iso) => {
    const v = (vista.porPais.get(iso) || []).find((x) => formas.includes(x.forma));
    return v ? color(v.forma) : null;
  };
}
const etiquetaFormas = (formas) => (iso) => (vista.porPais.get(iso) || []).find((x) => formas.includes(x.forma))?.forma || null;
const chip = (c, texto) => `<span><span class="muestra" style="background:${c}"></span>${esc(texto)}</span>`;
const principal = (iso) => vista.porPais.get(iso)?.[0];

const PASOS = [
  () => {
    mapa.pintar({ relleno: () => NEUTRO, etiqueta: () => null });
    leyenda.innerHTML = "";
  },
  () => {
    const f = ["pochoclo"];
    mapa.pintar({ relleno: sinRayas(soloFormas(f)), etiqueta: etiquetaFormas(f) });
    leyenda.innerHTML = chip(color("pochoclo"), "pochoclo");
  },
  () => {
    const f = ["pochoclo", "cancha", "canguil", "crispeta", "cotufa"];
    mapa.pintar({ relleno: sinRayas(soloFormas(f)), etiqueta: etiquetaFormas(f) });
    leyenda.innerHTML = f.map((x) => chip(color(x), x)).join("");
  },
  () => {
    mapa.pintar({
      relleno: (iso) => (principal(iso) ? colorTono(principal(iso).tono) : null),
      etiqueta: (iso) => { const vs = vista.porPais.get(iso); return vs ? (vs.length > 1 ? `${vs[0].forma} +${vs.length - 1}` : vs[0].forma) : null; },
    });
    leyenda.innerHTML = vista.variantes.map((v) => chip(colorTono(v.tono), v.forma)).join("")
      + `<span><span class="muestra rayada"></span>sin palabra regional</span>`;
  },
  () => {
    mapa.pintar({
      relleno: (iso) => (principal(iso) ? colorOrigen(grupoDe(principal(iso))) : null),
      etiqueta: (iso) => principal(iso)?.forma || null,
    });
    const grupos = Object.keys(ORIGENES).filter((g) => vista.variantes.some((v) => grupoDe(v) === g));
    leyenda.innerHTML = grupos.map((g) => chip(colorOrigen(g), ORIGENES[g].nombre)).join("");
  },
  () => {
    const cotufa = porForma.get("cotufa");
    mapa.pintar({
      relleno: (iso) => (principal(iso) ? colorTono(principal(iso).tono) : null),
      etiqueta: (iso) => (cotufa?.paises.includes(iso) ? "cotufa" : null),
      resaltados: new Set(cotufa?.paises || []),
      recuadroDestacado: true,
    });
    leyenda.innerHTML = chip(color("cotufa"), "cotufa: Canarias (España) y Venezuela");
  },
];

function activar(n) {
  if (n === pasoActual) return;
  pasoActual = n;
  document.querySelectorAll(".paso").forEach((p) => p.classList.toggle("activo", +p.dataset.paso === n));
  PASOS[n]();
}
activar(0);

const observador = new IntersectionObserver((entradas) => {
  for (const e of entradas) if (e.isIntersecting) activar(+e.target.dataset.paso);
}, { rootMargin: matchMedia("(max-width: 760px)").matches ? "-62% 0px -30% 0px" : "-45% 0px -45% 0px" });
document.querySelectorAll(".paso").forEach((p) => observador.observe(p));

recordar({ y: deVuelta ? guardado?.y || 0 : scrollY });
addEventListener("scroll", guardarPosicion, { passive: true });
// Con los mapas ya dibujados la página tiene su altura final: se vuelve a la posición guardada
if (deVuelta && guardado?.y) {
  await document.fonts.ready;
  requestAnimationFrame(() => requestAnimationFrame(() => scrollTo({ top: guardado.y, behavior: "instant" })));
}
