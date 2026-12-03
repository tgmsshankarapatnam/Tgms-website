# Tgmsshankarapatnam | Telangana Model School & Junior College
> **తెలంగాణ మోడల్ స్కూల్ & జూనియర్ కళాశాల, శంకరపట్నం**  
> Shankarapatnam (Village & Mandal), Karimnagar District, Telangana – 505490  
> UDISE+ Code: `36131201320` | College Code: `35021`

Official web portal and administrative management platform for **Telangana Model School & Junior College, Shankarapatnam**, built for deployment on **Vercel** with **Supabase** as the database.

---

## Project Architecture

```
Tgms-website/
├── admin/                     # Standalone Admin Portal SPA
├── api/                       # Vercel Serverless Functions (Supabase Backend)
│   ├── admin/[route].js       # Consolidated Admin API router
│   ├── admissions.js          # Admission inquiries endpoint
│   ├── calendar.js            # Academic calendar endpoint
│   ├── content.js             # GET/PUT school profile with Supabase & fallback
│   ├── feedback.js            # POST contact & feedback inquiries to Supabase
│   ├── keepalive.js           # Scheduled Supabase keepalive endpoint
│   └── notices.js             # GET/POST flash news & announcements
├── css/
│   └── theme.css              # Unified responsive Slate Blue & Sand stylesheet
├── data/                      # Educational & School Datasets
│   ├── school-data.json       # Default fallback profile & datasets
│   ├── academic-calendar.json # 2026–27 academic schedule
│   ├── books.json             # Downloadable textbooks (Classes VI–XII)
│   ├── home-banners.json      # Learning platform cards
│   ├── learning-resources.json# Curated educational links
│   ├── neet-papers.json       # Competitive exam papers
│   └── school-directory.json  # Directory of 194 Telangana Model Schools
├── images/                    # Official Emblems, Dignitaries & Visual Media
├── js/
│   ├── app.js                 # Unified public SPA router & views
│   ├── i18n.js                # English / Telugu / Hindi localization
│   ├── icons.js               # SVG icon library
│   └── admin/                 # Admin Portal modules (faculty, results, etc.)
├── lib/                       # Server helpers, Supabase client & admin handlers
├── index.html                 # Main website entry point
├── vercel.json                # Vercel deployment & routing configuration
├── package.json               # Node.js project definition & @supabase/supabase-js
├── supabase_schema.sql        # Complete Supabase database schema & seed data
├── .env.example               # Environment variables template
├── robots.txt                 # SEO crawler rules
├── sitemap.xml                # Search engine sitemap
├── manifest.json              # Web app manifest
└── .gitignore                 # Git ignore configuration
```

---

## Supabase Setup (Database)

1. Create a free project at [supabase.com](https://supabase.com/).
2. Navigate to the **SQL Editor** in your Supabase dashboard.
3. Open [supabase_schema.sql](supabase_schema.sql), copy its contents, paste them into the SQL editor, and click **Run**.
4. This script creates `school_profiles`, `principal_messages`, `faculty`, `gallery_items`, `notices`, `student_strength`, `section_strength`, `school_resources`, `admission_inquiries`, `feedback`, and `admin_users`, and seeds default records for **Tgmsshankarapatnam**.
5. In your Supabase Dashboard, go to **Project Settings** > **API** and copy your **Project URL** and **Secret / service_role key**.

---

## Deploying to Vercel

### Step 1: Push & Import
1. Push this repository to GitHub (`tgmsshankarapatnam/Tgms-website`).
2. Go to [vercel.com](https://vercel.com/) and click **Add New** > **Project**.
3. Import the `tgmsshankarapatnam/Tgms-website` repository.

### Step 2: Configure Environment Variables
Add the following Environment Variables in Vercel:
* `SUPABASE_URL` = `https://your-project.supabase.co`
* `SUPABASE_SERVICE_ROLE_KEY` = `your-service-role-or-secret-key`
* `ADMIN_EMAIL` = `tgmsshankarapatnam@gmail.com`
* `ADMIN_PASSWORD` = `your-chosen-admin-password`
* `JWT_SECRET` = `random-32+-char-secret`

### Step 3: Deploy
Click **Deploy**. Your website and `/admin` portal will be live on Vercel connected to your Supabase database.
