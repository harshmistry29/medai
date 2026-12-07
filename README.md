# MedAI — Next-Gen Medical Intelligence & Wellness Platform

MedAI is a full-stack healthcare, symptom analysis, and personal wellness platform built with the MERN stack, a Python `scikit-learn` disease prediction model, and a dual-engine AI router supporting both **Google Gemini (Cloud)** and **Ollama (Local/Offline)**.

---

## Key Features

### Patient Experience
- **Health Dashboard (`/dashboard`)**: Track appointments and longitudinal vital metrics (blood pressure, blood sugar, heart rate, cholesterol, oxygen saturation, body temperature, testosterone, weight, height, and auto-computed `latestBMI`) with interactive Recharts visualizations.
- **ML Symptom Checker (`/ai-check`)**: Evaluates 132 symptoms across 41 conditions using a pre-trained `scikit-learn` SVC model (`server/data/svc.pkl`) paired with medical reference data (`server/data/medical_info.json`) and AI-assisted guidance.
- **Doctor Discovery & Booking (`/doctors`)**: Search doctors and schedule appointments.
- **Wellness & Habit Hub (`/wellness`)**: Log daily meals and macros (`MacroTracker`), schedule workouts (`WorkoutScheduler`), track daily habits (`HabitTracker`, `HabitHeatmap`), and generate AI wellness insights and personalized daily routines.
- **Guided Gym Routine (`/gym`)**: Interactive workout timer with exercise visuals, audio cues, progress bar, and keyboard shortcuts (`Space` to play/pause, `ArrowRight` to skip, `R` to reset step, `Shift+S` to restart).
- **MediBot Assistant**: Floating AI medical chat widget accessible across authenticated views.

### Doctor Experience
- **Doctor Dashboard (`/doctor-dashboard`)**: View, search, and filter patient appointments by status or urgency, and update appointment statuses.
- **Patient Health Records (`/doctor-patients`)**: Review and update patient health profiles and biometric history.

### Platform Capabilities
- **Dual-Engine AI Router (`server/utils/gemini.js`)**:
  - **Cloud Mode (`api`)**: Uses `@google/generative-ai` with hot-reloaded multi-key rotation (`GEMINI_API_KEY`, `GEMINI_API_KEY1`, `GEMINI_API_KEY2`, ...), automatic per-key/per-model cooldown handling on quota/rate-limit errors, and model fallback (`gemini-4-hydrogen`, `gemini-3.8-flash`, `gemini-2.5-flash`, etc.).
  - **Local Mode (`local`)**: Connects to a local Ollama instance (default `http://127.0.0.1:11434`, `qwen3.5:0.8b`) for text and vision tasks, with optional cloud-to-local fallback (`AI_CLOUD_FALLBACK_TO_LOCAL=true`).
- **Multi-Theme UI**: Switch between 7 built-in themes (`Corporate`, `Midnight`, `Noir Gold`, `Soft Cloud`, `Forest Clay`, `Arctic Blue`, `Neutral`).

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 7, Tailwind CSS 4, React Router 7, Zustand, Framer Motion, Recharts, Lucide React, `@dnd-kit`, `jsPDF`, Axios |
| **Backend** | Node.js, Express 4, MongoDB, Mongoose 9, JWT (`jsonwebtoken`), `bcryptjs`, `dotenv`, `cors`, `cookie-parser` |
| **ML & AI** | Python (`scikit-learn`, `numpy`, `pandas`, `joblib`), Google Generative AI SDK (`@google/generative-ai`), Ollama HTTP API |
| **Deployment** | Netlify (`netlify.toml` for `client/dist` SPA) |

---

## Project Structure

```text
.
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── components/         # Navbar, MediBot, ThemeSwitcher, gym/, wellness/, Editor/
│   │   ├── data/gym/           # Workout routine definitions
│   │   ├── pages/              # Home, Dashboard, AISymptomCheck, DoctorSearch, Wellness, GymRoutine, DoctorDashboard, DoctorPatients, Login, Register
│   │   ├── store/              # Zustand stores (useStore.js, gym/workoutStore.js)
│   │   └── utils/gym/          # Timer engine & audio cues
│   └── package.json
├── server/                     # Express + MongoDB backend
│   ├── data/                   # svc.pkl (ML model) & medical_info.json
│   ├── middleware/             # JWT auth & role-based access middleware
│   ├── models/                 # User, Doctor, Appointment, HealthProfile, Diet, Workout, Block
│   ├── routes/                 # auth, doctors, appointments, ai, wellness, health
│   ├── scripts/                # free-port.js, list_models.js
│   ├── utils/                  # gemini.js (AI router), predict_bridge.py (Python ML bridge)
│   ├── requirements.txt        # Python ML dependencies
│   └── server.js
├── netlify.toml                # Netlify frontend build & SPA redirect config
└── package.json                # Root workspace scripts (concurrently)
```

---

## Getting Started

### Prerequisites
- **Node.js** (v18+ recommended) and **npm**
- **MongoDB** (local instance or MongoDB Atlas URI)
- **Python 3** with `pip` (for the ML symptom prediction bridge)
- **Google Gemini API Key(s)** (for Cloud AI mode) and/or **Ollama** (for Local AI mode)

### 1. Install Dependencies

Install Node dependencies for the root, client, and server in one command:

```bash
npm run install-all
```

Install Python dependencies for the symptom prediction bridge:

```bash
pip install -r server/requirements.txt
```

### 2. Configure Environment Variables

Create `server/.env`:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/medai
JWT_SECRET=your_jwt_secret_here
CLIENT_URL=http://localhost:5173

# Cloud AI (Google Gemini) - supports multiple keys for automatic rotation
GEMINI_API_KEY=your_primary_gemini_api_key
# GEMINI_API_KEY1=your_secondary_gemini_api_key
# GEMINI_MODELS=gemini-4-hydrogen,gemini-3.8-flash,gemini-2.5-flash,gemini-2.5-flash-lite
# GEMINI_KEY_COOLDOWN_MS=600000
# MAX_GEMINI_ATTEMPTS_PER_REQUEST=3

# Local AI (Ollama)
# OLLAMA_BASE_URL=http://127.0.0.1:11434
# OLLAMA_MODEL=qwen3.5:0.8b
# OLLAMA_VISION_MODEL=qwen3.5:0.8b
# OLLAMA_TIMEOUT_MS=90000
# AI_CLOUD_FALLBACK_TO_LOCAL=false
```

Optionally create `client/.env` if your backend runs on a non-default URL (defaults to `http://localhost:5000/api`):

```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Run the Application

Start both the backend server (`localhost:5000`) and frontend dev server (`localhost:5173`) concurrently from the root directory:

```bash
npm run dev
```

Or run them individually:

```bash
# Backend only (frees port 5000 automatically before starting)
npm run dev-server

# Frontend only
npm run dev-client
```

---

## API Overview

Base URL: `http://localhost:5000/api`

| Route Group | Endpoints | Description |
| --- | --- | --- |
| `/api/auth` | `POST /register`, `POST /login` | User & doctor registration and JWT login |
| `/api/doctors` | `GET /`, `GET /:id`, `PUT /profile`, `PUT /:id/approve` | Browse doctors, update doctor profiles, admin approval |
| `/api/appointments` | `POST /`, `GET /`, `PUT /:id/status` | Book appointments and manage appointment status |
| `/api/health` | `GET /`, `POST /`, `GET /patient/:patientId`, `POST /patient/:patientId` | Patient & doctor access to biometric health profiles |
| `/api/wellness` | `GET /today`, `POST /diet`, `POST /workout`, `DELETE /diet/:mealId`, `DELETE /workout/:workoutId` | Daily nutrition, macro, and workout tracking |
| `/api/ai` | `POST /predict`, `POST /chat`, `POST /wellness-insight`, `POST /generate-plan`, `POST /analyze-image` | ML disease prediction, MediBot chat, wellness insights, routine generation, and image analysis |

---

## Deployment

The repository includes [netlify.toml](netlify.toml) configured to build and publish the React frontend:

```toml
[build]
  command = "cd client && npm install && npm run build"
  publish = "client/dist"
```

Set `VITE_API_URL` in your Netlify environment settings to point to your deployed Express backend, and add your deployed frontend origin to `CLIENT_URL` in `server/.env` for CORS.

---

## Disclaimer

MedAI is intended for informational, wellness tracking, and educational purposes only. Symptom predictions and AI-generated insights do not constitute professional medical advice, diagnosis, or treatment. Always consult a qualified healthcare provider regarding medical conditions.
