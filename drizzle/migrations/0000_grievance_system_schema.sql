create type public.app_role as enum ('admin', 'dm', 'head', 'officer');

-- Reference data
create table public.districts (
  id text primary key,
  name text not null unique,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.blocks (
  id uuid primary key default gen_random_uuid(),
  district_id text not null references public.districts(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (district_id, name)
);
create index blocks_district_id_idx on public.blocks (district_id);
create table public.departments (
  id text primary key,
  name text not null unique,
  description text not null default '',
  sla_days integer not null default 21,
  categories text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now()
);
grant select on public.districts, public.blocks, public.departments to anon, authenticated;
grant all on public.districts, public.blocks, public.departments to service_role;
alter table public.districts enable row level security;
alter table public.blocks enable row level security;
alter table public.departments enable row level security;
create policy "Anyone can read districts" on public.districts for select to anon, authenticated using (true);
create policy "Anyone can read blocks" on public.blocks for select to anon, authenticated using (true);
create policy "Anyone can read departments" on public.departments for select to anon, authenticated using (true);

-- Roles
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- Officials (appointment + scope; user_id is filled when the person signs in)
create table public.officials (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  full_name text not null,
  designation text not null default '',
  role public.app_role not null,
  district_id text references public.districts(id) on delete restrict,
  department_id text references public.departments(id) on delete restrict,
  user_id uuid unique,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index officials_district_idx on public.officials (district_id);
create index officials_department_idx on public.officials (department_id);
grant select on public.officials to authenticated;
grant all on public.officials to service_role;
alter table public.officials enable row level security;

create or replace function public.is_official() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid())
$$;
create or replace function public.my_official_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.officials where user_id = auth.uid() and active limit 1
$$;
create or replace function public.my_district() returns text
language sql stable security definer set search_path = public as $$
  select district_id from public.officials where user_id = auth.uid() and active limit 1
$$;
create or replace function public.my_department() returns text
language sql stable security definer set search_path = public as $$
  select department_id from public.officials where user_id = auth.uid() and active limit 1
$$;
revoke execute on function public.is_official(), public.my_official_id(), public.my_district(), public.my_department() from public, anon;
grant execute on function public.is_official(), public.my_official_id(), public.my_district(), public.my_department() to authenticated, service_role;

create policy "Officials read officials, users read own" on public.officials for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_official()));

-- Citizen profiles
create table public.profiles (
  user_id uuid primary key,
  full_name text not null default '',
  mobile text not null default '',
  email text not null default '',
  district_id text references public.districts(id) on delete set null,
  address text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Read own profile or admin" on public.profiles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Insert own profile" on public.profiles for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Update own profile" on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Grievances
create sequence public.grievance_code_seq start 1001;
create table public.grievances (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default '',
  citizen_id uuid not null,
  citizen_name text not null,
  citizen_mobile text not null,
  citizen_email text not null default '',
  district_id text not null references public.districts(id) on delete restrict,
  block_id uuid references public.blocks(id) on delete set null,
  panchayat text not null default '',
  department_id text not null references public.departments(id) on delete restrict,
  category text not null,
  subject text not null,
  description text not null,
  priority text not null default 'Medium' check (priority in ('Low','Medium','High','Critical')),
  status text not null default 'Submitted' check (status in ('Submitted','Under Review','Assigned','In Progress','Awaiting Verification','Resolved','Rejected','Escalated','Reopened')),
  stage text not null default 'admin' check (stage in ('admin','dm','head','officer','head_verify','dm_review','closed')),
  dept_assigned_at timestamptz,
  officer_id uuid references public.officials(id) on delete set null,
  deadline timestamptz not null,
  escalated_to text check (escalated_to in ('dm','admin')),
  resolved_at timestamptz,
  rating integer check (rating between 1 and 5),
  feedback_comment text,
  feedback_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index grievances_citizen_idx on public.grievances (citizen_id, created_at desc);
create index grievances_district_idx on public.grievances (district_id, created_at desc);
create index grievances_department_idx on public.grievances (department_id);
create index grievances_officer_idx on public.grievances (officer_id);
create index grievances_block_idx on public.grievances (block_id);
create index grievances_status_idx on public.grievances (status);
create index grievances_created_idx on public.grievances (created_at desc, id);

create or replace function public.grievances_before_write() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.code := 'BGR-' || to_char(now(), 'YYYY') || '-' || new.district_id || '-' || lpad(nextval('public.grievance_code_seq')::text, 6, '0');
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger grievances_before_write before insert or update on public.grievances
  for each row execute function public.grievances_before_write();

grant select on public.grievances to authenticated;
grant all on public.grievances to service_role;
grant usage on sequence public.grievance_code_seq to service_role;
alter table public.grievances enable row level security;
create policy "Scoped read of grievances" on public.grievances for select to authenticated using (
  citizen_id = (select auth.uid())
  or (select public.has_role((select auth.uid()), 'admin'))
  or ((select public.has_role((select auth.uid()), 'dm')) and district_id = (select public.my_district()))
  or ((select public.has_role((select auth.uid()), 'head')) and district_id = (select public.my_district())
      and department_id = (select public.my_department()) and dept_assigned_at is not null)
  or ((select public.has_role((select auth.uid()), 'officer')) and officer_id = (select public.my_official_id()))
);

-- Timeline
create table public.grievance_events (
  id uuid primary key default gen_random_uuid(),
  grievance_id uuid not null references public.grievances(id) on delete cascade,
  status text not null,
  title text not null,
  note text not null default '',
  actor_name text not null default '',
  actor_role text not null default '',
  created_at timestamptz not null default now()
);
create index grievance_events_grievance_idx on public.grievance_events (grievance_id, created_at);
grant select on public.grievance_events to authenticated;
grant all on public.grievance_events to service_role;
alter table public.grievance_events enable row level security;
create policy "Read events of visible grievances" on public.grievance_events for select to authenticated
  using (grievance_id in (select id from public.grievances));

-- Action taken reports
create table public.action_reports (
  id uuid primary key default gen_random_uuid(),
  grievance_id uuid not null references public.grievances(id) on delete cascade,
  officer_id uuid references public.officials(id) on delete set null,
  officer_name text not null default '',
  description text not null,
  remarks text not null default '',
  status text not null default 'Submitted' check (status in ('Submitted','Approved','Rejected')),
  review_note text not null default '',
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index action_reports_grievance_idx on public.action_reports (grievance_id, created_at desc);
create index action_reports_officer_idx on public.action_reports (officer_id);
grant select on public.action_reports to authenticated;
grant all on public.action_reports to service_role;
alter table public.action_reports enable row level security;
create policy "Read reports of visible grievances" on public.action_reports for select to authenticated
  using (grievance_id in (select id from public.grievances));

-- Documents
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  grievance_id uuid not null references public.grievances(id) on delete cascade,
  kind text not null check (kind in ('complaint','evidence')),
  path text not null,
  name text not null,
  size_bytes bigint not null default 0,
  mime text not null default '',
  uploaded_by uuid not null,
  created_at timestamptz not null default now()
);
create index documents_grievance_idx on public.documents (grievance_id);
grant select on public.documents to authenticated;
grant all on public.documents to service_role;
alter table public.documents enable row level security;
create policy "Read documents of visible grievances" on public.documents for select to authenticated
  using (grievance_id in (select id from public.grievances));

-- Notifications
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  title text not null,
  body text not null default '',
  grievance_id uuid references public.grievances(id) on delete cascade,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_grievance_idx on public.notifications (grievance_id);
grant select on public.notifications to authenticated;
grant update (read) on public.notifications to authenticated;
grant all on public.notifications to service_role;
alter table public.notifications enable row level security;
create policy "Read own notifications" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "Mark own notifications read" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Dashboard aggregates (runs with the caller's access rules)
create or replace function public.dashboard_summary(_since timestamptz default null)
returns jsonb language sql stable security invoker set search_path = public as $$
with g as (
  select *, (status not in ('Resolved','Rejected')) as is_open,
         (status not in ('Resolved','Rejected') and deadline < now()) as is_overdue
  from public.grievances where _since is null or created_at >= _since
)
select jsonb_build_object(
  'total', (select count(*) from g),
  'overdue', (select count(*) from g where is_overdue),
  'avg_resolution_days', (select round(avg(extract(epoch from (resolved_at - created_at)) / 86400)::numeric, 1) from g where resolved_at is not null and status = 'Resolved'),
  'avg_rating', (select round(avg(rating)::numeric, 1) from g where rating is not null),
  'by_status', coalesce((select jsonb_object_agg(status, c) from (select status, count(*) c from g group by status) s), '{}'::jsonb),
  'by_district', coalesce((select jsonb_agg(jsonb_build_object('id', k, 'total', t, 'open', o, 'resolved', r, 'overdue', ov)) from (select district_id k, count(*) t, count(*) filter (where is_open) o, count(*) filter (where status = 'Resolved') r, count(*) filter (where is_overdue) ov from g group by 1) s), '[]'::jsonb),
  'by_department', coalesce((select jsonb_agg(jsonb_build_object('id', k, 'total', t, 'open', o, 'resolved', r, 'overdue', ov)) from (select department_id k, count(*) t, count(*) filter (where is_open) o, count(*) filter (where status = 'Resolved') r, count(*) filter (where is_overdue) ov from g group by 1) s), '[]'::jsonb),
  'by_block', coalesce((select jsonb_agg(jsonb_build_object('id', k, 'total', t, 'open', o, 'resolved', r, 'overdue', ov)) from (select block_id::text k, count(*) t, count(*) filter (where is_open) o, count(*) filter (where status = 'Resolved') r, count(*) filter (where is_overdue) ov from g where block_id is not null group by 1) s), '[]'::jsonb),
  'by_officer', coalesce((select jsonb_agg(jsonb_build_object('id', k, 'total', t, 'open', o, 'resolved', r, 'overdue', ov)) from (select officer_id::text k, count(*) t, count(*) filter (where is_open) o, count(*) filter (where status = 'Resolved') r, count(*) filter (where is_overdue) ov from g where officer_id is not null group by 1) s), '[]'::jsonb),
  'by_category', coalesce((select jsonb_agg(jsonb_build_object('id', k, 'total', t, 'open', o, 'resolved', r, 'overdue', ov)) from (select category k, count(*) t, count(*) filter (where is_open) o, count(*) filter (where status = 'Resolved') r, count(*) filter (where is_overdue) ov from g group by 1) s), '[]'::jsonb),
  'by_month', coalesce((select jsonb_agg(jsonb_build_object('month', m, 'total', t, 'resolved', r) order by m) from (select to_char(date_trunc('month', created_at), 'YYYY-MM') m, count(*) t, count(*) filter (where status = 'Resolved') r from g group by 1) s), '[]'::jsonb)
)
$$;
revoke execute on function public.dashboard_summary(timestamptz) from public, anon;
grant execute on function public.dashboard_summary(timestamptz) to authenticated, service_role;

-- Public headline numbers (no personal data), called by the server only
create or replace function public.public_stats()
returns jsonb language sql stable security invoker set search_path = public as $$
select jsonb_build_object(
  'total', (select count(*) from public.grievances),
  'resolved', (select count(*) from public.grievances where status = 'Resolved'),
  'in_progress', (select count(*) from public.grievances where status in ('In Progress','Awaiting Verification')),
  'pending', (select count(*) from public.grievances where status not in ('Resolved','Rejected','In Progress','Awaiting Verification')),
  'by_district', coalesce((select jsonb_agg(jsonb_build_object('id', district_id, 'total', t, 'resolved', r)) from (select district_id, count(*) t, count(*) filter (where status = 'Resolved') r from public.grievances group by 1) s), '[]'::jsonb)
)
$$;
revoke execute on function public.public_stats() from public, anon, authenticated;
grant execute on function public.public_stats() to service_role;

-- Private file storage: people upload into their own folder
create policy "Upload to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'grievance-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Read own uploads" on storage.objects for select to authenticated
  using (bucket_id = 'grievance-files' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Seed: 38 districts
insert into public.districts (id, name) values
('ARA','Araria'),('ARW','Arwal'),('AUR','Aurangabad'),('BAN','Banka'),('BEG','Begusarai'),('BHA','Bhagalpur'),('BHO','Bhojpur'),('BUX','Buxar'),('DAR','Darbhanga'),('ECH','East Champaran'),('GAY','Gaya'),('GOP','Gopalganj'),('JAM','Jamui'),('JEH','Jehanabad'),('KAI','Kaimur'),('KAT','Katihar'),('KHA','Khagaria'),('KIS','Kishanganj'),('LAK','Lakhisarai'),('MDP','Madhepura'),('MDB','Madhubani'),('MUN','Munger'),('MUZ','Muzaffarpur'),('NAL','Nalanda'),('NAW','Nawada'),('PAT','Patna'),('PUR','Purnia'),('ROH','Rohtas'),('SAH','Saharsa'),('SAM','Samastipur'),('SAR','Saran'),('SHK','Sheikhpura'),('SHE','Sheohar'),('SIT','Sitamarhi'),('SIW','Siwan'),('SUP','Supaul'),('VAI','Vaishali'),('WCH','West Champaran');

insert into public.blocks (district_id, name)
select d, unnest(string_to_array(b, '|')) from (values
('ARA','Araria|Forbesganj|Jokihat|Raniganj|Narpatganj|Palasi'),
('ARW','Arwal|Kaler|Karpi|Kurtha|Sonbhadra Banshi Suryapur'),
('AUR','Aurangabad|Daudnagar|Obra|Rafiganj|Nabinagar|Goh'),
('BAN','Banka|Amarpur|Katoria|Belhar|Rajoun|Dhoraiya'),
('BEG','Begusarai|Barauni|Teghra|Bakhri|Balia|Matihani'),
('BHA','Jagdishpur|Sultanganj|Kahalgaon|Naugachia|Pirpainti|Sabour'),
('BHO','Ara|Jagdishpur|Piro|Koilwar|Sandesh|Shahpur'),
('BUX','Buxar|Dumraon|Rajpur|Itarhi|Nawanagar|Brahmpur'),
('DAR','Darbhanga|Benipur|Biraul|Jale|Keoti|Bahadurpur'),
('ECH','Motihari|Raxaul|Chakia|Areraj|Kesaria|Dhaka'),
('GAY','Gaya Town|Bodh Gaya|Sherghati|Tekari|Belaganj|Wazirganj'),
('GOP','Gopalganj|Barauli|Kuchaikote|Hathua|Baikunthpur|Bhorey'),
('JAM','Jamui|Jhajha|Sikandra|Chakai|Sono|Khaira'),
('JEH','Jehanabad|Makhdumpur|Ghoshi|Kako|Hulasganj'),
('KAI','Bhabua|Mohania|Ramgarh|Chainpur|Kudra|Adhaura'),
('KAT','Katihar|Barsoi|Manihari|Korha|Kadwa|Barari'),
('KHA','Khagaria|Gogri|Parbatta|Alauli|Chautham|Beldaur'),
('KIS','Kishanganj|Bahadurganj|Thakurganj|Kochadhaman|Dighalbank|Pothia'),
('LAK','Lakhisarai|Barahiya|Surajgarha|Halsi|Ramgarh Chowk'),
('MDP','Madhepura|Murliganj|Udakishunganj|Singheshwar|Alamnagar|Bihariganj'),
('MDB','Rahika|Jhanjharpur|Benipatti|Jainagar|Phulparas|Pandaul'),
('MUN','Munger Sadar|Jamalpur|Haveli Kharagpur|Tarapur|Dharhara|Bariarpur'),
('MUZ','Mushahari|Kanti|Motipur|Sakra|Paroo|Minapur'),
('NAL','Bihar Sharif|Rajgir|Hilsa|Islampur|Harnaut|Asthawan'),
('NAW','Nawada|Rajauli|Hisua|Warisaliganj|Pakribarawan|Akbarpur'),
('PAT','Patna Sadar|Danapur|Phulwari Sharif|Barh|Masaurhi|Bihta'),
('PUR','Purnia East|Banmankhi|Dhamdaha|Kasba|Baisi|Amour'),
('ROH','Sasaram|Dehri|Bikramganj|Nokha|Dinara|Karakat'),
('SAH','Kahara|Simri Bakhtiarpur|Sonbarsa|Mahishi|Saur Bazar|Nauhatta'),
('SAM','Samastipur|Dalsinghsarai|Rosera|Pusa|Tajpur|Patori'),
('SAR','Chapra Sadar|Sonepur|Marhaura|Dighwara|Parsa|Ekma'),
('SHK','Sheikhpura|Barbigha|Ariari|Chewara|Ghatkusumbha'),
('SHE','Sheohar|Piprahi|Tariyani|Dumri Katsari|Purnahiya'),
('SIT','Dumra|Pupri|Belsand|Runnisaidpur|Sonbarsa|Bairgania'),
('SIW','Siwan Sadar|Maharajganj|Mairwa|Raghunathpur|Barharia|Darauli'),
('SUP','Supaul|Triveniganj|Nirmali|Raghopur|Chhatapur|Kishanpur'),
('VAI','Hajipur|Lalganj|Mahua|Mahnar|Bidupur|Vaishali'),
('WCH','Bettiah|Bagaha|Narkatiaganj|Ramnagar|Lauriya|Chanpatia')
) as t(d, b);

insert into public.departments (id, name, description, sla_days, categories) values
('RCD','Road Construction','Roads, bridges and culverts',30,array['Damaged road / potholes','Bridge or culvert','Incomplete road work','Roadside drainage']),
('ENE','Energy (Electricity)','Power supply, transformers and billing',15,array['Power outage','Faulty transformer','Billing dispute','New connection delay']),
('PHE','Public Health Engineering','Drinking water and sanitation',15,array['Hand pump repair','Piped water supply','Water quality','Sanitation']),
('HLT','Health','Hospitals, health centres and ambulances',15,array['Hospital or PHC services','Medicine availability','Ambulance service','Staff absence']),
('EDU','Education','Schools, teachers and scholarships',21,array['School infrastructure','Teacher absence','Mid-day meal','Scholarship']),
('REV','Revenue & Land Reforms','Land records, mutation and certificates',30,array['Land mutation','Land records','Encroachment','Caste / income / residence certificate']),
('RDD','Rural Development','Rural employment, housing and panchayat works',30,array['MGNREGA wages','Housing scheme','Panchayat works','Rural roads and lanes']),
('UDH','Urban Development & Housing','Municipal services in towns and cities',21,array['Garbage collection','Street lights','Drainage / waterlogging','Property tax']),
('FCP','Food & Consumer Protection','Ration cards and public distribution',15,array['Ration card','Ration shop complaint','Ration quantity or quality','Consumer complaint']),
('HOM','Home (Police)','Policing, law and order and traffic',15,array['FIR not registered','Law and order','Traffic','Police conduct']),
('AGR','Agriculture','Seeds, fertiliser, irrigation and crop support',21,array['Seed or fertiliser','Crop compensation','Irrigation','Subsidy']),
('SWD','Social Welfare','Pensions, anganwadi and welfare schemes',21,array['Old age pension','Disability services','Anganwadi','Women and child welfare']);

-- First Super Admin: the project owner
insert into public.officials (email, full_name, designation, role, user_id)
values ('vishwajeetkumar777869@gmail.com', 'Vishwjeet Kumar', 'Super Administrator', 'admin', '92b222f8-0355-469c-9a55-865ad59d963c');
insert into public.user_roles (user_id, role) values ('92b222f8-0355-469c-9a55-865ad59d963c', 'admin');