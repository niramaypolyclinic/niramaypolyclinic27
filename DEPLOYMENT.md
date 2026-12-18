# ClinicCare Production Deployment Guide (Supabase + GitHub + Hostinger)

This guide covers end-to-end local setup, Supabase PostgreSQL & Storage configuration, Prisma 7 migrations, GitHub workflow, Hostinger deployment, backups, and troubleshooting.

---

## 1. Local Development Setup

1. **Prerequisites**:
   - Node.js `v22+` or `v24.x` (tested on `v24.16.0`)
   - npm `10+`
   - Git

2. **Install & Configure**:
   ```bash
   npm install
   cp .env.example .env
   ```
   Set `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, and optional `RESEND_API_KEY`, `WHATSAPP_*`, and `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY`.

3. **Run Prisma & Start Dev Server**:
   ```bash
   npx prisma generate
   npx prisma migrate deploy
   npm run db:seed
   npm run dev
   ```

---

## 2. Supabase Project & Storage Setup

- **Project Reference**: `vlpudmwtkxeltaiyuujh`
- **Project URL**: `https://vlpudmwtkxeltaiyuujh.supabase.co`
- **Region**: `ap-northeast-1`

### Database Connection Strings (IPv4-Compatible)
> **Important**: `db.<ref>.supabase.co:5432` resolves to IPv6 (`AAAA`) by default. On IPv4 hosts (Windows local networks, Hostinger VPS without IPv6), use the Supabase Pooler host (`aws-1-ap-northeast-1.pooler.supabase.com`):

```env
# Runtime pooled connection (Transaction Pooler, port 6543)
DATABASE_URL="postgresql://postgres.vlpudmwtkxeltaiyuujh:<YOUR-DB-PASSWORD>@aws-1-ap-northeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true"

# Migration connection (Session Pooler, port 5432, IPv4-proxied)
DIRECT_URL="postgresql://postgres.vlpudmwtkxeltaiyuujh:<YOUR-DB-PASSWORD>@aws-1-ap-northeast-1.pooler.supabase.com:5432/postgres"
```

### Storage Buckets
Configure two buckets in **Supabase → Storage → Files**:
1. `clinic-media`: **Public = ON**, max file size `5 MB`, allowed MIME types `image/jpeg, image/png, image/webp, image/svg+xml`.
2. `prescriptions`: **Public = OFF (Private)**, max file size `5 MB`, allowed MIME types `image/jpeg, image/png, application/pdf`.

Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (server-side only, never `NEXT_PUBLIC_*`) in `.env` so uploaded prescriptions go directly to the private bucket.

---

## 3. Prisma 7 Migrations & Seeding

ClinicCare uses **Prisma 7** (`prisma.config.ts` + `@prisma/adapter-pg`).

```bash
# Generate Prisma Client
npx prisma generate

# Apply committed migrations to production PostgreSQL
npx prisma migrate deploy

# Seed initial clinic settings, 7 departments, 3 doctors, diagnostics, pharmacy & roles
npm run db:seed
```

> **Note**: Change all default seeded account passwords immediately after first login in production.

---

## 4. GitHub Repository Workflow

Repository: `https://github.com/niramaypolyclinic/niramaypolyclinic27.git`

```bash
git status
git add .
git commit -m "Complete ClinicCare full-stack production release"
git push -u origin main
```

Never commit `.env`, `storage/prescriptions/`, or real API tokens (`.gitignore` already excludes them while keeping `.env.example`).

---

## 5. Hostinger Deployment (Node.js Hosting / VPS)

### Option A: Hostinger VPS (Recommended — Ubuntu + PM2 + Nginx + SSL)

1. **Install Node.js 22/24 & PM2** on the VPS:
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
   sudo apt-get install -y nodejs nginx
   sudo npm install -g pm2
   ```

2. **Clone & Build**:
   ```bash
   git clone https://github.com/niramaypolyclinic/niramaypolyclinic27.git /var/www/cliniccare
   cd /var/www/cliniccare
   npm ci
   cp .env.example .env
   # Edit .env with real production secrets
   npx prisma generate
   npx prisma migrate deploy
   npm run build
   ```

3. **Start with PM2**:
   ```bash
   pm2 start npm --name "cliniccare" -- start
   pm2 save
   pm2 startup
   ```

4. **Configure Nginx Reverse Proxy & HTTPS (Let's Encrypt)**:
   ```nginx
   server {
       server_name yourclinicdomain.com www.yourclinicdomain.com;

       client_max_body_size 10M;

       location / {
           proxy_pass http://127.0.0.1:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```
   Enable SSL:
   ```bash
   sudo apt-get install -y certbot python3-certbot-nginx
   sudo certbot --nginx -d yourclinicdomain.com -d www.yourclinicdomain.com
   ```

### Option B: Hostinger Managed Node.js Web Hosting
- Point the Node.js app to GitHub branch `main` (Node 22/24).
- Build command: `npm ci && npx prisma generate && npm run build`
- Start command: `npm start`
- Add all production environment variables in Hostinger's Environment Variables panel.

---

## 6. Production Environment Checklist

- `NODE_ENV=production`
- `NEXT_PUBLIC_APP_URL=https://yourclinicdomain.com`
- `AUTH_URL=https://yourclinicdomain.com`
- `AUTH_TRUST_HOST=true`
- `AUTH_SECRET=<32+ byte random secret from openssl rand -base64 32>`
- `CLINIC_TIMEZONE=Asia/Kolkata`
- `DATABASE_URL` & `DIRECT_URL` (Supabase PostgreSQL)
- `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` (Private prescriptions & public media)
- `RESEND_API_KEY` & `EMAIL_FROM` (verified domain sender)
- `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN`

Verify health after deployment:
```bash
curl https://yourclinicdomain.com/api/health
```
Expected response includes `"status":"ok"` and `"database":"connected"`.

---

## 7. Database Backup Strategy

1. **Supabase Managed Backups**: Enable daily backups (or Point-in-Time Recovery on Pro plans) in **Supabase → Database → Backups**.
2. **Automated Off-Site `pg_dump` (Cron on Hostinger VPS)**:
   ```bash
   # Daily 2:00 AM IST compressed backup (retain 14 days)
   0 2 * * * pg_dump "$DIRECT_URL" | gzip > /var/backups/cliniccare_$(date +\%F).sql.gz && find /var/backups -name "cliniccare_*.sql.gz" -mtime +14 -delete
   ```

---

## 8. Troubleshooting

- **`P1001: Can't reach database server`**: Verify `DIRECT_URL` uses the IPv4-compatible Session Pooler host (`aws-1-ap-northeast-1.pooler.supabase.com:5432`) if your server lacks IPv6.
- **Auth redirects fail behind Nginx**: Ensure `AUTH_TRUST_HOST=true`, `AUTH_URL` matches your HTTPS domain, and Nginx forwards `X-Forwarded-Proto` and `Host`.
- **Notifications stuck in `TEST_MODE_LOGGED`**: Confirm `RESEND_API_KEY` and `WHATSAPP_ACCESS_TOKEN` / `WHATSAPP_PHONE_NUMBER_ID` are non-empty in production `.env` and restart PM2 (`pm2 restart cliniccare --update-env`).
- **Prescription uploads fail**: Check `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and verify `prescriptions` bucket allows `image/jpeg`, `image/png`, `application/pdf` up to 5 MB.
