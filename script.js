/* ============================================================
   TORNEO CLASH ROYALE – script.js  v2
   ============================================================ */

// ─── Estado ───────────────────────────────────────────────
const jugadoresBase = [];

let jugadores = JSON.parse(localStorage.getItem("jugadores")) ||
  jugadoresBase.map((j, i) => ({
    id: i + 1, nombre: j.nombre || j, user: j.user || "",
    etapa: "fase1", resultado: null
  }));

let jugadorSeleccionado = null;

// Fase 3
let puntosF3      = JSON.parse(localStorage.getItem("puntosF3")) || {};
let numPartidosF3 = parseInt(localStorage.getItem("numPartidosF3")) || 4;
// true = fase 3 ya cerrada (solo lectura)
let fase3Cerrada  = localStorage.getItem("fase3Cerrada") === "true";

// ─── Elementos DOM ────────────────────────────────────────
const faseSelect    = document.getElementById("faseSelect");
const tablaBody     = document.querySelector("#tablaJugadores tbody");
const tablaF4Body   = document.querySelector("#tablaFase4 tbody");
const tablaFinBody  = document.querySelector("#tablaFinal tbody");
const tablaF3Wrap   = document.getElementById("tabla-fase3-wrap");
const tablaHistWrap = document.getElementById("tabla-historial-f3-wrap");
const numPartidosIn = document.getElementById("numPartidos");
const btnFinF3      = document.getElementById("btn-finalizar-fase3");
const btnGenPartidos= document.getElementById("btn-generar-partidos");

const contenedorClasico  = document.getElementById("contenedor-clasico");
const contenedorF3       = document.getElementById("contenedor-fase3");
const contenedorHistF3   = document.getElementById("contenedor-historial-f3");
const contenedorF4       = document.getElementById("contenedor-fase4");
const contenedorFin      = document.getElementById("contenedor-final");

const modalClas      = document.getElementById("modalClasificados");
const modalClasTitle = document.getElementById("modalClasTitle");
const modalClasSubt  = document.getElementById("modalClasSubtitle");
const modalClasLista = document.getElementById("modalClasLista");
const cerrarClas     = document.getElementById("cerrarModalClas");
const modalCampeon   = document.getElementById("modalCampeon");
const campeonNombre  = document.getElementById("campeonNombre");
const campeonUser    = document.getElementById("campeonUser");
const cerrarCampeon  = document.getElementById("cerrarModalCampeon");

// ─── Persistencia ─────────────────────────────────────────
function guardarDatos() {
  localStorage.setItem("jugadores",    JSON.stringify(jugadores));
  localStorage.setItem("puntosF3",     JSON.stringify(puntosF3));
  localStorage.setItem("numPartidosF3", numPartidosF3);
  localStorage.setItem("fase3Cerrada", fase3Cerrada);
}

// ─── Render principal ─────────────────────────────────────
function render() {
  const fase = faseSelect.value;

  contenedorClasico.style.display = (fase === "fase1" || fase === "fase2") ? "" : "none";
  // Fase 3 activa solo si no está cerrada
  contenedorF3.style.display      = (fase === "fase3" && !fase3Cerrada) ? "" : "none";
  contenedorF4.style.display      = (fase === "fase4") ? "" : "none";
  contenedorFin.style.display     = (fase === "final") ? "" : "none";

  // Historial fase 3: visible desde fase4 y final
  const mostrarHist = fase3Cerrada && (fase === "fase4" || fase === "final");
  contenedorHistF3.style.display = mostrarHist ? "" : "none";

  if (fase === "fase1" || fase === "fase2") renderTablaClasica(fase, tablaBody);
  if (fase === "fase3" && !fase3Cerrada)    renderFase3(false);
  if (fase === "fase4")  {
    renderTablaClasica("fase4", tablaF4Body);
    if (mostrarHist) renderHistorialF3();
  }
  if (fase === "final") {
    renderTablaClasica("final", tablaFinBody);
    if (mostrarHist) renderHistorialF3();
  }
  guardarDatos();
}

// ─── Tabla clásica (Fase 1, 2, Semifinal, Final) ──────────
function renderTablaClasica(fase, tbody) {
  tbody.innerHTML = "";
  const filtrados = jugadores.filter(j => j.etapa === fase);

  filtrados.forEach(j => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${j.id}</td>
      <td>${j.nombre}</td>
      <td style="color:#7ab4ff">${j.user || "—"}</td>
      <td><input type="radio" name="res${j.id}" class="gano"></td>
      <td><input type="radio" name="res${j.id}" class="perdio"></td>
      <td style="font-family:'Cinzel',serif;font-size:11px;color:var(--gold-light)">${etapaLabel(j.etapa)}</td>`;
    tbody.appendChild(tr);

    const gano   = tr.querySelector(".gano");
    const perdio = tr.querySelector(".perdio");
    gano.checked   = j.resultado === "ganador";
    perdio.checked = j.resultado === "perdedor";

    tr.classList.remove("ganador", "perdedor", "seleccionado");
    if (j.resultado === "ganador")  tr.classList.add("ganador");
    if (j.resultado === "perdedor") tr.classList.add("perdedor");

    tr.addEventListener("click", () => {
      tbody.querySelectorAll("tr").forEach(r => r.classList.remove("seleccionado"));
      tr.classList.add("seleccionado");
      jugadorSeleccionado = j;
    });

    gano.addEventListener("change",  () => actualizarResultado(j.id, "ganador",   tr, fase));
    perdio.addEventListener("change",() => actualizarResultado(j.id, "perdedor",  tr, fase));
  });
}

function etapaLabel(e) {
  return { fase1:"Fase 1", fase2:"Fase 2", fase3:"Fase 3",
           fase4:"Semifinal", final:"Gran Final", campeon:"🏆 Campeón" }[e] || e;
}

// ─── Resultado (fases clásicas) ───────────────────────────
function actualizarResultado(id, resultado, tr, fase) {
  const j = jugadores.find(x => x.id === id);
  j.resultado = resultado;
  if (resultado === "ganador") lanzarChispa(tr);
  avanzarEtapaClasica(j, fase);
  guardarDatos();
  render();
}

function avanzarEtapaClasica(jugador, fase) {
  if (jugador.resultado !== "ganador") return;
  if (fase === "fase1") { jugador.etapa = "fase2"; jugador.resultado = null; }
  else if (fase === "fase2") { jugador.etapa = "fase3"; jugador.resultado = null; }
  else if (fase === "fase4") { verificarClasificadosFase4(); }
  else if (fase === "final") { verificarCampeon(); }
  guardarDatos();
}

function verificarClasificadosFase4() {
  const ganadores = jugadores.filter(j => j.etapa === "fase4" && j.resultado === "ganador");
  if (ganadores.length >= 2)
    setTimeout(() => mostrarModalClasificados(ganadores.slice(0,2), "fase4"), 400);
}

function verificarCampeon() {
  const g = jugadores.find(j => j.etapa === "final" && j.resultado === "ganador");
  if (g) { g.etapa = "campeon"; guardarDatos(); setTimeout(() => mostrarCampeon(g), 400); }
}

// ─── FASE 3 – Tabla editable ──────────────────────────────
numPartidosIn.value = numPartidosF3;

btnGenPartidos.addEventListener("click", () => {
  if (fase3Cerrada) return;
  numPartidosF3 = Math.min(20, Math.max(1, parseInt(numPartidosIn.value) || 4));
  guardarDatos();
  renderFase3(false);
});

// Botón Finalizar Fase 3
btnFinF3.addEventListener("click", () => {
  if (fase3Cerrada) return;

  const enF3 = jugadores.filter(j => j.etapa === "fase3");
  if (enF3.length === 0) { alert("No hay jugadores en la Fase 3."); return; }

  // Verificar celdas vacías
  const vacias = enF3.some(j => !todasCeldasLlenas(j.id));
  if (vacias) {
    if (!confirm("⚠️ Hay celdas sin completar. ¿Deseas finalizar de todas formas con los datos actuales?")) return;
  }

  // Confirmación final
  const ok = confirm(
    "🏁 ¿Estás seguro de pasar a la Fase 4 (Semifinal)?\n\n" +
    "Asegúrate de que no queden más cambios por realizar.\n" +
    "Una vez confirmado, los puntajes quedarán bloqueados."
  );
  if (!ok) return;

  // Cerrar fase 3 y mostrar clasificados
  fase3Cerrada = true;
  guardarDatos();

  const conSuma = enF3.map(j => ({ ...j, suma: calcularSumaF3(j.id) }))
                      .sort((a, b) => b.suma - a.suma);
  mostrarModalClasificados(conSuma.slice(0, 4), "fase3");
});

function renderFase3(soloLectura) {
  const enF3 = jugadores.filter(j => j.etapa === "fase3");
  numPartidosIn.value = numPartidosF3;

  // Deshabilitar controles si ya cerrada
  btnGenPartidos.disabled = soloLectura || fase3Cerrada;
  btnFinF3.disabled       = soloLectura || fase3Cerrada;
  numPartidosIn.disabled  = soloLectura || fase3Cerrada;

  const conSuma = enF3.map(j => ({ ...j, suma: calcularSumaF3(j.id) }))
                      .sort((a, b) => b.suma - a.suma);

  let html = construirTablaF3HTML(conSuma, soloLectura || fase3Cerrada);
  tablaF3Wrap.innerHTML = html;

  if (!soloLectura && !fase3Cerrada) {
    tablaF3Wrap.querySelectorAll(".input-partido").forEach(inp => {
      inp.addEventListener("input", manejarInputPartido);
    });
  }
}

// ─── Historial fase 3 (solo lectura permanente) ───────────
function renderHistorialF3() {
  // Jugadores que ya pasaron a fase4, final o campeon (vienen de fase3)
  // Mostramos todos los que tenían datos en puntosF3
  const ids = new Set();
  Object.keys(puntosF3).forEach(k => ids.add(parseInt(k.split("_")[0])));

  const lista = jugadores
    .filter(j => ids.has(j.id) || j.etapa === "fase3")
    .map(j => ({ ...j, suma: calcularSumaF3(j.id) }))
    .sort((a, b) => b.suma - a.suma);

  tablaHistWrap.innerHTML = construirTablaF3HTML(lista, true);
}

// ─── Constructor HTML tabla fase 3 ────────────────────────
function construirTablaF3HTML(conSuma, soloLectura) {
  let html = `<table>
    <thead><tr>
      <th>#</th><th>Jugador</th><th>User</th>`;
  for (let p = 1; p <= numPartidosF3; p++) html += `<th>P${p}</th>`;
  html += `<th class="suma-puntos">Σ Pts</th></tr></thead><tbody>`;

  conSuma.forEach((j, idx) => {
    const esTop = idx < 4 && conSuma.length >= 4;
    html += `<tr class="fila-fase3${esTop ? " top4" : ""}" data-id="${j.id}">
      <td>${j.id}</td>
      <td>${j.nombre}</td>
      <td style="color:#7ab4ff">${j.user || "—"}</td>`;

    for (let p = 1; p <= numPartidosF3; p++) {
      const key  = `${j.id}_p${p}`;
      const val  = puntosF3[key];
      const icono = val === 1 ? "👑" : val === 0 ? "💀" : "";

      if (soloLectura) {
        // Solo lectura: siempre icono o guión
        html += `<td class="celda-partido">
          ${icono ? `<span class="icono-partido">${icono}</span>` : `<span style="color:rgba(255,255,255,0.3)">—</span>`}
        </td>`;
      } else {
        // Editable: input o icono (si ya tiene valor muestra icono con botón para limpiar)
        html += `<td class="celda-partido">
          <input type="number" min="0" max="1" placeholder="0/1"
            data-id="${j.id}" data-partido="${p}"
            class="input-partido"
            value="${val !== undefined ? val : ''}">
        </td>`;
      }
    }

    html += `<td class="suma-puntos">${j.suma}</td></tr>`;
  });

  html += `</tbody></table>`;
  return html;
}

// ─── Input partido (tiempo real) ──────────────────────────
function manejarInputPartido(e) {
  const inp  = e.target;
  const raw  = inp.value.trim();
  const val  = parseInt(raw);
  const id   = parseInt(inp.dataset.id);
  const part = parseInt(inp.dataset.partido);
  const key  = `${id}_p${part}`;

  if (raw === "") {
    // Celda vaciada: borrar valor
    delete puntosF3[key];
    inp.classList.remove("celda-invalida");
    guardarDatos();
    actualizarSumaFila(id);
    return;
  }

  if (isNaN(val) || val < 0 || val > 1) {
    inp.classList.add("celda-invalida");
    return;
  }

  inp.classList.remove("celda-invalida");
  puntosF3[key] = val;
  guardarDatos();
  actualizarSumaFila(id);
  actualizarIconoInline(inp, val);
}

// Actualizar columna suma sin re-renderizar toda la tabla
function actualizarSumaFila(id) {
  const fila = tablaF3Wrap.querySelector(`tr[data-id="${id}"]`);
  if (!fila) return;
  const tdSuma = fila.querySelector(".suma-puntos");
  if (tdSuma) tdSuma.textContent = calcularSumaF3(id);
}

// Breve destello en input al confirmar valor válido
function actualizarIconoInline(inp, val) {
  inp.style.borderColor = val === 1 ? "var(--green-win)" : "var(--red-light)";
  inp.title = val === 1 ? "👑 Victoria" : "💀 Derrota";
  setTimeout(() => { inp.style.borderColor = ""; }, 600);
}

// ─── Cálculo suma ─────────────────────────────────────────
function calcularSumaF3(id) {
  let suma = 0;
  for (let p = 1; p <= numPartidosF3; p++) {
    const v = puntosF3[`${id}_p${p}`];
    if (v === 1 || v === 0) suma += v;
  }
  return suma;
}

function todasCeldasLlenas(id) {
  for (let p = 1; p <= numPartidosF3; p++) {
    const v = puntosF3[`${id}_p${p}`];
    if (v !== 0 && v !== 1) return false;
  }
  return true;
}

// ─── Modal clasificados ───────────────────────────────────
const medals    = ["🥇","🥈","🥉","🎖️"];
const subtitles = {
  fase3: "LOS 4 CLASIFICADOS AVANZAN A SEMIFINAL ⚡",
  fase4: "LOS 2 FINALISTAS VAN A LA GRAN FINAL 👑"
};

function mostrarModalClasificados(lista, origen) {
  modalClasTitle.textContent = origen === "fase4" ? "¡FINALISTAS!" : "¡CLASIFICADOS!";
  modalClasSubt.textContent  = subtitles[origen] || "";
  modalClasLista.innerHTML   = "";

  lista.forEach((j, i) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span class="medal">${medals[i] || "⭐"}</span>
      <div>
        <div class="li-nombre">${j.nombre}</div>
        <div class="li-user">${j.user || "Sin tag"}</div>
      </div>`;
    modalClasLista.appendChild(li);
  });

  modalClas.classList.add("active");

  cerrarClas.onclick = () => {
    modalClas.classList.remove("active");
    const siguiente = origen === "fase3" ? "fase4" : "final";
    lista.forEach(j => {
      const real = jugadores.find(x => x.id === j.id);
      if (real) { real.etapa = siguiente; real.resultado = null; }
    });
    guardarDatos();
    faseSelect.value = siguiente;
    render();
  };
}

// ─── Modal Campeón ────────────────────────────────────────
function mostrarCampeon(jugador) {
  campeonNombre.textContent = jugador.nombre;
  campeonUser.textContent   = jugador.user ? `🏷️ ${jugador.user}` : "";
  modalCampeon.classList.add("active");
  lanzarConfetti();
}

cerrarCampeon.addEventListener("click", () => {
  modalCampeon.classList.remove("active");
  render();
});

// ─── Chispa en fila ───────────────────────────────────────
function lanzarChispa(tr) {
  const emojis = ["✨","⭐","💥","🔥","💫","🌟"];
  tr.style.position = "relative";
  for (let i = 0; i < 12; i++) {
    const s = document.createElement("span");
    s.className = "sparkle";
    s.style.cssText = `
      top:50%; left:${Math.random()*100}%;
      --dx:${(Math.random()-0.5)*80}px;
      --dy:${-(Math.random()*60+20)}px;
      animation-delay:${i*0.06}s;
    `;
    s.textContent = emojis[Math.floor(Math.random()*emojis.length)];
    tr.appendChild(s);
    setTimeout(() => s.remove(), 1300);
  }
}

// ─── Confetti ─────────────────────────────────────────────
function lanzarConfetti() {
  const cont = document.getElementById("confettiContainer");
  const cols  = ["#f5c518","#004aad","#e74c3c","#27ae60","#ffe066","#3a8eff"];
  cont.innerHTML = "";
  for (let i = 0; i < 60; i++) {
    const d = document.createElement("div");
    d.className = "confetti-piece";
    d.style.cssText = `
      left:${Math.random()*100}%;
      background:${cols[Math.floor(Math.random()*cols.length)]};
      width:${6+Math.random()*8}px; height:${6+Math.random()*8}px;
      border-radius:${Math.random()>.5?"50%":"2px"};
      animation-duration:${1.5+Math.random()*2}s;
      animation-delay:${Math.random()*0.8}s;
    `;
    cont.appendChild(d);
  }
}

// ─── VALIDACIONES Agregar Jugador ────────────────────────
// RegEx: debe contener al menos una letra (no solo números ni solo especiales/espacios)
const RX_TIENE_LETRA = /[a-záéíóúüñA-ZÁÉÍÓÚÜÑ]/;

function validarCampo(valor, inputEl, errorEl, etiqueta) {
  const v = valor.trim();
  if (v === "") {
    mostrarError(inputEl, errorEl, `El campo "${etiqueta}" es obligatorio.`);
    return false;
  }
  if (!RX_TIENE_LETRA.test(v)) {
    mostrarError(inputEl, errorEl, `"${etiqueta}" debe contener al menos una letra.`);
    return false;
  }
  limpiarError(inputEl, errorEl);
  return true;
}

function mostrarError(inputEl, errorEl, msg) {
  errorEl.textContent = msg;
  inputEl.classList.add("input-invalid");
  setTimeout(() => inputEl.classList.remove("input-invalid"), 400);
}

function limpiarError(inputEl, errorEl) {
  errorEl.textContent = "";
  inputEl.classList.remove("input-invalid");
}

// ─── Agregar jugador ──────────────────────────────────────
document.getElementById("btn-agregar").addEventListener("click", agregarJugador);
document.getElementById("nuevo-jugador").addEventListener("keydown", e => { if (e.key==="Enter") agregarJugador(); });
document.getElementById("nuevo-user").addEventListener("keydown",   e => { if (e.key==="Enter") agregarJugador(); });

// Limpiar errores en tiempo real al escribir
document.getElementById("nuevo-jugador").addEventListener("input", () => {
  limpiarError(document.getElementById("nuevo-jugador"), document.getElementById("err-nombre"));
});
document.getElementById("nuevo-user").addEventListener("input", () => {
  limpiarError(document.getElementById("nuevo-user"), document.getElementById("err-user"));
});

function agregarJugador() {
  const inpNombre = document.getElementById("nuevo-jugador");
  const inpUser   = document.getElementById("nuevo-user");
  const errNombre = document.getElementById("err-nombre");
  const errUser   = document.getElementById("err-user");

  const okNombre = validarCampo(inpNombre.value, inpNombre, errNombre, "Nombre");
  const okUser   = validarCampo(inpUser.value,   inpUser,   errUser,   "User");

  if (!okNombre || !okUser) return;

  const nombre  = inpNombre.value.trim().toUpperCase();
  const user    = inpUser.value.trim();
  const nuevoId = jugadores.length ? Math.max(...jugadores.map(j=>j.id)) + 1 : 1;

  jugadores.push({ id: nuevoId, nombre, user, etapa: "fase1", resultado: null });
  inpNombre.value = "";
  inpUser.value   = "";
  limpiarError(inpNombre, errNombre);
  limpiarError(inpUser, errUser);
  guardarDatos();
  render();
}

// ─── Eliminar jugador ─────────────────────────────────────
document.getElementById("eliminarJugadorBtn").addEventListener("click", () => {
  if (faseSelect.value !== "fase1") { alert("Solo puedes eliminar jugadores en la Fase 1."); return; }
  if (!jugadorSeleccionado)          { alert("Selecciona un jugador primero."); return; }
  if (confirm(`¿Eliminar a ${jugadorSeleccionado.nombre}?`)) {
    jugadores = jugadores.filter(j => j.id !== jugadorSeleccionado.id);
    jugadorSeleccionado = null;
    guardarDatos();
    render();
  }
});

// ─── Reiniciar torneo ─────────────────────────────────────
document.getElementById("reiniciarBtn").addEventListener("click", () => {
  if (confirm("⚠️ ¿Reiniciar todo el torneo? Se perderá todo el avance.")) {
    ["jugadores","puntosF3","numPartidosF3","fase3Cerrada"].forEach(k => localStorage.removeItem(k));
    jugadores     = [];
    puntosF3      = {};
    numPartidosF3 = 4;
    fase3Cerrada  = false;
    jugadorSeleccionado = null;
    modalClas.classList.remove("active");
    modalCampeon.classList.remove("active");
    faseSelect.value = "fase1";
    guardarDatos();
    render();
  }
});

// ─── Cambio de fase ────────────────────────────────────────
faseSelect.addEventListener("change", render);

// ─── Arranque ─────────────────────────────────────────────
render();