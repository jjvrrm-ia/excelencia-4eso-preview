const { test, expect } = require('@playwright/test');

async function openApp(page) {
  await page.addInitScript(() => {
    window.lucide = { createIcons: () => {} };
    window.__mockCalls = [];
    window.__clientConfigs = [];
    // Simula datos de la versión estable en el mismo origen: la candidata no debe leerlos ni modificarlos.
    window.localStorage.setItem('eso_schedule_javier_recio', 'STABLE_PROFILE_MARKER');
    window.localStorage.setItem('excelencia_supabase_config', JSON.stringify({ url: 'https://real-project.supabase.co', key: 'real-public-key' }));
    window.localStorage.setItem('gemini_api_key', 'legacy-real-key');
    // Solo se configura un backend ficticio dentro del namespace exclusivo de preview.
    window.localStorage.setItem('excelencia-preview-v1:excelencia_supabase_config_preview_v1', JSON.stringify({ url: 'https://test-project.supabase.co', key: 'test-publishable-key' }));
    window.__analysisMode = 'success';
    window.supabase = {
      createClient: (url, key, options) => {
        window.__clientConfigs.push({ url, key, storageKey: options?.auth?.storageKey });
        return ({
        auth: {
          onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
          getSession: async () => ({
            data: { session: { user: { id: 'isolated-browser-test', email: 'test@example.invalid' } } }
          }),
          signOut: async () => ({ error: null })
        },
        functions: {
          invoke: async (name, options) => {
            const body = options?.body || {};
            window.__mockCalls.push({ name, body });
            if (body.action === 'analyze') {
              return await new Promise(resolve => {
                window.__resolveAnalysis = () => {
                  if (window.__analysisMode === 'error') {
                    resolve({ data: null, error: { message: 'Fallo simulado de navegador' } });
                    return;
                  }
                  resolve({
                    data: {
                      resumen: 'Resumen simulado de prueba aislada.',
                      preguntas: Array.from({ length: 4 }, (_, index) => ({
                        pregunta: 'Pregunta simulada ' + (index + 1),
                        rubrica: 'Criterio simulado ' + (index + 1)
                      }))
                    },
                    error: null
                  });
                };
              });
            }
            if (body.action === 'search') {
              return {
                data: {
                  answer: JSON.stringify({
                    forecast: 'Previsión simulada para pruebas.',
                    sourceLevel: 'Prueba automatizada',
                    prerequisites: ['Repaso simulado'],
                    essential: ['Concepto esencial simulado'],
                    plus: ['Ampliación simulada'],
                    plan: ['Paso de prueba']
                  })
                },
                error: null
              };
            }
            return { data: { answer: 'Respuesta simulada' }, error: null };
          }
        }
        });
      }
    };
  });

  await page.route('https://**/*', async route => {
    if (route.request().url().startsWith('http://127.0.0.1:4173/')) return route.continue();
    return route.fulfill({ status: 200, contentType: 'text/plain', body: '' });
  });

  await page.goto('/Excelencia_4ESO.html');
  await expect(page.locator('#cloudStatus')).toContainText('Conectada');
  await expect(page.locator('#subjectSelect option').first()).toHaveCount(1);
}

test('usa almacenamiento y sesión de preview sin tocar claves de estable', async ({ page }) => {
  await openApp(page);
  const state = await page.evaluate(() => ({
    stableSchedule: window.localStorage.getItem('eso_schedule_javier_recio'),
    stableConfig: window.localStorage.getItem('excelencia_supabase_config'),
    stableLegacyGeminiKey: window.localStorage.getItem('gemini_api_key'),
    previewSchedule: window.localStorage.getItem('excelencia-preview-v1:eso_schedule_javier_recio'),
    client: window.__clientConfigs[0]
  }));
  expect(state.stableSchedule).toBe('STABLE_PROFILE_MARKER');
  expect(state.stableConfig).toContain('real-project.supabase.co');
  expect(state.stableLegacyGeminiKey).toBe('legacy-real-key');
  expect(state.previewSchedule).toBeNull();
  expect(state.client.url).toBe('https://test-project.supabase.co');
  expect(state.client.key).toBe('test-publishable-key');
  expect(state.client.storageKey).toBe('excelencia-preview-auth-v1');
  await page.locator('#supabaseUrl').fill('https://htgdnqebufodfmuaxrrz.supabase.co');
  await page.locator('#supabaseAnonKey').fill('real-public-key');
  await page.getByRole('button', { name: 'Guardar configuración' }).click();
  await expect(page.locator('#cloudMessage')).toContainText('proyecto Supabase real está bloqueado');
  const savedPreviewConfig = await page.evaluate(() => JSON.parse(window.localStorage.getItem('excelencia-preview-v1:excelencia_supabase_config_preview_v1') || '{}'));
  expect(savedPreviewConfig.url).toBe('https://test-project.supabase.co');
  await page.locator('#supabaseUrl').fill('https://htgdnqebufodfmuaxrrz.supabase.co.');
  await page.locator('#supabaseAnonKey').fill('real-public-key');
  await page.getByRole('button', { name: 'Guardar configuración' }).click();
  await expect(page.locator('#cloudMessage')).toContainText('proyecto Supabase real está bloqueado');
  const savedAfterTrailingDot = await page.evaluate(() => JSON.parse(window.localStorage.getItem('excelencia-preview-v1:excelencia_supabase_config_preview_v1') || '{}'));
  expect(savedAfterTrailingDot.url).toBe('https://test-project.supabase.co');
  const backup = await page.evaluate(() => {
    window.localStorage.setItem('excelencia-preview-v1:eso_schedule_javier_recio', 'preview-only-marker');
    return collectDataBackup();
  });
  expect(backup.data.eso_schedule_javier_recio).toBe('preview-only-marker');
  expect(backup.data.eso_schedule_javier_recio).not.toBe('STABLE_PROFILE_MARKER');
});

test('mantiene horarios independientes para los tres perfiles', async ({ page }) => {
  await openApp(page);
  await page.evaluate(() => updateScheduleCell('Lunes', 0, 'Física y Química'));
  await page.locator('#userSelect').selectOption('SOFÍA RECIO');
  await page.evaluate(() => updateScheduleCell('Lunes', 0, 'Lengua y Literatura'));
  await page.locator('#userSelect').selectOption('JAVIER RECIO');
  await page.evaluate(() => updateScheduleCell('Lunes', 0, 'Biología y Geología (EN)'));
  const schedules = await page.evaluate(() => ({
    gema: JSON.parse(localStorage.getItem('excelencia-preview-v1:eso_schedule_gema_recio')),
    sofia: JSON.parse(localStorage.getItem('excelencia-preview-v1:eso_schedule_sof_a_recio')),
    javier: JSON.parse(localStorage.getItem('excelencia-preview-v1:eso_schedule_javier_recio'))
  }));
  expect(schedules.gema.Lunes[0]).toBe('Física y Química');
  expect(schedules.sofia.Lunes[0]).toBe('Lengua y Literatura');
  expect(schedules.javier.Lunes[0]).toBe('Biología y Geología (EN)');
});

test('mantiene desactivada la sincronización remota desde la interfaz', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Sincronizar ahora' }).click();
  await expect(page.locator('#cloudMessage')).toContainText('Sincronización remota desactivada en la vista previa');
  const calls = await page.evaluate(() => window.__mockCalls);
  expect(calls).toHaveLength(0);
});

test('aisla borradores por asignatura y perfil', async ({ page }) => {
  await openApp(page);

  await page.locator('#subjectSelect').selectOption('Matemáticas B');
  await page.locator('#notesText').fill('Notas privadas de Matemáticas B');
  await page.locator('#subjectSelect').selectOption('Física y Química');
  await expect(page.locator('#notesText')).toHaveValue('');

  await page.locator('#notesText').fill('Notas distintas de Física y Química');
  await page.locator('#subjectSelect').selectOption('Matemáticas B');
  await expect(page.locator('#notesText')).toHaveValue('Notas privadas de Matemáticas B');

  await page.locator('#userSelect').selectOption('SOFÍA RECIO');
  await expect(page.locator('#notesText')).toHaveValue('');
  await page.locator('#notesText').fill('Borrador de prueba de Sofía');
  await page.locator('#userSelect').selectOption('GEMA RECIO');
  await page.locator('#subjectSelect').selectOption('Matemáticas B');
  await expect(page.locator('#notesText')).toHaveValue('Notas privadas de Matemáticas B');
});

test('permite quitar fotos y bloquea los controles durante el análisis', async ({ page }) => {
  await openApp(page);
  await page.locator('#subjectSelect').selectOption('Matemáticas B');
  await page.locator('#notesText').fill('Apuntes simulados para análisis.');

  await page.evaluate(() => {
    const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADUlEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC';
    selectedFilesBase64 = [
      { mimeType: 'image/png', data: 'c2ltdWxhZG8=', previewUrl: png },
      { mimeType: 'image/png', data: 'c2ltdWxhZG8y', previewUrl: png }
    ];
    renderStudyPhotoPreviews(document.getElementById('subjectSelect').value);
  });
  await expect(page.locator('#photoPreview button', { hasText: 'Quitar foto' })).toHaveCount(2);
  await page.locator('#photoPreview button').filter({ hasText: 'Quitar foto 1' }).click();
  await expect(page.locator('#photoPreview button', { hasText: 'Quitar foto' })).toHaveCount(1);
  await page.getByRole('button', { name: 'Eliminar todas las fotos' }).click();
  await expect(page.locator('#photoPreview button')).toHaveCount(0);

  await page.evaluate(() => {
    const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADUlEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC';
    selectedFilesBase64 = [{ mimeType: 'image/png', data: 'c2ltdWxhZG8=', previewUrl: png }];
    renderStudyPhotoPreviews(document.getElementById('subjectSelect').value);
  });

  await page.locator('#analyzeBtn').click();
  await page.waitForFunction(() => typeof window.__resolveAnalysis === 'function');
  await expect(page.locator('#notesText')).toBeDisabled();
  await expect(page.locator('#subjectSelect')).toBeDisabled();
  await expect(page.locator('#userSelect')).toBeDisabled();
  await expect(page.locator('#photoInput')).toBeDisabled();
  await expect(page.locator('#photoPreview button')).toHaveCount(2);
  for (const button of await page.locator('#photoPreview button').all()) await expect(button).toBeDisabled();

  await page.evaluate(() => window.__resolveAnalysis());
  await expect(page.locator('#analyzeStatus')).toContainText('guardados');
  await expect(page.locator('#notesText')).toBeEnabled();
  await expect(page.locator('#subjectSelect')).toBeEnabled();
  await expect(page.locator('#userSelect')).toBeEnabled();
  await expect(page.locator('#photoInput')).toBeEnabled();
  await expect(page.locator('#resultSubjectBadge')).toContainText('Matemáticas B');
  await expect(page.locator('#questionsList > div')).toHaveCount(4);
});

test('restaura los estados previos de controles cuando el análisis falla', async ({ page }) => {
  await openApp(page);
  await page.locator('#notesText').fill('Contenido de prueba para error.');
  await page.evaluate(() => {
    document.getElementById('photoInput').disabled = true;
    document.getElementById('analyzeBtn').classList.add('opacity-60');
    window.__analysisMode = 'error';
    analyzeNotes();
  });
  await page.waitForFunction(() => typeof window.__resolveAnalysis === 'function');
  await page.evaluate(() => window.__resolveAnalysis());
  await expect(page.locator('#analyzeStatus')).toContainText('No se pudo analizar');
  await expect(page.locator('#notesText')).toBeEnabled();
  await expect(page.locator('#photoInput')).toBeDisabled();
  await expect(page.locator('#analyzeBtn')).toHaveClass(/opacity-60/);
});

test('guarda la previsión en el perfil y contexto de origen', async ({ page }) => {
  await openApp(page);
  await page.locator('#subjectSelect').selectOption('Matemáticas B');
  await page.locator('#previewPeriod').selectOption('quincena');
  await page.locator('#generateSubjectPreviewBtn').click();
  await expect(page.locator('#previewStatus')).toContainText('guardada');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('excelencia-preview-v1:eso_learning_previews_gema_recio') || '{}'));
  expect(saved['Matemáticas B|quincena']?.forecast).toBe('Previsión simulada para pruebas.');
  const calls = await page.evaluate(() => window.__mockCalls);
  expect(calls.some(call => call.name === 'ai-study-preview' && call.body.profile === 'GEMA RECIO')).toBeTruthy();
});

test('la importación de fotos conserva los controles que ya estaban deshabilitados', async ({ page }) => {
  await openApp(page);
  const result = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 2;
    const context = canvas.getContext('2d');
    context.fillStyle = '#224466';
    context.fillRect(0, 0, 2, 2);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    const file = new File([blob], 'apunte-de-prueba.png', { type: 'image/png' });
    const input = document.getElementById('photoInput');
    input.disabled = true;
    await addImageFiles([file]);
    return { count: selectedFilesBase64.length, disabled: input.disabled };
  });
  expect(result.count).toBe(1);
  expect(result.disabled).toBe(true);
  await expect(page.locator('#photoPreview img')).toHaveCount(1);
});
