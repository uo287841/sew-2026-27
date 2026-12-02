class Ciudad {
    constructor(nombre, pais, gentilicio) {
        this.nombre = nombre;
        this.pais = pais;
        this.gentilicio = gentilicio;
        this.poblacion = 0;
        this.latitud = 37.914528;
        this.longitud = -6.819944;
        this.xml = null;
    }

    rellenarAtributos() {
        this.poblacion = 4616;
    }

    getCiudad() {
        return this.nombre;
    }

    getPais() {
        return this.pais;
    }

    getInformacionSecundaria() {
        return `<ul><li>Gentilicio: ${this.gentilicio}</li><li>Población: ${this.poblacion.toLocaleString("es-ES")} habitantes</li></ul>`;
    }

    escribeCoordenadas(seccion) {
        const parrafo = document.createElement("p");
        parrafo.textContent = `Coordenadas del núcleo principal: ${this.latitud}, ${this.longitud}`;
        seccion.appendChild(parrafo);
    }

    getMeteorologia() {
        const apiKey = "REEMPLAZAR_POR_API_KEY_DE_OPENWEATHERMAP";
        if (apiKey.startsWith("REEMPLAZAR_")) {
            console.info("Añade una API key de OpenWeatherMap en js/ciudad.js para cargar la meteorología.");
            return;
        }

        $.ajax({
            url: "https://api.openweathermap.org/data/2.5/weather",
            dataType: "xml",
            data: {
                lat: this.latitud,
                lon: this.longitud,
                appid: apiKey,
                mode: "xml",
                units: "metric",
                lang: "es"
            }
        }).done((xml) => {
            this.xml = xml;
            this.procesarXML();
        }).fail((error) => console.error("No se pudo obtener la meteorología:", error));
    }

    procesarXML() {
        const valor = (selector, atributo = "value") => $(this.xml).find(selector).first().attr(atributo);
        const salidaSol = valor("sun", "rise");
        const puestaSol = valor("sun", "set");
        const hora = (unix) => new Date(Number(unix) * 1000).toLocaleTimeString("es-ES", {
            hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid"
        });
        const icono = valor("weather", "icon");

        const seccion = $("<section>");
        const fecha = new Date().toLocaleDateString("es-ES");
        seccion.append($("<h3>").text(`El tiempo meteorológico hoy (${fecha})`));
        seccion.append($("<img>", {
            src: `https://openweathermap.org/img/wn/${icono}@2x.png`,
            alt: valor("weather", "value"),
            width: 100,
            height: 100
        }));

        const datos = [
            `Temperatura: ${valor("temperature")} °C`,
            `Sensación térmica: ${valor("feels_like")} °C`,
            `Humedad: ${valor("humidity")} %`,
            `Presión atmosférica: ${valor("pressure")} hPa`,
            `Velocidad del viento: ${valor("speed")} m/s`,
            `Dirección del viento: ${valor("direction", "name")}`,
            `Salida del sol: ${hora(salidaSol)}`,
            `Puesta del sol: ${hora(puestaSol)}`
        ];
        const lista = $("<ul>");
        datos.forEach((dato) => lista.append($("<li>").text(dato)));
        seccion.append(lista);
        $("main").append(seccion);
    }
}

const cortegana = new Ciudad("Cortegana", "España", "corteganeses y corteganesas");
cortegana.rellenarAtributos();
const seccionCortegana = document.createElement("section");
const tituloCortegana = document.createElement("h3");
tituloCortegana.textContent = `${cortegana.getCiudad()} (${cortegana.getPais()})`;
seccionCortegana.appendChild(tituloCortegana);
seccionCortegana.insertAdjacentHTML("beforeend", cortegana.getInformacionSecundaria());
document.querySelector("main").appendChild(seccionCortegana);
cortegana.escribeCoordenadas(seccionCortegana);
cortegana.getMeteorologia();
