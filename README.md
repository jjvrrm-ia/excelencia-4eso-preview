# EXCELENCIA 4.º ESO — entorno de vista previa

Este repositorio aloja una copia aislada para pruebas de la aplicación. No es producción. Utiliza únicamente datos ficticios durante las pruebas.

Origen del código: rama `experiment/profile-sync-version-baseline` del repositorio principal, commit `888057c4534f86813e887b0c530febbf860b8850` (PR #28, pendiente de revisión y sin fusionar).

El repositorio y las ramas de vista previa son independientes del repositorio principal, pero GitHub Pages comparte hostname y origen entre rutas de la misma cuenta. El namespace reduce colisiones accidentales, no ofrece aislamiento de seguridad. Los cambios aquí no modifican el repositorio principal ni la configuración de Supabase.

## Salvaguardas de la vista previa

- Las funciones de IA llaman a `ai-study-preview`, no a la función original `ai-study`.
- No hay URL ni clave de Supabase predeterminadas. Solo se puede configurar manualmente un backend de pruebas independiente; no uses el proyecto real. Hasta disponer de ese backend, la sesión y las funciones IA permanecen sin configurar.
- La clave Gemini no se introduce ni se guarda en el navegador; se ha retirado el formulario heredado. Si existiera una clave antigua dentro del namespace propio de preview, se elimina; las claves sin prefijo de la versión estable no se leen ni se modifican.
- La sincronización remota está desactivada en esta copia para evitar cualquier escritura accidental sobre los tres perfiles reales de Supabase.
- Los datos de esta candidata se guardan bajo el prefijo `excelencia-preview-v1:` y la sesión Supabase usa un almacenamiento propio. No se leen, migran ni borran las claves sin prefijo de la versión estable; la candidata empieza con su espacio local vacío.
- Si un perfil de preview no tiene horario en su espacio local, aparece el `DEFAULT_SCHEDULE` heredado del código. Es solo un horario demostrativo, no el horario actual confirmado de Gema, Sofía o Javier. Configura horarios de prueba independientes antes de usar la vista previa para ensayos académicos.
- GitHub Pages de la misma cuenta comparte origen entre rutas. El prefijo evita colisiones accidentales, pero **no es una frontera de seguridad**: otros scripts del mismo origen podrían acceder al almacenamiento. No introduzcas datos reales ni supongas aislamiento seguro entre rutas.
- No introduzcas datos personales reales ni uses la vista previa para sincronizar. La prueba end-to-end de nube requiere un proyecto/backend y cuentas de prueba independientes.

## Función IA de pruebas

El código de la función está incluido en `supabase/functions/ai-study-preview/index.ts` y su configuración exige JWT en `supabase/config.toml`. Esto es solo código fuente: **no está desplegado**. Para utilizar IA se necesita un proyecto Supabase de pruebas independiente y autorizado, con `GEMINI_API_KEY` guardada como secreto del servidor de ese proyecto. No se debe desplegar en el proyecto real ni compartir sus claves.

La guía didáctica por asignatura y las fechas de las fuentes están en [`docs/SUBJECT-GUIDANCE.md`](docs/SUBJECT-GUIDANCE.md). La IA debe priorizar los apuntes y no presentar criterios antiguos como vigentes.

## Versión anterior

El botón de versión anterior está desactivado en este entorno: no se incluye una copia histórica aquí, y no se reutiliza el HTML antiguo para evitar reactivar comportamientos de sincronización que no están permitidos en la vista previa.
