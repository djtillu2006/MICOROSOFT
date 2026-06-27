from crewai import Agent, Task, Crew, Process
from crewai_tools import DirectoryReadTool, FileReadTool
from langchain_groq import ChatGroq
import os
from typing import Dict, Any, List
import json
from pathlib import Path

def get_llm():
    """Get Groq LLM instance"""
    return ChatGroq(
        model="llama-3.3-70b-versatile",
        api_key=os.getenv("GROQ_API_KEY"),
        temperature=0.1
    )

def create_agents(project_path: str):
    """Create all specialized agents"""
    llm = get_llm()
    dir_tool = DirectoryReadTool(directory=str(Path(project_path).resolve()))
    file_tool = FileReadTool()
    
    security_agent = Agent(
        role="Senior Security Engineer",
        goal="Identify critical security vulnerabilities and best-practice violations in the codebase",
        backstory=(
            "You are a senior security engineer with 15 years of experience in application security. "
            "You specialize in static analysis, identifying injection attacks, XSS, authentication issues, "
            "hardcoded secrets, and insecure dependencies."
        ),
        tools=[dir_tool, file_tool],
        llm=llm,
        verbose=True,
        allow_delegation=False
    )
    
    architecture_agent = Agent(
        role="Software Architect",
        goal="Evaluate the overall architecture and design patterns used in the codebase",
        backstory=(
            "You are an expert software architect specializing in scalable, maintainable systems. "
            "You focus on clean architecture, proper separation of concerns, and identifying tight coupling, "
            "circular dependencies, and architectural debt."
        ),
        tools=[dir_tool, file_tool],
        llm=llm,
        verbose=True,
        allow_delegation=False
    )
    
    performance_agent = Agent(
        role="Performance Engineer",
        goal="Find performance bottlenecks and optimization opportunities",
        backstory=(
            "You are a performance engineer with deep knowledge of profiling, memory management, "
            "and efficient algorithms. You identify N+1 queries, memory leaks, and inefficient code patterns."
        ),
        tools=[dir_tool, file_tool],
        llm=llm,
        verbose=True,
        allow_delegation=False
    )
    
    maintainability_agent = Agent(
        role="Maintainability Specialist",
        goal="Assess code quality, complexity, and maintainability",
        backstory=(
            "You are a code quality expert who has reviewed thousands of codebases. You focus on code complexity, "
            "duplication, readability, and adherence to best practices for long-term maintainability."
        ),
        tools=[dir_tool, file_tool],
        llm=llm,
        verbose=True,
        allow_delegation=False
    )
    
    synthesis_agent = Agent(
        role="Synthesis & Prioritization Lead",
        goal="Consolidate all agent findings into a coherent, prioritized report",
        backstory=(
            "You are a senior tech lead with expertise in synthesizing complex information from multiple sources. "
            "You deduplicate findings, prioritize based on severity and impact, and create a clear executive summary."
        ),
        tools=[],
        llm=llm,
        verbose=True,
        allow_delegation=False
    )
    
    return {
        "security": security_agent,
        "architecture": architecture_agent,
        "performance": performance_agent,
        "maintainability": maintainability_agent,
        "synthesis": synthesis_agent
    }

def create_tasks(agents: Dict, project_path: str, has_auth_api_code: bool, is_trivial: bool, prior_findings: str = ""):
    """Create tasks based on CascadeFlow router logic"""
    tasks = []
    context_note = f"\n\nPrevious findings from past scans (for reference):\n{prior_findings}" if prior_findings else ""
    
    # Always run architecture and maintainability agents
    architecture_task = Task(
        description=f"Analyze the architecture of the codebase in {project_path}. Focus on design patterns, coupling, and architectural health.{context_note}",
        expected_output="JSON list of findings. Each finding: { 'finding': string, 'severity': 'critical'|'high'|'medium'|'low', 'file': string, 'line': number, 'category': 'architecture', 'remediation': string }",
        agent=agents["architecture"]
    )
    tasks.append(architecture_task)
    
    maintainability_task = Task(
        description=f"Assess the maintainability of the codebase in {project_path}. Look for complexity, duplication, and readability issues.{context_note}",
        expected_output="JSON list of findings. Each finding: { 'finding': string, 'severity': 'critical'|'high'|'medium'|'low', 'file': string, 'line': number, 'category': 'maintainability', 'remediation': string }",
        agent=agents["maintainability"]
    )
    tasks.append(maintainability_task)
    
    # Run security agent only if auth/api code detected
    if has_auth_api_code:
        security_task = Task(
            description=f"Scan the codebase in {project_path} for security vulnerabilities. Focus on injection, XSS, secrets, and auth issues.{context_note}",
            expected_output="JSON list of findings. Each finding: { 'finding': string, 'severity': 'critical'|'high'|'medium'|'low', 'file': string, 'line': number, 'category': 'security', 'remediation': string }",
            agent=agents["security"]
        )
        tasks.append(security_task)
    
    # Skip performance agent for trivial projects
    if not is_trivial:
        performance_task = Task(
            description=f"Find performance bottlenecks in the codebase in {project_path}.{context_note}",
            expected_output="JSON list of findings. Each finding: { 'finding': string, 'severity': 'critical'|'high'|'medium'|'low', 'file': string, 'line': number, 'category': 'performance', 'remediation': string }",
            agent=agents["performance"]
        )
        tasks.append(performance_task)
    
    synthesis_task = Task(
        description=(
            "Consolidate all findings from the previous agents into a single prioritized report. Deduplicate issues, "
            "prioritize by severity, and provide an executive summary. Include an overall health score from 0-100."
        ),
        expected_output=(
            "JSON report with: { "
            "'executive_summary': string, "
            "'health_score': number (0-100), "
            "'findings': [list of all findings from agents], "
            "'prioritized_fixes': [list of critical/high findings with top priority] "
            "}"
        ),
        agent=agents["synthesis"],
        context=tasks  # Pass all previous tasks as context
    )
    tasks.append(synthesis_task)
    
    return tasks

def create_crew(project_path: str, has_auth_api_code: bool, is_trivial: bool, prior_findings: str = ""):
    """Create and configure the crew"""
    agents = create_agents(project_path)
    tasks = create_tasks(agents, project_path, has_auth_api_code, is_trivial, prior_findings)
    
    crew = Crew(
        agents=list(agents.values()),
        tasks=tasks,
        process=Process.sequential,
        verbose=True
    )
    
    return crew

def parse_agent_output(agent_output: str) -> List[Dict[str, Any]]:
    """Parse agent output to extract structured findings"""
    try:
        # Find JSON in output
        start = agent_output.find('[')
        end = agent_output.rfind(']') + 1
        if start != -1 and end != -1:
            json_str = agent_output[start:end]
            return json.loads(json_str)
    except:
        pass
    return []

def parse_synthesis_output(synthesis_output: str) -> Dict[str, Any]:
    """Parse synthesis agent output"""
    try:
        start = synthesis_output.find('{')
        end = synthesis_output.rfind('}') + 1
        if start != -1 and end != -1:
            json_str = synthesis_output[start:end]
            return json.loads(json_str)
    except:
        pass
    return {
        "executive_summary": "Analysis complete. Review findings below.",
        "health_score": 75,
        "findings": [],
        "prioritized_fixes": []
    }

def run_code_review(project_path: str, has_auth_api_code: bool, is_trivial: bool, prior_findings: str = ""):
    """Run the full code review crew"""
    crew = create_crew(project_path, has_auth_api_code, is_trivial, prior_findings)
    result = crew.kickoff()
    
    # Process results
    all_findings = []
    for task_output in result.tasks_output[:-1]:  # All except synthesis
        findings = parse_agent_output(str(task_output))
        all_findings.extend(findings)
    
    synthesis_report = parse_synthesis_output(str(result.tasks_output[-1]))
    if all_findings:
        synthesis_report["findings"] = all_findings
    
    return synthesis_report
