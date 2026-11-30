/* =====================================================================
   NABA — Supabase configuration
   -----------------------------------------------------------------------
   Project: NABA WEBSITE  |  Ref: qaxozohjsbezanbazrhz
   Region:  AWS EU-West-1 (Ireland)
   Domain:  nabagobal.org

   The deploy workflow injects the public anon key from the
   SUPABASE_ANON_KEY repository secret. Local development may provide it
   through a meta tag or window.__SUPABASE_ANON_KEY.
   ===================================================================== */

(function () {
  /* ---- Project URL (derived from project ref — no secret) ---- */
  var PROJECT_REF = 'qaxozohjsbezanbazrhz';
  var SUPABASE_URL = 'https://' + PROJECT_REF + '.supabase.co';

  /* Supabase publishable keys are intended for browser use; RLS protects data. */
  var SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_HYuXWbyfad5_kpoSiTxQCw_FVNBQSBk';
  var ANON_KEY =
    SUPABASE_PUBLISHABLE_KEY ||
    document.querySelector('meta[name="supabase-anon-key"]')?.content ||
    window.__SUPABASE_ANON_KEY ||
    window.NABA_SUPABASE_ANON_KEY ||
    '';

  var STORAGE_BUCKET = 'naba-site';

  /* ---- Expose globals for cms.js & public-render.js ---- */
  window.NABA_SUPABASE_URL             = SUPABASE_URL;
  window.NABA_SUPABASE_ANON_KEY        = ANON_KEY;
  window.NABA_SUPABASE_STORAGE_BUCKET  = STORAGE_BUCKET;
  window.NABA_SUPABASE_ENABLED         = !!(SUPABASE_URL && ANON_KEY);

  if (!window.NABA_SUPABASE_ENABLED) {
    console.warn(
      '[NABA] Supabase credentials not set — running in local-storage mode.\n' +
      'Set the SUPABASE_ANON_KEY GitHub Actions secret or provide a local\n' +
      'meta[name="supabase-anon-key"] value to connect the live backend.'
    );
  }
})();
