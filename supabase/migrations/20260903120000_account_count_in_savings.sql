-- Per-account "Count toward Saved" selector.
--
-- The dashboard "Saved" KPI (and "Total with savings") sum only the savings /
-- investment accounts the user has opted in here. A savings account can stay
-- hidden from the main lists and net worth while still rolling its balance into
-- the Saved total. Deposits routed into a selected account also stop being
-- reclassified away as transfers, so reconciliation counts them as savings.
alter table public.accounts
  add column if not exists count_in_savings boolean not null default false;
