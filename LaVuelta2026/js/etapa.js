class Etapa {
    constructor() {
        this.xml = null;
        this.selectorArchivo = document.querySelector("#archivoXML");
        this.selectorArchivo.addEventListener("change", this.cargarArchivo.bind(this));
    }

    cargarArchivo(evento) {
        const archivo = evento.target.files[0];
        if (!archivo) return;
        const lector = new FileReader();
        lector.addEventListener("load", () => {
            this.xml = lector.result;
            this.procesarXML();
        });
        lector.readAsText(archivo);
    }

    elementos(nombre) {
        const documento = new DOMParser().parseFromString(this.xml, "application/xml");
        return Array.from(documento.getElementsByTagNameNS("*", nombre));
    }

    texto(nombre, raiz = null) {
        const documento = raiz || new DOMParser().parseFromString(this.xml, "application/xml");
        const elemento = documento.getElementsByTagNameNS("*", nombre)[0];
        return elemento ? elemento.textContent.trim() : "";
    }

    procesarXML() {
        const documento = new DOMParser().parseFromString(this.xml, "application/xml");
        if (documento.querySelector("parsererror")) {
            console.error("El archivo seleccionado no contiene XML válido.");
            return;
        }
        this.documento = documento;
        this.actualizarTitulo();
        this.generarInformacionGeneral();
        this.generarClasificaciones();
        this.generarMultimedia();
        this.generarAltimetria();
        const cargador = new CargadorKML("xml/etapa.kml");
        cargador.leerArchivoKML();
        this.limpiarSelector();
    }

    valor(nombre, raiz = this.documento) {
        const elemento = raiz.getElementsByTagNameNS("*", nombre)[0];
        return elemento ? elemento.textContent.trim() : "";
    }

    listaDatos() {
        const lista = $("<ul>");
        const salida = this.documento.getElementsByTagNameNS("*", "coordenadasSalida")[0];
        const meta = this.documento.getElementsByTagNameNS("*", "coordenadasMeta")[0];
        const coord = (raiz) => `${this.valor("latitud", raiz)}, ${this.valor("longitudGeo", raiz)} (${this.valor("altitud", raiz)} m)`;
        const duracion = this.valor("tiempoGanador").replace(/^PT/, "").replace(/H/, ":").replace(/M/, ":").replace(/S$/, "");
        [
            `Longitud: ${this.valor("longitud")} km`,
            `Desnivel: ${this.valor("desnivel")} m`,
            `Coordenadas de salida: ${coord(salida)}`,
            `Coordenadas de meta: ${coord(meta)}`,
            `Tiempo del ganador: ${duracion}`
        ].forEach((dato) => lista.append($("<li>").text(dato)));
        return lista;
    }

    actualizarTitulo() {
        const local = (tag) => this.valor(tag).replace(/\s*\([^)]*\)$/, "");
        const fecha = this.valor("fecha").split("-").reverse().join("/");
        $("main h2").first().text(`Etapa ${this.valor("numeroEtapa")}: ${local("lugarSalida")} a ${local("lugarMeta")} (${fecha})`);
    }

    generarInformacionGeneral() {
        const seccion = $("<section>").append($("<h3>").text("Datos"));
        seccion.append(this.listaDatos());
        seccion.append($("<h4>").text("Referencias"));
        const lista = $("<ul>");
        Array.from(this.documento.getElementsByTagNameNS("*", "referencia")).forEach((ref) => {
            const enlace = $("<a>", { href: ref.textContent.trim(), target: "_blank", rel: "noopener noreferrer" }).text(ref.textContent.trim());
            lista.append($("<li>").append(enlace));
        });
        seccion.append(lista);
        $("main").append(seccion);
    }

    generarClasificaciones() {
        const seccion = $("<section>").append($("<h3>").text("Clasificaciones"));
        const grupos = [
            ["Clasificación de la etapa", "clasificacionEtapa", "corredorEtapa"],
            ["Clasificación general", "clasificacionGeneral", "corredorGeneral"],
            ["Clasificación general por equipos", "clasificacionEquipos", "equipoClasificado"]
        ];
        grupos.forEach(([titulo, grupo, elemento]) => {
            seccion.append($("<h4>").text(titulo));
            const lista = $("<ol>");
            const padre = this.documento.getElementsByTagNameNS("*", grupo)[0];
            Array.from(padre.getElementsByTagNameNS("*", elemento)).forEach((corredor) => {
                const nombre = this.valor("nombreCorredor", corredor) || this.valor("nombreEquipo", corredor);
                const diferencia = this.valor("diferencia", corredor);
                lista.append($("<li>").text(`${nombre} - ${this.valor("equipo", corredor)} ${diferencia}`.trim()));
            });
            seccion.append(lista);
        });
        $("main").append(seccion);
    }

    generarMultimedia() {
        const seccion = $("<section>").append($("<h3>").text("Multimedia"));
        Array.from(this.documento.getElementsByTagNameNS("*", "foto")).forEach((foto) => {
            seccion.append($("<img>", { src: foto.getAttribute("archivo"), alt: foto.getAttribute("descripcion") }));
        });
        Array.from(this.documento.getElementsByTagNameNS("*", "video")).forEach((video) => {
            const elemento = $("<video>", { controls: true, width: 640, height: 480 });
            elemento.append($("<source>", { src: video.getAttribute("archivo"), type: "video/mp4" }));
            elemento.append(document.createTextNode(video.getAttribute("descripcion")));
            seccion.append(elemento);
        });
        Array.from(this.documento.getElementsByTagNameNS("*", "podcast")).forEach((audio) => {
            const elemento = $("<audio>", { controls: true });
            elemento.append($("<source>", { src: audio.getAttribute("archivo"), type: "audio/mpeg" }));
            seccion.append(elemento);
        });
        $("main").append(seccion);
    }

    generarAltimetria() {
        const seccion = $("<section>").append($("<h3>").text("Altimetría"));
        seccion.append($("<img>", { src: "xml/altimetria.svg", alt: "Perfil de altimetría de la etapa 16", width: 640, height: 293 }));
        $("main").append(seccion);
    }

    limpiarSelector() {
        $("label[for='archivoXML'], #archivoXML").remove();
    }
}

class CargadorKML {
    constructor(ruta_kml) {
        this.ruta_kml = ruta_kml;
        this.xml = null;
        this.puntos_kml = [];
        this.salida = null;
    }

    leerArchivoKML() {
        fetch(this.ruta_kml)
            .then((respuesta) => {
                if (!respuesta.ok) throw new Error(`Error HTTP ${respuesta.status}`);
                return respuesta.text();
            })
            .then((texto) => {
                this.xml = texto;
                this.procesarArchivoKML();
                this.insertarCapaKML();
            })
            .catch((error) => console.error("No se pudo leer etapa.kml:", error));
    }

    procesarArchivoKML() {
        const documento = new DOMParser().parseFromString(this.xml, "application/xml");
        const lineas = Array.from(documento.getElementsByTagNameNS("*", "LineString"));
        if (lineas.length) {
            this.puntos_kml = lineas[0].getElementsByTagNameNS("*", "coordinates")[0].textContent.trim().split(/\s+/).map((punto) => {
                const [longitud, latitud] = punto.split(",").map(Number);
                return [latitud, longitud];
            });
        }
        const marcas = Array.from(documento.getElementsByTagNameNS("*", "Placemark"));
        const marcaSalida = marcas.find((marca) => marca.getElementsByTagNameNS("*", "name")[0]?.textContent.includes("Cortegana"));
        if (marcaSalida) {
            const coordenadas = marcaSalida.getElementsByTagNameNS("*", "coordinates")[0].textContent.trim().split(",").map(Number);
            this.salida = [coordenadas[1], coordenadas[0]];
        }
    }

    insertarCapaKML() {
        const seccion = document.createElement("section");
        const titulo = document.createElement("h3");
        titulo.textContent = "Mapa dinámico";
        titulo.id = "titulo-mapa-etapa";
        const mapa = document.createElement("div");
        mapa.id = "mapa-etapa";
        mapa.setAttribute("role", "region");
        mapa.setAttribute("aria-labelledby", titulo.id);
        seccion.append(titulo, mapa);
        document.querySelector("main").appendChild(seccion);

        const instancia = L.map(mapa).setView(this.salida, 9);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        }).addTo(instancia);
        L.polyline(this.puntos_kml, { color: "#8B1A1A", weight: 4 }).addTo(instancia);
        L.marker(this.salida).addTo(instancia).bindPopup("Salida: Cortegana");
        instancia.fitBounds(this.puntos_kml);
    }
}

const etapa = new Etapa();
