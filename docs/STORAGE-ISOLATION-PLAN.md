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

### Horarios de los perfiles
- La candidata no migra los horarios almacenados sin prefijo en la versión estable.
- Si un perfil de preview no tiene un horario bajo su namespace, la aplicación utiliza el `DEFAULT_SCHEDULE` incluido en el código. Ese horario es un valor de demostración heredado, **no una confirmación de que sea el horario actual** de Gema, Sofía o Javier.
- Antes de cualquier prueba académica, configurar y revisar de forma independiente los horarios ficticios/de prueba. No copiar ni reconstruir horarios reales a partir de esta constante.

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
- [x] Playwright verifica que claves estables simuladas permanecen intactas (CI candidata #149/#150).
- [x] Playwright verifica que la candidata escribe solo bajo el prefijo propio (CI candidata #149/#150).
- [x] Playwright verifica que la sesión Supabase usa un storageKey propio (CI candidata #149/#150).
- [x] Playwright verifica que la URL del proyecto real es rechazada incluso si se introduce manualmente, incluido hostname con punto final (CI candidata #149/#150).
- [x] Copias de seguridad y restauración operan solo dentro del namespace; se prueba que no exportan claves ajenas ni modifican claves de estable (CI candidata #149/#150).
- [x] El test automatizado verifica separación de borradores por perfil y asignatura con perfiles ficticios. La comprobación manual de horarios y los tres perfiles reales sigue pendiente.
- [x] La vista previa mantiene bloqueada la sincronización remota y solo llama a `ai-study-preview`; CI #149/#150.
- [x] La PWA solo limpia cachés de su propio prefijo (CI histórico #51/#55; simulación de Service Worker).
- [ ] Se verifica el funcionamiento en un origen distinto antes de permitir datos reales. Pendiente: no hay un segundo origen ni backend de pruebas configurado.

## Próximo paso seguro
Completar las pruebas automatizadas de namespace y backend bloqueado. Después, revisar el despliegue en un origen distinto sin cambiar producción ni Supabase. Cualquier conexión a un backend de pruebas, publicación o migración requiere revisión y autorización específica.


## Evidencia CI actualizada — 2027-01-01
- Candidata PR #11, head `ab6039ec906b6ee56e4bf0d3ec35cef32f620809`.
- Push run #149 (`53139348089`) y pull request run #150 (`53139352918`): ambos completados con éxito.
- Job Playwright: 6/6 pruebas pasadas en Chromium, con backend simulado y red externa bloqueada. Incluye namespace/storageKey propios, preservación de claves estables simuladas, separación de borradores por perfil/asignatura, controles de fotos/análisis y previsiones por contexto.
- La función fuente `ai-study-preview` y la configuración JWT se incluyen en la rama, pero no se han desplegado ni probado contra Supabase/Gemini.
- No se ha hecho prueba manual en instalación PWA, no hay segundo origen desplegado y no se han usado perfiles/datos reales.

## Validación adicional de IA — 2027-01-01
- En el commit `895cf3fef8a019f99c4258f4bebeaffaad2ce01b`, CI ejecuta siete casos del normalizador de salida Gemini: acepta una respuesta completa, rechaza tres preguntas, orden de dificultad incorrecto, rúbrica vacía y resumen vacío; valida también la respuesta de búsqueda y rechaza respuesta vacía.
- La misma ejecución prueba MIME permitido, normalización a minúsculas y rechazo de SVG/base64 inválido.
- Push run #159 (`53143595427`) completado con éxito; el job de validación estático y los seis tests Playwright pasan. El run PR #160 (`53143602165`) se estaba completando en la última comprobación.
- Estos tests ejecutan funciones puras con datos simulados. No invocan Gemini ni Supabase reales y no demuestran calidad académica de respuestas generadas.

## Controles pendientes antes de desplegar la función IA
- La función exige JWT y verifica la sesión con Supabase Auth, pero **todavía no implementa cuotas ni limitación de frecuencia por usuario**. No desplegarla en un proyecto accesible a usuarios hasta añadir y probar controles de consumo/abuso y límites operativos.
- CORS con origen comodín no sustituye autenticación ni autorización. El JWT es obligatorio; aun así, el endpoint no implementa todavía una política de autorización por perfil académico. En pruebas, los perfiles son etiquetas de contexto y no identidades verificadas.
- Los nombres de modelos Gemini configurables no se han validado contra un backend real. No afirmar disponibilidad ni calidad hasta probar en el proyecto de pruebas.
- La función IA sigue sin despliegue. No introducir secretos ni datos reales.

## Sincronización de perfiles
- La función `syncNow()` de preview se ha reducido a un mensaje y ya no conserva la implementación remota inalcanzable. La vista previa no contiene una ruta activa de lectura/escritura de perfiles en Supabase.
- El workflow CI se ha actualizado para exigir que `syncNow()` no incluya cliente Supabase ni lógica de escritura de perfiles.

## Estado de candidata tras la auditoría — 2027-01-01
- Commit de código `f29ac6348b0715def85c56ed8756f0b1ea0b8db0`: se eliminó la implementación de sincronización remota que quedaba detrás de un `return` incondicional. La función visible solo informa de que la sincronización está desactivada.
- Workflow actualizado en `658fcb65a5cf175b339f5c7d51c0cd333d6f3732` para rechazar que reaparezca lógica de cliente Supabase/escritura de perfiles en `syncNow()`.
- CI push #167 (`53143791218`) y pull request #168 (`53143795978`) para head `6e50030f2f3a0f314ddf6345e418f433389eb11c`: ambos completados con éxito; seis pruebas Playwright pasadas.
- La misma ejecución incluye siete casos de normalización de respuestas Gemini y comprobaciones de MIME/base64 de imágenes, todos superados.
- Se mantiene la limitación: autenticación JWT no equivale a autorización por perfil ni a control de cuotas. No desplegar IA hasta resolver esos controles en un backend de pruebas.
