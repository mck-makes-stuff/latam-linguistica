// Punto de entrada: conecta datos, estado, mapa y panel.
import { cargarTodo, vistaConcepto, colorTono, colorOrigen, grupoDe, normalizar, similitudes, ORIGENES, PAISES } from "./datos.js";
import { estado, actualizar, suscribir, leerURL } from "./estado.js";
import { iniciarMapa, pintar, definirInfo } from "./mapa.js";
import { esc, configurarPanel, fichaConcepto, fichaVariante, fichaPais, fichaPalabra, tablaConcepto } from "./panel.js";

const PORTADA = "palomitas";
// Cada pestaña muestra una sola vista: «Mapa» colorea por palabra, «Orígenes» por origen
const VISTA = document.body.dataset.vista === "origen" ? "origen" : "palabras";

const { paises, conceptos, lemas, generado, fuentesWeb } = await cargarTodo();
const nombres = Object.fromEntries(paises.map((f) => [f.properties.iso3, f.properties.nombre]));
const porId = new Map(conceptos.map((c) => [c.id, c]));
const indiceLemas = new Map(Object.entries(lemas).map(([l, p]) => [normalizar(l), { lema: l, paises: p }]));
const vistas = new Map(conceptos.map((c) => [c.id, vistaConcepto(c)]));
const parecidos = similitudes(vistas);
// El buscador también encuentra las palabras del mapa (incluidas las que reunió el equipo)
const indiceMapa = new Map();
for (const c of conceptos) for (const v of vistas.get(c.id).variantes) {
  const k = normalizar(v.forma);
  if (!indiceMapa.has(k)) indiceMapa.set(k, []);
  indiceMapa.get(k).push({ concepto: c, v });
}
configurarPanel({ nombres, generado, fuentesWeb });

// --- Botones de concepto, agrupados por cuánto distinguen a los países ------
// Tres grupos del mismo tamaño, de los conceptos que más separan a los países a los que menos
const NIVELES = [
  { titulo: "Distinguen mucho", nota: "casi cada país tiene su palabra" },
  { titulo: "Distinguen bastante", nota: "bloques regionales" },
  { titulo: "Distinguen poco", nota: "una forma domina" },
];
const barraConceptos = document.getElementById("conceptos");
const ordenados = conceptos.slice().sort((a, b) => vistas.get(b.id).distincion - vistas.get(a.id).distincion);
const porGrupo = Math.ceil(ordenados.length / NIVELES.length);
barraConceptos.innerHTML = NIVELES.map((n, i) => {
  const grupo = ordenados.slice(i * porGrupo, (i + 1) * porGrupo);
  if (!grupo.length) return "";
  return `<div class="nivel"><div class="nivel-titulo"><strong>${n.titulo}</strong>${n.nota}</div>
    <div class="nivel-botones">${grupo.map((c) => `<button class="concepto-boton" type="button" data-concepto="${c.id}" aria-pressed="false"
      title="${esc(c.concepto)}">${esc(c.corto)}</button>`).join("")}</div></div>`;
}).join("");
barraConceptos.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-concepto]");
  if (b) actualizar({ modo: "concepto", concepto: b.dataset.concepto, variante: null, pais: null, palabra: null });
});

// --- Buscador ------------------------------------------------------------
const buscador = document.getElementById("buscador");
const limpiar = document.getElementById("limpiar");
buscador.addEventListener("change", () => {
  const q = buscador.value.trim();
  actualizar(q ? { modo: "palabra", palabra: q, pais: null, variante: null } : { modo: "concepto", palabra: null });
});
limpiar.addEventListener("click", () => { buscador.value = ""; actualizar({ modo: "concepto", palabra: null, pais: null }); });

// --- Clic en una palabra (leyenda o panel) ---------------------------------
document.addEventListener("click", (ev) => {
  const ir = ev.target.closest("[data-ir-concepto]");
  if (ir) {
    buscador.value = "";
    actualizar({ modo: "concepto", concepto: ir.dataset.irConcepto, variante: ir.dataset.irVariante, pais: null, palabra: null });
    return;
  }
  const b = ev.target.closest("[data-variante]");
  if (!b) return;
  const v = b.dataset.variante;
  actualizar({ variante: estado.variante === v ? null : v, pais: null });
});

// --- Mapa ------------------------------------------------------------------
iniciarMapa(paises, { alHacerClic: (iso) => actualizar({ pais: estado.pais === iso ? null : iso, variante: null }) });
definirInfo(({ iso3, nombre }) => {
  if (estado.modo === "palabra") return esc(nombre);
  const vs = vistas.get(estado.concepto).porPais.get(iso3) || [];
  if (!vs.length) return `<strong>${esc(nombre)}</strong><br>sin registro: probablemente la forma general`;
  return `<strong>${esc(nombre)}</strong>` + vs.map((v) =>
    `<br>${esc(v.forma)}<span class="origen">${esc(v.etimologia?.texto || "Origen sin documentar.")}</span>`).join("");
});

function render() {
  const leyenda = document.getElementById("leyenda");
  const origen = estado.vista === "origen";
  configurarPanel({ vista: estado.vista });
  limpiar.hidden = estado.modo !== "palabra";
  barraConceptos.querySelectorAll("[data-concepto]").forEach((b) =>
    b.setAttribute("aria-pressed", String(estado.modo === "concepto" && b.dataset.concepto === estado.concepto)));

  if (estado.modo === "palabra") {
    const hallado = indiceLemas.get(normalizar(estado.palabra));
    const enMapa = indiceMapa.get(normalizar(estado.palabra)) || [];
    const marcados = new Set([...(hallado?.paises || []), ...enMapa.flatMap((m) => m.v.paises)]);
    document.getElementById("titular-concepto").textContent = estado.palabra;
    pintar({ relleno: (iso) => (marcados.has(iso) ? colorTono(1) : null), etiqueta: () => null, activo: estado.pais, resaltados: null });
    fichaPalabra(enMapa[0]?.v.forma || hallado?.lema || estado.palabra, hallado?.paises, enMapa);
    leyenda.innerHTML = `<span class="leyenda-nota"><span class="muestra" style="background:${colorTono(1)}"></span>marcada como regional</span>
      <span class="leyenda-nota"><span class="muestra rayada"></span>sin marca</span>`;
    return;
  }

  const concepto = porId.get(estado.concepto);
  const vista = vistas.get(concepto.id);
  document.getElementById("titular-concepto").textContent = concepto.corto;
  const variante = vista.variantes.find((v) => v.forma === estado.variante);

  pintar({
    relleno: (iso) => {
      const vs = vista.porPais.get(iso);
      if (!vs) return null;
      return origen ? colorOrigen(grupoDe(vs[0])) : colorTono(vs[0].tono);
    },
    etiqueta: (iso) => {
      const vs = vista.porPais.get(iso);
      if (!vs) return null;
      if (variante && vs.includes(variante)) return variante.forma;
      return vs.length > 1 ? `${vs[0].forma} +${vs.length - 1}` : vs[0].forma;
    },
    activo: estado.pais,
    resaltados: variante ? new Set(variante.paises) : null,
  });

  if (origen) {
    const presentes = Object.keys(ORIGENES).filter((g) => vista.variantes.some((v) => grupoDe(v) === g));
    leyenda.innerHTML = presentes.map((g) => `<span class="leyenda-nota" title="${esc(ORIGENES[g].contexto)}"><span class="muestra" style="background:${colorOrigen(g)}"></span>${esc(ORIGENES[g].nombre)}</span>`).join("")
      + `<span class="leyenda-nota"><span class="muestra rayada"></span>sin registro</span>`;
  } else {
    leyenda.innerHTML = vista.variantes.map((v) =>
      `<button class="leyenda-item" type="button" data-variante="${esc(v.forma)}" aria-pressed="${v === variante}" title="${esc(v.etimologia?.texto || "")}">
         <span class="muestra" style="background:${colorTono(v.tono)}"></span>${esc(v.forma)} <small>${v.paises.length}</small></button>`).join("")
      + `<span class="leyenda-nota"><span class="muestra rayada"></span>sin registro</span>`;
  }

  tablaConcepto(vista, PAISES);
  if (variante) fichaVariante(concepto, variante);
  else if (estado.pais) fichaPais(estado.pais, vista, concepto, parecidos);
  else fichaConcepto(concepto, vista);
}

suscribir(render);

// Lo elegido se recuerda durante la visita: al pasar de «Mapa» a «Orígenes» sigue el mismo concepto
let previo = null;
try { previo = JSON.parse(sessionStorage.getItem("explorador") || "null"); } catch (e) {}
suscribir((e) => { try { sessionStorage.setItem("explorador", JSON.stringify(e)); } catch (err) {} });

function desdeURL() {
  const u = previo && !/concepto=|palabra=|pais=/.test(location.hash) ? { ...previo } : leerURL();
  previo = null;
  u.vista = VISTA;
  if (!porId.has(u.concepto)) u.concepto = estado.concepto || (porId.has(PORTADA) ? PORTADA : conceptos[0].id);
  buscador.value = u.palabra || "";
  // Sin hash (visita normal) no se escribe nada en la URL
  actualizar(u, { sinURL: !/concepto=|palabra=|pais=/.test(location.hash) });
}
desdeURL();
// Enlaces internos o el botón «atrás» cambian el hash sin recargar la página
window.addEventListener("hashchange", desdeURL);
