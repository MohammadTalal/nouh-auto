-- Deals (SPEC 29): a sale gets a deal type, retail or wholesale, a second
-- customer (co-buyer) and a Cancelled status. Open is 'draft' and Delivered
-- is 'final', as before; their names change only on screen.

alter type public.sale_status add value if not exists 'cancelled';

alter table public.sales
  add column deal_type text not null default 'cash'
    check (deal_type in ('cash', 'finance', 'lease')),
  add column wholesale boolean not null default false,
  add column co_customer_id uuid,
  -- the co-buyer is a customer of the same dealer, never the buyer again
  add foreign key (co_customer_id, dealer_id)
    references public.customers (id, dealer_id) on delete restrict,
  add check (co_customer_id is distinct from customer_id);

create index sales_co_customer_idx on public.sales (co_customer_id)
  where co_customer_id is not null;

-- only a final sale needs its snapshot; an open or cancelled one has none
alter table public.sales drop constraint sales_check;
alter table public.sales
  add constraint sales_final_has_snapshot
  check (status <> 'final' or (snapshot is not null and finalized_at is not null));
