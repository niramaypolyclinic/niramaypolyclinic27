# ClinicCare — Medical Clinic Management System & Online Pharmacy

A full-stack, production-ready single-clinic management system and Cash-on-Delivery online pharmacy built with Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, Prisma ORM, and PostgreSQL (Supabase).

## Core Modules

- **Public Clinic Website**: Homepage, About, Doctors & Profiles, Medical Departments, Diagnostic Services (X-ray & Blood Tests), Online Pharmacy, Cart, Checkout (COD), Contact, and Legal Pages.
- **Appointment Booking Engine**: Real-time slot generation (`Asia/Kolkata`), server-side double-booking prevention using PostgreSQL transactions & unique constraints, and cancellation policies.
- **Diagnostics**: Separate X-ray & Blood Test services and booking workflows.
- **Online Pharmacy (COD)**: Medicine catalogue, batch & expiry inventory tracking, inventory movement ledger, serviceable PIN validation, prescription upload & verification, and Cash-on-Delivery order lifecycle.
- **Role-Based Portals**: Patient Portal, Doctor Portal, and Admin/Staff Dashboard with reports and CSV exports.
- **Notifications**: Email (Resend / SMTP) and Meta WhatsApp Cloud API with consent tracking and safe development test mode.

## Tech Stack

- **Framework**: Next.js 16 (App Router, React 19, TypeScript)
- **Styling & UI**: Tailwind CSS v4, shadcn/ui (Radix), Lucide React, Sonner, Recharts
- **Database & ORM**: PostgreSQL (Supabase) + Prisma 7 (`@prisma/adapter-pg`)
- **Authentication**: Auth.js (`next-auth` v5) + `bcryptjs`
- **Validation & Testing**: Zod, Node.js `node:test` + `tsx`

## Project Structure

```text
src/
  app/
    (website)/         # Public clinic & pharmacy storefront routes
    auth/              # Login & patient registration
    patient/           # Patient portal
    doctor/            # Doctor portal
    admin/             # Admin & pharmacy dashboard
    api/               # Route handlers & webhooks
  components/
    ui/                # shadcn/ui primitives
    website/           # Public header, footer, landing sections
    appointments/      # Booking wizard & slot picker
    pharmacy/          # Storefront, cart & checkout components
    admin/             # Admin tables, charts & forms
    patient/           # Patient dashboard components
    doctor/            # Doctor dashboard components
  lib/                 # Prisma client, auth, permissions, email, whatsapp
  services/            # Business logic & transactional service layer
  validations/         # Zod request & form schemas
  types/               # Shared TypeScript types & constants
  hooks/               # Client hooks
prisma/                # Schema, migrations & seed scripts
public/images/         # Static assets (doctors, medicines, departments, diagnostics)
tests/                 # Automated Vitest suite
```

## Local Development Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Fill in `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, and optional notification/storage credentials.

3. **Run database migrations & seed** *(configured in Phase 2)*:
   ```bash
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   ```

4. **Run the development server**:
   ```bash
   npm run dev
   ```

5. **Run verification checks**:
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   ```

## Production Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for complete Supabase setup, Prisma migrations, GitHub integration, Hostinger VPS / Node.js hosting, HTTPS, backups, and troubleshooting instructions.
