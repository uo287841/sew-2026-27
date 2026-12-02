class Menu {
    constructor() {
        this.boton = document.querySelector("header > button");
        this.menu = document.querySelector("header nav");
        this.boton.addEventListener("click", this.desplegar.bind(this));
    }

    desplegar() {
        this.menu = document.querySelector("nav");
        this.menu.classList.toggle("abierto");

        const menuAbierto = this.menu.classList.contains("abierto");
        this.boton.textContent = menuAbierto ? "x" : "☰";
        this.boton.setAttribute("aria-expanded", menuAbierto);
    }
}

const menu = new Menu();
