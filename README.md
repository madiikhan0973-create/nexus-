# Nexus – Supabase Version

Nexus is a full-stack collaboration platform for investors and entrepreneurs.

This version uses:

- React frontend
- Express backend
- Supabase PostgreSQL database
- JWT login sessions
- Local document upload storage for development

## Features

- Login and registration
- Investor and entrepreneur profiles
- Meeting scheduling with conflict detection
- Video meeting signaling
- Document upload, preview, and e-signature
- Payment simulation and transaction history
- Two-step verification screen

## Demo login

These are app demo accounts, not real Google accounts. They are created automatically after Supabase connects.

```txt
Founder email:  nexus.google.demo@gmail.com
Investor email: investor.google.demo@gmail.com
Password:       Nexus@12345
```

## Quick start

1. Run the SQL file in Supabase:

```txt
docs/supabase-schema.sql
```

2. Create `.env` from `.env.example`.

3. Install and run:

```bash
npm install
npm run dev
```

4. Open:

```txt
http://localhost:3000
```

5. Check backend:

```txt
http://localhost:5000/api/health
```

Expected:

```json
"database": "supabase_connected"
```
