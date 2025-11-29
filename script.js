let jugadores = [];
let etapa = 1;

const etapas = {
    1: { nombre: "Etapa 1: Triple Elección", clasificados: 15 },
    2: { nombre: "Etapa 2: Triple Elixir", clasificados: 10 },
    3: { nombre: "Etapa 3: Doble Elección (4 partidas)", clasificados: 4 },
    4: { nombre: "Semifinal (Eliminación directa)", clasificados: 2 },
    5: { nombre: "Final (2 de 3)", clasificados: 1 }
};

window.addEventListener("load", () => {
    const datosGuardados = localStorage.getItem("torneoDatos");
    if (datosGuardados) {
        const datos = JSON.parse(datosGuardados);
        jugadores = datos.jugadores;
        etapa = datos.etapa;
    }
    actualizarEncabezado();
    actualizarTabla();
});

document.getElementById("btnAgregar").addEventListener("click", () => {
    const nombre = document.getElementById("nombreJugador").value.trim();
    if (nombre === "") return alert("Introduce un nombre");
    jugadores.push({ nombre, puntos: 0, coronas: 0, etapa, eliminado: false });
    document.getElementById("nombreJugador").value = "";
    guardarDatos();
    actualizarTabla();
});

document.getElementById("btnSiguiente").addEventListener("click", siguienteEtapa);
document.getElementById("btnAnterior").addEventListener("click", etapaAnterior);
document.getElementById("btnReiniciar").addEventListener("click", reiniciarTorneo);

function actualizarEncabezado() {
    document.getElementById("etapaActual").textContent = etapas[etapa].nombre;
}

function actualizarTabla() {
    const cuerpo = document.getElementById("cuerpoTabla");
    cuerpo.innerHTML = "";

    const jugadoresEtapa = jugadores.filter(j => j.etapa === etapa);
    const jugadoresOrdenados = [...jugadoresEtapa].sort((a, b) => b.puntos - a.puntos || b.coronas - a.coronas);

    jugadoresOrdenados.forEach((jugador, i) => {
        const tr = document.createElement("tr");

        tr.innerHTML = `
      <td>${i + 1}</td>
      <td>${jugador.nombre}</td>
      <td><input type="number" value="${jugador.puntos}" min="0" onchange="confirmarCambio(${i}, 'puntos', this.value)"></td>
      <td><input type="number" value="${jugador.coronas}" min="0" onchange="confirmarCambio(${i}, 'coronas', this.value)"></td>
    `;

        if (i < etapas[etapa].clasificados) tr.classList.add("ganador");
        if (jugador.eliminado) tr.classList.add("eliminado");

        cuerpo.appendChild(tr);
    });

    if (etapa === 3) {
        generarPartidas(jugadoresOrdenados);
    } else {
        const tablaExistente = document.getElementById("tablaPartidas");
        if (tablaExistente) tablaExistente.remove();
    }
}

function confirmarCambio(index, tipo, valor) {
    if (confirm("¿Deseas guardar los cambios para este jugador?")) {
        const jugadoresEtapa = jugadores.filter(j => j.etapa === etapa);
        if (tipo === "puntos") jugadoresEtapa[index].puntos = parseInt(valor);
        else jugadoresEtapa[index].coronas = parseInt(valor);
        guardarDatos();
        actualizarTabla();
    } else {
        actualizarTabla(); // restaura los valores previos
    }
}

function siguienteEtapa() {
    if (etapa >= 5) return alert("Ya llegaste a la final 🏆");
    const clasificados = obtenerClasificados(etapas[etapa].clasificados);

    etapa++;
    jugadores.forEach(j => {
        j.eliminado = !clasificados.includes(j.nombre);
        if (clasificados.includes(j.nombre)) {
            jugadores.push({ nombre: j.nombre, puntos: 0, coronas: 0, etapa, eliminado: false });
        }
    });

    guardarDatos();
    actualizarEncabezado();
    actualizarTabla();
}

function etapaAnterior() {
    if (etapa <= 1) return alert("Ya estás en la primera etapa");
    etapa--;
    actualizarEncabezado();
    actualizarTabla();
    guardarDatos();
}

function obtenerClasificados(num) {
    const etapaActual = jugadores.filter(j => j.etapa === etapa)
        .sort((a, b) => b.puntos - a.puntos || b.coronas - a.coronas);
    return etapaActual.slice(0, num).map(j => j.nombre);
}

function guardarDatos() {
    localStorage.setItem("torneoDatos", JSON.stringify({ jugadores, etapa }));
}

function reiniciarTorneo() {
    if (!confirm("¿Seguro que quieres reiniciar todo el torneo?")) return;
    localStorage.removeItem("torneoDatos");
    jugadores = [];
    etapa = 1;
    actualizarEncabezado();
    actualizarTabla();
}

/* ============================
   ETAPA 3 - GENERAR PARTIDAS
============================ */
function generarPartidas(jugadoresEtapa) {
    let tablaPartidas = document.getElementById("tablaPartidas");
    if (tablaPartidas) tablaPartidas.remove();

    const tabla = document.createElement("table");
    tabla.id = "tablaPartidas";
    tabla.classList.add("tabla-partidas");
    tabla.innerHTML = `<caption>Etapa 3: Enfrentamientos (4 Partidas)</caption>
    <thead>
      <tr>
        <th>Jugador</th>
        <th>Rival 1</th><th>Puntos</th><th>Coronas</th>
        <th>Rival 2</th><th>Puntos</th><th>Coronas</th>
        <th>Rival 3</th><th>Puntos</th><th>Coronas</th>
        <th>Rival 4</th><th>Puntos</th><th>Coronas</th>
        <th>Total Puntos</th><th>Total Coronas</th>
      </tr>
    </thead>
    <tbody></tbody>`;

    const cuerpo = tabla.querySelector("tbody");

    jugadoresEtapa.forEach((jugador, i) => {
        const rivales = jugadoresEtapa.filter((_, idx) => idx !== i);
        const seleccion = rivales.sort(() => 0.5 - Math.random()).slice(0, 4);
        const fila = document.createElement("tr");
        fila.innerHTML = `
      <td>${jugador.nombre}</td>
      ${seleccion.map((rival, idx) => `
        <td>${rival.nombre}</td>
        <td><input type="number" min="0" onchange="actualizarResultado(${i}, ${idx + 1}, 'puntos', this.value)"></td>
        <td><input type="number" min="0" onchange="actualizarResultado(${i}, ${idx + 1}, 'coronas', this.value)"></td>
      `).join('')}
      <td id="totalP${i}">0</td><td id="totalC${i}">0</td>
    `;
        cuerpo.appendChild(fila);
    });

    document.querySelector("main").appendChild(tabla);
}

function actualizarResultado(idxJugador, numPartida, tipo, valor) {
    const totalP = document.getElementById(`totalP${idxJugador}`);
    const totalC = document.getElementById(`totalC${idxJugador}`);
    let sumaP = 0, sumaC = 0;

    // recalcular totales
    const fila = document.getElementById("tablaPartidas").rows[idxJugador + 1];
    for (let i = 2; i < 14; i += 3) {
        const pts = parseInt(fila.cells[i + 1].querySelector("input")?.value || 0);
        const cor = parseInt(fila.cells[i + 2].querySelector("input")?.value || 0);
        sumaP += pts;
        sumaC += cor;
    }
    totalP.textContent = sumaP;
    totalC.textContent = sumaC;

    // guardar en jugadores (suma final)
    const jugadoresEtapa = jugadores.filter(j => j.etapa === etapa);
    jugadoresEtapa[idxJugador].puntos = sumaP;
    jugadoresEtapa[idxJugador].coronas = sumaC;
    guardarDatos();
    actualizarTabla();
}
