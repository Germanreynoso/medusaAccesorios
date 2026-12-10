-- Los proyectos nuevos de Supabase no otorgan privilegios de tabla a los roles
-- de la API por defecto. RLS sigue filtrando qué filas puede tocar cada rol.
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
-- public.admins queda sin grants a propósito: solo se consulta vía is_admin().
