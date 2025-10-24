from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
import aiofiles
import os
import uuid
import json
from pathlib import Path
from typing import Dict, Optional
import asyncio

app = FastAPI(title="Croonify AI API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Directories for file storage
UPLOAD_DIR = Path("uploads")
VIDEO_DIR = Path("videos")
JOBS_FILE = Path("jobs.json")

# Create directories if they don't exist
UPLOAD_DIR.mkdir(exist_ok=True)
VIDEO_DIR.mkdir(exist_ok=True)

# In-memory job storage (would be DB in production)
jobs_db: Dict[str, dict] = {}

def load_jobs():
    """Load jobs from file"""
    global jobs_db
    if JOBS_FILE.exists():
        with open(JOBS_FILE, 'r') as f:
            jobs_db = json.load(f)

def save_jobs():
    """Save jobs to file"""
    with open(JOBS_FILE, 'w') as f:
        json.dump(jobs_db, f)

# Load jobs on startup
load_jobs()

@app.get("/api/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy"}

@app.post("/api/jobs")
async def create_job(
    audio: UploadFile = File(...),
    lyrics: str = Form(...)
):
    """Create a new video generation job"""
    try:
        # Validate audio file
        if not audio.content_type in ["audio/mpeg", "audio/wav", "audio/mp3", "audio/x-wav"]:
            raise HTTPException(status_code=400, detail="Invalid audio format. Please upload MP3 or WAV.")
        
        # Validate lyrics
        if not lyrics or len(lyrics.strip()) == 0:
            raise HTTPException(status_code=400, detail="Lyrics cannot be empty")
        
        # Generate job ID
        job_id = str(uuid.uuid4())
        
        # Save audio file
        audio_filename = f"{job_id}_{audio.filename}"
        audio_path = UPLOAD_DIR / audio_filename
        
        async with aiofiles.open(audio_path, 'wb') as f:
            content = await audio.read()
            await f.write(content)
        
        # Create job record
        job = {
            "id": job_id,
            "status": "processing",
            "audioFilename": audio_filename,
            "lyricsText": lyrics,
            "progress": 10,
            "currentStage": "Analyzing Audio",
            "createdAt": "2025-10-24T00:00:00Z"
        }
        
        jobs_db[job_id] = job
        save_jobs()
        
        # Start video generation in background
        asyncio.create_task(generate_video(job_id, str(audio_path), lyrics))
        
        return job
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error creating job: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/jobs/{job_id}")
async def get_job(job_id: str):
    """Get job status"""
    if job_id not in jobs_db:
        raise HTTPException(status_code=404, detail="Job not found")
    
    return jobs_db[job_id]

@app.get("/api/download/{job_id}")
async def download_video(job_id: str):
    """Download completed video"""
    if job_id not in jobs_db:
        raise HTTPException(status_code=404, detail="Job not found")
    
    job = jobs_db[job_id]
    
    if job["status"] != "completed":
        raise HTTPException(status_code=400, detail="Video is not ready yet")
    
    video_filename = job.get("videoFilename")
    if not video_filename:
        raise HTTPException(status_code=404, detail="Video file not found")
    
    video_path = VIDEO_DIR / video_filename
    
    if not video_path.exists():
        raise HTTPException(status_code=404, detail="Video file not found on disk")
    
    return FileResponse(
        path=str(video_path),
        media_type="video/mp4",
        filename=f"karaoke_{job_id}.mp4"
    )

async def generate_video(job_id: str, audio_path: str, lyrics: str):
    """Generate karaoke video (background task)"""
    try:
        # Update job status
        jobs_db[job_id]["status"] = "analyzing"
        jobs_db[job_id]["progress"] = 25
        jobs_db[job_id]["currentStage"] = "Analyzing Audio"
        save_jobs()
        
        await asyncio.sleep(2)  # Simulate audio analysis
        
        # Sync lyrics
        jobs_db[job_id]["status"] = "syncing"
        jobs_db[job_id]["progress"] = 50
        jobs_db[job_id]["currentStage"] = "Syncing Lyrics"
        save_jobs()
        
        await asyncio.sleep(2)  # Simulate lyrics sync
        
        # Generate video
        jobs_db[job_id]["status"] = "generating"
        jobs_db[job_id]["progress"] = 75
        jobs_db[job_id]["currentStage"] = "Generating Video"
        save_jobs()
        
        # Here we would call the actual video generation
        # For now, create a placeholder
        video_filename = f"{job_id}_karaoke.mp4"
        video_path = VIDEO_DIR / video_filename
        
        # Import video generation module
        from .video_generator import create_karaoke_video
        
        # Generate the video
        success = await create_karaoke_video(
            audio_path=audio_path,
            lyrics=lyrics,
            output_path=str(video_path)
        )
        
        if success:
            jobs_db[job_id]["status"] = "completed"
            jobs_db[job_id]["progress"] = 100
            jobs_db[job_id]["currentStage"] = "Complete"
            jobs_db[job_id]["videoFilename"] = video_filename
        else:
            raise Exception("Video generation failed")
            
        save_jobs()
        
    except Exception as e:
        print(f"Error generating video: {e}")
        jobs_db[job_id]["status"] = "failed"
        jobs_db[job_id]["errorMessage"] = str(e)
        save_jobs()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
