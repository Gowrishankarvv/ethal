-- 0019 Bookstore: writers sell their printed books; the writer ships, Ithaal keeps a commission (15%, set in the app).
-- Prepaid only (Razorpay). Idempotent: safe to run again.

create table if not exists public.books (
  id bigserial primary key,
  writer_id uuid not null references public.writers(id) on delete cascade,
  story_id bigint references public.stories(id) on delete set null,
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  genre text not null default 'Novel',
  cover_url text,
  pages int check (pages is null or pages between 1 and 5000),
  price_paise int not null check (price_paise between 1000 and 1000000),        -- ₹10 to ₹10,000
  shipping_paise int not null default 0 check (shipping_paise between 0 and 50000), -- up to ₹500
  stock int not null default 0 check (stock between 0 and 100000),
  status text not null default 'draft' check (status in ('draft', 'live', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists books_live_idx on public.books (status, updated_at desc);
create index if not exists books_writer_idx on public.books (writer_id);

create table if not exists public.book_orders (
  id bigserial primary key,
  book_id bigint not null references public.books(id) on delete restrict,
  writer_id uuid not null references public.writers(id) on delete restrict,
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  qty int not null check (qty between 1 and 10),
  amount_paise int not null,      -- what the buyer pays: price × qty + shipping
  shipping_paise int not null,
  commission_paise int not null,  -- Ithaal's share of the book price (not of shipping)
  writer_paise int not null,      -- amount_paise − commission_paise
  razorpay_order_id text unique,
  razorpay_payment_id text,
  status text not null default 'created' check (status in ('created', 'paid', 'shipped', 'delivered', 'cancelled', 'refunded', 'failed')),
  ship_name text not null, ship_phone text not null, ship_address text not null,
  ship_city text not null, ship_state text not null, ship_pin text not null,
  tracking text,
  created_at timestamptz not null default now(),
  paid_at timestamptz, shipped_at timestamptz
);
create index if not exists book_orders_buyer_idx on public.book_orders (buyer_id, created_at desc);
create index if not exists book_orders_writer_idx on public.book_orders (writer_id, status, created_at desc);

alter table public.books enable row level security;
alter table public.book_orders enable row level security;

-- anyone sees live books; a writer sees their own; admins see all. All writes go through the server (service role).
drop policy if exists books_read on public.books;
create policy books_read on public.books for select using (status = 'live' or writer_id = auth.uid() or public.is_admin());

-- the buyer, the writer of the book, and admins can read an order (it holds the delivery address)
drop policy if exists book_orders_read on public.book_orders;
create policy book_orders_read on public.book_orders for select using (buyer_id = auth.uid() or writer_id = auth.uid() or public.is_admin());

-- paid: once, from the checkout verify or the Razorpay webhook. Takes the copies out of stock.
create or replace function public.mark_book_order_paid(p_order text, p_payment text) returns void
language plpgsql security definer set search_path = public as $$
declare o book_orders;
begin
  update book_orders set status = 'paid', razorpay_payment_id = p_payment, paid_at = now()
   where razorpay_order_id = p_order and status = 'created'
  returning * into o;
  if not found then return; end if;
  update books set stock = greatest(0, stock - o.qty), updated_at = now() where id = o.book_id;
end $$;
revoke execute on function public.mark_book_order_paid(text, text) from public, anon, authenticated;
