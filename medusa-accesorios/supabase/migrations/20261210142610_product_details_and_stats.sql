-- Detalle de producto, etiquetas y destacados elegidos a mano.
alter table public.products
    add column description text,
    add column images text[] not null default '{}',
    add column badge text check (badge in ('nuevo', 'oferta', 'agotado')),
    add column is_featured boolean not null default false;

create index products_featured_idx on public.products (is_featured) where is_featured;

-- Estadísticas agregadas por día: sin datos personales ni cookies.
-- Se guarda un contador, no una fila por visita, así el tamaño queda acotado.
create table public.stats_daily (
    day date not null default current_date,
    event text not null check (event in ('visit', 'view', 'consult')),
    product_id uuid references public.products (id) on delete cascade,
    count integer not null default 0
);

create unique index stats_daily_key on public.stats_daily
    (day, event, (coalesce(product_id, '00000000-0000-0000-0000-000000000000'::uuid)));

alter table public.stats_daily enable row level security;

create policy "Solo admins leen estadísticas"
    on public.stats_daily for select
    to authenticated
    using ((select public.is_admin()));

grant select on public.stats_daily to authenticated;

-- Único punto de escritura: el sitio público solo puede sumar 1 a un contador válido.
create function public.track_event(p_event text, p_product uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
    if p_event not in ('visit', 'view', 'consult') then
        return;
    end if;
    if p_event = 'visit' then
        p_product := null;
    elsif p_product is null or not exists (select 1 from public.products where id = p_product) then
        return;
    end if;

    insert into public.stats_daily (day, event, product_id, count)
    values (current_date, p_event, p_product, 1)
    on conflict (day, event, (coalesce(product_id, '00000000-0000-0000-0000-000000000000'::uuid)))
    do update set count = public.stats_daily.count + 1;
end;
$$;

revoke all on function public.track_event(text, uuid) from public;
grant execute on function public.track_event(text, uuid) to anon, authenticated;
