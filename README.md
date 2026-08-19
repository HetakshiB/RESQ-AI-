# ResQ AI - Real-Time Emergency Call Analysis and Prioritization

ResQ AI is an intelligent emergency-call triage platform for 112-style control rooms. It automates call understanding, extracts critical details, classifies urgency using deep learning, and streams live updates to dispatcher dashboards.

## Table of Contents

1. [Overview](#overview)
2. [Problem Statement](#problem-statement)
3. [Core Features](#core-features)
4. [System Architecture](#system-architecture)
5. [How the System Works](#how-the-system-works)
6. [Tech Stack](#tech-stack)
7. [Project Structure](#project-structure)
8. [Requirements](#requirements)
9. [Environment Variables](#environment-variables)
10. [Setup Guide](#setup-guide)
11. [Run Guide](#run-guide)
12. [Usage Guide](#usage-guide)
13. [API Endpoints](#api-endpoints)
14. [Data and Priority Model](#data-and-priority-model)
15. [Troubleshooting](#troubleshooting)
16. [Demo](#demo)
17. [Limitations](#limitations)
18. [Future Scope](#future-scope)
19. [Team](#team)

## Overview

ResQ AI reduces emergency response delay by converting incoming voice calls into structured, actionable incident records in near real time.

The platform:

- Receives emergency calls through Twilio voice webhooks.
- Builds a live call transcript through speech capture.
- Uses an LLM pipeline to extract emergency type, location, caller name, and callback number.
- Assigns priority level L1 to L5 using a transformer-based classifier with keyword safety overrides.
- Streams active and resolved incidents to dispatcher and government dashboards via Socket.IO.
- Persists all call records in SQLite for monitoring, audit, and analytics.

## Problem Statement

Traditional emergency workflows are often delayed by manual triage and incomplete first-pass information capture. Typical pain points include:

- Slow operator data entry during peak load.
- Inconsistent prioritization across call handlers.
- Missing location/caller details during stressful interactions.
- Delays in dispatch handoff and decision-making.

These delays can directly impact outcomes in life-threatening situations.

## Core Features

- Real-time emergency call handling with Twilio.
- AI-assisted extraction of key incident metadata.
- Deep-learning priority scoring (L1 to L5).
- Rule-based fallback priority assignment if ML is unavailable.
- Live dispatcher dashboard for active and resolved cases.
- Government monitoring dashboard with map and location filters.
- Geocoding and reverse geocoding with OpenStreetMap/Nominatim.
- Structured call summaries for dispatcher handoff.
- Manual resolve flow to keep operator control over closure.
- SQLite persistence with status and timestamp tracking.

## System Architecture

High-level flow:

Call -> Twilio Webhook -> Node/Express Backend -> AI Extraction + Priority Engine -> SQLite + Socket.IO -> React Dashboards

Components:

- Voice ingress: Twilio webhooks (`/transcribe`, `/respond`, `/twilio/status`).
- Backend orchestration: Express + in-memory call state + AI orchestration.
- AI reasoning: Ollama endpoint for extraction and dialogue generation.
- Priority engine: `@huggingface/transformers` zero-shot classification + fallback rules.
- Location intelligence: Nominatim geocoding and India-specific location parsing fallback.
- Persistence: SQLite (`emergency_calls.db`).
- UI: React dashboards for dispatcher and government views.

## How the System Works

### 1. Call Intake

- Twilio sends incoming call webhook to `POST /transcribe`.
- System initializes per-call state and asks the caller for emergency details.

### 2. Conversational Data Capture

- Backend continues call flow through `POST /respond` with speech gathering.
- Transcript is appended incrementally as caller and dispatcher turns progress.
- System extracts in sequence:
  - Emergency type
  - Location
  - Caller name
  - Callback number

### 3. AI + Priority Classification

- Emergency text is classified into urgency levels using a transformer model.
- Critical keyword override ensures life-threatening incidents are pushed to L1.
- If model inference fails, a deterministic keyword-based fallback classifier is used.

### 4. Location Enrichment

- Caller-provided text location is geocoded when possible.
- GPS payloads can be posted to `POST /location` for higher precision.
- City/district/state are parsed and normalized for dashboard filtering.

### 5. Live Dispatch View

- Active incidents are broadcast over Socket.IO (`call progress event`).
- Operators review cards by priority and manually resolve when action is complete.
- Resolved incidents are moved to history and enriched with final summary text.

### 6. Government Monitoring View

- Filterable, map-based overview by state/district/city/priority/status.
- Aggregates: total cases, priority distribution, top locations, and map markers.

## Tech Stack

### Frontend

- React 18
- React Router
- Tailwind CSS
- Leaflet + React Leaflet
- Socket.IO client

### Backend

- Node.js + Express
- Socket.IO
- better-sqlite3
- Twilio SDK
- Axios

### AI/ML

- Ollama (LLM inference endpoint)
- `@huggingface/transformers` (zero-shot text classification)

### Mapping

- OpenStreetMap (tiles)
- Nominatim (forward and reverse geocoding)

## Project Structure

```text
.
|-- index_clean.js              # Main backend server and AI call orchestration
|-- priorityML.js               # ML-based priority classification + fallback logic
|-- locationParser.js           # City/district/state parsing and hierarchy helpers
|-- emergency_calls.db          # SQLite database file
|-- src/
|   |-- App.jsx                 # Routes: dispatcher and government dashboards
|   |-- components/
|   |   |-- Content.js          # Dispatcher live feed and resolve actions
|   |   |-- GovernmentDashboard.js
|   |   |-- PriorityCards.js
|   |-- sections/
|   |   |-- Main.js
|-- public/
|-- build/
```

## Requirements

Minimum environment:

- Node.js 18 or newer
- npm 9 or newer
- Windows/macOS/Linux

External services/tools:

- Ollama running locally or remotely (required for LLM extraction/dialogue)
- Twilio account + voice-enabled number (required for real call flow)
- ngrok (or equivalent tunnel) for local webhook testing
- Internet access for OpenStreetMap/Nominatim geocoding

Optional:

- Google/Deepgram credentials if you extend speech pipeline beyond current Twilio speech gather flow

## Environment Variables

Create a `.env` file at the project root.

```env
# Backend
OLLAMA_API=http://localhost:11434/api/generate
OLLAMA_MODEL=neural-chat

# Frontend (CRA uses REACT_APP_ prefix)
REACT_APP_BACKEND_URL=http://localhost:3001
```

Notes:

- If backend port changes, update `REACT_APP_BACKEND_URL` accordingly.

## Setup Guide

### 1. Clone and Install

```bash
git clone https://github.com/CoderS04/ResQ-AI-Code-Blue-Crew.git
cd ResQ-AI-Code-Blue-Crew
npm install
```

### 2. Configure Environment

- Add `.env` using the template above.

### 3. Start Ollama

Ensure Ollama is installed and running, then pull the model used by default:

```bash
ollama pull neural-chat
```

If you use a different model, update `OLLAMA_MODEL`.

### 4. Configure Twilio Webhooks (for live calling)

- Start tunnel to backend port:

```bash
ngrok http 3001
```

- In Twilio phone number configuration:
  - Voice webhook (A call comes in): `POST https://<your-ngrok-domain>/transcribe`
  - Status callback: `POST https://<your-ngrok-domain>/twilio/status`

## Run Guide

Open two terminals.

### Terminal 1: Backend

```bash
node index_clean.js
```

Expected log:

- Backend listening on port `3001` (or next free port).

### Terminal 2: Frontend

```bash
npm start
```

Default URLs:

- Dispatcher dashboard: `http://localhost:3000/`
- Government dashboard: `http://localhost:3000/government`

## Usage Guide

### Dispatcher Workflow

1. Receive a live call through Twilio webhook.
2. Observe real-time card creation in the dispatcher dashboard.
3. Verify extracted fields and assigned priority.
4. Continue handling response actions.
5. Click resolve when incident handling is complete.

### Government Monitoring Workflow

1. Open `/government` route.
2. Filter by state, district, city, priority, and status.
3. Inspect map markers and case list.
4. Open incident details for transcript and metadata.

### Testing Without Twilio (limited)

- You can call backend REST endpoints to inspect active/resolved data.
- Full conversational voice loop requires Twilio webhook invocation.

## API Endpoints

Primary backend endpoints:

- `GET /transcribe` - health/help message for webhook endpoint.
- `POST /transcribe` - Twilio call entrypoint.
- `POST /respond?callId=<id>` - conversational step handler.
- `POST /twilio/status` - Twilio status callbacks.
- `POST /location` - caller GPS update for a call.
- `GET /api/calls` - active calls (dispatcher feed).
- `GET /api/calls/active` - active calls with metadata.
- `GET /api/calls/resolved` - resolved call records.
- `POST /api/calls/:id/resolve` - manually resolve an incident.
- `GET /api/government/locations` - location hierarchy.
- `GET /api/government/calls` - filtered calls for gov dashboard.
- `GET /api/government/stats` - dashboard statistics + map payload.
- `GET /api/government/calls/:id` - detailed call record.

Socket events:

- `call progress event` - emitted for in-progress updates.
- `call resolved` - emitted when an incident is marked resolved.

## Data and Priority Model

### Stored Incident Fields

Each call record persists:

- `id`, `emergency`, `name`, `location`, `number`, `transcript`
- `priority`, `status`, `inProgress`
- `coordinates`, `city`, `district`, `state`, `country`
- `call_summary`, `created_at`, `resolved_at`

### Priority Levels

- L1 (Priority 1): Immediate life-threatening emergencies.
- L2 (Priority 2): Urgent high-risk incidents.
- L3 (Priority 3): Semi-urgent response.
- L4 (Priority 4): Non-urgent operational cases.
- L5 (Priority 5): Informational/low-impact calls.

The system uses ML-first classification and falls back to rule-based logic if needed.

## Troubleshooting

### Backend does not start

- Check Node.js version.
- Ensure dependencies are installed with `npm install`.
- Verify `.env` format.

### Ollama errors or empty AI responses

- Confirm Ollama service is running.
- Validate `OLLAMA_API` and `OLLAMA_MODEL`.
- Pull the model if missing (`ollama pull neural-chat`).

### Frontend not receiving live updates

- Ensure backend is running and reachable.
- Verify `REACT_APP_BACKEND_URL` points to backend port.
- Check browser console for Socket.IO connection errors.

### Twilio call fails

- Verify ngrok tunnel is active.
- Ensure Twilio webhooks point to `/transcribe` and `/twilio/status`.
- Confirm webhook method is `POST`.

### Map/location missing

- Some calls may not include usable location text.
- Nominatim requests can fail due to network/rate limits.
- Use `POST /location` with GPS coordinates where available.

## Demo

Demo video:
https://drive.google.com/file/d/1D4eotLiLN8bkipqZqC_SVWux-qnXroC1/view

## Limitations

- AI extraction and classification are probabilistic, not perfect.
- Speech quality/noise can reduce transcription quality.
- Geocoding accuracy depends on location detail quality.
- Requires stable network for webhook and map/geocode services.

## Future Scope

- Multilingual support for Indian languages.
- Emotion/stress detection from voice features.
- Fake/prank call detection.
- Integration with state and national emergency grids.
- Enhanced responder ETA and resource recommendation engine.

## Team

Code Blue Crew

- Jyotiraditya Bhosale
- Samruddha Barhanpurkar
- Kritika Bhartiya
- Neel Ballare