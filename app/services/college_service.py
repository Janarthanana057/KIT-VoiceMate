import httpx
from app.config import KIT_API_BASE_URL, KIT_PARTICIPANT_KEY

class CollegeAPIError(Exception):
    def __init__(self, status_code: int, detail):
        self.status_code = status_code
        self.detail = detail
        super().__init__(str(detail))

class CollegeService:
    def __init__(self):
        if not KIT_PARTICIPANT_KEY:
            raise RuntimeError("KIT_PARTICIPANT_KEY is missing. Add it to your local .env file.")
        self.base_url = KIT_API_BASE_URL
        self.headers = {"X-Participant-Key": KIT_PARTICIPANT_KEY}

    async def my_requests(self, token: str):
        return await self.request(
            "GET",
            "/v1/me/requests",
            token=token
        )


    async def subjects(self, token: str):
        return await self.request(
            "GET",
            "/v1/me/subjects",
            token=token
        )

    async def timetable(self, token: str):
        return await self.request(
            "GET",
            "/v1/me/timetable",
            token=token
        )
    async def request(self, method: str, path: str, *, token: str | None = None,
                      json: dict | None = None, params: dict | None = None,
                      idempotency_key: str | None = None):
        headers = dict(self.headers)
        if token:
            headers["Authorization"] = f"Bearer {token}"
        if idempotency_key:
            headers["Idempotency-Key"] = idempotency_key
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.request(
                method, f"{self.base_url}{path}", headers=headers,
                json=json, params=params
            )
        try:
            body = response.json()
        except ValueError:
            body = {"message": response.text[:500]}
        if response.is_error:
            raise CollegeAPIError(response.status_code, body)
        return body

    async def health(self):
        return await self.request("GET", "/v1/health")

    async def college(self):
        return await self.request("GET", "/v1/college")

    async def courses(self):
        return await self.request("GET", "/v1/courses")

    async def login(self, login_id: str, password: str):
        return await self.request("POST", "/v1/auth/login",
                                  json={"login_id": login_id, "password": password})

    async def me(self, token: str):
        return await self.request("GET", "/v1/me", token=token)

    async def attendance(self, token: str):
        return await self.request("GET", "/v1/me/attendance", token=token)

    async def create_request(self, token: str, payload: dict, idempotency_key: str):
        return await self.request("POST", "/v1/me/requests", token=token,
                                  json=payload, idempotency_key=idempotency_key)

    async def teacher_requests(self, token: str, status: str = "pending"):
        return await self.request("GET", "/v1/teacher/requests", token=token,
                                  params={"status": status})

    async def approve(self, token: str, request_id: int, comment: str | None = None):
        payload = {"comment": comment} if comment else {}
        return await self.request("POST", f"/v1/teacher/requests/{request_id}/approve",
                                  token=token, json=payload)

    async def reject(self, token: str, request_id: int, reason: str):
        return await self.request("POST", f"/v1/teacher/requests/{request_id}/reject",
                                  token=token, json={"reason": reason})
