class Noticias {
    constructor() {
        this.busqueda = '"Vuelta a España 2026" Lidl-Trek';
        this.url = "https://api.thenewsapi.com/v1/news/all";
        this.apiKey = "1fC3Pnsrr4pxPMXEWALR8zbuWAwJoHEx1Kx2uGNA";
    }

    buscar() {
        if (this.apiKey.startsWith("REEMPLAZAR_")) {
            console.info("Añade una API token de TheNewsAPI en js/noticias.js para cargar noticias.");
            return;
        }

        const parametros = new URLSearchParams({
            api_token: this.apiKey,
            search: this.busqueda,
            language: "es",
            limit: "5"
        });

        fetch(`${this.url}?${parametros}`)
            .then((respuesta) => {
                if (!respuesta.ok) throw new Error(`Error HTTP ${respuesta.status}`);
                return respuesta.json();
            })
            .then((datos) => this.procesarInformacion(datos))
            .catch((error) => console.error("No se pudieron obtener noticias:", error));
    }

    procesarInformacion(datos) {
        const seccion = document.querySelector("#noticias");
        datos.data.forEach((noticia) => {
            const articulo = document.createElement("article");
            const titular = document.createElement("h3");
            titular.textContent = noticia.title;
            const entradilla = document.createElement("p");
            entradilla.textContent = noticia.description || noticia.snippet || "";
            const enlace = document.createElement("a");
            enlace.href = noticia.url;
            enlace.textContent = "Leer noticia en la fuente";
            enlace.target = "_blank";
            enlace.rel = "noopener noreferrer";
            articulo.append(titular, entradilla, enlace);
            seccion.appendChild(articulo);
        });
    }
}

const noticias = new Noticias();
noticias.buscar();

