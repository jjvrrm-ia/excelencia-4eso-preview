# EXCELENCIA 4.º ESO — plan de aislamiento de almacenamiento

## Estado y alcance
- Investigación realizada sobre `development/next-generation` el 31-12-2026.
- Rama de referencia que debe permanecer intacta: `stable/baseline-2026-12-31`.
- Este documento no modifica la aplicación publicada, el repositorio original, Supabase, Edge Functions, secretos ni datos de perfiles.
- No autoriza una fusión, publicación, migración ni sincronización remota.

## Hallazgo confirmado
Las rutas de GitHub Pages bajo el mismo hostname comparten el mismo origen del navegador. Cambiar de repositorio o de ruta no crea un espacio independiente de `localStorage`.

La revisión de `Excelencia_4ESO.html` en la rama de desarrollo encontró 59 líneas con referencias a APIs/identificadores de almacenamiento (incluye comentarios). El acceso no está concentrado en un único módulo: hay lecturas y escrituras repartidas por inicialización, perfiles, copias de seguridad, previsiones, configuración de nube y sincronización.

## Inventario de almacenamiento observado

### Claves propias de la aplicación
- `eso_active_user`: perfil activo.
- `eso_schedule_<perfil>`: horario individual de cada perfil.
- `eso_exams_<perfil>`: exámenes individuales.
- `eso_archive_<perfil>`: resúmenes y resultados archivados por perfil.
- `eso_learning_previews_<perfil>`: previsiones de estudio por perfil.
- `eso_sync_updated_at_<perfil>`, `eso_sync_remote_version_<perfil>`, `eso_sync_dirty_<perfil>`, `eso_sync_change_seq_<perfil>`, `eso_sync_owner_id_<perfil>`: metadatos de sincronización.
- `excelencia_supabase_config`: configuración de conexión guardada en el navegador.
- `gemini_api_key`: se elimina durante la inicialización de nube; no debe recuperarse ni copiarse a otro entorno.
- `excelencia_schedule_repair_backup_v1` y `excelencia_schedule_repair_review_v1`: respaldo y estado de revisión de reparación de horarios.

### Almacenamiento del SDK
La aplicación inicializa el cliente Supabase para autenticación incluso cuando la sincronización de perfiles está bloqueada en la vista previa. El código usa `createClient(cfg.url,cfg.key)` sin configurar un `storageKey` de autenticación propio. Las dos apps conocidas apuntan al mismo proyecto Supabase y se sirven desde el mismo origen; por ello, el almacenamiento de sesión predeterminado del SDK puede coincidir y compartir la sesión entre rutas. La clave efectiva y el comportamiento exacto deben verificarse con una prueba controlada, sin inspeccionar ni exponer tokens o valores de sesión. Esto refuerza que la separación real de origen es preferible a un namespace parcial de claves de la app.

### Copias de seguridad
La exportación/restauración actual usa una lista explícita de claves de la aplicación. Cualquier futuro aislamiento por prefijo u origen deberá revisar también ambos sentidos de la copia de seguridad; no basta con cambiar las lecturas y escrituras ordinarias.

### Caché de la PWA
La revisión de `sw.js` detectó que la activación eliminaba cualquier caché del origen cuyo nombre empezase por `excelencia-pwa-`. Como CacheStorage es compartido por origen, eso podía borrar cachés de otra versión de EXCELENCIA instalada desde otra ruta del mismo hostname. En desarrollo se ha cambiado a un prefijo exclusivo `excelencia-preview-pwa-`; la limpieza ahora solo afecta a cachés con ese prefijo. No se intenta borrar la caché antigua genérica porque no se puede atribuir con seguridad a una sola app. Se inspeccionó también el `sw.js` de `main` del repositorio original: conserva el prefijo genérico `excelencia-pwa-` y no se modificó. El nuevo prefijo de preview no coincide con ese patrón, por lo que la limpieza del Service Worker original no debería seleccionar las cachés nuevas de preview; esta conclusión estática aún requiere prueba de navegador con ambas instalaciones.

## Riesgos
1. Dos versiones servidas desde rutas del mismo origen pueden leer, modificar o borrar claves de la otra versión.
2. Cambiar solo el prefijo de algunas claves dejaría fuera configuraciones, claves históricas, copias de seguridad o estado de autenticación del SDK.
3. Una migración automática desde claves antiguas podría copiar datos reales a la versión equivocada o sobrescribir horarios independientes.
4. El perfil activo y los datos de Gema, Sofía y Javier deben seguir siendo independientes; los horarios actuales de cada perfil son dinámicos y no se pueden reconstruir desde una copia histórica.
5. La vista previa actual bloquea la sincronización remota de perfiles. No debe describirse como sincronización multidispositivo.
6. Las cachés de Service Worker/CacheStorage comparten el origen; una limpieza demasiado amplia puede afectar a otras instalaciones aunque sus rutas sean distintas.

## Estrategia recomendada
**Preferencia: aislamiento por origen real**, no solo por ruta:
- Mantener la aplicación estable en su origen actual.
- Alojar NUEVA GENERACIÓN en un origen distinto (por ejemplo, un subdominio propio o un host independiente), con configuración de prueba separada.
- No copiar claves, sesiones, horarios ni datos de perfiles entre orígenes automáticamente.
- No conectar la nueva generación al proyecto Supabase real. La validación de nube, si se autoriza más adelante, requiere un proyecto y cuentas de prueba independientes.
- Antes de elegir proveedor/host, confirmar dominio, control DNS, permisos y costes. No crear servicios ni desplegar nada sin autorización.

**Alternativa solo si no existe un origen separado:** implementar un adaptador de almacenamiento con namespace completo para NUEVA GENERACIÓN. Debe cubrir todos los accesos, copias/restauraciones, claves de SDK y cualquier almacenamiento indirecto. Esta alternativa necesita pruebas de colisión, migración, restauración y rollback antes de publicar; no se considera segura por el mero hecho de añadir un prefijo.

## Puertas de validación antes de cualquier publicación
- [ ] Inventario automatizado de todas las APIs de almacenamiento, incluidas las llamadas indirectas y el almacenamiento del SDK.
- [ ] Prueba de que estable y nueva generación no leen ni modifican las claves de la otra.
- [ ] Pruebas de copia y restauración en ambos entornos, con datos ficticios.
- [ ] Prueba de aislamiento de los tres perfiles y de horarios editados independientemente.
- [ ] Prueba de reinicio/cierre de sesión sin exponer ni reutilizar credenciales.
- [ ] Confirmación de que la vista previa sigue sin sincronización remota.
- [ ] Prueba de que la activación de la PWA solo elimina cachés con el prefijo exclusivo de la vista previa.
- [ ] Revisión de rollback y de ausencia de migraciones automáticas.
- [ ] Aprobación explícita antes de crear hosting, cambiar DNS, conectar servicios o desplegar.

## Siguiente paso seguro
Continuar el trabajo de desarrollo en la rama de desarrollo, sin publicar una segunda ruta de Pages. Primero seleccionar una arquitectura de origen separado y documentar sus requisitos; después preparar pruebas de aislamiento que no usen datos reales. La rama de referencia estable no se modifica.
