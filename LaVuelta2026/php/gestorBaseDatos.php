<?php
/*
 * Clase GestorBaseDatos - Modelo y persistencia de LaVuelta2026.
 * Completa las operaciones indicadas en la práctica P11 usando mysqli,
 * scripts SQL y los archivos CSV, JSON y XML proporcionados.
 */

declare(strict_types=1);

require_once __DIR__ . '/scraper.php';

class GestorBaseDatos
{
    private string $urlBaseEtapa = 'https://www.lavuelta.es/es/clasificaciones/etapa-';
    private string $server;
    private string $username;
    private string $password;
    private string $database;

    public function __construct()
    {
        $this->server = 'localhost';
        $this->username = 'DBUSERSEW';
        $this->password = 'DBPSWDSEW';
        $this->database = 'lavuelta2026';
        mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
    }

    private function conectarServidor(): mysqli
    {
        return new mysqli($this->server, $this->username, $this->password);
    }

    private function conectarBaseDatos(): mysqli
    {
        $conexion = new mysqli($this->server, $this->username, $this->password, $this->database);
        $conexion->set_charset('utf8mb4');
        return $conexion;
    }

    private function leerScriptSQL(string $nombreScript): string
    {
        $ruta = __DIR__ . DIRECTORY_SEPARATOR . 'scripts-SQL' . DIRECTORY_SEPARATOR . $nombreScript;
        if (!is_file($ruta)) {
            throw new RuntimeException("No se encuentra el archivo '$ruta'.");
        }

        $contenido = file_get_contents($ruta);
        if ($contenido === false || trim($contenido) === '') {
            throw new RuntimeException("El archivo '$ruta' no contiene un script SQL legible.");
        }

        return $contenido;
    }

    private function ejecutarScriptMultiple(mysqli $conexion, string $script): void
    {
        $conexion->multi_query($script);
        do {
            $resultado = $conexion->store_result();
            if ($resultado instanceof mysqli_result) {
                $resultado->free();
            }
        } while ($conexion->more_results() && $conexion->next_result());
    }

    public function crearBaseDatos(): string
    {
        $conexion = null;
        try {
            $conexion = $this->conectarServidor();
            $this->ejecutarScriptMultiple($conexion, $this->leerScriptSQL('crearBD-Lavuelta2026.sql'));
            return 'Base de datos y tablas creadas correctamente.';
        } catch (Throwable $e) {
            return 'No se pudo crear la base de datos: ' . $e->getMessage();
        } finally {
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    public function borrarBaseDatos(): string
    {
        $conexion = null;
        try {
            $conexion = $this->conectarServidor();
            $conexion->query($this->leerScriptSQL('borrarBD-Lavuelta2026.sql'));
            return 'Base de datos borrada correctamente.';
        } catch (Throwable $e) {
            return 'No se pudo borrar la base de datos: ' . $e->getMessage();
        } finally {
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    public function inicializarBaseDatos(): string
    {
        $conexion = null;
        try {
            $conexion = $this->conectarBaseDatos();
            $this->ejecutarScriptMultiple($conexion, $this->leerScriptSQL('reinicializarBD-Lavuelta2026.sql'));
            return 'Las tablas se han vaciado y las claves foráneas se han reactivado.';
        } catch (Throwable $e) {
            return 'No se pudo reinicializar la base de datos: ' . $e->getMessage();
        } finally {
            if ($conexion instanceof mysqli) {
                try {
                    $conexion->query('SET FOREIGN_KEY_CHECKS = 1');
                } catch (Throwable $e) {
                    // La conexión puede haberse cerrado al fallar la operación.
                }
                $conexion->close();
            }
        }
    }

    public function cargarCSV(): string
    {
        $conexion = null;
        $archivo = false;
        $sentencia = null;
        $insertadas = 0;
        try {
            $ruta = __DIR__ . DIRECTORY_SEPARATOR . 'etapas.csv';
            $archivo = fopen($ruta, 'r');
            if ($archivo === false) {
                throw new RuntimeException("No se pudo abrir '$ruta'.");
            }

            $conexion = $this->conectarBaseDatos();
            $sentencia = $conexion->prepare($this->leerScriptSQL('insertarEtapa.sql'));
            fgetcsv($archivo, 0, ';', '"', ''); // Cabecera del CSV.

            while (($fila = fgetcsv($archivo, 0, ';', '"', '')) !== false) {
                if (count($fila) < 5) {
                    continue;
                }

                $etapa = (int) $fila[0];
                $fecha = trim($fila[1]);
                $salida = trim($fila[2]);
                $llegada = trim($fila[3]);
                $distancia = str_replace(',', '.', (string) preg_replace('/[^0-9,.]/', '', $fila[4]));
                $kilometros = (float) $distancia;

                $sentencia->bind_param('isssd', $etapa, $fecha, $salida, $llegada, $kilometros);
                $sentencia->execute();
                $insertadas++;
            }

            return "Se han cargado $insertadas etapas desde el archivo CSV.";
        } catch (Throwable $e) {
            return 'No se pudieron cargar las etapas: ' . $e->getMessage();
        } finally {
            if (is_resource($archivo)) {
                fclose($archivo);
            }
            if ($sentencia instanceof mysqli_stmt) {
                $sentencia->close();
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    public function cargarJSON(): string
    {
        $conexion = null;
        $sentenciaEquipo = null;
        $sentenciaCorredor = null;
        $equiposCargados = 0;
        $corredoresCargados = 0;
        try {
            $ruta = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'js' . DIRECTORY_SEPARATOR . 'lavuelta.json';
            $contenido = file_get_contents($ruta);
            if ($contenido === false || trim($contenido) === '') {
                throw new RuntimeException("No se pudo leer '$ruta'.");
            }
            $datos = json_decode($contenido, true, 512, JSON_THROW_ON_ERROR);
            if (!isset($datos['equipos']) || !is_array($datos['equipos'])) {
                throw new RuntimeException('El JSON no contiene la lista de equipos esperada.');
            }

            $conexion = $this->conectarBaseDatos();
            $sentenciaEquipo = $conexion->prepare($this->leerScriptSQL('insertarEquipo.sql'));
            $sentenciaCorredor = $conexion->prepare($this->leerScriptSQL('insertarCorredor.sql'));
            $idEquipo = 0;

            foreach ($datos['equipos'] as $equipo) {
                $idEquipo++;
                $codigoUci = (string) $equipo['codigo_uci'];
                $nombreEquipo = (string) $equipo['nombre'];
                $sentenciaEquipo->bind_param('iss', $idEquipo, $codigoUci, $nombreEquipo);
                $sentenciaEquipo->execute();
                $equiposCargados++;

                foreach ($equipo['corredores'] as $corredor) {
                    $dorsal = (int) $corredor['dorsal'];
                    $nombreCorredor = trim((string) $corredor['nombre'] . ' ' . (string) $corredor['apellidos']);
                    $nacionalidad = (string) $corredor['nacionalidad_codigo'];
                    $sentenciaCorredor->bind_param('issi', $dorsal, $nombreCorredor, $nacionalidad, $idEquipo);
                    $sentenciaCorredor->execute();
                    $corredoresCargados++;
                }
            }

            return "Se han cargado $equiposCargados equipos y $corredoresCargados corredores desde el JSON.";
        } catch (Throwable $e) {
            return 'No se pudieron cargar los equipos y corredores: ' . $e->getMessage();
        } finally {
            if ($sentenciaEquipo instanceof mysqli_stmt) {
                $sentenciaEquipo->close();
            }
            if ($sentenciaCorredor instanceof mysqli_stmt) {
                $sentenciaCorredor->close();
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    public function cargarXML(): string
    {
        $conexion = null;
        $sentencia = null;
        $insertados = 0;
        try {
            $ruta = __DIR__ . DIRECTORY_SEPARATOR . 'abandonos.xml';
            $contenido = file_get_contents($ruta);
            if ($contenido === false || trim($contenido) === '') {
                throw new RuntimeException("No se pudo leer '$ruta'.");
            }

            $xml = new SimpleXMLElement($contenido);
            $conexion = $this->conectarBaseDatos();
            $sentencia = $conexion->prepare($this->leerScriptSQL('insertarAbandono.sql'));

            foreach ($xml->etapa as $etapaXml) {
                $etapa = (int) $etapaXml['numero'];
                foreach ($etapaXml->abandono as $abandonoXml) {
                    $dorsal = (int) $abandonoXml['dorsal'];
                    $motivo = trim((string) $abandonoXml);
                    $sentencia->bind_param('iis', $dorsal, $etapa, $motivo);
                    $sentencia->execute();
                    $insertados++;
                }
            }

            return "Se han cargado $insertados abandonos desde el XML.";
        } catch (Throwable $e) {
            return 'No se pudieron cargar los abandonos: ' . $e->getMessage();
        } finally {
            if ($sentencia instanceof mysqli_stmt) {
                $sentencia->close();
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    private function descargarDatosEtapa(int $numEtapa): array
    {
        if ($numEtapa === 21) {
            $ruta = __DIR__ . DIRECTORY_SEPARATOR . 'etapa21.csv';
            $archivo = fopen($ruta, 'r');
            if ($archivo === false) {
                throw new RuntimeException("No se pudo abrir '$ruta'.");
            }

            $corredores = [];
            try {
                fgetcsv($archivo, 0, ';', '"', ''); // Cabecera del CSV.
                while (($fila = fgetcsv($archivo, 0, ';', '"', '')) !== false) {
                    if (count($fila) < 8) {
                        continue;
                    }
                    $corredores[] = new Corredor(
                        trim($fila[0]), trim($fila[1]), trim($fila[2]), trim($fila[3]),
                        trim($fila[4]), trim($fila[5]), trim($fila[6]), trim($fila[7])
                    );
                }
            } finally {
                fclose($archivo);
            }
            return $corredores;
        }

        $scraper = new ScraperVuelta($this->urlBaseEtapa . $numEtapa);
        return $scraper->procesar();
    }

    public function obtenerClasificacionEtapas(int $etapa): string
    {
        set_time_limit(0);
        $conexion = null;
        $sentencia = null;
        try {
            if ($etapa < 1 || $etapa > 21) {
                throw new InvalidArgumentException('El número de etapa debe estar entre 1 y 21.');
            }

            $conexion = $this->conectarBaseDatos();
            $conexion->query($this->leerScriptSQL('vaciarClasificacionEtapa.sql'));
            $conexion->begin_transaction();
            $sentencia = $conexion->prepare($this->leerScriptSQL('insertarClasificacionEtapa.sql'));

            $total = 0;
            $etapasSinDatos = [];
            for ($numeroEtapa = 1; $numeroEtapa <= $etapa; $numeroEtapa++) {
                $corredores = $this->descargarDatosEtapa($numeroEtapa);
                if (count($corredores) === 0) {
                    $etapasSinDatos[] = $numeroEtapa;
                    continue;
                }

                /* El scraper del profesor representa una etapa sin resultados con dorsal 0. */
                if (count($corredores) === 1 && $corredores[0] instanceof Corredor
                    && (int) preg_replace('/\D/', '', $corredores[0]->dorsal) === 0) {
                    $etapasSinDatos[] = $numeroEtapa;
                    continue;
                }

                foreach ($corredores as $corredor) {
                    if (!$corredor instanceof Corredor) {
                        continue;
                    }
                    $dorsal = (int) preg_replace('/\D/', '', $corredor->dorsal);
                    $posicion = (int) preg_replace('/\D/', '', $corredor->puesto);
                    if ($dorsal <= 0 || $posicion <= 0) {
                        throw new RuntimeException("La clasificación de la etapa $numeroEtapa contiene un corredor sin dorsal o puesto válido.");
                    }

                    $tiempo = $this->tiempoEnSegundos($corredor->tiempo);
                    $bonificacion = $this->tiempoEnSegundos($corredor->bonificacion);
                    $penalizacion = $this->tiempoEnSegundos($corredor->penalizacion);
                    $sentencia->bind_param('iiiiii', $numeroEtapa, $dorsal, $posicion, $tiempo, $bonificacion, $penalizacion);
                    $sentencia->execute();
                    $total++;
                }
            }

            $conexion->commit();
            $mensaje = "Se han guardado $total resultados desde la etapa 1 hasta la etapa $etapa.";
            if ($etapasSinDatos !== []) {
                $mensaje .= ' La fuente no proporcionó clasificaciones para las etapas: '
                    . implode(', ', $etapasSinDatos) . '.';
            }
            return $mensaje;
        } catch (Throwable $e) {
            if ($conexion instanceof mysqli) {
                try {
                    $conexion->rollback();
                } catch (Throwable $rollbackError) {
                    // Si la transacción no llegó a comenzar, no hay nada que deshacer.
                }
            }
            return 'No se pudieron obtener las clasificaciones: ' . $e->getMessage();
        } finally {
            if ($sentencia instanceof mysqli_stmt) {
                $sentencia->close();
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    public function obtenerDatosClasificaciones(): array
    {
        $conexion = null;
        try {
            $conexion = $this->conectarBaseDatos();
            $consulta = $conexion->query($this->leerScriptSQL('consultarUltimaEtapa.sql'));
            $fila = $consulta->fetch_assoc();
            $consulta->free();
            $etapa = (int) ($fila['ultima'] ?? 0);

            if ($etapa === 0) {
                return ['etapaActual' => 0, 'infoEtapa' => '', 'etapa' => [], 'general' => [], 'equipos' => []];
            }

            return [
                'etapaActual' => $etapa,
                'infoEtapa' => $this->obtenerInfoEtapa($conexion, $etapa),
                'etapa' => $this->obtenerClasificacionEtapaIndividual($conexion, $etapa),
                'general' => $this->obtenerClasificacionGeneral($conexion, $etapa),
                'equipos' => $this->obtenerClasificacionEquipos($conexion, $etapa)
            ];
        } finally {
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    private function obtenerInfoEtapa(mysqli $conexion, int $etapa): string
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL('consultarInfoEtapa.sql'));
        try {
            $sentencia->bind_param('i', $etapa);
            $sentencia->execute();
            $fila = $sentencia->get_result()->fetch_assoc();
            if ($fila === null) {
                return '';
            }

            $fecha = DateTime::createFromFormat('Y-m-d', (string) $fila['fecha']);
            $fechaTexto = $fecha ? $fecha->format('d/m/Y') : (string) $fila['fecha'];
            return $fila['salida'] . ' > ' . $fila['llegada'] . ' - ' . $fechaTexto;
        } finally {
            $sentencia->close();
        }
    }

    private function obtenerClasificacionEtapaIndividual(mysqli $conexion, int $etapa): array
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL('consultarClasificacionEtapa.sql'));
        try {
            $sentencia->bind_param('i', $etapa);
            $sentencia->execute();
            return $sentencia->get_result()->fetch_all(MYSQLI_ASSOC);
        } finally {
            $sentencia->close();
        }
    }

    private function obtenerClasificacionGeneral(mysqli $conexion, int $hastaEtapa): array
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL('consultarClasificacionGeneral.sql'));
        try {
            $sentencia->bind_param('ii', $hastaEtapa, $hastaEtapa);
            $sentencia->execute();
            $filas = $sentencia->get_result()->fetch_all(MYSQLI_ASSOC);
            $clasificacion = [];
            foreach ($filas as $indice => $fila) {
                $clasificacion[] = [
                    'posicion' => $indice + 1,
                    'dorsal' => $fila['dorsal'],
                    'ciclista' => $fila['ciclista'],
                    'nacionalidad' => $fila['nacionalidad'],
                    'equipo' => $fila['equipo'],
                    'tiempo' => $this->formatearTiempo((int) $fila['total_segundos'])
                ];
            }
            return $clasificacion;
        } finally {
            $sentencia->close();
        }
    }

    private function obtenerClasificacionEquipos(mysqli $conexion, int $hastaEtapa): array
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL('consultarClasificacionEquipos.sql'));
        try {
            $sentencia->bind_param('i', $hastaEtapa);
            $sentencia->execute();
            $filas = $sentencia->get_result()->fetch_all(MYSQLI_ASSOC);

            $acumulados = [];
            $etapaActual = null;
            $equipoActual = null;
            $cuenta = 0;
            foreach ($filas as $fila) {
                $etapaFila = (int) $fila['etapa'];
                $equipoFila = (int) $fila['id_equipo'];
                if ($etapaFila !== $etapaActual || $equipoFila !== $equipoActual) {
                    $etapaActual = $etapaFila;
                    $equipoActual = $equipoFila;
                    $cuenta = 0;
                }

                if ($cuenta < 3) {
                    if (!isset($acumulados[$equipoFila])) {
                        $acumulados[$equipoFila] = [
                            'codigo_uci' => $fila['codigo_uci'],
                            'equipo' => $fila['equipo'],
                            'segundos' => 0
                        ];
                    }
                    $acumulados[$equipoFila]['segundos'] += (int) $fila['tiempo_segundos'];
                    $cuenta++;
                }
            }

            $clasificacion = array_values($acumulados);
            usort($clasificacion, static fn(array $a, array $b): int => $a['segundos'] <=> $b['segundos']);
            foreach ($clasificacion as $indice => &$equipo) {
                $equipo['posicion'] = $indice + 1;
                $equipo['tiempo'] = $this->formatearTiempo($equipo['segundos']);
                unset($equipo['segundos']);
            }
            unset($equipo);
            return $clasificacion;
        } finally {
            $sentencia->close();
        }
    }

    private function formatearTiempo(int $segundos): string
    {
        $horas = intdiv($segundos, 3600);
        $minutos = intdiv($segundos % 3600, 60);
        $resto = $segundos % 60;
        return sprintf('%02d:%02d:%02d', $horas, $minutos, $resto);
    }

    private function tiempoEnSegundos(string $tiempo): int
    {
        $limpio = trim(str_replace(['B :', 'P :', '+', 'h', "''", "'"], ' ', $tiempo));
        if ($limpio === '' || $limpio === '-') {
            return 0;
        }

        $partes = preg_split('/\s+/', trim($limpio));
        if ($partes === false || count($partes) === 0) {
            return 0;
        }
        $valores = array_map('intval', $partes);
        if (count($valores) === 3) {
            return ($valores[0] * 3600) + ($valores[1] * 60) + $valores[2];
        }
        if (count($valores) === 2) {
            return ($valores[0] * 60) + $valores[1];
        }
        return $valores[0];
    }
}
