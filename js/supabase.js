// Shared Supabase client. Load after config.js and the Supabase CDN, before auth.js/saves.js.
(()=>{
 const cfg=window.CREATORINDEX_CONFIG;
 if(!cfg?.supabaseUrl||!cfg?.supabasePublishableKey){console.error('CreatorIndex: config.js is missing or incomplete.');return;}
 if(!window.supabase?.createClient){console.error('CreatorIndex: Supabase JS library did not load.');return;}
 window.ciSupabase=window.supabase.createClient(cfg.supabaseUrl,cfg.supabasePublishableKey);
})();
