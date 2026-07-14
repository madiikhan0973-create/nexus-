# Nexus Supabase Run Guide

## 1. Open the project

Extract the zip and open:

```txt
Nexus-Supabase-Project
```

You should see:

```txt
package.json
src/
server/
docs/
.env.example
README.md
RUN_GUIDE.md
```

## 2. Install Node.js

Install Node.js LTS from:

```txt
https://nodejs.org
```

Restart VS Code or PowerShell after installation.

Check:

```bash
node -v
npm -v
```

## 3. Create Supabase tables

Open Supabase dashboard.

Go to:

```txt
SQL Editor > New query
```

Open this project file:

```txt
docs/supabase-schema.sql
```

Copy all SQL from that file, paste into Supabase SQL Editor, then click:

```txt
Run
```

This creates:

```txt
app_users
meetings
documents
transactions
otps
```

## 4. Get Supabase credentials

In Supabase, open:

```txt
Settings > API Keys
```

Copy:

```txt
Project URL
service_role secret key
```

The service role key is for backend only. Do not put it in frontend code.

## 5. Create `.env`

In the project root, create a file named:

```txt
.env
```

It must be beside `package.json`.

Add:

```env
PORT=5000
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=paste-your-service-role-key-here
JWT_SECRET=replace-this-with-a-long-random-secret
CLIENT_ORIGIN=http://localhost:3000
MOCK_OTP_CODE=123456
MAX_UPLOAD_MB=10
```

Replace:

```txt
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
```

with your real Supabase values.

Save the file.

## 6. Install packages

In terminal inside the project folder:

```bash
npm install
```

## 7. Run the project

```bash
npm run dev
```

This starts:

```txt
Frontend: http://localhost:3000
Backend:  http://localhost:5000
```

## 8. Check database connection

Open:

```txt
http://localhost:5000/api/health
```

Expected:

```json
{
  "ok": true,
  "database": "supabase_connected"
}
```

## 9. Login

Use:

```txt
Founder email:  nexus.google.demo@gmail.com
Investor email: investor.google.demo@gmail.com
Password:       Nexus@12345
```

These demo accounts are created automatically when backend starts successfully.

## 10. If login fails

Check:

1. You ran `docs/supabase-schema.sql`.
2. `.env` is in the same folder as `package.json`.
3. `SUPABASE_URL` is correct.
4. `SUPABASE_SERVICE_ROLE_KEY` is the service role secret key.
5. The backend health check says `supabase_connected`.
6. Restart after editing `.env`.

