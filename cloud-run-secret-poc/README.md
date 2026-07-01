# Cloud Run + Secret Manager POC

This small Node.js project demonstrates how a Cloud Run service receives a secret from Google Cloud Secret Manager as a runtime environment variable.

The application **never displays the secret value**. It only reports whether `TEST_API_KEY` exists.

## Project files

- `server.js` — simple Express web server
- `Dockerfile` — container definition
- `.gitignore` — prevents environment and credential files from being committed
- `.env.example` — documents expected variables without containing a real secret

## Local test

Install Node.js 20 or later, then run:

```bash
npm install
```

### Windows PowerShell

```powershell
$env:TEST_API_KEY="dummy-local-value"
npm start
```

### Linux, macOS, or Git Bash

```bash
TEST_API_KEY="dummy-local-value" npm start
```

Open:

```text
http://localhost:8080
```

Expected response:

```json
{
  "application": "Cloud Run Secret Manager POC",
  "status": "running",
  "secretLoaded": true,
  "message": "The secret was injected successfully. Its value is not displayed."
}
```

## Deploy using the GCP Console

Use only a dummy value in your personal project.

### 1. Create or select a test project

Example project name:

```text
cloud-run-secret-poc
```

Make sure billing is enabled.

### 2. Enable APIs

In **APIs & Services → Library**, enable:

- Cloud Run Admin API
- Cloud Build API
- Artifact Registry API
- Secret Manager API

### 3. Upload the project to a private GitHub repository

Do not add a real `.env` file. The provided `.gitignore` prevents `.env` files from being tracked.

Commit these files:

```bash
git init
git add .
git commit -m "feat: add Cloud Run Secret Manager POC"
```

Then push the repository to GitHub.

### 4. Deploy the initial Cloud Run service

In the GCP Console:

1. Open **Cloud Run**
2. Click **Connect repository**
3. Select **Cloud Build**
4. Connect your GitHub repository
5. Select this repository and branch
6. Build type: **Dockerfile**
7. Service name: `secret-poc`
8. Select a nearby region
9. For this personal test, allow unauthenticated access
10. Create the service

The first revision will work, but it will report:

```json
"secretLoaded": false
```

### 5. Create the test secret

Open **Security → Secret Manager**:

1. Click **Create secret**
2. Name: `test-api-key`
3. Secret value: use a dummy value such as `dummy-value-for-poc`
4. Click **Create secret**

Never use a company or production credential in this personal project.

### 6. Find the Cloud Run runtime service account

Open:

**Cloud Run → secret-poc → Security**

Note the service account used by the service.

For a learning POC, this might be the default Compute Engine service account. In real company environments, use a dedicated least-privilege service account.

### 7. Grant access only to this secret

Open:

**Secret Manager → test-api-key → Permissions**

1. Click **Grant access**
2. Add the Cloud Run runtime service-account email
3. Select **Secret Manager Secret Accessor**
4. Save

Role:

```text
roles/secretmanager.secretAccessor
```

Granting access on the individual secret is safer than granting access to every secret in the project.

### 8. Inject the secret into Cloud Run

Open:

**Cloud Run → secret-poc → Edit and deploy new revision**

Then:

1. Open **Containers**
2. Open **Variables & Secrets**
3. Click **Reference a secret**
4. Environment variable: `TEST_API_KEY`
5. Secret: `test-api-key`
6. Version: `1`
7. Deploy

### 9. Verify

Open the Cloud Run URL.

Expected result:

```json
{
  "application": "Cloud Run Secret Manager POC",
  "status": "running",
  "secretLoaded": true,
  "message": "The secret was injected successfully. Its value is not displayed."
}
```

Also open:

```text
https://YOUR-CLOUD-RUN-URL/health
```

Expected:

```json
{
  "status": "healthy"
}
```

### 10. Test secret rotation

1. Open **Secret Manager → test-api-key**
2. Add a new secret version with another dummy value
3. Edit the Cloud Run service
4. Change the referenced version from `1` to `2`
5. Deploy a new revision
6. Confirm the service remains healthy

The application output will remain the same because it intentionally does not display the secret value.

### 11. Test rollback

1. Open the Cloud Run service
2. Open **Revisions**
3. Select the previous working revision
4. Manage traffic and send 100% traffic back to it

This demonstrates a safe rollback workflow before touching a real environment.

## Optional gcloud commands

Replace the placeholders before running:

```bash
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  secretmanager.googleapis.com
```

Create the dummy secret:

```bash
printf "dummy-value-for-poc" | \
gcloud secrets create test-api-key \
  --data-file=-
```

Deploy from source:

```bash
gcloud run deploy secret-poc \
  --source . \
  --region YOUR_REGION \
  --allow-unauthenticated
```

Find the service account in the Cloud Run console, then grant secret-level access:

```bash
gcloud secrets add-iam-policy-binding test-api-key \
  --member="serviceAccount:YOUR_RUNTIME_SERVICE_ACCOUNT" \
  --role="roles/secretmanager.secretAccessor"
```

Attach the secret to Cloud Run:

```bash
gcloud run services update secret-poc \
  --region YOUR_REGION \
  --update-secrets="TEST_API_KEY=test-api-key:1"
```

## What this POC teaches

1. The secret value stays in Secret Manager.
2. The repository and Docker image contain no secret value.
3. Cloud Run injects the secret at runtime.
4. The runtime service account controls access through IAM.
5. Each secret can be versioned and rotated.
6. A failed revision can be rolled back.
