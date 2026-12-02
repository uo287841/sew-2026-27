const fotosPorDorsal = {
    81: "mattias-skjelmose",
    82: "julien-bernard",
    83: "lennard-kaemna",
    84: "patrick-konrad",
    85: "jacopo-mosca",
    86: "mathias-norsgaard",
    87: "thibau-nys",
    88: "mads-pedersen"
};

class Ciclista {
    constructor(dorsal, nacionalidad, nacionalidad_codigo, nombre, apellidos, fecha_nacimiento) {
        this.dorsal = dorsal;
        this.nacionalidad = nacionalidad;
        this.nacionalidad_codigo = nacionalidad_codigo;
        this.nombre = nombre;
        this.apellidos = apellidos;
        this.fecha_nacimiento = fecha_nacimiento;
    }

    getNombreCompleto() {
        return `${this.nombre} – ${this.apellidos}`;
    }

    getDorsal() {
        return this.dorsal;
    }

    getInformacionAdicional() {
        return `${this.fecha_nacimiento}, ${this.nacionalidad}`;
    }
}

class Equipo {
    constructor(nombre, codigoUCI, pais) {
        this.nombre = nombre;
        this.codigoUCI = codigoUCI;
        this.pais = pais;
        this.director = "";
        this.categoria = "";
        this.paginaWeb = "";
        this.alineacion = [];
    }

    rellenarAtributos() {
        this.director = "Maxime Monfort";
        this.categoria = "UCI WorldTeam";
        this.paginaWeb = "https://www.lavuelta.es/es/equipo/LTK/lidl-trek";
    }

    datosBasicos() {
        return `${this.nombre} (${this.codigoUCI})`;
    }

    getPais() {
        return this.pais;
    }

    getInformacionSecundaria() {
        return `<ul><li>Director deportivo: ${this.director}</li><li>Categoría: ${this.categoria}</li></ul>`;
    }

    getPaginaWeb(seccion) {
        const parrafo = document.createElement("p");
        const enlace = document.createElement("a");
        enlace.href = this.paginaWeb;
        enlace.textContent = "Ficha oficial de Lidl-Trek en La Vuelta 2026";
        parrafo.appendChild(enlace);
        seccion.appendChild(parrafo);
    }

    async leerEquipo() {
        const respuesta = await fetch("js/recursos/lavuelta.json");
        const datos = await respuesta.json();
        const equipo = datos.equipos.find((elemento) => elemento.codigo_uci === this.codigoUCI);

        if (!equipo) {
            throw new Error(`No se encontró el equipo con código UCI ${this.codigoUCI}`);
        }

        this.alinearCiclistas(equipo);
    }

    alinearCiclistas(equipo) {
        this.alineacion = [];
        equipo.corredores.forEach((corredor) => {
            this.alineacion.push(new Ciclista(
                corredor.dorsal,
                corredor.nacionalidad,
                corredor.nacionalidad_codigo,
                corredor.nombre,
                corredor.apellidos,
                corredor.fecha_nacimiento
            ));
        });
    }

    mostrarAlineacion() {
        const seccion = Array.from(document.querySelectorAll("main section"))
            .find((elemento) => elemento.querySelector("h3")?.textContent.trim() === "Alineación de corredores");

        if (!seccion) return;

        this.alineacion
            .sort((ciclistaA, ciclistaB) => ciclistaA.getDorsal() - ciclistaB.getDorsal())
            .forEach((ciclista) => {
                const articulo = document.createElement("article");

                const nombre = document.createElement("h4");
                nombre.textContent = ciclista.getNombreCompleto();
                articulo.appendChild(nombre);

                const imagen = fotosPorDorsal[ciclista.getDorsal()];
                const esCuadrada = ciclista.getDorsal() === 82;
                const altoMovil = esCuadrada ? 96 : 146;
                const altoTablet = esCuadrada ? 112 : 170;
                const altoEscritorio = esCuadrada ? 128 : 194;
                const picture = document.createElement("picture");

                const fuenteMovil = document.createElement("source");
                fuenteMovil.srcset = `multimedia/img/${imagen}-movil.png`;
                fuenteMovil.media = "(max-width: 768px)";
                fuenteMovil.width = 96;
                fuenteMovil.height = altoMovil;
                picture.appendChild(fuenteMovil);

                const fuenteTablet = document.createElement("source");
                fuenteTablet.srcset = `multimedia/img/${imagen}-tablet.png`;
                fuenteTablet.media = "(max-width: 1024px)";
                fuenteTablet.width = 112;
                fuenteTablet.height = altoTablet;
                picture.appendChild(fuenteTablet);

                const foto = document.createElement("img");
                foto.src = `multimedia/img/${imagen}.png`;
                foto.width = 128;
                foto.height = altoEscritorio;
                foto.alt = `Foto de ${ciclista.getNombreCompleto()}`;
                picture.appendChild(foto);
                articulo.appendChild(picture);

                const dorsal = document.createElement("p");
                dorsal.textContent = `Dorsal ${ciclista.getDorsal()}`;
                articulo.appendChild(dorsal);

                const informacion = document.createElement("p");
                informacion.textContent = ciclista.getInformacionAdicional();
                articulo.appendChild(informacion);

                seccion.appendChild(articulo);
            });
    }
}

(() => {
    const encabezado = Array.from(document.querySelectorAll("main h2"))
        .find((elemento) => elemento.textContent.trim().toLocaleLowerCase("es") === "lidl-trek");

    if (!encabezado || encabezado.parentElement.querySelector("[data-equipo-lidl-trek]")) {
        return;
    }

    const lidlTrek = new Equipo("Lidl-Trek", "LTK", "Alemania");
    lidlTrek.rellenarAtributos();

    const seccion = document.createElement("section");
    seccion.dataset.equipoLidlTrek = "";

    const titulo = document.createElement("h3");
    titulo.textContent = `${lidlTrek.datosBasicos()} — ${lidlTrek.getPais()}`;
    seccion.appendChild(titulo);
    seccion.insertAdjacentHTML("beforeend", lidlTrek.getInformacionSecundaria());
    encabezado.insertAdjacentElement("afterend", seccion);
    lidlTrek.getPaginaWeb(seccion);

    lidlTrek.leerEquipo()
        .then(() => lidlTrek.mostrarAlineacion())
        .catch((error) => console.error("No se pudo cargar la alineación de Lidl-Trek:", error));
})();
