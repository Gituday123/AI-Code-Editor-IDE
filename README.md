# AI Code Editor

A browser-based coding workspace built with React/Vite and a Node.js backend.

## Contents

- [Project overview](#project-overview)
- [Requirements](#requirements)
- [Run with Docker](#run-with-docker-windows-powershell)
- [Test the local app](#test-the-local-app)
- [Troubleshooting](#troubleshooting)
- [Security notes](#security-notes)

## Project overview

| Part | Port | Purpose |
| --- | ---: | --- |
| Frontend | `5173` | React/Vite web app |
| Gateway | `8000` | HTTP API and Socket.IO proxy |
| Auth service | `8001` | Firebase login and Redis sessions |
| Project service | `8002` | Project records |
| File service | `8003` | Project files and folders |
| AI service | `8004` | OpenRouter coding assistant |
| Terminal service | `8005` | Socket.IO terminal using `node-pty` |
| Payment service | `8006` | Razorpay orders and credits |

## Requirements

- Docker Desktop with Docker Compose.
- Firebase project with Google sign-in enabled.
- OpenRouter API key for AI features.
- Razorpay test keys for payment features.

## Run with Docker (Windows PowerShell)

### 1. Configure environment

Docker Compose starts the frontend, gateway, six backend services, and Redis as separate containers. It reads the existing `.env` files on your machine and injects them into the right containers:

| File | Required settings |
| --- | --- |
| `backend\gateway\.env` | `PORT=8000`, `FRONTEND_URL=http://localhost:5173`, `REDIS_URL=redis://localhost:6379`, plus `AUTH_SERVICE`, `PROJECT_SERVICE`, `FILE_SERVICE`, `AI_SERVICE`, `TERMINAL_SERVICE`, and `PAYMENT_SERVICE` set to `http://localhost:8001` through `http://localhost:8006` |
| `backend\services\auth\.env` | `PORT=8001`, `MONGODB_URI`, `REDIS_URL=redis://localhost:6379`, `NODE_ENV=development`, Firebase Admin credentials |
| `backend\services\project\.env` | `PORT=8002`, `MONGODB_URI`, `REDIS_URL=redis://localhost:6379` |
| `backend\services\file\.env` | `PORT=8003`, `MONGODB_URI`, `REDIS_URL=redis://localhost:6379` |
| `backend\services\ai\.env` | `PORT=8004`, `MONGODB_URI`, `REDIS_URL=redis://localhost:6379`, `FILE_SERVICE_URL=http://localhost:8003`, `AUTH_SERVICE=http://localhost:8001`, `OPENROUTER_API_KEY` |
| `backend\services\terminal\.env` | `PORT=8005`, `MONGODB_URI`, `REDIS_URL=redis://localhost:6379`, `FILE_SERVICE_URL=http://localhost:8003`, `PROJECT_SERVICE=http://localhost:8002`, `FRONTEND_URL=http://localhost:5173` |
| `backend\services\payment\.env` | `PORT=8006`, `MONGODB_URI`, `REDIS_URL=redis://localhost:6379`, `AUTH_SERVICE=http://localhost:8001`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` |
| `frontend\.env` | `VITE_SERVER_URL=http://localhost:8000`, `VITE_TERMINAL_SERVICE_URL=http://localhost:8000`, `VITE_FIREBASE_API_KEY` |

#### MongoDB

The six backend `.env` files are prefilled with the supplied Atlas cluster and separate database names:

| Service | Database |
| --- | --- |
| Auth | `auth` |
| Project | `project` |
| File | `file` |
| AI | `ai` |
| Terminal | `terminal` |
| Payment | `payment` |

Replace `<db_password>` in each service's `MONGODB_URI` with your Atlas database user's password. URL-encode reserved characters in the password. In Atlas, allow your machine's IP address and confirm the database user has access.

The app connects to Atlas; Docker Compose does not start a local MongoDB container.

#### Firebase and API keys

- Auth service: use a **newly issued** Firebase Admin service-account credential from the same Firebase project as the frontend. For Docker, set `FIREBASE_ADMIN_KEY_PATH` in the ignored `backend\.env` to the absolute path of that JSON file; Compose mounts it read-only into the auth container. The host-side `GOOGLE_APPLICATION_CREDENTIALS` value in `backend\services\auth\.env` is overridden inside Docker.
- Frontend: `VITE_FIREBASE_API_KEY` must belong to the same Firebase project; enable Google sign-in in Firebase.
- AI: set `OPENROUTER_API_KEY` in `backend\services\ai\.env`.
- Payments: set Razorpay **test** credentials in `backend\services\payment\.env`.
- Redis URLs must start with `redis://`. The gateway also needs `REDIS_URL` for session checks.

Never commit `.env` files or Firebase service-account JSON files.

The `.env` files contain localhost URLs for running services directly on Windows. Docker Compose overrides those with internal container addresses such as `redis` and `auth`; leave the host URLs as they are.

### 2. Build and start everything

Run this **once** from the `backend` folder:
```powershell
Set-Location backend
docker compose up --build
```

This single command builds and starts the frontend, backend services, and Redis. Keep this terminal open to see logs. To run them in the background instead:

```powershell
docker compose up --build -d
docker compose logs -f
```

The service containers use the Atlas URIs in their `.env` files. Replace `<db_password>` before starting the stack.

## Test the local app

1. Open [http://localhost:5173](http://localhost:5173).
2. Check the gateway at [http://localhost:8000/](http://localhost:8000/); it should return a JSON greeting.
3. Sign in with Google, create a project, star it, then delete it.
4. Create another project; check that its root folder and file tree load. Create and edit a file.
5. Send an AI prompt (requires a valid OpenRouter key) and open the terminal.
6. Payment testing requires valid Razorpay test keys.

Use `docker compose ps` to see container status and `docker compose logs -f auth` (replace `auth` with a service name) to inspect one service's logs.

The project currently has no automated test suite. `npm run build` in `frontend` checks the production build; the steps above test local service integration.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Redis connection error | Check `docker compose logs redis` and confirm the backend containers use the Compose-provided `redis://redis:6379` URL. |
| MongoDB authentication/connection error | Check the password, URL-encode special characters, allow your IP in Atlas, and confirm the URI's database suffix. |
| Google sign-in fails | Check the frontend Firebase API key and the auth service's Firebase Admin credential; both must use the same Firebase project. |
| AI request fails | Check `OPENROUTER_API_KEY` and the AI service's access to the file and auth service URLs. |
| Terminal does not connect | Check the gateway and terminal service are running; the frontend terminal URL should point to the gateway on port `8000`. |

## Security notes

- Treat credentials previously present in local environment and Firebase Admin files as exposed. Rotate/revoke them before use. The root `.gitignore` and `backend\.dockerignore` exclude local environment and service-account files going forward; ignore rules do not remove files already committed to Git history.
- The terminal service requires a signed-in session, project ownership and a matching `FRONTEND_URL` origin, and runs shells as an unprivileged user without the service's environment. All shells still share one container and can reach the internal services, which trust the `x-user-id` header. Do not expose the terminal to untrusted users without a per-user sandbox.
- Each terminal session starts from a fresh copy of the project's saved files.

To stop the app, press `Ctrl+C` in the foreground Compose terminal, or run `docker compose down` from `backend`. This stops the local app and Redis; Atlas data remains in your MongoDB cluster.

## Validation status

- Frontend production build succeeds; Vite warns that the JavaScript bundle is large.
- `docker compose config` and builds for all eight images succeed. The frontend container returned HTTP 200, and the terminal image loaded `node-pty`.
- The full stack has not been started against Atlas because the `.env` files still contain the `<db_password>` placeholder.
- Frontend lint currently reports existing errors and warnings.
