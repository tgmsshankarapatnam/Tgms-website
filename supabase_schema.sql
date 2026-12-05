-- ==============================================================
-- Tgmsshankarapatnam | Redesigned Supabase PostgreSQL Schema
-- Telangana Model School & Junior College, Shankarapatnam
-- Shankarapatnam Mandal, Karimnagar District, Telangana
--
-- Architecture:
--   1. Core Identity & Dynamic Config (school_profiles)
--   2. Leadership & Press Notes (principal_messages)
--   3. Faculty & Staff Directory (faculty)
--   4. Enrolment & Section Strength (student_strength, section_strength)
--   5. Media & Photo Gallery (gallery_items)
--   6. Flash News & Notices (notices)
--   7. Campus Facilities, Activities, Innovations, GOs & Downloads (school_resources)
--   8. Admission Inquiries (admission_inquiries) & Community Feedback (feedback)
--   9. Administration & Audit (admin_users)
--  * Alumni portal has been permanently removed.
-- ==============================================================

-- 0. Extensions & Utility Triggers
create extension if not exists "pgcrypto";

create or replace function public.handle_updated_at()
returns trigger as $$
begin
    new.updated_at = timezone('utc'::text, now());
    return new;
end;
$$ language plpgsql;

-- Clean removal of deprecated Alumni portal schema (safe even on empty DBs)
do $$
begin
    if to_regclass('public.alumni') is not null then
        drop table public.alumni cascade;
    end if;
end $$;

-- --------------------------------------------------------------
-- 1. School Profiles (Master Settings & JSONB Snapshot Sync)
-- --------------------------------------------------------------
create table if not exists public.school_profiles (
    id text primary key,
    profile_key text unique not null,
    school_name text not null default 'Telangana Model School & Junior College, Shankarapatnam',
    udise_code text not null default '36131201320',
    college_code text not null default '35021',
    mandal text not null default 'Shankarapatnam',
    district text not null default 'Karimnagar',
    values jsonb not null default '{}'::jsonb,
    revision integer not null default 1 check (revision >= 1),
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Backward-compatible column additions if upgrading an existing project
alter table public.school_profiles add column if not exists school_name text not null default 'Telangana Model School & Junior College, Shankarapatnam';
alter table public.school_profiles add column if not exists udise_code text not null default '36131201320';
alter table public.school_profiles add column if not exists college_code text not null default '35021';
alter table public.school_profiles add column if not exists mandal text not null default 'Shankarapatnam';
alter table public.school_profiles add column if not exists district text not null default 'Karimnagar';

-- --------------------------------------------------------------
-- 2. Principal's Message & Press Notes
-- --------------------------------------------------------------
create table if not exists public.principal_messages (
    id uuid default gen_random_uuid() primary key,
    title text not null default 'Principal’s Message',
    telugu_title text default 'ప్రిన్సిపాల్ సందేశం',
    message text not null,
    telugu_message text,
    important_title text default 'Principal Important Message',
    important_text text,
    image_url text,
    image_alt text,
    image_caption text,
    links jsonb not null default '[]'::jsonb,
    is_active boolean not null default true,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.principal_messages add column if not exists image_alt text;

-- --------------------------------------------------------------
-- 3. Faculty & Staff Directory
-- --------------------------------------------------------------
create table if not exists public.faculty (
    id uuid default gen_random_uuid() primary key,
    name text not null,
    category text not null default 'teaching' check (category in ('teaching', 'guest', 'vocational', 'support')),
    designation text not null default 'Faculty',
    subject text,
    qualification text,
    photo_url text,
    order_index integer not null default 0,
    is_active boolean not null default true,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.faculty add column if not exists category text not null default 'teaching';

-- --------------------------------------------------------------
-- 4. Student Enrolment & Section Strength
-- --------------------------------------------------------------
create table if not exists public.student_strength (
    id uuid default gen_random_uuid() primary key,
    academic_year text not null default '2026–27',
    group_type text not null check (group_type in ('high_school', 'intermediate_1', 'intermediate_2')),
    class_name text not null,
    boys integer not null default 0 check (boys >= 0),
    girls integer not null default 0 check (girls >= 0),
    order_index integer not null default 0,
    is_active boolean not null default true,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    constraint uq_student_strength_year_group_class unique (academic_year, group_type, class_name)
);

create table if not exists public.section_strength (
    id uuid default gen_random_uuid() primary key,
    academic_year text not null default '2026–27',
    section_name text not null,
    total_students integer not null default 0 check (total_students >= 0),
    order_index integer not null default 0,
    is_active boolean not null default true,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    constraint uq_section_strength_year_name unique (academic_year, section_name)
);

-- --------------------------------------------------------------
-- 5. Campus & School Photo Gallery
-- --------------------------------------------------------------
create table if not exists public.gallery_items (
    id uuid default gen_random_uuid() primary key,
    title text not null,
    image_url text not null,
    category text not null default 'Campus Gallery',
    gallery_type text not null default 'campus' check (gallery_type in ('campus', 'school')),
    caption text,
    order_index integer not null default 0,
    is_active boolean not null default true,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.gallery_items add column if not exists gallery_type text not null default 'campus';
alter table public.gallery_items add column if not exists order_index integer not null default 0;

-- --------------------------------------------------------------
-- 6. Flash News & Official Notices
-- --------------------------------------------------------------
create table if not exists public.notices (
    id uuid default gen_random_uuid() primary key,
    title text not null,
    detail text,
    category text not null default 'general' check (category in ('general', 'admissions', 'exams', 'events', 'urgent')),
    priority text not null default 'normal' check (priority in ('normal', 'high')),
    attachment_url text,
    date text not null default to_char(current_date, 'YYYY-MM-DD'),
    is_active boolean not null default true,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.notices add column if not exists category text not null default 'general';
alter table public.notices add column if not exists priority text not null default 'normal';
alter table public.notices add column if not exists attachment_url text;

-- --------------------------------------------------------------
-- 7. Structured School Resources (Facilities, Activities, Innovation, GOs, Downloads)
-- --------------------------------------------------------------
create table if not exists public.school_resources (
    id uuid default gen_random_uuid() primary key,
    section_type text not null check (section_type in ('facility', 'cocurricular', 'extracurricular', 'innovation', 'govt_order', 'download')),
    title text not null,
    subtitle_or_subject text,
    description text,
    reference_code text,
    resource_date text,
    url text,
    photo_url text,
    order_index integer not null default 0,
    is_active boolean not null default true,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- --------------------------------------------------------------
-- 8. Admission Inquiries (Dedicated Normalized Table)
-- --------------------------------------------------------------
create table if not exists public.admission_inquiries (
    id uuid default gen_random_uuid() primary key,
    request_id text unique,
    reference_number text unique not null,
    student_name text not null,
    dob text,
    gender text,
    target_class text not null,
    caste_category text,
    father_name text not null,
    mother_name text,
    phone text not null,
    email text,
    previous_school text,
    address text,
    consent_given boolean not null default true,
    status text not null default 'new' check (status in ('new', 'contacted', 'verified', 'archived')),
    admin_notes text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- --------------------------------------------------------------
-- 9. Community Feedback & General Inquiries
-- --------------------------------------------------------------
create table if not exists public.feedback (
    id uuid default gen_random_uuid() primary key,
    request_id text,
    name text,
    role text default 'Visitor',
    contact text,
    message text not null,
    website text,
    status text not null default 'unread' check (status in ('unread', 'reviewed', 'resolved')),
    consent_given boolean not null default true,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.feedback add column if not exists status text not null default 'unread';
alter table public.feedback add column if not exists consent_given boolean not null default true;

-- --------------------------------------------------------------
-- 10. Admin Users
-- --------------------------------------------------------------
create table if not exists public.admin_users (
    id uuid default gen_random_uuid() primary key,
    email text unique not null,
    password_hash text not null,
    role text not null default 'admin' check (role in ('superadmin', 'admin', 'editor')),
    last_login_at timestamp with time zone,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.admin_users add column if not exists last_login_at timestamp with time zone;
alter table public.admin_users add column if not exists updated_at timestamp with time zone default timezone('utc'::text, now()) not null;

-- --------------------------------------------------------------
-- 11. Automatic Updated-At Triggers
-- --------------------------------------------------------------
drop trigger if exists set_school_profiles_updated_at on public.school_profiles;
create trigger set_school_profiles_updated_at before update on public.school_profiles for each row execute procedure public.handle_updated_at();

drop trigger if exists set_principal_messages_updated_at on public.principal_messages;
create trigger set_principal_messages_updated_at before update on public.principal_messages for each row execute procedure public.handle_updated_at();

drop trigger if exists set_faculty_updated_at on public.faculty;
create trigger set_faculty_updated_at before update on public.faculty for each row execute procedure public.handle_updated_at();

drop trigger if exists set_student_strength_updated_at on public.student_strength;
create trigger set_student_strength_updated_at before update on public.student_strength for each row execute procedure public.handle_updated_at();

drop trigger if exists set_section_strength_updated_at on public.section_strength;
create trigger set_section_strength_updated_at before update on public.section_strength for each row execute procedure public.handle_updated_at();

drop trigger if exists set_gallery_items_updated_at on public.gallery_items;
create trigger set_gallery_items_updated_at before update on public.gallery_items for each row execute procedure public.handle_updated_at();

drop trigger if exists set_notices_updated_at on public.notices;
create trigger set_notices_updated_at before update on public.notices for each row execute procedure public.handle_updated_at();

drop trigger if exists set_school_resources_updated_at on public.school_resources;
create trigger set_school_resources_updated_at before update on public.school_resources for each row execute procedure public.handle_updated_at();

drop trigger if exists set_admission_inquiries_updated_at on public.admission_inquiries;
create trigger set_admission_inquiries_updated_at before update on public.admission_inquiries for each row execute procedure public.handle_updated_at();

drop trigger if exists set_admin_users_updated_at on public.admin_users;
create trigger set_admin_users_updated_at before update on public.admin_users for each row execute procedure public.handle_updated_at();

-- --------------------------------------------------------------
-- 12. Performance Indexes
-- --------------------------------------------------------------
create index if not exists idx_school_profiles_key on public.school_profiles (profile_key);
create index if not exists idx_faculty_active_cat_order on public.faculty (is_active, category, order_index);
create index if not exists idx_student_strength_year_group on public.student_strength (academic_year, group_type, order_index);
create index if not exists idx_section_strength_year on public.section_strength (academic_year, order_index);
create index if not exists idx_gallery_type_active on public.gallery_items (gallery_type, is_active, order_index);
create index if not exists idx_gallery_category on public.gallery_items (category);
create index if not exists idx_notices_active_date on public.notices (is_active, date desc, created_at desc);
create index if not exists idx_school_resources_type_active on public.school_resources (section_type, is_active, order_index);
create index if not exists idx_admission_inquiries_created on public.admission_inquiries (created_at desc);
create index if not exists idx_admission_inquiries_status on public.admission_inquiries (status);
create index if not exists idx_feedback_created on public.feedback (created_at desc);

-- --------------------------------------------------------------
-- 13. Schema & Table Grants + Row Level Security (RLS)
-- --------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant all privileges on all routines in schema public to service_role;

grant select on
    public.school_profiles,
    public.principal_messages,
    public.faculty,
    public.student_strength,
    public.section_strength,
    public.gallery_items,
    public.notices,
    public.school_resources
to anon, authenticated;

grant insert on
    public.admission_inquiries,
    public.feedback
to anon, authenticated;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

alter table public.school_profiles enable row level security;
alter table public.principal_messages enable row level security;
alter table public.faculty enable row level security;
alter table public.student_strength enable row level security;
alter table public.section_strength enable row level security;
alter table public.gallery_items enable row level security;
alter table public.notices enable row level security;
alter table public.school_resources enable row level security;
alter table public.admission_inquiries enable row level security;
alter table public.feedback enable row level security;
alter table public.admin_users enable row level security;

-- Drop existing policies cleanly
do $$
declare
    tbl text;
    pol text;
begin
    for tbl, pol in
        select tablename, policyname
        from pg_policies
        where schemaname = 'public'
          and tablename in (
            'school_profiles', 'principal_messages', 'faculty',
            'student_strength', 'section_strength', 'gallery_items',
            'notices', 'school_resources', 'admission_inquiries',
            'feedback', 'admin_users'
          )
    loop
        execute format('drop policy if exists %I on public.%I', pol, tbl);
    end loop;
end $$;

-- Public read + authenticated/service_role write helper policies
create policy "school_profiles_select" on public.school_profiles for select to anon, authenticated using (true);
create policy "school_profiles_write" on public.school_profiles for all to authenticated using ((select auth.role()) = 'authenticated') with check ((select auth.role()) = 'authenticated');
create policy "school_profiles_service_role" on public.school_profiles for all to service_role using (true) with check (true);

create policy "principal_messages_select" on public.principal_messages for select to anon, authenticated using (is_active = true or (select auth.role()) = 'authenticated');
create policy "principal_messages_write" on public.principal_messages for all to authenticated using ((select auth.role()) = 'authenticated') with check ((select auth.role()) = 'authenticated');
create policy "principal_messages_service_role" on public.principal_messages for all to service_role using (true) with check (true);

create policy "faculty_select" on public.faculty for select to anon, authenticated using (is_active = true or (select auth.role()) = 'authenticated');
create policy "faculty_write" on public.faculty for all to authenticated using ((select auth.role()) = 'authenticated') with check ((select auth.role()) = 'authenticated');
create policy "faculty_service_role" on public.faculty for all to service_role using (true) with check (true);

create policy "student_strength_select" on public.student_strength for select to anon, authenticated using (is_active = true or (select auth.role()) = 'authenticated');
create policy "student_strength_write" on public.student_strength for all to authenticated using ((select auth.role()) = 'authenticated') with check ((select auth.role()) = 'authenticated');
create policy "student_strength_service_role" on public.student_strength for all to service_role using (true) with check (true);

create policy "section_strength_select" on public.section_strength for select to anon, authenticated using (is_active = true or (select auth.role()) = 'authenticated');
create policy "section_strength_write" on public.section_strength for all to authenticated using ((select auth.role()) = 'authenticated') with check ((select auth.role()) = 'authenticated');
create policy "section_strength_service_role" on public.section_strength for all to service_role using (true) with check (true);

create policy "gallery_items_select" on public.gallery_items for select to anon, authenticated using (is_active = true or (select auth.role()) = 'authenticated');
create policy "gallery_items_write" on public.gallery_items for all to authenticated using ((select auth.role()) = 'authenticated') with check ((select auth.role()) = 'authenticated');
create policy "gallery_items_service_role" on public.gallery_items for all to service_role using (true) with check (true);

create policy "notices_select" on public.notices for select to anon, authenticated using (is_active = true or (select auth.role()) = 'authenticated');
create policy "notices_write" on public.notices for all to authenticated using ((select auth.role()) = 'authenticated') with check ((select auth.role()) = 'authenticated');
create policy "notices_service_role" on public.notices for all to service_role using (true) with check (true);

create policy "school_resources_select" on public.school_resources for select to anon, authenticated using (is_active = true or (select auth.role()) = 'authenticated');
create policy "school_resources_write" on public.school_resources for all to authenticated using ((select auth.role()) = 'authenticated') with check ((select auth.role()) = 'authenticated');
create policy "school_resources_service_role" on public.school_resources for all to service_role using (true) with check (true);

-- Admission Inquiries & Feedback: Public can INSERT, only Authenticated/Service Role can READ/UPDATE/DELETE
create policy "admission_inquiries_insert" on public.admission_inquiries for insert to anon, authenticated with check (consent_given = true);
create policy "admission_inquiries_admin" on public.admission_inquiries for select to authenticated using ((select auth.role()) = 'authenticated');
create policy "admission_inquiries_update" on public.admission_inquiries for update to authenticated using ((select auth.role()) = 'authenticated') with check ((select auth.role()) = 'authenticated');
create policy "admission_inquiries_delete" on public.admission_inquiries for delete to authenticated using ((select auth.role()) = 'authenticated');
create policy "admission_inquiries_service_role" on public.admission_inquiries for all to service_role using (true) with check (true);

create policy "feedback_insert" on public.feedback for insert to anon, authenticated with check (true);
create policy "feedback_admin" on public.feedback for select to authenticated using ((select auth.role()) = 'authenticated');
create policy "feedback_update" on public.feedback for update to authenticated using ((select auth.role()) = 'authenticated') with check ((select auth.role()) = 'authenticated');
create policy "feedback_delete" on public.feedback for delete to authenticated using ((select auth.role()) = 'authenticated');
create policy "feedback_service_role" on public.feedback for all to service_role using (true) with check (true);

create policy "admin_users_admin" on public.admin_users for all to authenticated using ((select auth.role()) = 'authenticated') with check ((select auth.role()) = 'authenticated');
create policy "admin_users_service_role" on public.admin_users for all to service_role using (true) with check (true);

-- --------------------------------------------------------------
-- 14. Seed Default Data for Tgmsshankarapatnam
-- --------------------------------------------------------------
insert into public.principal_messages (
    title, telugu_title, message, telugu_message,
    important_title, important_text, image_url, image_caption
)
select
    'Principal’s Message',
    'ప్రిన్సిపాల్ సందేశం',
    'Welcome to Telangana Model School & Junior College, Shankarapatnam. Our institution is dedicated to nurturing young minds with high-quality English medium education, modern scientific inquiry, and strong ethical values. With modern laboratories, digital classrooms, and 100% free education provided by the Government of Telangana, we empower every student to achieve excellence.',
    'శంకరపట్నం తెలంగాణ మోడల్ స్కూల్ & జూనియర్ కళాశాలకు స్వాగతం. నాణ్యమైన ఆంగ్ల మాధ్యమ విద్య, నైతిక విలువలు, శాస్త్రీయ దృక్పథాన్ని పెంపొందించడమే మా లక్ష్యం. అత్యాధునిక ప్రయోగశాలలు, డిజిటల్ తరగతులు మరియు రాష్ట్ర ప్రభుత్వ 100% ఉచిత విద్యా సదుపాయాలతో విద్యార్థులను భావి భారత పౌరులుగా తీర్చిదిద్దుతున్నాము.',
    'Principal Desk · Shankarapatnam',
    'Admissions for Classes VI to XII are conducted through the state CGG entrance portal. Textbooks, uniforms, and mid-day meals are 100% free.',
    '',
    'Principal addressing parents and students at Shankarapatnam.'
where not exists (select 1 from public.principal_messages);

insert into public.student_strength (academic_year, group_type, class_name, boys, girls, order_index) values
    ('2026–27', 'high_school', 'VI', 0, 0, 1),
    ('2026–27', 'high_school', 'VII', 0, 0, 2),
    ('2026–27', 'high_school', 'VIII', 0, 0, 3),
    ('2026–27', 'high_school', 'IX', 0, 0, 4),
    ('2026–27', 'high_school', 'X', 0, 0, 5),
    ('2026–27', 'intermediate_1', 'MPC', 0, 0, 6),
    ('2026–27', 'intermediate_1', 'BiPC', 0, 0, 7),
    ('2026–27', 'intermediate_1', 'CEC', 0, 0, 8),
    ('2026–27', 'intermediate_1', 'ACE', 0, 0, 9),
    ('2026–27', 'intermediate_2', 'MPC', 0, 0, 10),
    ('2026–27', 'intermediate_2', 'BiPC', 0, 0, 11),
    ('2026–27', 'intermediate_2', 'CEC', 0, 0, 12)
on conflict (academic_year, group_type, class_name) do nothing;

insert into public.section_strength (academic_year, section_name, total_students, order_index) values
    ('2026–27', 'IX A', 0, 1),
    ('2026–27', 'IX B', 0, 2),
    ('2026–27', 'X A', 0, 3),
    ('2026–27', 'X B', 0, 4),
    ('2026–27', 'I CEC', 0, 5),
    ('2026–27', 'II CEC', 0, 6)
on conflict (academic_year, section_name) do nothing;

insert into public.admin_users (email, password_hash, role)
values ('tgmsshankarapatnam@gmail.com', 'ChangeMe@2026', 'superadmin')
on conflict (email) do nothing;

insert into public.school_profiles (id, profile_key, school_name, udise_code, college_code, mandal, district, values, revision)
values (
    'tgms_profile_tgmsshankarapatnam',
    'tgms_profile_tgmsshankarapatnam',
    'Telangana Model School & Junior College, Shankarapatnam',
    '36131201320',
    '35021',
    'Shankarapatnam',
    'Karimnagar',
    '{"name":"Telangana Model School & Junior College, Shankarapatnam","udiseCode":"36131201320","collegeCode":"35021","address":"Shankarapatnam (Village & Mandal), Karimnagar District, Telangana – 505490","showAdmissionSeats":true,"settings":{"schoolTitle":"Telangana Model School & Junior College, Shankarapatnam","shortName":"Shankarapatnam","welcomeTitle":"Shankarapatnam","teluguTitle":"తెలంగాణ మోడల్ స్కూల్ & జూనియర్ కళాశాల, శంకరపట్నం"}}'::jsonb,
    1
)
on conflict (profile_key) do nothing;

insert into public.notices (title, detail, category, priority, date, is_active)
select
    'Admissions Inquiry Open for Classes VI–X & Intermediate (MPC, BiPC, CEC, ACE) · Academic Year 2026–27',
    'Submit preliminary admission inquiries online and apply officially via the Telangana Model Schools CGG Portal. Textbooks, uniforms, and mid-day meals are 100% free.',
    'admissions',
    'high',
    to_char(current_date, 'YYYY-MM-DD'),
    true
where not exists (select 1 from public.notices);
