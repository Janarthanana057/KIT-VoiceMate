from app.config import SESSION_COOKIE_SECURE
from uuid import uuid4
from fastapi import FastAPI, HTTPException, Request, Response, UploadFile, File
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from app.services.college_service import CollegeService, CollegeAPIError
from app.ai_service import KITAIService

app = FastAPI(title="KIT VoiceMate", version="0.1.0")
# Prototype session store. For a single Render instance this is sufficient for the MVP.
# Sessions are opaque random IDs; KIT JWTs remain on the server, not in browser storage.
sessions: dict[str, dict] = {}

class LoginBody(BaseModel):
    login_id: str = Field(min_length=1, max_length=80)
    password: str = Field(min_length=1, max_length=200)

class RequestBody(BaseModel):
    type: str
    from_date: str
    to_date: str
    reason: str = Field(min_length=3, max_length=1000)
    half_day: bool = False
    event_name: str | None = None

def kit():
    try:
        return CollegeService()
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))

def current_session(request: Request):
    sid = request.cookies.get("kit_session")
    data = sessions.get(sid or "")
    if not data:
        raise HTTPException(status_code=401, detail="Please log in first.")
    return data

def call_error(e: CollegeAPIError):
    raise HTTPException(status_code=e.status_code, detail=e.detail)

@app.get("/api/health")
async def health():
    return {"status": "ok", "app": "KIT VoiceMate"}

@app.get("/api/college")
async def college():
    try:
        return await kit().college()
    except CollegeAPIError as e:
        call_error(e)

@app.get("/api/courses")
async def courses():
    try:
        return await kit().courses()
    except CollegeAPIError as e:
        call_error(e)
@app.post("/api/login")
async def login(body: LoginBody, response: Response):
    try:
        result = await kit().login(body.login_id, body.password)
    except CollegeAPIError as e:
        call_error(e)

    sid = uuid4().hex
    sessions[sid] = {
        "token": result["access_token"],
        "user": result["user"]
    }

    response.set_cookie(
        key="kit_session",
        value=sid,
        httponly=True,
        samesite="lax",
        secure=SESSION_COOKIE_SECURE,
        max_age=8 * 60 * 60
    )

    return {
        "user": result["user"],
        "message": "Login successful"
    }

@app.post("/api/logout")
async def logout(request: Request, response: Response):
    sid = request.cookies.get("kit_session")
    if sid:
        sessions.pop(sid, None)
    response.delete_cookie("kit_session")
    return {"message": "Logged out"}

@app.get("/api/me")
async def me(request: Request):
    session = current_session(request)
    try:
        return await kit().me(session["token"])
    except CollegeAPIError as e:
        call_error(e)

@app.get("/api/attendance")
async def attendance(request: Request):
    session = current_session(request)
    if session["user"].get("role") != "student":
        raise HTTPException(status_code=403, detail="Student access only.")
    try:
        return await kit().attendance(session["token"])
    except CollegeAPIError as e:
        call_error(e)
@app.get("/api/subjects")
async def subjects(request: Request):
    session = current_session(request)
    try:
        return await kit().subjects(session["token"])
    except CollegeAPIError as e:
        call_error(e)


@app.get("/api/timetable")
async def timetable(request: Request):
    session = current_session(request)
    try:
        return await kit().timetable(session["token"])
    except CollegeAPIError as e:
        call_error(e)

@app.post("/api/requests")
async def create_request(body: RequestBody, request: Request):
    session = current_session(request)
    if session["user"].get("role") != "student":
        raise HTTPException(status_code=403, detail="Student access only.")
    if body.type not in {"personal_leave", "medical_leave", "on_duty"}:
        raise HTTPException(status_code=400, detail="Unsupported request type.")
    if body.type == "on_duty" and not body.event_name:
        raise HTTPException(status_code=400, detail="event_name is required for on-duty requests.")
    try:
        return await kit().create_request(
            session["token"], body.model_dump(),
            idempotency_key=uuid4().hex
        )
    except CollegeAPIError as e:
        call_error(e)

@app.get("/api/requests")
async def my_requests(request: Request):
    session = current_session(request)
    try:
        return await kit().my_requests(session["token"])
    except CollegeAPIError as e:
        call_error(e)

@app.get("/api/teacher/requests")
async def teacher_requests(request: Request, status: str = "pending"):
    session = current_session(request)
    if session["user"].get("role") != "teacher":
        raise HTTPException(status_code=403, detail="Teacher access only.")
    try:
        return await kit().teacher_requests(session["token"], status)
    except CollegeAPIError as e:
        call_error(e)

@app.post("/api/teacher/requests/{request_id}/approve")
async def approve(request_id: int, request: Request):
    session = current_session(request)
    if session["user"].get("role") != "teacher":
        raise HTTPException(status_code=403, detail="Teacher access only.")
    try:
        return await kit().approve(session["token"], request_id)
    except CollegeAPIError as e:
        call_error(e)

@app.post("/api/teacher/requests/{request_id}/reject")
async def reject(request_id: int, body: dict, request: Request):
    session = current_session(request)
    if session["user"].get("role") != "teacher":
        raise HTTPException(status_code=403, detail="Teacher access only.")
    reason = str(body.get("reason", "")).strip()
    if not reason:
        raise HTTPException(status_code=400, detail="A rejection reason is required.")
    try:
        return await kit().reject(session["token"], request_id, reason)
    except CollegeAPIError as e:
        call_error(e)

class PublicChatBody(BaseModel):
    question: str = Field(min_length=1, max_length=1000)


@app.post("/api/public/chat")
async def public_chat(body: PublicChatBody):
    try:
        ai = KITAIService()
        answer = await ai.answer_public_question(body.question)
        return {"answer": answer}

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    except CollegeAPIError as e:
        call_error(e)

    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))

    except Exception as e:
        print("PUBLIC CHAT ERROR:", repr(e))
        raise HTTPException(
            status_code=502,
            detail="The AI service is temporarily unavailable. Please try again."
        )




@app.post("/api/public/transcribe")
async def public_transcribe(audio: UploadFile = File(...)):
    try:
        allowed_types = {
            "audio/webm",
            "audio/wav",
            "audio/x-wav",
            "audio/mpeg",
            "audio/mp4",
            "audio/ogg"
        }


        content_type = (audio.content_type or "").split(";")[0].strip().lower()

        if content_type not in allowed_types:
            print("UNSUPPORTED AUDIO TYPE:", audio.content_type)
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported audio format: {audio.content_type}"
            )

        audio_bytes = await audio.read()

        if len(audio_bytes) > 25 * 1024 * 1024:
            raise HTTPException(
                status_code=413,
                detail="Audio file must be smaller than 25 MB."
            )

        ai = KITAIService()

        transcript = await ai.transcribe_audio(
            audio_bytes,
            audio.filename or "recording.webm"
        )

        return {"transcript": transcript}

    except HTTPException:
        raise

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))

    except Exception as e:
        print("WHISPER ERROR:", repr(e))
        raise HTTPException(
            status_code=502,
            detail="Speech recognition is temporarily unavailable."
        )


# Keep this as the final route registration.
app.mount("/", StaticFiles(directory="app/static", html=True), name="static")
