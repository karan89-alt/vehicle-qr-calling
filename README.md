# Vehicle QR Calling System

Simple Vehicle QR Calling web app with Permanent & Temporary Auto-Expiring QR codes, print sheets, and PNG/CSV downloads.

## Deploy on Railway (24x7 Live Domain)

1. In Railway, create **New Project -> Deploy from GitHub Repo** and choose this repository.
2. Railway automatically uses **Node 24** (`nixpacks.toml`) and starts on `PORT` with healthcheck `/health`.
3. Under **Settings -> Networking**, click **Generate Domain** to get your live `.up.railway.app` URL.
4. *(Recommended)* Under **Volumes**, mount a persistent volume at `/app/data` so your SQLite database (`data/qr.db`) persists across redeploys.
