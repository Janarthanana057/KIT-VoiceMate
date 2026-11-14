# KIT VoiceMate 🎙️

**An AI-powered voice assistant for Knotopian Institute of Technology (KIT).**

KIT VoiceMate is a college assistant that helps visitors, students and teachers access college information and services through a simple chat and voice interface.

The idea behind this project is simple: instead of searching through different pages or manually handling routine requests, users can interact with one assistant to get the information they need.

## 🚀 Features

### Public Assistant
- Ask questions about KIT, courses and admissions.
- Get answers using an AI-powered chatbot.
- Speak instead of typing using voice input.
- Hear responses through text-to-speech.

### Student Dashboard
- Secure student login through the KIT API.
- View personal profile and attendance.
- Check subject-wise attendance.
- View enrolled subjects and timetable.
- Submit personal leave, medical leave and on-duty requests.
- Track submitted requests and their approval status.

### Teacher Dashboard
- Teacher authentication.
- View pending student requests.
- Approve or reject leave and on-duty applications.

## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| Backend | Python, FastAPI |
| Frontend | HTML, CSS, JavaScript |
| AI | Groq LLM |
| Speech-to-Text | Groq Whisper |
| Text-to-Speech | Browser SpeechSynthesis |
| HTTP Client | HTTPX |
| College Data | Existing KIT API |

## 🏗️ How It Works

1. A visitor asks a question through text or voice.
2. Voice recordings are transcribed using Groq Whisper.
3. The backend retrieves verified public college information from the KIT API.
4. The AI generates a relevant response.
5. The response is displayed and can be spoken aloud.
6. Authenticated students and teachers can access their permitted services through their dashboards.

The project uses the existing KIT API for college data, authentication and request management. It does not create a separate college backend.

## 📁 Project Structure

```text
KIT-VoiceMate/
│
├── app/
│   ├── services/
│   │   └── college_service.py
│   ├── static/
│   │   ├── index.html
│   │   ├── style.css
│   │   └── app.js
│   ├── ai_service.py
│   ├── config.py
│   └── main.py
│
├── .env.example
├── .gitignore
├── requirements.txt
└── README.md
```

## ⚙️ Run Locally

### Prerequisites

- Python 3.11 or later
- Git
- KIT API participant key
- Groq API key

### 1. Clone the repository

```bash
git clone https://github.com/Janarthanana057/KIT-VoiceMate.git
cd KIT-VoiceMate
```

### 2. Create a virtual environment

**Windows PowerShell:**

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure environment variables

Create a local `.env` file using the example:

```powershell
Copy-Item .env.example .env
```

Add your own API credentials to `.env`:

```env
KIT_API_BASE_URL=https://ht.knowvally.com
KIT_PARTICIPANT_KEY=your_kit_participant_key
GROQ_API_KEY=your_groq_api_key
SESSION_COOKIE_SECURE=false
```

Never upload your `.env` file or share your API keys publicly.

### 5. Start the application

```bash
uvicorn app.main:app --reload
```

Open the application:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

## 🔐 Security and Privacy

- Public users can access public college information only.
- Student and teacher services require authentication.
- Student information is retrieved through authenticated KIT API endpoints.
- API credentials are stored in environment variables.
- The application keeps KIT authentication tokens on the server rather than browser storage.

## ⚠️ Current Limitations

- Sessions are stored in server memory and may be lost when the application restarts.
- The current implementation is a hackathon prototype, not a production-ready college management system.
- Production deployment requires HTTPS and secure session configuration.

## 🎯 Project Goal

The goal of KIT VoiceMate is to make college information and routine academic services easier to access through natural conversation.

Built as a GenAI hackathon project.

---

**Repository:** [KIT-VoiceMate](https://github.com/Janarthanana057/KIT-VoiceMate)

**Developer:** Janarthanan S.
