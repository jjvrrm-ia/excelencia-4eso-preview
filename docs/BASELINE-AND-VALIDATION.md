# EXCELENCIA 4.º ESO — baseline and validation plan

## Purpose
Keep the validated preview baseline separate from ongoing development. This document is a working control record; it does not authorize promotion to the stable app or any production deployment.

## Baseline snapshot
- Repository: jjvrrm-ia/excelencia-4eso-preview
- Baseline commit: dc16ccf2676c101f40d694f5de63bd11f5a0da5a
- Snapshot branch: stable/baseline-2026-12-31
- Development branch: development/next-generation
- The snapshot branch must remain unchanged. Create all future work on development branches from an explicitly reviewed baseline.
- GitHub Pages deployment remains tied to main. Do not merge development work into main without explicit authorization.

## First candidate group — four improvements
1. Isolate study text and photos by profile and subject.
2. Provide visible per-photo and remove-all controls.
3. Lock study text and photo controls while analysis is running, then restore them.
4. Bind subject-preview requests and saved results to the originally submitted profile, subject and period.

## Required validation before promotion
### Automated checks
- JavaScript syntax validation for all inline scripts.
- Subject/profile draft-isolation safeguards.
- Photo removal and analysis-lock safeguards.
- Preview request stale-response/profile binding safeguards.
- Previous-version unavailable link remains disabled in preview.
- Preview AI calls remain on ai-study-preview.
- Remote profile sync remains blocked in preview.
- Full CI run succeeds on the candidate commit.

### Manual browser checks
- Switch between at least two subjects, add distinct text/photos, return and verify no cross-subject contamination.
- Repeat with Gema, Sofía and Javier test profiles; verify drafts and previews do not cross profiles.
- Add multiple photos, remove one, remove all, and confirm the correct subject draft updates.
- Start analysis and verify text and photo controls stay disabled until completion; verify controls recover after success and failure.
- Start a subject preview and verify profile/subject/period cannot change during the request; confirm the result is stored only for the originating context.
- Confirm the previous-version controls are disabled and explanatory.
- Confirm the visible app still identifies preview mode.

## Explicitly not validated yet
- Real end-to-end Supabase synchronization between separate test accounts/devices.
- Full browser automation across the three profiles and all subjects.
- Reliability and curriculum alignment of every subject's AI-generated summaries/questions.
- Any data migration or rollback of real user data.

## Promotion and rollback
- Never promote only because CI passes.
- Review the full diff and test evidence for the complete four-change group.
- Preserve the exact prior application commit and separately assess data backup/restore requirements.
- Promotion to the stable app requires explicit user authorization.
- If a candidate fails, stop promotion; keep the prior stable version and investigate on a separate branch.

## Additional development hardening
- On 2026-12-31, static review found that `analyzeNotes()` unconditionally re-enabled controls in `finally`. This could overwrite a pre-existing disabled/visual state if analysis was entered from another UI state.
- Development branch now captures the prior disabled and opacity states of the analysis button, profile/subject controls, photo input, notes field, and photo-removal buttons, then restores those exact states in `finally`.
- A follow-up review found the same unconditional re-enable pattern in `addImageFiles()`. It now captures and restores the previous disabled state of the profile/subject selectors, analysis button and photo input; CI checks this behavior and a browser test exercises a pre-disabled photo input.
- Added CI static checks for capture and restoration. This is a development-only hardening change; it has not been merged into the preview's deployed `main` or any stable/production repository.
- Automated validation run for the code-only commit: 53012631802, success. The validation run for the follow-up workflow-check commit is 53012643559 and must also complete successfully before treating the added checks as verified.

## Hosting and browser-storage isolation warning
- The baseline snapshot branch is a code reference, not a separately deployed application URL.
- GitHub Pages project paths under the same account hostname share the same browser origin and therefore the same localStorage namespace. The app currently uses several direct localStorage keys (including active profile, cloud configuration, Gemini key and profile data), so publishing the snapshot under a second path on the same hostname would not provide data isolation.
- Do not publish a second same-origin app path or call it an independent stable environment until storage isolation has been designed and validated, or a genuinely separate origin is available.
- Current deployed preview root remains the only browser app URL. The stable branch is a snapshot only; development branch is not deployed.

## PWA cache isolation hardening
- Static review found that the preview Service Worker previously deleted every CacheStorage entry beginning with the generic `excelencia-pwa-` prefix. CacheStorage is shared by origin, so this could remove caches belonging to another EXCELENCIA route on the same hostname.
- Development branch now uses the exclusive `excelencia-preview-pwa-` prefix and only removes older caches with that exact preview-owned prefix. It intentionally does not delete the old generic cache because ownership cannot be established safely.
- The CI workflow checks that the preview namespace is present, broad generic cache deletion has not returned, and a simulated Service Worker activation deletes only an older cache owned by preview. Run #51 (`53015828142`) completed successfully for this code/workflow commit. A later workflow change adds static checks for the blocked remote-sync path and exclusive `ai-study-preview` endpoint; run #55 (`53015884519`) completed successfully for that workflow/code commit. The latest commit after that run only updates documentation.
- This is a development-branch code change only; it has not been published or tested in a real browser/PWA installation.

## Isolated browser automation
- Added `tests/preview-isolation.spec.cjs` and `playwright.config.cjs`. CI starts a local static server, blocks external network dependencies, and injects a fake Supabase client; no real account, profile data, Edge Function, or remote database is used.
- Browser tests cover profile/subject draft separation, photo removal, control locking during analysis, restoration after analysis failure (including a control that was already disabled), preview persistence under the originating profile, and restoration of pre-existing disabled states after photo import.
- CI run #79 (`53016606560`) completed successfully on Ubuntu 24.04: 5 browser tests passed at that point. This includes an actual browser-generated PNG passed through the photo-import pipeline, verifying that a pre-disabled photo input stays disabled afterwards. This is mocked local-browser evidence, not a live Supabase test or a manual test of the deployed Pages/PWA installation.
- One earlier run failed because the test did not explicitly select its intended subject before analysis; the test setup was corrected and the complete suite then passed. No application code change was required for that test correction.


## Candidate isolation hardening — 2027-01-01
- PR #11 remains draft and unmerged. Latest candidate code commit before this documentation update: `ab6039ec906b6ee56e4bf0d3ec35cef32f620809`.
- Added the source of `supabase/functions/ai-study-preview/index.ts` with JWT-required config in `supabase/config.toml`. This is source only; it has not been deployed and must not be pointed at the real Supabase project.
- Added `.gitignore` rules for local environment files, Supabase temporary files and generated test artefacts.
- Push run #149 (`53139348089`) and pull request run #150 (`53139352918`) both succeeded. Six Playwright tests passed in Chromium with mocked backend and external network blocked.
- CI now checks stable-key preservation, preview storage namespace and Supabase auth storageKey, URL rejection, backup namespace boundaries, draft separation by profile/subject, photo controls, analysis lock/recovery and preview context binding.
- Documentation-only follow-up commit updates the storage-isolation checklist; its own CI result must be checked before declaring that new head fully validated.
- Still pending: manual browser validation, real-origin isolation, test Supabase/Gemini deployment, live end-to-end sync, and user authorization for any promotion/deployment.
