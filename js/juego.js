// «¿Dónde se dice?»: se reparten palabras de un concepto y hay que llevar cada una
// a un país donde se usa (cualquiera de ellos vale). Se arrastra o se toca la ficha y luego el país.
import { cargarTodo, vistaConcepto } from "./datos.js";
import { iniciarMapa, pintar, definirInfo } from "./mapa.js";
import { esc } from "./panel.js";

const RONDAS = 5;
const FICHAS = 4;
const MAX_PAISES = 12;   // las palabras de casi todos los países no tienen gracia
const MAX_FALLOS = 3;    // a los tres fallos la palabra se resuelve sola, sin puntos

const { paises, conceptos } = await cargarTodo();
const nombres = Object.fromEntries(paises.map((f) => [f.properties.iso3, f.properties.nombre]));
const lista = (isos) => isos.map((p) => esc(nombres[p] || p)).join(", ");

// Conceptos jugables: al menos FICHAS palabras con pocos países
const jugables = conceptos.map((c) => ({
  concepto: c,
  palabras: vistaConcepto(c).variantes.filter((v) => v.paises.length && v.paises.length <= MAX_PAISES),
})).filter((j) => j.palabras.length >= FICHAS);

const azar = (arr) => arr.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

// --- Estado ---------------------------------------------------------------------
// La partida se guarda en el navegador: sólo se pierde con «Reiniciar» o «Jugar otra vez».
let ronda, puntos, racha, aciertosLimpios, mazo, actual, seleccionada, pantalla, fin;
const CLAVE = "juego-partida";
function guardar() {
  try {
    localStorage.setItem(CLAVE, JSON.stringify({
      ronda, puntos, racha, aciertosLimpios, pantalla, fin,
      mazo: mazo.map((j) => j.concepto.id),
      concepto: actual.concepto.id,
      fichas: actual.fichas.map((f) => ({ forma: f.v.forma, fallos: f.fallos, pais: f.pais, estado: f.estado })),
    }));
  } catch (e) {}
}
// Devuelve false si no hay partida guardada o si ya no encaja con los datos
function recuperar() {
  let g;
  try { g = JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { return false; }
  if (!g) return false;
  const porId = new Map(jugables.map((j) => [j.concepto.id, j]));
  const m = g.mazo?.map((id) => porId.get(id));
  const j = porId.get(g.concepto);
  if (!m || m.length !== RONDAS || m.includes(undefined) || !j) return false;
  const fichas = g.fichas.map((f) => {
    const v = j.palabras.find((p) => p.forma === f.forma);
    return v && { v, fallos: f.fallos, pais: f.pais, estado: f.estado };
  });
  if (fichas.includes(undefined)) return false;
  ({ ronda, puntos, racha, aciertosLimpios, fin } = g);
  mazo = m; actual = { concepto: j.concepto, fichas }; seleccionada = null;
  pintarMapa();
  if (g.pantalla === "final") mostrarFinal();
  else if (g.pantalla === "resumen" || fichas.every((f) => f.estado !== "libre")) mostrarResumen();
  else mostrarRonda();
  return true;
}
function nuevaPartida() {
  ronda = 0; puntos = 0; racha = 0; aciertosLimpios = 0; fin = null;
  mazo = azar(jugables).slice(0, RONDAS);
  siguienteRonda();
}
function siguienteRonda() {
  const j = mazo[ronda];
  // Mezcla: palabras de uno o dos países (difíciles) y alguna más extendida
  const pocas = azar(j.palabras.filter((v) => v.paises.length <= 2));
  const resto = azar(j.palabras.filter((v) => v.paises.length > 2));
  const elegidas = azar([...pocas.slice(0, 2), ...resto, ...pocas.slice(2)].slice(0, FICHAS));
  actual = { concepto: j.concepto, fichas: elegidas.map((v) => ({ v, fallos: 0, pais: null, estado: "libre" })) };
  seleccionada = null;
  pintarMapa();
  mostrarRonda();
}

// --- Mapa -------------------------------------------------------------------
iniciarMapa(paises, { alHacerClic: (iso) => { if (seleccionada) intentar(seleccionada, iso); } });
definirInfo(({ nombre }) => `<strong>${esc(nombre)}</strong>`);
const NEUTRO = "#ebdfca", CLARO = "#cbd8bd";
function pintarMapa(resaltar = null) {
  const colocadas = actual.fichas.filter((f) => f.pais);
  const fuerte = new Map(colocadas.map((f) => [f.pais, f.v.forma]));
  const suave = new Set(colocadas.flatMap((f) => f.v.paises));
  pintar({
    relleno: (iso) => (fuerte.has(iso) ? "var(--var-2)" : suave.has(iso) ? CLARO : NEUTRO),
    etiqueta: (iso) => fuerte.get(iso) ?? null,
    activo: null,
    resaltados: resaltar ? new Set(resaltar) : null,
  });
}
const pathDe = (iso) => document.querySelectorAll(`#mapa path.pais.hispano[data-iso="${iso}"]`);
function destello(iso, clase) {
  pathDe(iso).forEach((p) => { p.classList.add(clase); setTimeout(() => p.classList.remove(clase), 650); });
}
function flotante(texto, x, y, menos = false) {
  const el = document.createElement("div");
  el.className = `puntos-flotantes${menos ? " menos" : ""}`;
  el.textContent = texto;
  el.style.left = `${x}px`; el.style.top = `${y}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1000);
}

// --- Jugada -----------------------------------------------------------------
let ultimoPunto = { x: innerWidth / 2, y: innerHeight / 2 };
function intentar(ficha, iso) {
  if (ficha.estado !== "libre") return;
  const { x, y } = ultimoPunto;
  if (ficha.v.paises.includes(iso)) {
    const gana = Math.max(2, 10 + 2 * Math.min(racha, 5) - 3 * ficha.fallos);
    puntos += gana; racha += 1;
    if (!ficha.fallos) aciertosLimpios += 1;
    ficha.estado = "hecha"; ficha.pais = iso;
    flotante(`+${gana}`, x, y);
    seleccionada = null;
    pintarMapa();
  } else {
    ficha.fallos += 1; racha = 0;
    const pierde = puntos > 0 ? Math.min(2, puntos) : 0;
    puntos -= pierde;
    destello(iso, "error");
    if (pierde) flotante(`−${pierde}`, x, y, true);
    if (ficha.fallos >= MAX_FALLOS) {
      ficha.estado = "resuelta"; ficha.pais = ficha.v.paises[0];
      seleccionada = null;
      pintarMapa(ficha.v.paises);
      setTimeout(() => pintarMapa(), 1600);
    }
  }
  mostrarRonda(ficha.estado === "libre" ? ficha : null);
  if (actual.fichas.every((f) => f.estado !== "libre")) setTimeout(mostrarResumen, 900);
}

// --- Panel ----------------------------------------------------------------------
const tablero = document.getElementById("tablero");
const marcador = () => `<p class="marcador"><span>Ronda <strong>${Math.min(ronda + 1, RONDAS)}</strong>/${RONDAS}</span>
  <span>Puntos <strong>${puntos}</strong></span>${racha > 1 ? `<span class="racha">Racha <strong>×${racha}</strong></span>` : ""}
  <button type="button" class="reiniciar" id="reiniciar">Reiniciar</button></p>`;

function mostrarRonda(tiembla = null) {
  pantalla = "ronda"; guardar();
  const c = actual.concepto;
  tablero.innerHTML = `${marcador()}
    <h2>${esc(c.corto)}</h2>
    <p class="definicion">${esc(c.definicion)}</p>
    <div class="fichas">${actual.fichas.map((f, i) => `<button type="button" class="ficha ${f.estado === "libre" ? "" : f.estado}${f === tiembla ? " temblor" : ""}"
      data-i="${i}" aria-pressed="${f === seleccionada}" ${f.estado === "libre" ? "" : "disabled"}>${esc(f.v.forma)}</button>`).join("")}</div>`;
}

function mostrarResumen() {
  limpiarArrastre();
  pantalla = "resumen"; guardar();
  const ultima = ronda + 1 >= RONDAS;
  tablero.innerHTML = `${marcador()}
    <h2>${esc(actual.concepto.corto)}</h2>
    <ul class="resumen">${actual.fichas.map((f) => `<li><strong>${esc(f.v.forma)}</strong>
      <span class="paises">${lista(f.v.paises)}</span></li>`).join("")}</ul>
    <button type="button" class="boton" id="${ultima ? "final" : "seguir"}">${ultima ? "Ver puntuación" : "Siguiente ronda"}</button>`;
  pintarMapa();
}

function mostrarFinal() {
  limpiarArrastre();
  // El récord se compara una sola vez, al acabar; al volver a la página se muestra lo mismo
  if (!fin) {
    let record = 0;
    try { record = Number(localStorage.getItem("juego-record") || 0); } catch (e) {}
    fin = { record, nuevo: puntos > record };
    if (fin.nuevo) try { localStorage.setItem("juego-record", String(puntos)); } catch (e) {}
  }
  const { record, nuevo } = fin;
  pantalla = "final"; guardar();
  const total = RONDAS * FICHAS;
  tablero.innerHTML = `<h2>${nuevo && record ? "¡Nuevo récord!" : "Puntuación"}</h2>
    <p class="final">${puntos}</p>
    <p class="record">${aciertosLimpios} de ${total} a la primera${record && !nuevo ? ` · récord: ${record}` : ""}</p>
    <button type="button" class="boton" id="otra">Jugar otra vez</button>`;
}

tablero.addEventListener("click", (ev) => {
  const b = ev.target.closest("button");
  if (!b) return;
  if (b.id === "seguir") { ronda += 1; siguienteRonda(); }
  else if (b.id === "final") { ronda += 1; mostrarFinal(); }
  else if (b.id === "otra" || b.id === "reiniciar") nuevaPartida();
});

// --- Arrastrar (ratón y pantallas táctiles) o tocar ficha y después país -------
let arrastre = null;
const paisEn = (x, y) => document.elementFromPoint(x, y)?.closest?.("path.pais.hispano");
tablero.addEventListener("pointerdown", (ev) => {
  const b = ev.target.closest(".ficha");
  if (!b || b.disabled) return;
  const ficha = actual.fichas[+b.dataset.i];
  limpiarArrastre();
  arrastre = { ficha, boton: b, x0: ev.clientX, y0: ev.clientY, fantasma: null, sobre: null };
});
addEventListener("pointermove", (ev) => {
  if (!arrastre) return;
  const { x0, y0 } = arrastre;
  if (!arrastre.fantasma) {
    if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
    arrastre.fantasma = document.createElement("div");
    arrastre.fantasma.className = "fantasma";
    document.body.appendChild(arrastre.fantasma);
    arrastre.boton.classList.add("arrastrando");
  }
  const f = arrastre.fantasma;
  f.style.left = `${ev.clientX}px`; f.style.top = `${ev.clientY}px`;
  const p = paisEn(ev.clientX, ev.clientY);
  if (p !== arrastre.sobre) {
    arrastre.sobre?.classList.remove("objetivo");
    p?.classList.add("objetivo");
    arrastre.sobre = p;
  }
  f.innerHTML = `${esc(arrastre.ficha.v.forma)}${p ? `<small>${esc(nombres[p.dataset.iso] || "")}</small>` : ""}`;
});
function soltar(ev, cancelado = false) {
  if (!arrastre) return;
  const { ficha, fantasma, sobre, boton } = arrastre;
  arrastre = null;
  sobre?.classList.remove("objetivo");
  boton.classList.remove("arrastrando");
  if (!fantasma) {  // fue un toque: seleccionar o deseleccionar
    if (cancelado) return;
    seleccionada = seleccionada === ficha ? null : ficha;
    mostrarRonda();
    return;
  }
  fantasma.remove();
  if (!cancelado && sobre && ficha.estado === "libre") {
    ultimoPunto = { x: ev.clientX, y: ev.clientY };
    intentar(ficha, sobre.dataset.iso);
  }
}
// En la ventana, no en el panel: si el panel se redibuja durante el arrastre, la ficha no se queda pegada
addEventListener("pointerup", (ev) => soltar(ev));
addEventListener("pointercancel", (ev) => soltar(ev, true));
addEventListener("blur", () => soltar(null, true));
function limpiarArrastre() {
  arrastre?.sobre?.classList.remove("objetivo");
  arrastre = null;
  document.querySelectorAll(".fantasma").forEach((f) => f.remove());
}
// Para el modo «tocar y tocar», guardar dónde se tocó el país
document.getElementById("mapa").addEventListener("pointerdown", (ev) => { ultimoPunto = { x: ev.clientX, y: ev.clientY }; });

if (!recuperar()) nuevaPartida();
