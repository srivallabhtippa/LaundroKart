# LaundroKart

A booking site for two washer and dryer sets, Alpha and Beta. One friend per day, booked at least 2 days ahead.

## Put it online for free

Do these in order. It costs nothing and needs no domain. Menu names on these sites change now and then.

### 1. Gmail

1. Create a separate Gmail account for the site.
2. Turn on 2-Step Verification in its Google Account security settings.
3. Go to <https://myaccount.google.com/apppasswords> and create an app password. Keep the 16 characters for steps 2 and 4.

### 2. Supabase

1. Create a free project at <https://supabase.com>, in an EU region.
2. Open **SQL Editor**, paste all of `supabase/migrations/20261229000000_bookings.sql` and run it.
3. In **Authentication > Emails > SMTP settings**, turn on custom SMTP:
   - Host `smtp.gmail.com`, port `465`
   - Username and sender email: the Gmail address
   - Password: the app password
   - Sender name: `LaundroKart`
4. In **Authentication > Emails > Templates**, open **Confirm sign up** and **Magic link**. In both, replace the body with `supabase/templates/code.html` and set the subject to `Your LaundroKart code`. Without this, friends get a link instead of a code.
5. In **Project Settings > API Keys**, copy the project URL, the publishable key and the secret key. Never share the secret key.

### 3. Settings file

Fill in the blanks in `.env.vercel`. It stays on this computer: git and Vercel uploads both skip it.

### 4. GitHub and Vercel

1. Create an empty **private** GitHub repository called `LaundroKart` and push this folder to it.
2. In Vercel, choose **Create New > Project** and import the repository. If it isn't listed, give Vercel access to it on GitHub.
3. Before deploying, paste the contents of `.env.vercel` into **Environment Variables**.
4. Deploy. If the address isn't `https://laundrokart.vercel.app`, correct `SITE_URL` in the settings and redeploy.

Every later push to GitHub updates the site by itself. Changed settings need a redeploy.

### 5. Check it

Sign in with your own email and the invite code, then make a booking. You should get a code, a confirmation and the owner copy. Look in spam if one is missing.

## Emails

| When | Who gets it |
|---|---|
| Booking made | Friend, and a copy to you |
| Morning of the day before | Friend |
| Morning of the day | Friend |
| Booking cancelled | You |

The reminder job runs once a day between 06:00 and 07:00 UTC, which is 7 to 8 in Berlin in winter and 8 to 9 in summer. An email that fails is tried again on the next run. A reminder is only right for one morning, so one that fails is not sent late.

## Good to know

- Supabase pauses free projects after about a week without activity and emails you first. The daily job should help prevent this but doesn't guarantee it. Restore the project from its dashboard.
- To see all bookings, open **Table Editor > bookings** in Supabase.
- To change the coins, food, drinks or booking window, edit `lib/options.ts`. New food or drink options also need adding to the checks in the database.

## Run it on this computer

Needs Node and Docker.

```bash
npm install
npx supabase start
cp .env.example .env.local
npm run dev
```

Fill in `.env.local` before `npm run dev`. `npx supabase status` shows the local URL and keys. Uncomment the `SMTP_` lines to send all email to the fake inbox at <http://127.0.0.1:54324>. Stop the database with `npx supabase stop`.

Tests: `npm test` and `npm run typecheck`.
