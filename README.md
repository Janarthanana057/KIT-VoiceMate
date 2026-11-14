# KIT VoiceMate — MVP foundation

A FastAPI-backed prototype for the Knotopian Institute of Technology voice assistant hackathon.

## Setup (Windows PowerShell)

```powershell
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `.env` and add your own KIT participant key. Never commit `.env`.

## Run

```powershell
uvicorn app.main:app --reload
```

Open http://127.0.0.1:8000

## Implemented in this foundation

- Public college profile and course data fetched from the real KIT API.
- Student/teacher login through the real KIT API.
- Server-side in-memory session mapping; the KIT JWT is not placed in browser storage.
- Student attendance retrieval.
- Leave/medical leave/on-duty request endpoint integration.
- Teacher pending requests, approve and reject endpoint integration.
- Basic public landing page.

## Current limitations

- Voice recording, speech-to-text, LLM orchestration, TTS and persistent conversation history are not implemented yet.
- Session storage is in memory and is suitable only for a single-instance hackathon MVP. Move sessions to a persistent server-side store before scaling.
- This is a starter prototype, not a production-ready authentication system.
