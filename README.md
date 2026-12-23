# Marco al MIT

Página del viaje de Marco Santino Amado para Reality Hack at MIT 2027. El sitio público es https://marcooa22.github.io/marco-al-mit/. Se publica en GitHub Pages desde la raíz de la rama `main`. Usa HTML, CSS y JavaScript sin compilación ni dependencias.

## Actualizar el avance

1. Sumá los aportes confirmados de la campaña del MIT en tu registro privado.
2. Calculá allí el porcentaje entero del total confirmado respecto de la meta. Redondeá hacia abajo y limitá el resultado a 100.
3. Editá `data.json` con ese valor en `progressPercent` y la fecha y hora real del corte en `updatedAt` (ISO 8601, con zona horaria). Conservá `campaign` como `marco-al-mit-2027`.
4. Publicá el cambio a través de `main`. La página vuelve a consultar `data.json` cada minuto y al regresar a la pestaña.

El corte inicial se representa con `progressPercent: 0` y `updatedAt: null`. El monto objetivo, los importes y los datos de los aportantes se administran en el registro privado. La página no se conecta a cuentas bancarias.

El historial de Git conserva el cierre de hackaTUM en el commit `568804f`.

## Previsualización local

Serví la raíz por HTTP, por ejemplo con `python -m http.server 8000 --bind 127.0.0.1`. Abrí `http://127.0.0.1:8000` para que el navegador pueda consultar el archivo de datos.
