
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from analyzer import analyze_request

app = FastAPI(
    title="BriefReady AI",
    description="AI-powered project requirement intelligence system",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    "http://localhost:4173",
    "http://127.0.0.1:4173",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://briefready-frontend-hw62.onrender.com",
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class RequestInput(BaseModel):
    request: str

@app.get("/")
def home():
    return {"message": "BriefReady AI Backend is running!"}

@app.get("/health")
def health():
    return {"status": "healthy"}

@app.post("/analyze")
def analyze(data: RequestInput):
    if not data.request.strip():
        raise HTTPException(
            status_code=400,
            detail="Please enter a project request."
        )

    return analyze_request(data.request)
