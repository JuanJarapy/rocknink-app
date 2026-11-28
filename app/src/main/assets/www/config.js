// ===============================================================
//  CONFIGURACIÓN DE LA APP
//  Desarrollado por Juan Jara, Rock n' Roll Tattoo Studio
// ===============================================================
window.APP_CONFIG = {
  // Nombre que se muestra dentro de la app
  APP_NAME: "Rock n' Ink",

  // ---- MODO NUBE (Supabase, plan gratuito) ----
  // Completa estos dos datos para que todos los tatuadores y clientes
  // compartan la misma información desde cualquier teléfono.
  // Si quedan vacíos, la app funciona en "modo demo": todo se guarda
  // solo en el teléfono donde se usa.
  SUPABASE_URL: "https://mxbeulottcblysffogtu.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_mEw9UReTZOkbBLdq3dK3ww_E5oeecUn",

  // Tamaño máximo de cada video (el plan gratis de Supabase permite 50 MB)
  MAX_VIDEO_MB: 50
};
