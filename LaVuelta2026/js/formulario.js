class Formulario {
    constructor() {
        this.puntuacion = 0;
        this.dureza = "";
        this.descripcion = "";
        this.usuario = "";

        const boton = document.querySelector('form button[type="submit"]');
        boton.addEventListener("click", this.analizar.bind(this));
    }

    analizar(event) {
        event.preventDefault();
        this.puntuacion = 0;
        const formulario = event.target.closest("form");

        if (!formulario.reportValidity()) {
            return;
        }

        const numeroEtapa = formulario.querySelector('input[name="numero-etapa"]').value;
        if (numeroEtapa === "16") this.puntuacion++;

        const fechaEtapa = formulario.querySelector('input[name="fecha-etapa"]').value;
        if (fechaEtapa === "2026-09-08") this.puntuacion++;

        const salida = formulario.querySelector('select[name="salida"]').value;
        if (salida === "Cortegana") this.puntuacion++;

        const llegada = formulario.querySelector('select[name="llegada"]').value;
        if (llegada === "La Rábida-Palos de la Frontera") this.puntuacion++;

        const tipoEtapa = formulario.querySelector('input[name="tipo-etapa"]:checked');
        if (tipoEtapa && tipoEtapa.value === "media-montana") this.puntuacion++;

        const hitos = Array.from(formulario.querySelectorAll('input[name="hitos"]:checked'))
            .map((hito) => hito.value);
        if (hitos.length === 1 && hitos[0] === "sprint-intermedio") this.puntuacion++;

        this.dureza = formulario.querySelector('input[name="dureza"]').value;

        const longitud = formulario.querySelector('input[name="longitud"]').value;
        if (Number(longitud) === 181.1) this.puntuacion++;

        const desnivel = formulario.querySelector('input[name="desnivel"]').value;
        if (Number(desnivel) === 2256) this.puntuacion++;

        this.descripcion = formulario.querySelector('textarea[name="descripcion"]').value;
        this.usuario = formulario.querySelector('input[name="usuario"]').value;

        this.calificar();
    }

    calificar() {
        const calificacionAnterior = document.querySelector("#calificacion");
        if (calificacionAnterior) {
            calificacionAnterior.remove();
        }

        const resultado = document.createElement("p");
        resultado.id = "calificacion";
        resultado.textContent = `${this.usuario} has obtenido ${this.puntuacion} puntos, la dureza que has asignado a la etapa es ${this.dureza} y tu descripción es ${this.descripcion}`;
        document.querySelector("form").insertAdjacentElement("afterend", resultado);
    }
}

const formulario = new Formulario();
