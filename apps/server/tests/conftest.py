import os

# 내 PC의 .env보다 먼저 정해, 테스트가 실제 Supabase를 부르지 않게 합니다.
os.environ["AI_LOGIN"] = "off"
os.environ.pop("VERCEL", None)
