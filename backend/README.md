# VKF Donation Backend (Razorpay + Supabase)

Express backend for **VKF Project Partnerships** that:
1. Validates the selected project (`VKF-01` to `VKF-50` from `../website/data.js`), project theme/type, and INR contribution amount.
2. Creates a Razorpay payment order (`POST /api/orders`) and records it in the database.
3. Verifies the Razorpay HMAC-SHA256 payment signature (`POST /api/payments/verify`).
4. Saves post-payment donor details submitted from the popup (`name`, `phone`, `email`, optional `companyName`) to Supabase (`POST /api/donations/donor-details`).
5. Serves the static `website/` frontend alongside the `/api/*` endpoints.

## Setup

1. Install dependencies:
   ```sh
   npm install
   ```

2. Create the `donations` table in your Supabase project:
   - Open your Supabase Dashboard -> **SQL Editor**
   - Run `supabase/schema.sql`

3. Configure `backend/.env`:
   - `SUPABASE_PROJECT_ID`: Your Supabase project reference ID (e.g. `abcdefghijklmnop`), or set `SUPABASE_URL=https://<id>.supabase.co`.
   - `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase Service Role key (Project Settings -> API). Keep this secret on the server only.
   - `RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET`: Your Razorpay API keys (Account & Settings -> API Keys).
   - Set `RAZORPAY_SIMULATION_MODE=false` once real Razorpay keys are configured.

4. Start the server:
   ```sh
   npm start
   ```
   Open `http://localhost:8000`.

## Tests

```sh
npm test
```
