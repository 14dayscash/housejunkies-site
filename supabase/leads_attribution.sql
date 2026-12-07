-- Lead tracking (SEO audit Task 9, Dec 2026). Additive and nullable only.
-- First landing page, referrer and UTM tags, saved with each lead and contact message.
alter table public.leads
  add column if not exists landing_page text,
  add column if not exists referrer text,
  add column if not exists utm_source text,
  add column if not exists utm_medium text,
  add column if not exists utm_campaign text;

alter table public.contact_messages
  add column if not exists landing_page text,
  add column if not exists referrer text,
  add column if not exists utm_source text,
  add column if not exists utm_medium text,
  add column if not exists utm_campaign text;
