import os
from dotenv import load_dotenv

load_dotenv()

KIT_API_BASE_URL = os.getenv("KIT_API_BASE_URL", "https://ht.knowvally.com").rstrip("/")
KIT_PARTICIPANT_KEY = os.getenv("KIT_PARTICIPANT_KEY", "")
SESSION_COOKIE_SECURE = os.getenv("SESSION_COOKIE_SECURE", "false").lower() == "true"
