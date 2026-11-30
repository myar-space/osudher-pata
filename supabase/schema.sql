-- Reconstructed from database column metadata and prior schema; review before deployment.
-- Prototype for fictional data only. Do not use for actual patient data.
create table public.fictional_demo_audio (
 view_hash text primary key, edit_hash text not null, audio_base64 text not null,
 mime_type text not null, created_at timestamptz not null default now(), verified_instructions text
);
create table public.fictional_demo_sessions (
 view_hash text primary key, edit_hash text not null, audio_base64 text not null,
 mime_type text not null, verified_instructions text not null, created_at timestamptz not null default now()
);
alter table public.fictional_demo_audio enable row level security;
alter table public.fictional_demo_sessions enable row level security;
revoke all on public.fictional_demo_audio, public.fictional_demo_sessions from anon, authenticated;
