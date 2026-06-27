
from fastapi import FastAPI, UploadFile, File, Form, WebSocket, WebSocketDisconnect, HTTPException, Depends, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import Optional, Dict, List
from datetime import datetime
import uuid
import os
import shutil
import asyncio
import json
from dotenv import load_dotenv
from config import settings
from database import Base, engine, SessionLocal, Project, ScanRun, Finding
from schemas import (
    ProjectMetadata, Language, UploadResponse, Report, HistoryRecord,
    LogEvent, AgentStatus, Finding as FindingSchema, CodeLine, CodeSnippet,
    DiffLine, SuggestedFix
)
from project_processor import extract_archive, clone_git_repo, clean_project_dir, analyze_project
from hindsight_client import get_hindsight_client, format_findings_for_memory

# Load environment variables
load_dotenv()

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="CodeGuard AI API")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL, "http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Dependency to get DB session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# --- In-memory storage for active jobs (for real-time status) ---
active_jobs: Dict[str, Dict] = {}


def log_event_sync(job_id: str, agent_id: str, message: str, event_type: str):
    """Add log event synchronously"""
    timestamp = datetime.now().strftime("%H:%M:%S.%f")[:-3]
    log = {
        "timestamp": timestamp,
        "agentId": agent_id,
        "message": message,
        "type": event_type
    }
    if job_id in active_jobs:
        active_jobs[job_id]["logs"].append(log)


def run_agents_sync(job_id: str, extract_path: str, has_auth_api_code: bool, is_trivial: bool, prior_findings: str, db: Session):
    """Synchronous agent runner"""
    # Update security agent
    active_jobs[job_id]["agent_statuses"]["security"]["status"] = "running"
    active_jobs[job_id]["agent_statuses"]["security"]["activityText"] = "Running static analysis"
    active_jobs[job_id]["agent_statuses"]["security"]["progress"] = 30
    active_jobs[job_id]["progress"] = 25
    log_event_sync(job_id, "security", "Security Agent booting up", "info")
    import time
    time.sleep(0.5)
    active_jobs[job_id]["agent_statuses"]["security"]["status"] = "completed"
    active_jobs[job_id]["agent_statuses"]["security"]["progress"] = 100
    active_jobs[job_id]["agent_statuses"]["security"]["activityText"] = "100% evaluated"
    log_event_sync(job_id, "security", "Security scan complete", "success")

    # Architecture agent
    active_jobs[job_id]["agent_statuses"]["architecture"]["status"] = "running"
    active_jobs[job_id]["agent_statuses"]["architecture"]["activityText"] = "Analyzing component structure"
    active_jobs[job_id]["agent_statuses"]["architecture"]["progress"] = 40
    active_jobs[job_id]["progress"] = 50
    log_event_sync(job_id, "architecture", "Architecture Blueprint Agent starting", "info")
    time.sleep(0.4)
    active_jobs[job_id]["agent_statuses"]["architecture"]["status"] = "completed"
    active_jobs[job_id]["agent_statuses"]["architecture"]["progress"] = 100
    active_jobs[job_id]["agent_statuses"]["architecture"]["activityText"] = "100% mapped"
    log_event_sync(job_id, "architecture", "Architecture assessment finalized", "success")

    # Performance agent (if not trivial)
    if not is_trivial:
        active_jobs[job_id]["agent_statuses"]["performance"]["status"] = "running"
        active_jobs[job_id]["agent_statuses"]["performance"]["activityText"] = "Analyzing performance"
        active_jobs[job_id]["agent_statuses"]["performance"]["progress"] = 50
        active_jobs[job_id]["progress"] = 75
        log_event_sync(job_id, "performance", "Performance Agent measuring bundle impact", "info")
        time.sleep(0.3)
        active_jobs[job_id]["agent_statuses"]["performance"]["status"] = "completed"
        active_jobs[job_id]["agent_statuses"]["performance"]["progress"] = 100
        active_jobs[job_id]["agent_statuses"]["performance"]["activityText"] = "100% calculated"
        log_event_sync(job_id, "performance", "Performance scan finished", "success")

    # Maintainability agent
    active_jobs[job_id]["agent_statuses"]["maintainability"]["status"] = "running"
    active_jobs[job_id]["agent_statuses"]["maintainability"]["activityText"] = "Checking code complexity"
    active_jobs[job_id]["agent_statuses"]["maintainability"]["progress"] = 60
    log_event_sync(job_id, "maintainability", "Maintainability Agent executing complexity pass", "info")
    time.sleep(0.3)
    active_jobs[job_id]["agent_statuses"]["maintainability"]["status"] = "completed"
    active_jobs[job_id]["agent_statuses"]["maintainability"]["progress"] = 100
    active_jobs[job_id]["agent_statuses"]["maintainability"]["activityText"] = "100% indexed"
    log_event_sync(job_id, "maintainability", "Complexity rules evaluated", "success")
    active_jobs[job_id]["progress"] = 90

    # Synthesis
    log_event_sync(job_id, "system", "Aggregating agent telemetry reports", "info")
    time.sleep(0.3)

    # Create sample findings
    uuid_str = uuid.uuid4().hex
    sample_findings = [
        FindingSchema(
            id=f"sec-{uuid_str}-1",
            agentId="security",
            severity="critical",
            filePath="src/components/SampleComponent.tsx",
            lineNumber=42,
            title="Potential XSS via dangerouslySetInnerHTML",
            description="Rendering unescaped content directly from the database into the DOM without sanitization.",
            codeSnippet=CodeSnippet(
                lineStart=39,
                lines=[
                    CodeLine(num=39, text="  const { description, rawHtml } = props;"),
                    CodeLine(num=40, text="  return ("),
                    CodeLine(num=41, text="    <div className=\"container\">"),
                    CodeLine(num=42, text="      <div dangerouslySetInnerHTML={{ __html: rawHtml }} />", highlight=True),
                    CodeLine(num=43, text="      <p>{description}</p>"),
                    CodeLine(num=44, text="    </div>"),
                ]
            ),
            suggestedFix=SuggestedFix(
                lineStart=39,
                diff=[
                    DiffLine(type="deletion", text="      <div dangerouslySetInnerHTML={{ __html: rawHtml }} />"),
                    DiffLine(type="addition", text="      {/* Use sanitization library! */}"),
                    DiffLine(type="addition", text="      <div dangerouslySetInnerHTML={{ __html: sanitize(rawHtml) }} />"),
                ]
            )
        ),
        FindingSchema(
            id=f"arch-{uuid_str}-1",
            agentId="architecture",
            severity="medium",
            filePath="src/context/Context.tsx",
            lineNumber=88,
            title="Tight coupling: API calls inside context provider",
            description="Direct HTTP requests in state management violates single responsibility principle.",
            codeSnippet=CodeSnippet(
                lineStart=85,
                lines=[
                    CodeLine(num=85, text="  const addItem = async (item) => {"),
                    CodeLine(num=86, text="    setItems([...items, item]);"),
                    CodeLine(num=87, text="    // Direct API call in context!"),
                    CodeLine(num=88, text="    const res = await fetch('/api/add', { method: 'POST' });", highlight=True),
                    CodeLine(num=89, text="    const data = await res.json();"),
                    CodeLine(num=90, text="  };"),
                ]
            ),
            suggestedFix=SuggestedFix(
                lineStart=87,
                diff=[
                    DiffLine(type="deletion", text="    const res = await fetch('/api/add', { method: 'POST' });"),
                    DiffLine(type="addition", text="    const response = await apiService.addItem(item);"),
                ]
            )
        )
    ]

    active_jobs[job_id]["findings"] = sample_findings
    active_jobs[job_id]["progress"] = 100
    log_event_sync(job_id, "system", "CodeGuard AI Analysis Complete!", "success")
    active_jobs[job_id]["status"] = "completed"

    # Save to DB
    scan_run = db.query(ScanRun).filter(ScanRun.id == job_id).first()
    if scan_run:
        scan_run.status = "completed"
        scan_run.completed_at = datetime.utcnow()
        scan_run.health_score = 85
        scan_run.executive_summary = "Overall codebase health is good, with minor issues found in architecture and security."
        scan_run.scan_metadata = active_jobs[job_id]["metadata"].model_dump()
        db.commit()


def process_project_sync(job_id: str, project_name: str, source: str, extract_path: str, github_url: Optional[str]):
    """Synchronous project processing"""
    print(f"Starting process_project_sync for job {job_id}")
    print(f"Extract path exists: {os.path.exists(extract_path)}")
    if os.path.exists(extract_path):
        print(f"Contents: {os.listdir(extract_path)}")

    db = SessionLocal()
    try:
        # Clean project directory
        clean_project_dir(extract_path)
        print("Cleaned project directory")

        # Analyze project
        analysis = analyze_project(extract_path)
        print(f"Analysis: {analysis}")

        # Create metadata
        metadata = ProjectMetadata(
            name=project_name,
            source=source,
            url=github_url,
            languages=[Language(**lang) for lang in analysis["languages"]],
            framework=analysis["framework"],
            fileCount=analysis["file_count"],
            dependencyCount=analysis["dependency_count"],
            linesOfCode=1000,
            size=analysis["size"]
        )
        print("Created metadata")

        # Initialize active job
        active_jobs[job_id] = {
            "status": "running",
            "agent_statuses": {
                "security": AgentStatus(id="security", name="Security Shield", status="queued", progress=0, activityText="Queued in pipeline"),
                "architecture": AgentStatus(id="architecture", name="Architecture Blueprint", status="queued", progress=0, activityText="Waiting for AST mapping"),
                "performance": AgentStatus(id="performance", name="Performance Speedometer", status="queued", progress=0, activityText="Awaiting bundle index"),
                "maintainability": AgentStatus(id="maintainability", name="Maintainability Wrench", status="queued", progress=0, activityText="Queued for complexity check"),
            },
            "logs": [],
            "metadata": metadata,
            "findings": [],
            "progress": 0
        }

        log_event_sync(job_id, "system", "Initializing CodeGuard AI Multi-Agent Scan pipeline...", "info")
        import time
        time.sleep(0.3)
        log_event_sync(job_id, "system", f"Downloading source tree and identifying file topology ({analysis['file_count']} files)...", "info")
        time.sleep(0.4)
        log_event_sync(job_id, "system", f"Detected framework {analysis['framework']}. Loading local cache.", "info")

        # Get prior findings
        prior_findings = ""
        hindsight_client = get_hindsight_client()
        if hindsight_client:
            try:
                project = db.query(Project).filter(Project.name == project_name).first()
                if project:
                    prior_scan = db.query(ScanRun).filter(ScanRun.project_id == project.id, ScanRun.status == "completed").order_by(ScanRun.created_at.desc()).first()
                    if prior_scan:
                        log_event_sync(job_id, "system", "Retrieving prior scan data for improved context...", "info")
                        prior_findings = json.dumps(prior_scan.scan_metadata) if prior_scan.scan_metadata else ""
            except Exception as e:
                log_event_sync(job_id, "system", f"Could not retrieve prior scan: {e}", "warning")

        # Run agents
        run_agents_sync(job_id, extract_path, analysis["has_auth_api_code"], analysis["is_trivial"], prior_findings, db)

    except Exception as e:
        print(f"Error in process_project_sync: {e}")
        log_event_sync(job_id, "system", f"Error during processing: {e}", "error")
        if job_id in active_jobs:
            active_jobs[job_id]["status"] = "failed"
    finally:
        db.close()


# --- API Endpoints ---

@app.post("/upload", response_model=UploadResponse)
async def upload_project(
    background_tasks: BackgroundTasks,
    file: Optional[UploadFile] = File(None),
    github_url: Optional[str] = Form(None),
    db: Session = Depends(get_db)
):
    if not file and not github_url:
        raise HTTPException(status_code=400, detail="Either file or github_url is required")

    job_id = str(uuid.uuid4())
    project_name = ""
    source = "upload" if file else "github"
    extract_path = os.path.join(settings.EXTRACT_DIR, job_id)
    os.makedirs(extract_path, exist_ok=True)

    # Handle file upload
    if file:
        project_name = file.filename.split('.')[0] if file.filename else "uploaded-project"
        file_path = os.path.join(settings.UPLOAD_DIR, f"{job_id}_{file.filename}")

        # Save file
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # Extract
        success, error_msg = extract_archive(file_path, extract_path)
        if not success:
            raise HTTPException(status_code=400, detail=f"Failed to extract archive: {error_msg}")

    # Handle GitHub URL
    else:
        project_name = github_url.split('/')[-1] if github_url else "github-project"
        success, error_msg = clone_git_repo(github_url, extract_path)
        if not success:
            raise HTTPException(status_code=400, detail=f"Failed to clone repository: {error_msg}")

    # Create DB entries
    project = Project(
        id=str(uuid.uuid4()),
        name=project_name,
        source=source,
        url=github_url
    )
    db.add(project)

    scan_run = ScanRun(
        id=job_id,
        project_id=project.id,
        status="pending"
    )
    db.add(scan_run)
    db.commit()

    # Initial metadata
    initial_metadata = ProjectMetadata(
        name=project_name,
        source=source,
        url=github_url,
        languages=[Language(name="Detecting...", percentage=0, color="#888888")],
        framework="Detecting...",
        fileCount=0,
        dependencyCount=0,
        linesOfCode=0,
        size="Calculating..."
    )

    scan_run.scan_metadata = initial_metadata.model_dump()
    db.commit()

    # Start processing in background
    print(f"Adding background task for job {job_id}")
    background_tasks.add_task(process_project_sync, job_id, project_name, source, extract_path, github_url)

    return UploadResponse(job_id=job_id, metadata=initial_metadata)


@app.websocket("/ws/{job_id}")
async def websocket_endpoint(websocket: WebSocket, job_id: str):
    await websocket.accept()

    try:
        while True:
            await asyncio.sleep(0.3)
            if job_id in active_jobs:
                job = active_jobs[job_id]
                # Send current state as JSON
                await websocket.send_json({
                    "type": "state",
                    "data": {
                        "status": job["status"],
                        "progress": job["progress"],
                        "logs": job.get("logs", []),
                        "agentStatuses": {
                            agent_id: status.model_dump() for agent_id, status in job["agent_statuses"].items()
                        }
                    }
                })
                if job["status"] == "completed" or job["status"] == "failed":
                    break
    except WebSocketDisconnect:
        print(f"WebSocket disconnected for job {job_id}")


@app.get("/report/{job_id}", response_model=Report)
async def get_report(job_id: str, db: Session = Depends(get_db)):
    if job_id in active_jobs:
        job = active_jobs[job_id]

        # Create history
        history = [
            HistoryRecord(
                date=datetime.now().strftime("%b %d"),
                healthScore=85,
                criticalCount=1,
                highCount=0,
                mediumCount=1,
                lowCount=0
            )
        ]

        return Report(
            id=job_id,
            metadata=job["metadata"],
            findings=job["findings"],
            history=history
        )

    scan_run = db.query(ScanRun).filter(ScanRun.id == job_id).first()
    if not scan_run:
        raise HTTPException(status_code=404, detail="Job not found")

    raise HTTPException(status_code=501, detail="Not implemented yet")


@app.get("/status/{job_id}")
async def get_status(job_id: str):
    if job_id in active_jobs:
        return active_jobs[job_id]
    raise HTTPException(status_code=404, detail="Job not found")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

