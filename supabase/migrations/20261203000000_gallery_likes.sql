create table if not exists public.gallery_likes (
  gallery_key text not null check (gallery_key ~ '^(pyramids|accessories):[0-9]+$'),
  visitor_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (gallery_key, visitor_id)
);

alter table public.gallery_likes enable row level security;
revoke all on table public.gallery_likes from anon, authenticated;

create or replace function public.get_gallery_like_states(p_visitor_id uuid)
returns table (gallery_key text, like_count bigint, liked boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select
    likes.gallery_key,
    count(*)::bigint as like_count,
    bool_or(likes.visitor_id = p_visitor_id) as liked
  from public.gallery_likes as likes
  group by likes.gallery_key;
$$;

revoke all on function public.get_gallery_like_states(uuid) from public;
grant execute on function public.get_gallery_like_states(uuid) to anon, authenticated;

create or replace function public.toggle_gallery_like(p_gallery_key text, p_visitor_id uuid)
returns table (like_count bigint, liked boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  remaining_count bigint;
begin
  if p_visitor_id is null
    or p_gallery_key is null
    or p_gallery_key !~ '^(pyramids|accessories):[0-9]+$' then
    raise exception 'Invalid gallery like input' using errcode = '22023';
  end if;

  delete from public.gallery_likes
  where gallery_key = p_gallery_key and visitor_id = p_visitor_id;

  if found then
    select count(*)::bigint into remaining_count
    from public.gallery_likes where gallery_key = p_gallery_key;
    return query select remaining_count, false;
    return;
  end if;

  insert into public.gallery_likes (gallery_key, visitor_id)
  values (p_gallery_key, p_visitor_id)
  on conflict do nothing;

  select count(*)::bigint into remaining_count
  from public.gallery_likes where gallery_key = p_gallery_key;
  return query select remaining_count, true;
end;
$$;

revoke all on function public.toggle_gallery_like(text, uuid) from public;
grant execute on function public.toggle_gallery_like(text, uuid) to anon, authenticated;
