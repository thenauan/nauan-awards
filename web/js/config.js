// Preencha com os dados do seu projeto Supabase (Project Settings → API).
// A chave "anon/publishable" PODE ficar pública: quem protege os dados é o RLS do banco.
// NUNCA coloque a chave service_role aqui.
export const SUPABASE_URL = 'https://verkhzwmaghvmdfebwam.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_ZWnA1zaAqwGxzAj8GmPRGQ_NXGZEo4I';

// E-mail da conta de admin (opcional). Com ele, a demonstração (digitar "demo" no e-mail) pede só a senha;
// sem ele, pede e-mail e senha do admin.
export const ADMIN_EMAIL = '';

// Modo de teste (dados de exemplo, só no navegador). No site publicado, só entra nele quem tem o e-mail e a
// senha de admin; os votantes nunca o veem. Para tirá-lo de vez, troque para false.
export const DEMO_ENABLED = true;
