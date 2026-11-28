# GridForge ▦

Plugin de maquetación para generar rejillas profesionales directamente en la mesa de trabajo, con vista previa en vivo y bloqueo por mesa.

**Compatible (versión 1.0.0):**

| Aplicación | Versión | ID de host |
|---|---|---|
| Adobe Illustrator | CC2018 (22.0) o superior | `ILST` |
| Adobe After Effects | CC2018 (15.0) o superior | `AEFT` |
| Adobe Photoshop | CC2018 (19.0) o superior | `PHXS` / `PHSP` |

## Características

- **Rejillas de columnas** con columnas, medianiles y márgenes ajustables en caliente.
- **Rejillas modulares** (columnas × filas) y **de línea base** (incremento y desfase) para maquetaciones estructuradas.
- **Superposiciones de composición**: regla de los tercios, proporción áurea (φ), diagonales barrocas, triángulos áureos y quintos.
- **Generación rápida**: presets listos (editorial 12 col, web, imprenta 12 pt, modular 3×3, tercios, áurea, diagonales).
- **Bloqueo avanzado por mesa de trabajo**: las mesas/composiciones bloqueadas conservan su rejilla y se omiten al aplicar. El estado se recuerda entre sesiones.
- **Vista previa en vivo** en el panel: cualquier cambio de parámetro se refleja al instante, sin tocar el documento.
- **Interfaz limpia** con pestañas, control de color, opacidad y grosor.

## Instalación (sin firmar / modo depuración)

1. Copia la carpeta `GridForge` completa en el directorio de extensiones CEP:
   - **Windows:** `C:\Users\<usuario>\AppData\Roaming\Adobe\CEP\extensions\GridForge`
     (o global: `C:\Program Files (x86)\Common Files\Adobe\CEP\extensions\GridForge`)
   - **macOS:** `~/Library/Application Support/Adobe/CEP/extensions/GridForge`
2. Habilita extensiones sin firmar (una vez por equipo):
   - **Windows:** `regedit` → `HKEY_CURRENT_USER\Software\Adobe\CSXS.9` → nuevo valor String `PlayerDebugMode` = `1`
     (usa `CSXS.6`, `CSXS.7`, `CSXS.8`… según la versión de la aplicación).
   - **macOS:** `defaults write com.adobe.CSXS.9 PlayerDebugMode 1` en Terminal.
3. Reinicia la aplicación.
4. Abre el panel: **Ventana → Extensiones → GridForge**.

> Para distribución firmada, empaqueta como ZXP con **ZXPSignCmd** (Adobe) e instala con un ZXP Installer; entonces no se necesita PlayerDebugMode.

## Uso

1. Abre un documento (Illustrator: con artboards; AE: con una composición activa).
2. Elige una pestaña: **Columnas**, **Modular**, **Base** o **Composición**.
3. Ajusta parámetros y observa la **vista previa en vivo**.
4. Pulsa **Aplicar rejilla**:
   - *Photoshop*: guías en el documento activo (+ trazado `GridForge Overlay` para diagonales).
   - *Illustrator*: guías en capa bloqueada `GridForge Guías`, una rejilla por artboard.
   - *After Effects*: capa de guías `GridForge Grid` (no se renderiza) con las líneas vectorizadas.
5. **Limpiar** elimina la rejilla generada por GridForge.
6. **Bloqueo**: pulsa ⟳, marca las mesas de trabajo a bloquear; al aplicar se omiten.

## Estructura

```
GridForge/
├── CSXS/manifest.xml     # Manifiesto CEP 6 (hosts CC2018+)
├── .debug                # Puertos de depuración remota
├── index.html            # Panel
├── css/style.css
├── js/CSInterface.js     # Puente CEP (subconjunto)
├── js/main.js            # Lógica del panel, presets, bloqueos, preview SVG
└── jsx/
    ├── host.jsx          # Orquestador por aplicación (PS / AI / AE)
    └── compute.jsx       # Cálculo compartido de líneas de rejilla
```

## Notas de compatibilidad

- Requiere CEP 6+ (incluido de serie desde CC2015; CC2018 soportado plenamente).
- Límite de seguridad: 600 líneas por aplicación (p. ej. línea base con incrementos muy pequeños se recorta).
- En After Effects la rejilla es una **capa de guía**: activa/desactiva su ojo para mostrarla u ocultarla sin renderizarla.
- En Photoshop las diagonales se crean como trazado (los vectores guía nativos solo son horizontales/verticales).
