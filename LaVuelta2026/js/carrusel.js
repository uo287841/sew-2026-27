class Carrusel {
    constructor() {
        this.busqueda = "LaVuelta2026";
        this.actual = 0;
        this.maximo = 4;
        this.fotografias = [];
    }

    getFotografias() {
        const apiKey = "f80e84d3342cfe02b373b4e3d39d9bdc";
        if (apiKey.startsWith("REEMPLAZAR_")) {
            console.info("Añade una API key de Flickr en js/carrusel.js para cargar las fotografías.");
            return;
        }

        $.ajax({
            url: "https://api.flickr.com/services/rest/",
            dataType: "jsonp",
            jsonp: "jsoncallback",
            data: {
                method: "flickr.photos.search",
                api_key: apiKey,
                text: this.busqueda,
                media: "photos",
                per_page: this.maximo + 1,
                extras: "url_z",
                format: "json"
            }
        }).done((datos) => {
            this.procesarJSONFotografias(datos);
            this.mostrarFotografias();
        }).fail((error) => console.error("No se pudieron obtener fotografías de Flickr:", error));
    }

    procesarJSONFotografias(datos) {
        this.fotografias = datos.photos.photo
            .filter((foto) => foto.url_z)
            .slice(0, this.maximo + 1)
            .map((foto) => ({
                url: foto.url_z,
                titulo: foto.title || "Fotografía de La Vuelta"
            }));
    }

    mostrarFotografias() {
        if (this.fotografias.length === 0) return;
        const articulo = $("<article>");
        articulo.append($("<h2>").text("Instantáneas de LaVuelta"));
        articulo.append($("<img>", {
            src: this.fotografias[this.actual].url,
            alt: this.fotografias[this.actual].titulo
        }));
        $("#instantaneas").empty().append(articulo);
        window.setInterval(this.cambiarFotografia.bind(this), 3000);
    }

    cambiarFotografia() {
        this.actual = (this.actual + 1) % this.fotografias.length;
        $("#instantaneas article h2 + img")
            .attr("src", this.fotografias[this.actual].url)
            .attr("alt", this.fotografias[this.actual].titulo);
    }
}

const carrusel = new Carrusel();
carrusel.getFotografias();


