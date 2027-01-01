# EXCELENCIA 4.º ESO — aislamiento de almacenamiento

## Estado y alcance
- Referencia estable: `stable/baseline-2026-12-31`; no se modifica desde esta candidata.
- La vista previa se sirve bajo una ruta de GitHub Pages del mismo hostname que otras aplicaciones de la cuenta. Las rutas comparten origen y, por tanto, el almacenamiento nativo del navegador.
- La candidata incorpora ahora un adaptador de almacenamiento con namespace para evitar colisiones accidentales con la versión estable.
- Esta implementación no es una frontera de seguridad. Un script ejecutado en el mismo origen puede acceder al almacenamiento nativo del navegador.
- No se autoriza con este documento fusionar, publicar, migrar datos, conectar el proyecto Supabase real ni desplegar funciones.

## Implementación actual en la candidata

### Almacenamiento local
- Todas las lecturas y escrituras de la aplicación pasan por `previewStorage`.
- Prefijo físico: `excelencia-preview-v1:`.
- Las claves lógicas de perfil (`eso_schedule_<perfil>`, `eso_exams_<perfil>`, `eso_archive_<perfil>`, `eso_learning_previews_<perfil>` y metadatos de sincronización) se almacenan bajo ese prefijo.
- La configuración de nube usa `excelencia_supabase_config_preview_v1`, también dentro del namespace.
- La exportación y restauración recorren exclusivamente las claves que expone `previewStorage`; no deben leer ni modificar claves sin prefijo.
- No se migran datos antiguos desde claves sin prefijo. La candidata empieza con su espacio local vacío.
- Una clave Gemini antigua solo se elimina si está dentro del namespace de preview. Las claves sin prefijo de la versión estable no se leen ni se modifican.

### Sesión Supabase
- No hay URL ni clave predeterminadas.
- La candidata rechaza expresamente el hostname del proyecto Supabase real conocido.
- Si en el futuro se configura un backend, debe ser un proyecto de pruebas independiente y autorizado.
- El SDK recibe `previewStorage` y `storageKey: 'excelencia-preview-auth-v1'`; la sesión no debe compartir la clave de almacenamiento predeterminada con la versión estable.
- La sincronización de perfiles continúa desactivada. No se debe conectar a las filas reales de Gema, Sofía o Javier.

### IA
- La candidata apunta a la función separada `ai-study-preview`.
- Sin backend de pruebas configurado, la IA no estará disponible. No se debe usar el proyecto real como sustituto.
- No se guarda ninguna clave Gemini en el navegador; la clave debe residir exclusivamente como secreto de servidor en un backend de pruebas autorizado.

### Caché de PWA
- La candidata usa el prefijo exclusivo `excelencia-preview-pwa-`.
- La limpieza del Service Worker solo puede afectar a cachés con ese prefijo.
- La versión estable mantiene su prefijo original; no se modifica desde esta candidata.

## Limitación importante
El namespace protege frente a lecturas/escrituras accidentales realizadas por el código de la candidata, pero no aísla frente a otros scripts del mismo origen. Por ello:
- No usar datos personales ni horarios reales en GitHub Pages preview.
- No considerar la candidata un entorno seguro de datos reales.
- Para una separación real, alojar NUEVA GENERACIÓN en un origen distinto y con un backend de pruebas independiente.

## Pruebas necesarias antes de publicación
- [ ] Playwright verifica que claves estables simuladas permanecen intactas.
- [ ] Playwright verifica que la candidata escribe solo bajo el prefijo propio.
- [ ] Playwright verifica que la sesión Supabase usa un storageKey propio.
- [ ] Playwright verifica que la URL del proyecto real es rechazada incluso si se introduce manualmente.
- [ ] Copias de seguridad y restauración operan solo dentro del namespace.
- [ ] Los tres perfiles mantienen datos y horarios independientes.
- [ ] La vista previa no sincroniza perfiles con Supabase.
- [ ] La PWA solo limpia cachés de su propio prefijo.
- [ ] Se verifica el funcionamiento en un origen distinto antes de permitir datos reales.

## Próximo paso seguro
Completar las pruebas automatizadas de namespace y backend bloqueado. Después, revisar el despliegue en un origen distinto sin cambiar producción ni Supabase. Cualquier conexión a un backend de pruebas, publicación o migración requiere revisión y autorización específica.
