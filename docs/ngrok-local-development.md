# Local development with ngrok

Use ngrok when Meta needs to reach the local Scout application over a public
HTTPS URL. This is for development and testing; production should use the
Vercel domain.

## Project defaults

- Local app: `http://localhost:3001`
- ngrok command: `ngrok http 3001`
- Meta Instagram callback path: `/api/meta/instagram/callback`
- Full callback format: `https://<ngrok-domain>/api/meta/instagram/callback`

## One-time machine setup

The ngrok CLI is installed globally on the development machine. Authenticate it
with the token shown in the ngrok dashboard:

```powershell
ngrok config add-authtoken YOUR_NGROK_TOKEN
```

Never put the token in this file, `.env.local`, source code, or Git. If the
token is exposed, revoke it and create a replacement in the ngrok dashboard.

## Start the local tunnel

Terminal 1 — start Scout:

```powershell
cd C:\Users\TREV\Documents\Scout\motion-studio-open
npm run dev -- --port 3001
```

Terminal 2 — start ngrok:

```powershell
ngrok http 3001
```

Copy the HTTPS URL printed by ngrok. Confirm that it opens the local Scout
application before configuring Meta.

## Configure Meta Instagram Unified Login

Start the Scout connection flow from:

```text
https://<ngrok-domain>/api/meta/instagram/connect
```

The route generates the Meta authorization URL and protects the flow with a
short-lived OAuth state cookie. Do not use the raw dashboard URL directly,
because its redirect URI must match the callback route below.

In the Meta Developer dashboard, open the Instagram API Unified Login
configuration and register:

```text
https://<ngrok-domain>/api/meta/instagram/callback
```

Use the exact HTTPS URL that ngrok prints. The hostname must match exactly, and
the local server and ngrok process must remain running during the test.

## Vercel versus ngrok

- Local testing: use the ngrok callback URL.
- Production: use
  `https://scoutbiz.vercel.app/api/meta/instagram/callback`.
- Do not leave both URLs in Meta unless both environments are intentionally
  supported.

## Troubleshooting

- `ERR_NGROK_4018` or authentication errors: run the auth-token command again.
- `502 Bad Gateway`: the Next.js server is not running on port `3001`.
- Meta rejects the callback: check that the URL is HTTPS and copied exactly.
- Callback returns `404`: the Instagram callback route still needs to be
  implemented or deployed.
