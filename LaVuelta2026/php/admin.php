<?php
declare(strict_types=1);
require_once __DIR__ . '/controladorAdmin.php';
$controlador = new ControladorAdmin();
$contenidoMain = $controlador->obtenerContenidoMain();
?>
<!DOCTYPE HTML>
<html lang="es">
<head>
    <meta charset="UTF-8" />
    <title>LaVuelta2026: Administración</title>
    <meta name="author" content="Luis Salvador Ferrerp Carneiro" />
    <meta name="description" content="Zona privada de administración de LaVuelta2026" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="stylesheet" type="text/css" href="../estilo/estilo.css" />
    <link rel="stylesheet" type="text/css" href="../estilo/layout.css" />
    <link rel="icon" type="image/x-icon" href="../multimedia/img/favicon.ico" />
    <script src="../js/menu.js" defer="defer"></script>
    <script src="../js/buscador.js" defer="defer"></script>
</head>
<body>
    <header>
        <h1><a href="../index.html">LaVuelta2026</a></h1>
        <button type="button" aria-label="Abrir menú de navegación" aria-expanded="false">☰</button>
        <nav>
            <a href="../index.html" title="Página principal del proyecto LaVuelta2026">Inicio</a>
            <a href="../ciclista.html" title="Datos, equipos y resultados del ciclista Julien Bernard">Ciclista</a>
            <a href="../equipo.html" title="Alineación del equipo Lidl-Trek en La Vuelta 2026">Equipo</a>
            <a href="../etapa.html" title="Información sobre la etapa 16 de La Vuelta 2026">Etapa</a>
            <a href="../meteorologia.html" title="Información meteorológica de la etapa">Meteorología</a>
            <a href="../clasificaciones.php" title="Clasificaciones de La Vuelta 2026">Clasificaciones</a>
            <a href="../juegos.html" title="Juego de preguntas sobre la etapa">Juegos</a>
            <a href="../ayuda.html" title="Ayuda sobre el contenido y el uso del sitio web">Ayuda</a>
        </nav>
    </header>

    <!-- Herramientas -->
    <div>
        <search aria-label="Buscador">
            <label for="busqueda"><img src="../multimedia/img/buscador.png" alt="icono lupa" width="16" height="16" /></label>
            <input type="search" id="busqueda" aria-label="Buscar" placeholder="Buscar…" />
        </search>
        <a href="admin.php" title="Acceso al área de administración del proyecto LaVuelta2026" aria-current="page">
            <img src="../multimedia/img/admin.png" alt="icono admin" width="16" height="16" /> Admin
        </a>
    </div>

    <nav aria-label="migas">
        <ol>
            <li><a href="../index.html">Inicio</a></li>
            <li aria-hidden="true">&gt;&gt;</li>
            <li aria-current="page">Admin</li>
        </ol>
    </nav>

    <main>
        <?= $contenidoMain ?>
    </main>

    <footer>
        <p>Luis Salvador Ferrerp Carneiro</p>
        <address><a href="mailto:UO287841@uniovi.es">UO287841@uniovi.es</a></address>
    </footer>
</body>
</html>
