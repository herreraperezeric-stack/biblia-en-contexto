# Biblia en contexto, app de Android

Funciona sin cuenta, sin IA y sin servidor. La app completa está en `web/`.

**Descargar:** [Biblia-en-contexto.apk](https://github.com/herreraperezeric-stack/biblia-en-contexto/releases/latest/download/Biblia-en-contexto.apk). El enlace siempre lleva a la última versión.

**iPhone y computadora:** <https://herreraperezeric-stack.github.io/biblia-en-contexto/>. Es la misma app como página web instalable; se arma con `pagina/arma.py` y se abre desde Actions, «Página web».

- **Dentro del APK:** la Reina-Valera 1909 con números Strong, el diccionario, las preguntas y respuestas, los comentarios, los versículos conectados, la presentación de los 66 libros, los planes de lectura y el buscador. Todo eso se usa sin internet.
- **Se descarga solo si la persona lo pide:** las otras versiones de la Biblia (`web/ver/`). Se bajan de este mismo repositorio, así que debe seguir siendo público y conservar su nombre.
- **Se abren en YouVersion:** las versiones con derechos reservados, como Dios Habla Hoy.
- **Permisos:** internet, avisos (solo si se activa el recordatorio diario) y volver a programar ese recordatorio al encender el celular.

## Cómo se crea el APK

Cada cambio en `main` crea el APK, lo prueba en un emulador y lo deja en la rama `sin-firmar`. Para actualizar la descarga:

1. Firmarlo con `python3 herramientas/firmar.py <clave.txt> <entrada.apk> <salida.apk>`.
2. Subir el resultado a la rama `firmada`, con el nombre `Biblia-en-contexto.apk`.
3. Ejecutar «Publicar descarga» en Actions. Comprueba que la firma sea la de la app, prueba el APK y actualiza el enlace.

La clave la guarda el dueño de la app: no se comparte ni se sube al repositorio. Si se pierde, los celulares que ya tienen la app no podrán actualizarla encima.

Si algún día se quiere que GitHub lo haga todo solo, basta con guardar esa clave en el secreto `FIRMA` (Settings, Secrets and variables, Actions).

## Fuentes y licencias

- Reina-Valera 1909 y Reina-Valera 1865: dominio público.
- Versión Biblia Libre, © Jonathan Gallagher y Shelly Barrios de Avila, CC BY-SA 4.0.
- La Biblia en Español Sencillo, © 2018, 2019 AudioBiblia.org / Irma Flores, CC BY 4.0.
- Palabra de Dios para ti, © 2020 Asociación Bíblica Latinoamericana, CC BY 4.0.
- Santa Biblia libre para el mundo: dominio público.
- Diccionario de James Strong en la edición de Open Scriptures, CC BY-SA. Enlaces entre palabras: BibleAquifer, CC0.
- Resúmenes de los Padres de la Iglesia: referencias de [Commentaries-Database](https://github.com/HistoricalChristianFaith/Commentaries-Database).
- Versículos conectados: [OpenBible.info](https://www.openbible.info/labs/cross-references/), CC BY, adaptados a la numeración de la Reina-Valera 1909.
- Letras Onest, Literata y Frank Ruhl Libre: SIL Open Font License.
- Comentarios, preguntas y respuestas: escritos con ayuda de IA y cotejados con la Reina-Valera 1909.
