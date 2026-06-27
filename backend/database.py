from sqlalchemy import create_engine, Column, String, Integer, DateTime, Text, JSON, ForeignKey
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
from datetime import datetime
from config import settings
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Create directories
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
os.makedirs(settings.EXTRACT_DIR, exist_ok=True)

# Use SQLite for dev, PostgreSQL for prod with pgvector
if settings.DATABASE_URL.startswith("sqlite"):
    engine = create_engine(settings.DATABASE_URL, connect_args={"check_same_thread": False})
else:
    from pgvector.sqlalchemy import Vector
    engine = create_engine(settings.DATABASE_URL)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class Project(Base):
    __tablename__ = "projects"
    
    id = Column(String, primary_key=True, index=True)
    name = Column(String, index=True)
    source = Column(String)  # 'upload' or 'github'
    url = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    scans = relationship("ScanRun", back_populates="project")


class ScanRun(Base):
    __tablename__ = "scan_runs"
    
    id = Column(String, primary_key=True, index=True)  # job_id
    project_id = Column(String, ForeignKey("projects.id"))
    status = Column(String, default="pending")  # pending, running, completed, failed
    scan_metadata = Column(JSON)  # Renamed from 'metadata' which is reserved
    started_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    health_score = Column(Integer, nullable=True)
    executive_summary = Column(Text, nullable=True)
    
    project = relationship("Project", back_populates="scans")
    findings = relationship("Finding", back_populates="scan")


class Finding(Base):
    __tablename__ = "findings"
    
    id = Column(String, primary_key=True, index=True)
    scan_id = Column(String, ForeignKey("scan_runs.id"))
    agent_id = Column(String)
    severity = Column(String)  # critical, high, medium, low
    file_path = Column(String)
    line_number = Column(Integer)
    title = Column(String)
    description = Column(Text)
    code_snippet = Column(JSON)
    suggested_fix = Column(JSON)
    
    # Embedding only for PostgreSQL
    if not settings.DATABASE_URL.startswith("sqlite"):
        embedding = Column(Vector(1536), nullable=True)
    
    scan = relationship("ScanRun", back_populates="findings")
