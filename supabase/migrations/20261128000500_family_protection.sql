-- Migration: 20261128000500_family_protection.sql
-- Description: Phase 11 Family Protection Intelligence - Add conservative guidance setting to household preferences.

alter table public.household_preferences
add column if not exists conservative_guidance boolean not null default false;

comment on column public.household_preferences.conservative_guidance is
'When true, lowers precaution thresholds to offer more cautious general guidance without medical disclosures (Phase 11).';
