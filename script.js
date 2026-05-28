/* ============================================================
   TORNEO CLASH ROYALE – script.js  v4
   ============================================================ */

// ─── Estado ───────────────────────────────────────────────
const jugadoresBase = [];

let jugadores = JSON.parse(localStorage.getItem("jugadores")) ||
  jugadoresBase.map((j, i) => ({
    id: i + 1, nombre: j.nombre || j, user: j.user || "",
    etapa: "fase1", resultado: null
  }));

let jugadorSeleccionado = null;

let puntosF3      = JSON.parse(localStorage.getItem("puntosF3")) || {};
let numPartidosF3 = parseInt(localStorage.getItem("numPartidosF3")) || 4;
let fase3Cerrada  = localStorage.getItem("fase3Cerrada") === "true";

// PIN de seguridad (hardcoded)
const PIN_REINICIO = "K9#mP2$vLx";

// ─── Persistencia ─────────────────────────────────────────
function guardarDatos() {
  localStorage.setItem("jugadores",     JSON.stringify(jugadores));
  localStorage.setItem("puntosF3",      JSON.stringify(puntosF3));
  localStorage.setItem("numPartidosF3", numPartidosF3);
  localStorage.setItem("fase3Cerrada",  fase3Cerrada);
}

// ─── Referencias DOM ──────────────────────────────────────
const faseSelect     = document.getElementById("faseSelect");
const numPartidosIn  = document.getElementById("numPartidos");
const btnGenPartidos = document.getElementById("btn-generar-partidos");
const btnFinF3       = document.getElementById("btn-finalizar-fase3");

const tablaClasBody   = document.querySelector("#tablaJugadores tbody");
const tablaF4Body     = document.querySelector("#tablaFase4 tbody");
const tablaFinBody    = document.querySelector("#tablaFinal tbody");
const tablaF3Wrap     = document.getElementById("tabla-fase3-wrap");
const tablaF3HistWrap = document.getElementById("tabla-fase3-hist-wrap");

// Vistas (una visible a la vez)
const VISTAS = {
  clasica   : document.getElementById("vista-clasica"),
  fase3     : document.getElementById("vista-fase3"),
  fase3hist : document.getElementById("vista-fase3-hist"),
  fase4     : document.getElementById("vista-fase4"),
  final     : document.getElementById("vista-final"),
};

// Modales
const modalClas      = document.getElementById("modalClasificados");
const modalClasTitle = document.getElementById("modalClasTitle");
const modalClasSubt  = document.getElementById("modalClasSubtitle");
const modalClasLista = document.getElementById("modalClasLista");
const cerrarClas     = document.getElementById("cerrarModalClas");
const modalCampeon   = document.getElementById("modalCampeon");
const campeonNombre  = document.getElementById("campeonNombre");
const campeonUser    = document.getElementById("campeonUser");
const cerrarCampeon  = document.getElementById("cerrarModalCampeon");

// ─── Sistema de vistas ────────────────────────────────────
function mostrarVista(id) {
  Object.values(VISTAS).forEach(v => { v.style.display = "none"; });
  if (VISTAS[id]) VISTAS[id].style.display = "";
}

// ─── Render principal ─────────────────────────────────────
function render() {
  const fase = faseSelect.value;

  if (fase === "fase1" || fase === "fase2") {
    mostrarVista("clasica");
    renderTablaClasica(fase, tablaClasBody);

  } else if (fase === "fase3") {
    if (fase3Cerrada) {
      // Ya fue finalizada → mostrar historial de solo lectura
      mostrarVista("fase3hist");
      renderHistorialF3();
    } else {
      // Activa y editable
      mostrarVista("fase3");
      renderFase3();
    }

  } else if (fase === "fase4") {
    mostrarVista("fase4");
    renderTablaClasica("fase4", tablaF4Body);

  } else if (fase === "final") {
    mostrarVista("final");
    renderTablaClasica("final", tablaFinBody);
  }

  guardarDatos();
}

// ─── Tabla clásica (Fases 1, 2, Semifinal, Final) ─────────
function renderTablaClasica(fase, tbody) {
  tbody.innerHTML = "";
  // Para la Gran Final, el ganador permanece en la tabla (etapa="final", esCampeon=true)
  const filtrados = jugadores.filter(j => j.etapa === fase);

  filtrados.forEach(j => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${j.id}</td>
      <td>${j.nombre}</td>
      <td style="color:#7ab4ff">${j.user || "—"}</td>
      <td><input type="radio" name="res${j.id}" class="gano"></td>
      <td><input type="radio" name="res${j.id}" class="perdio"></td>
      <td style="font-family:'Cinzel',serif;font-size:11px;color:var(--gold-light)">
        ${j.esCampeon ? "🏆 Campeón" : etapaLabel(j.etapa)}
      </td>`;
    tbody.appendChild(tr);

    const gano   = tr.querySelector(".gano");
    const perdio = tr.querySelector(".perdio");
    gano.checked   = j.resultado === "ganador";
    perdio.checked = j.resultado === "perdedor";

    tr.classList.toggle("ganador",       j.resultado === "ganador" && !j.esCampeon);
    tr.classList.toggle("perdedor",      j.resultado === "perdedor");
    tr.classList.toggle("campeon-final", !!j.esCampeon);

    tr.addEventListener("click", () => {
      tbody.querySelectorAll("tr").forEach(r => r.classList.remove("seleccionado"));
      tr.classList.add("seleccionado");
      jugadorSeleccionado = j;
    });

    gano.addEventListener("change",  () => actualizarResultado(j.id, "ganador",  tr, fase));
    perdio.addEventListener("change",() => actualizarResultado(j.id, "perdedor", tr, fase));
  });
}
function etapaLabel(e) {
  return {
    fase1:"Fase 1", fase2:"Fase 2", fase3:"Fase 3",
    fase4:"Semifinal", final:"Gran Final", campeon:"🏆 Campeón"
  }[e] || e;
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
  if      (fase === "fase1") { jugador.etapa = "fase2"; jugador.resultado = null; }
  else if (fase === "fase2") { jugador.etapa = "fase3"; jugador.resultado = null; }
  else if (fase === "fase4") { verificarClasificadosFase4(); }
  else if (fase === "final") { verificarCampeon(); }
  guardarDatos();
}

function verificarClasificadosFase4() {
  const g = jugadores.filter(j => j.etapa === "fase4" && j.resultado === "ganador");
  if (g.length >= 2)
    setTimeout(() => mostrarModalClasificados(g.slice(0, 2), "fase4"), 400);
}

function verificarCampeon() {
  const g = jugadores.find(j => j.etapa === "final" && j.resultado === "ganador");
  if (g) {
    // No cambiamos etapa a "campeon" para que el jugador permanezca
    // visible en la tabla de la Gran Final. Solo marcamos el flag.
    g.esCampeon = true;
    guardarDatos();
    setTimeout(() => mostrarCampeon(g), 400);
  }
}

// ─── FASE 3 – editable ────────────────────────────────────
numPartidosIn.value = numPartidosF3;

btnGenPartidos.addEventListener("click", () => {
  if (fase3Cerrada) return;
  numPartidosF3 = Math.min(20, Math.max(1, parseInt(numPartidosIn.value) || 4));
  guardarDatos();
  renderFase3();
});

// Botón Finalizar Fase 3
btnFinF3.addEventListener("click", () => {
  if (fase3Cerrada) return;

  const enF3 = jugadores.filter(j => j.etapa === "fase3");
  if (enF3.length === 0) { alert("No hay jugadores en la Fase 3."); return; }

  // Advertir si hay celdas vacías
  if (enF3.some(j => !todasCeldasLlenas(j.id))) {
    if (!confirm("⚠️ Hay celdas sin completar.\n\n¿Deseas finalizar de todas formas con los datos actuales?"))
      return;
  }

  // Confirmación definitiva
  if (!confirm(
    "🏁 ¿Estás seguro de pasar a la Fase 4 (Semifinal)?\n\n" +
    "Asegúrate de que no queden más cambios por realizar.\n" +
    "Una vez confirmado, los puntajes quedarán bloqueados."
  )) return;

  // Cerrar fase 3, calcular top 4, mostrar modal
  fase3Cerrada = true;
  guardarDatos();

  const conSuma = enF3
    .map(j => ({ ...j, suma: calcularSumaF3(j.id) }))
    .sort((a, b) => b.suma - a.suma);

  mostrarModalClasificados(conSuma.slice(0, 4), "fase3");
});

function renderFase3() {
  numPartidosIn.value     = numPartidosF3;
  btnGenPartidos.disabled = false;
  btnFinF3.disabled       = false;
  numPartidosIn.disabled  = false;

  const lista = jugadores
    .filter(j => j.etapa === "fase3")
    .map(j => ({ ...j, suma: calcularSumaF3(j.id) }))
    .sort((a, b) => b.suma - a.suma);

  tablaF3Wrap.innerHTML = construirTablaF3HTML(lista, false);

  tablaF3Wrap.querySelectorAll(".input-partido").forEach(inp =>
    inp.addEventListener("input", manejarInputPartido)
  );
}

// ─── Historial Fase 3 (solo lectura) ─────────────────────
function renderHistorialF3() {
  // Todos los jugadores que tienen algún dato registrado en puntosF3,
  // más los que ya pasaron a fases posteriores (vienen de fase3)
  const idsConDatos = new Set(
    Object.keys(puntosF3).map(k => parseInt(k.split("_")[0]))
  );
  const lista = jugadores
    .filter(j => idsConDatos.has(j.id) || ["fase4","final","campeon"].includes(j.etapa))
    .map(j => ({ ...j, suma: calcularSumaF3(j.id) }))
    .sort((a, b) => b.suma - a.suma);

  tablaF3HistWrap.innerHTML = construirTablaF3HTML(lista, true);
}

// ─── Constructor HTML tabla Fase 3 ────────────────────────
// Usa colgroup para anchos fijos → alineación perfecta cabecera/cuerpo
function construirTablaF3HTML(lista, soloLectura) {
  const COL_ID   = 50;
  const COL_NOM  = 160;
  const COL_USER = 130;
  const COL_P    = 72;   // cada columna de partido
  const COL_SUM  = 90;

  // Colgroup
  let cols = `<colgroup>
    <col style="width:${COL_ID}px">
    <col style="width:${COL_NOM}px">
    <col style="width:${COL_USER}px">`;
  for (let p = 1; p <= numPartidosF3; p++) cols += `<col style="width:${COL_P}px">`;
  cols += `<col style="width:${COL_SUM}px"></colgroup>`;

  let html = `<div class="tabla-scroll-wrap fase3-wrap"><table style="table-layout:fixed;width:auto;min-width:100%">
    ${cols}
    <thead><tr>
      <th>#</th><th>Jugador</th><th>User</th>`;
  for (let p = 1; p <= numPartidosF3; p++) html += `<th>P${p}</th>`;
  html += `<th class="suma-puntos">Σ Pts</th></tr></thead><tbody>`;

  lista.forEach((j, idx) => {
    const esTop4 = idx < 4 && lista.length >= 4;
    html += `<tr class="fila-fase3${esTop4 ? " top4" : ""}" data-id="${j.id}">
      <td>${j.id}</td>
      <td style="text-align:left;padding-left:10px">${j.nombre}</td>
      <td style="color:#7ab4ff">${j.user || "—"}</td>`;

    for (let p = 1; p <= numPartidosF3; p++) {
      const val   = puntosF3[`${j.id}_p${p}`];
      const icono = val === 1 ? "👑" : val === 0 ? "💀" : "";

      html += `<td class="celda-partido">`;
      if (soloLectura) {
        html += icono
          ? `<span class="icono-partido">${icono}</span>`
          : `<span class="celda-vacia">—</span>`;
      } else {
        html += `<input type="number" min="0" max="1" placeholder="0/1"
          class="input-partido"
          data-id="${j.id}" data-partido="${p}"
          value="${val !== undefined ? val : ''}">`;
      }
      html += `</td>`;
    }

    html += `<td class="suma-puntos" data-id-suma="${j.id}">${j.suma}</td></tr>`;
  });

  return html + `</tbody></table></div>`;
}

// ─── Input partido – recálculo en tiempo real ─────────────
function manejarInputPartido(e) {
  const inp  = e.target;
  const raw  = inp.value.trim();
  const id   = parseInt(inp.dataset.id);
  const part = parseInt(inp.dataset.partido);
  const key  = `${id}_p${part}`;

  if (raw === "") {
    delete puntosF3[key];
    inp.classList.remove("celda-invalida");
    guardarDatos();
    actualizarSumaFila(id);
    return;
  }

  const val = parseInt(raw);
  if (isNaN(val) || val < 0 || val > 1) {
    inp.classList.add("celda-invalida");
    return;
  }

  inp.classList.remove("celda-invalida");
  inp.style.borderColor = val === 1 ? "var(--green-win)" : "var(--red-light)";
  inp.title = val === 1 ? "👑 Victoria" : "💀 Derrota";
  setTimeout(() => { inp.style.borderColor = ""; }, 600);

  puntosF3[key] = val;
  guardarDatos();
  actualizarSumaFila(id);
}

function actualizarSumaFila(id) {
  const td = tablaF3Wrap.querySelector(`[data-id-suma="${id}"]`);
  if (td) td.textContent = calcularSumaF3(id);
}

function calcularSumaF3(id) {
  let s = 0;
  for (let p = 1; p <= numPartidosF3; p++) {
    const v = puntosF3[`${id}_p${p}`];
    if (v === 1 || v === 0) s += v;
  }
  return s;
}

function todasCeldasLlenas(id) {
  for (let p = 1; p <= numPartidosF3; p++) {
    const v = puntosF3[`${id}_p${p}`];
    if (v !== 0 && v !== 1) return false;
  }
  return true;
}

// ─── Modal clasificados / finalistas ─────────────────────
const MEDALS    = ["🥇","🥈","🥉","🎖️"];
const SUBTITLES = {
  fase3: "LOS 4 CLASIFICADOS AVANZAN A SEMIFINAL ⚡",
  fase4: "LOS 2 FINALISTAS VAN A LA GRAN FINAL 👑"
};

function mostrarModalClasificados(lista, origen) {
  modalClasTitle.textContent = origen === "fase4" ? "¡FINALISTAS!" : "¡CLASIFICADOS!";
  modalClasSubt.textContent  = SUBTITLES[origen] || "";
  modalClasLista.innerHTML   = "";

  lista.forEach((j, i) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span class="medal">${MEDALS[i] || "⭐"}</span>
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

// ─── Efectos visuales ─────────────────────────────────────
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
      animation-delay:${i*0.06}s;`;
    s.textContent = emojis[Math.floor(Math.random()*emojis.length)];
    tr.appendChild(s);
    setTimeout(() => s.remove(), 1300);
  }
}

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
      animation-delay:${Math.random()*0.8}s;`;
    cont.appendChild(d);
  }
}

// ─── Validaciones agregar jugador ─────────────────────────
// Debe contener al menos una letra — rechaza solo-números y solo-símbolos
const RX_TIENE_LETRA = /[a-záéíóúüñA-ZÁÉÍÓÚÜÑ]/;

function validarCampo(valor, inputEl, errorEl, etiqueta) {
  const v = valor.trim();
  if (v === "") {
    marcarError(inputEl, errorEl, `El campo "${etiqueta}" es obligatorio.`);
    return false;
  }
  if (!RX_TIENE_LETRA.test(v)) {
    marcarError(inputEl, errorEl, `"${etiqueta}" debe contener al menos una letra.`);
    return false;
  }
  limpiarError(inputEl, errorEl);
  return true;
}

function marcarError(inputEl, errorEl, msg) {
  errorEl.textContent = msg;
  inputEl.classList.add("input-invalid");
  setTimeout(() => inputEl.classList.remove("input-invalid"), 400);
}

function limpiarError(inputEl, errorEl) {
  errorEl.textContent = "";
  inputEl.classList.remove("input-invalid");
}

// ─── Agregar jugador ──────────────────────────────────────
const inpNombre = document.getElementById("nuevo-jugador");
const inpUser   = document.getElementById("nuevo-user");
const errNombre = document.getElementById("err-nombre");
const errUser   = document.getElementById("err-user");

document.getElementById("btn-agregar").addEventListener("click", agregarJugador);
inpNombre.addEventListener("keydown", e => { if (e.key==="Enter") agregarJugador(); });
inpUser.addEventListener("keydown",   e => { if (e.key==="Enter") agregarJugador(); });
inpNombre.addEventListener("input", () => limpiarError(inpNombre, errNombre));
inpUser.addEventListener("input",   () => limpiarError(inpUser,   errUser));

function agregarJugador() {
  const okN = validarCampo(inpNombre.value, inpNombre, errNombre, "Nombre");
  const okU = validarCampo(inpUser.value,   inpUser,   errUser,   "User");
  if (!okN || !okU) return;

  const nuevoId = jugadores.length ? Math.max(...jugadores.map(j=>j.id)) + 1 : 1;
  jugadores.push({
    id:        nuevoId,
    nombre:    inpNombre.value.trim().toUpperCase(),
    user:      inpUser.value.trim(),
    etapa:     "fase1",
    resultado: null
  });

  inpNombre.value = "";
  inpUser.value   = "";
  limpiarError(inpNombre, errNombre);
  limpiarError(inpUser,   errUser);
  guardarDatos();
  render();
}

// ─── Eliminar jugador ─────────────────────────────────────
document.getElementById("eliminarJugadorBtn").addEventListener("click", () => {
  if (faseSelect.value !== "fase1") {
    alert("Solo puedes eliminar jugadores en la Fase 1."); return;
  }
  if (!jugadorSeleccionado) {
    alert("Selecciona un jugador primero."); return;
  }
  if (confirm(`¿Eliminar a ${jugadorSeleccionado.nombre}?`)) {
    jugadores = jugadores.filter(j => j.id !== jugadorSeleccionado.id);
    jugadorSeleccionado = null;
    guardarDatos();
    render();
  }
});

// ─── Reiniciar torneo con PIN ─────────────────────────────
document.getElementById("reiniciarBtn").addEventListener("click", () => {
  // Paso 1 – Confirmación general
  if (!confirm("⚠️ ¿Deseas reiniciar todo el torneo?\nSe perderá todo el avance actual."))
    return;

  // Paso 2 – Solicitar PIN de seguridad
  const pinIngresado = prompt(
    "🔐 SEGURIDAD\n\nIngresa el PIN de administrador para confirmar el reinicio:"
  );

  // Canceló el prompt
  if (pinIngresado === null) {
    alert("❌ Operación cancelada.");
    return;
  }

  // PIN incorrecto o vacío
  if (pinIngresado.trim() !== PIN_REINICIO) {
    alert("🚫 PIN Incorrecto. Operación cancelada.\nEl torneo permanece intacto.");
    return;
  }

  // PIN correcto → reiniciar todo
  ["jugadores","puntosF3","numPartidosF3","fase3Cerrada"].forEach(k =>
    localStorage.removeItem(k)
  );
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
  alert("✅ Torneo reiniciado correctamente.");
});

// ─── Cambio de fase ────────────────────────────────────────
faseSelect.addEventListener("change", render);

// ─── Arranque ─────────────────────────────────────────────
render();