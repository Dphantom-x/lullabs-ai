# Deploying Lullabs to Google Cloud Run

## Prerequisites
- Google Cloud CLI installed (`gcloud`)
- Authenticated: `gcloud auth login`
- Project set: `gcloud config set project YOUR_PROJECT_ID`

## Deploy Steps

1. Build and push the container:
```bash
gcloud run deploy lullabs \
  --source . \
  --region us-east1 \
  --allow-unauthenticated \
  --set-env-vars="VITE_GEMINI_API_KEY=YOUR_KEY_HERE" \
  --memory 512Mi \
  --port 8080
```

2. Your app will be live at the URL shown in the output (e.g., https://lullabs-xxxxx-ue.a.run.app)

## Notes
- The `--source .` flag tells Cloud Run to build the Dockerfile automatically using Cloud Build
- `--allow-unauthenticated` makes the app publicly accessible
- Set your real API key in the `--set-env-vars` flag
- Region us-east1 is closest to NYC for lowest latency during demo
