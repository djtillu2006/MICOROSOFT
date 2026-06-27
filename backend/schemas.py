from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime


# --- Frontend Matching Schemas --- #

class Language(BaseModel):
    name: str
    percentage: int
    color: str


class ProjectMetadata(BaseModel):
    name: str
    source: str  # 'upload' or 'github'
    url: Optional[str] = None
    languages: List[Language]
    framework: str
    fileCount: int
    dependencyCount: int
    linesOfCode: int
    size: str


class AgentStatus(BaseModel):
    id: str  # 'security', 'architecture', 'performance', 'maintainability'
    name: str
    status: str  # 'queued', 'running', 'completed'
    progress: int
    activityText: str


class CodeLine(BaseModel):
    num: int
    text: str
    highlight: Optional[bool] = None


class CodeSnippet(BaseModel):
    lineStart: int
    lines: List[CodeLine]


class DiffLine(BaseModel):
    type: str  # 'addition', 'deletion', 'normal'
    text: str


class SuggestedFix(BaseModel):
    lineStart: int
    diff: List[DiffLine]


class Finding(BaseModel):
    id: str
    agentId: str
    severity: str  # 'critical', 'high', 'medium', 'low'
    filePath: str
    lineNumber: int
    title: str
    description: str
    codeSnippet: CodeSnippet
    suggestedFix: SuggestedFix


class LogEvent(BaseModel):
    timestamp: str
    agentId: str  # 'system', 'security', 'architecture', 'performance', 'maintainability'
    message: str
    type: str  # 'info', 'warning', 'success', 'error'


class HistoryRecord(BaseModel):
    date: str
    healthScore: int
    criticalCount: int
    highCount: int
    mediumCount: int
    lowCount: int


class Report(BaseModel):
    id: str
    metadata: ProjectMetadata
    findings: List[Finding]
    history: List[HistoryRecord]


# --- API Request/Response Schemas --- #

class UploadRequest(BaseModel):
    github_url: Optional[str] = None


class UploadResponse(BaseModel):
    job_id: str
    metadata: ProjectMetadata


class StatusResponse(BaseModel):
    job_id: str
    status: str
    agent_statuses: Dict[str, AgentStatus]
    logs: List[LogEvent]
    progress: int
