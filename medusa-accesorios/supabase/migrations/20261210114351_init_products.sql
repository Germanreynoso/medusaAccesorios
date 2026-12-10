-- Esquema inicial de Medusa Accesorios.
-- Inferido de src/pages/Admin.jsx y src/pages/Home.jsx.

-- ---------------------------------------------------------------------------
-- Administradores
-- ---------------------------------------------------------------------------
-- Solo los usuarios listados aquí pueden escribir. Así, aunque alguien se
-- registre con la clave pública, no obtiene permisos de escritura.
create table public.admins (
    user_id uuid primary key references auth.users (id) on delete cascade,
    created_at timestamptz not null default now()
);

-- Sin políticas: nadie la lee ni la modifica desde la API.
alter table public.admins enable row level security;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1 from public.admins where user_id = (select auth.uid())
    );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- Productos
-- ---------------------------------------------------------------------------
create table public.products (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    -- Texto libre con formato ("$150"), tal como lo guarda el panel.
    price text not null,
    category text not null,
    image_url text,
    created_at timestamptz not null default now()
);

create index products_created_at_idx on public.products (created_at desc);

alter table public.products enable row level security;

create policy "Lectura pública de productos"
    on public.products for select
    to anon, authenticated
    using (true);

create policy "Solo admins insertan productos"
    on public.products for insert
    to authenticated
    with check ((select public.is_admin()));

create policy "Solo admins actualizan productos"
    on public.products for update
    to authenticated
    using ((select public.is_admin()))
    with check ((select public.is_admin()));

create policy "Solo admins eliminan productos"
    on public.products for delete
    to authenticated
    using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Storage: imágenes de productos
-- ---------------------------------------------------------------------------
-- Bucket público: las imágenes se sirven por URL pública sin política de
-- lectura. Listar, subir y borrar queda restringido a admins.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
    'product-images',
    'product-images',
    true,
    5242880, -- 5 MB
    array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
)
on conflict (id) do nothing;

create policy "Solo admins listan imágenes"
    on storage.objects for select
    to authenticated
    using (bucket_id = 'product-images' and (select public.is_admin()));

create policy "Solo admins suben imágenes"
    on storage.objects for insert
    to authenticated
    with check (bucket_id = 'product-images' and (select public.is_admin()));

create policy "Solo admins actualizan imágenes"
    on storage.objects for update
    to authenticated
    using (bucket_id = 'product-images' and (select public.is_admin()))
    with check (bucket_id = 'product-images' and (select public.is_admin()));

create policy "Solo admins eliminan imágenes"
    on storage.objects for delete
    to authenticated
    using (bucket_id = 'product-images' and (select public.is_admin()));
