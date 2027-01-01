# EXCELENCIA 4.º ESO — entorno de vista previa

Este repositorio aloja una copia aislada para pruebas de la aplicación. No es producción. Utiliza únicamente datos ficticios durante las pruebas.

Origen del código: rama `experiment/profile-sync-version-baseline` del repositorio principal, commit `888057c4534f86813e887b0c530febbf860b8850` (PR #28, pendiente de revisión y sin fusionar).

La vista previa se mantiene separada de GitHub Pages de producción. Los cambios aquí no modifican el repositorio principal ni la configuración de Supabase.

## Salvaguardas de la vista previa

- Las funciones de IA llaman a `ai-study-preview`, no a la función original `ai-study`.
- La clave Gemini no se introduce ni se guarda en el navegador; se ha retirado el formulario heredado y se elimina cualquier clave local antigua al inicializar.
- La sincronización remota está desactivada en esta copia para evitar cualquier escritura accidental sobre los tres perfiles reales de Supabase.
- Los perfiles, horarios, exámenes y archivos se almacenan en el navegador de esta vista previa. **Aviso:** GitHub Pages de la misma cuenta comparte origen entre rutas, por lo que `localStorage` puede coincidir con otras apps de `jjvrrm-ia.github.io`. No introduzcas datos reales ni supongas aislamiento entre rutas.
- No introduzcas datos personales reales ni uses la vista previa para sincronizar. La prueba end-to-end de nube requiere un proyecto/backend y cuentas de prueba independientes.

## Versión anterior

El botón de versión anterior está desactivado en este entorno: no se incluye una copia histórica aquí, y no se reutiliza el HTML antiguo para evitar reactivar comportamientos de sincronización que no están permitidos en la vista previa.
