class Buscador {
    constructor() {
        const lupa = document.querySelector("search label img");
        const entrada = document.querySelector('search input[type="search"]');

        lupa.addEventListener("click", this.buscar.bind(this));
        entrada.addEventListener("keypress", (evento) => {
            if (evento.key === "Enter") {
                this.buscar();
            }
        });
    }

    buscar() {
        this.limpiar_busqueda();

        const resultados = [];
        const texto_buscar = document.querySelector('search input[type="search"]').value;

        if (texto_buscar !== "") {
            const expresion = new RegExp(texto_buscar, "gi");
            const recorrido = document.createTreeWalker(
                document.querySelector("body"),
                NodeFilter.SHOW_TEXT
            );

            let nodo = recorrido.nextNode();
            while (nodo) {
                expresion.lastIndex = 0;
                if (expresion.test(nodo.textContent)) {
                    resultados.push(nodo);
                }
                nodo = recorrido.nextNode();
            }

            resultados.forEach((nodo) => {
                const partes = nodo.textContent.split(new RegExp(`(${texto_buscar})`, "gi"));
                nodo.replaceWith(...partes.map((parte, indice) => {
                    if (indice % 2 === 0) return document.createTextNode(parte);
                    const marca = document.createElement("mark");
                    marca.textContent = parte;
                    return marca;
                }));
            });
        }
    }

    limpiar_busqueda() {
        document.querySelectorAll("mark").forEach((marca) => {
            marca.replaceWith(document.createTextNode(marca.textContent));
        });
        document.querySelector("body").normalize();
    }
}

const buscador = new Buscador();
