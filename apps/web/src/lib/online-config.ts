// Where the Supabase copy of the game lives. Both values are public by design (never put the service_role key here).
// Only the GitHub Pages build uses them; `npm run dev` and play.bat keep talking to the Node game server.
// While they are empty, the Pages build stays a look-around preview.
const PAGES = {
  url: 'https://xjolkyrcltaasltxetgc.supabase.co',
  key: 'sb_publishable_9mKTqlgt2Lhh8AKia46TYw_m7jG2zk-',
};

const pages = import.meta.env.MODE === 'pages';
export const SUPABASE_URL: string = import.meta.env.VITE_SUPABASE_URL ?? (pages ? PAGES.url : '');
export const SUPABASE_KEY: string = import.meta.env.VITE_SUPABASE_KEY ?? (pages ? PAGES.key : '');
// The last part of the function's Endpoint URL. Supabase fixes it when the function is created.
export const SUPABASE_FUNCTION = 'rapid-function';
