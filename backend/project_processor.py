import os
import zipfile
import tarfile
import git
import shutil
from pathlib import Path
from typing import List, Dict, Any, Tuple
from collections import defaultdict

# Language detection mapping
LANGUAGE_EXTENSIONS = {
    "Python": [".py"],
    "JavaScript": [".js", ".jsx"],
    "TypeScript": [".ts", ".tsx"],
    "HTML": [".html"],
    "CSS": [".css", ".scss", ".sass"],
    "Java": [".java"],
    "Go": [".go"],
    "Rust": [".rs"],
    "C++": [".cpp", ".cc", ".cxx"],
    "C": [".c"],
    "Ruby": [".rb"],
    "PHP": [".php"],
    "Swift": [".swift"],
    "Kotlin": [".kt", ".kts"],
    "Shell": [".sh", ".bash"],
    "YAML": [".yaml", ".yml"],
    "JSON": [".json"],
    "Markdown": [".md"]
}

# Language colors for frontend
LANGUAGE_COLORS = {
    "Python": "#3572A5",
    "JavaScript": "#f1e05a",
    "TypeScript": "#2b7489",
    "HTML": "#e34c26",
    "CSS": "#563d7c",
    "Java": "#b07219",
    "Go": "#00ADD8",
    "Rust": "#dea584",
    "C++": "#f34b7d",
    "C": "#555555",
    "Ruby": "#701516",
    "PHP": "#4F5D95",
    "Swift": "#ffac45",
    "Kotlin": "#F18E33",
    "Shell": "#89e051",
    "YAML": "#cb171e",
    "JSON": "#292929",
    "Markdown": "#083fa1"
}

FRAMEWORK_SIGNS = {
    "React": ["package.json", "react"],
    "Vue": ["package.json", "vue"],
    "Angular": ["package.json", "@angular"],
    "Django": ["requirements.txt", "django"],
    "Flask": ["requirements.txt", "flask"],
    "Express": ["package.json", "express"],
    "FastAPI": ["requirements.txt", "fastapi"],
    "Spring Boot": ["pom.xml", "spring"],
    "Next.js": ["package.json", "next"]
}

def extract_archive(archive_path: str, extract_dir: str) -> Tuple[bool, str]:
    """Extract a zip or tar.gz archive"""
    try:
        os.makedirs(extract_dir, exist_ok=True)
        
        if archive_path.endswith('.zip'):
            with zipfile.ZipFile(archive_path, 'r') as zf:
                zf.extractall(extract_dir)
        elif archive_path.endswith(('.tar.gz', '.tgz')):
            with tarfile.open(archive_path, 'r:gz') as tar:
                tar.extractall(extract_dir)
        else:
            return False, f"Unsupported archive format: {archive_path}"
        
        return True, ""
    except Exception as e:
        return False, str(e)

def clone_git_repo(repo_url: str, extract_dir: str) -> Tuple[bool, str]:
    """Clone a git repository"""
    try:
        os.makedirs(extract_dir, exist_ok=True)
        git.Repo.clone_from(repo_url, extract_dir)
        return True, ""
    except Exception as e:
        return False, str(e)

def clean_project_dir(dir_path: str):
    """Remove node_modules, .git, and other heavy directories"""
    ignore_dirs = ['node_modules', '.git', 'vendor', 'build', 'dist', '__pycache__', '.venv']
    for root, dirs, files in os.walk(dir_path, topdown=False):
        for d in dirs:
            if d in ignore_dirs:
                shutil.rmtree(os.path.join(root, d), ignore_errors=True)

def analyze_project(dir_path: str) -> Dict[str, Any]:
    """Analyze project and return metadata"""
    language_counts = defaultdict(int)
    total_files = 0
    total_size = 0
    detected_frameworks = []
    has_auth_api_code = False
    
    for root, dirs, files in os.walk(dir_path):
        # Skip ignored directories
        dirs[:] = [d for d in dirs if d not in ['node_modules', '.git', 'vendor', 'build', 'dist', '__pycache__', '.venv']]
        
        for file in files:
            file_path = os.path.join(root, file)
            try:
                total_size += os.path.getsize(file_path)
                total_files += 1
                
                # Detect language
                ext = Path(file).suffix.lower()
                for lang, extensions in LANGUAGE_EXTENSIONS.items():
                    if ext in extensions:
                        language_counts[lang] += 1
                        break
                
                # Look for auth/api signs
                if ext in ['.js', '.ts', '.py', '.java', '.go']:
                    with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                        content = f.read().lower()
                        if any(keyword in content for keyword in ['auth', 'login', 'password', 'api', 'token', 'secret']):
                            has_auth_api_code = True
            except:
                pass
    
    # Detect frameworks
    framework_checks = {
        "React": lambda: os.path.exists(os.path.join(dir_path, "package.json")) and any("react" in open(os.path.join(dir_path, "package.json")).read().lower()),
        "Vue": lambda: os.path.exists(os.path.join(dir_path, "package.json")) and any("vue" in open(os.path.join(dir_path, "package.json")).read().lower()),
        "Angular": lambda: os.path.exists(os.path.join(dir_path, "package.json")) and any("angular" in open(os.path.join(dir_path, "package.json")).read().lower()),
        "Django": lambda: os.path.exists(os.path.join(dir_path, "requirements.txt")) and any("django" in open(os.path.join(dir_path, "requirements.txt")).read().lower()),
        "FastAPI": lambda: os.path.exists(os.path.join(dir_path, "requirements.txt")) and any("fastapi" in open(os.path.join(dir_path, "requirements.txt")).read().lower()),
        "Express": lambda: os.path.exists(os.path.join(dir_path, "package.json")) and any("express" in open(os.path.join(dir_path, "package.json")).read().lower()),
        "Next.js": lambda: os.path.exists(os.path.join(dir_path, "package.json")) and any("next" in open(os.path.join(dir_path, "package.json")).read().lower()),
    }
    
    for framework, check in framework_checks.items():
        try:
            if check():
                detected_frameworks.append(framework)
        except:
            pass
    
    # Prepare language breakdown
    total_lang_files = sum(language_counts.values())
    languages = []
    for lang, count in language_counts.items():
        percentage = round((count / total_lang_files) * 100) if total_lang_files > 0 else 0
        languages.append({
            "name": lang,
            "percentage": percentage,
            "color": LANGUAGE_COLORS.get(lang, "#000000")
        })
    
    # Sort languages by percentage descending
    languages.sort(key=lambda x: x["percentage"], reverse=True)
    
    # Determine if trivial project
    is_trivial = total_files < 10 or total_size < 50000  # Less than 10 files or 50KB
    
    # Format size
    def format_size(size_bytes):
        for unit in ['B', 'KB', 'MB', 'GB']:
            if size_bytes < 1024:
                return f"{round(size_bytes, 2)} {unit}"
            size_bytes /= 1024
        return f"{round(size_bytes, 2)} TB"
    
    return {
        "languages": languages,
        "framework": ", ".join(detected_frameworks) if detected_frameworks else "Unknown",
        "file_count": total_files,
        "dependency_count": len([f for f in os.listdir(dir_path) if f in ["package.json", "requirements.txt", "pom.xml"]]),
        "size": format_size(total_size),
        "has_auth_api_code": has_auth_api_code,
        "is_trivial": is_trivial
    }
