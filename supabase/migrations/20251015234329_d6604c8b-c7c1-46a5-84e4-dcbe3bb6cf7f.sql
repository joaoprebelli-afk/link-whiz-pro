-- Create links table
create table public.links (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  slug text not null unique,
  phone_number text not null,
  message text,
  is_primary boolean not null default false,
  expires_at timestamp with time zone,
  created_at timestamp with time zone not null default now(),
  
  primary key (id)
);

-- Enable Row Level Security
alter table public.links enable row level security;

-- Create RLS policies
create policy "Users can view their own links" 
on public.links 
for select 
using (auth.uid() = user_id);

create policy "Users can insert their own links" 
on public.links 
for insert 
with check (auth.uid() = user_id);

create policy "Users can update their own links" 
on public.links 
for update 
using (auth.uid() = user_id);

create policy "Users can delete their own links" 
on public.links 
for delete 
using (auth.uid() = user_id);