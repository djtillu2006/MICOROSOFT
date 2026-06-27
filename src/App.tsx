import React, { useState, useEffect, useRef } from 'react';
import { 
  Shield, 
  Layers, 
  Zap, 
  Wrench, 
  UploadCloud, 
  Github, 
  Terminal, 
  ArrowRight, 
  ChevronDown, 
  ChevronUp, 
  CheckCircle2, 
  AlertTriangle, 
  X, 
  Play, 
  RefreshCw, 
  FileJson, 
  Share2, 
  Download, 
  AlertCircle, 
  ExternalLink, 
  FileText, 
  BarChart3, 
  Grid, 
  Sparkles, 
  Clock, 
  Heart,
  Settings,
  HelpCircle,
  FileCheck,
  Check
} from 'lucide-react';

import { SAMPLE_PROJECTS } from './data';
import { FrameId, ProjectMetadata, Finding, LogEvent, AgentStatus, Severity, Report } from './types';
import { api } from './api';
import { jsPDF } from 'jspdf';

export default function App() {
  // Scenario management & walkthrough states
  const [currentFrame, setCurrentFrame] = useState<FrameId>('upload');
  const [customGithubUrl, setCustomGithubUrl] = useState<string>('');
  
  // App Notification System
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  // Drag and drop states
  const [isDragging, setIsDragging] = useState(false);

  // Active scan parameters
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scannedLogs, setScannedLogs] = useState<LogEvent[]>([]);
  const [showLiveLog, setShowLiveLog] = useState(true);

  // Individual agent scanning states
  const [agentStatuses, setAgentStatuses] = useState<Record<string, AgentStatus>>({
    security: { id: 'security', name: 'Security Shield', status: 'queued', progress: 0, activityText: 'Queued in pipeline' },
    architecture: { id: 'architecture', name: 'Architecture Blueprint', status: 'queued', progress: 0, activityText: 'Waiting for AST mapping' },
    performance: { id: 'performance', name: 'Performance Speedometer', status: 'queued', progress: 0, activityText: 'Awaiting bundle index' },
    maintainability: { id: 'maintainability', name: 'Maintainability Wrench', status: 'queued', progress: 0, activityText: 'Queued for complexity check' },
  });

  // Report navigation & filtering
  const [activeReportTab, setActiveReportTab] = useState<'exec' | 'security' | 'architecture' | 'performance' | 'maintainability'>('exec');
  const [filterSeverity, setFilterSeverity] = useState<'all' | 'critical' | 'high' | 'medium' | 'low'>('all');
  const [sortBy, setSortBy] = useState<'file' | 'severity'>('severity');
  const [expandedFindingId, setExpandedFindingId] = useState<string | null>(null);

  // Hover states for the custom chart
  const [hoveredHistoryIndex, setHoveredHistoryIndex] = useState<number | null>(null);

  // References for terminal log auto-scroll
  const terminalContainerRef = useRef<HTMLDivElement>(null);

  // Real data states
  const [jobId, setJobId] = useState<string | null>(null);
  const [currentMetadata, setCurrentMetadata] = useState<ProjectMetadata | null>(null);
  const [currentReport, setCurrentReport] = useState<Report | null>(null);

  // Use mock data as fallback if no real data
  const activeProject = currentReport 
    ? { id: jobId || 'custom', metadata: currentReport.metadata, findings: currentReport.findings, history: currentReport.history }
    : SAMPLE_PROJECTS[0];

  // Trigger quick notifications
  const triggerNotification = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  // Auto scroll terminal to bottom during scans without moving the whole page
  useEffect(() => {
    if (isScanning && terminalContainerRef.current) {
      terminalContainerRef.current.scrollTop = terminalContainerRef.current.scrollHeight;
    }
  }, [scannedLogs, isScanning]);

  // Handle Drag & Drop events
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      try {
        triggerNotification(`Uploading project file: "${file.name}"...`, 'info');
        const { jobId: newJobId, metadata } = await api.upload(file);
        setJobId(newJobId);
        setCurrentMetadata(metadata);
        triggerNotification(`Project uploaded successfully. Ready for CodeGuard AI audit!`, 'success');
        setCurrentFrame('pre-analysis');
      } catch (err) {
        console.error(err);
        triggerNotification('Failed to upload project.', 'error');
      }
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      try {
        triggerNotification(`Uploading project file: "${file.name}"...`, 'info');
        const { jobId: newJobId, metadata } = await api.upload(file);
        setJobId(newJobId);
        setCurrentMetadata(metadata);
        triggerNotification(`Project uploaded successfully. Proceeding to configuration.`, 'success');
        setCurrentFrame('pre-analysis');
      } catch (err) {
        console.error(err);
        triggerNotification('Failed to upload project.', 'error');
      }
    }
  };

  // Handle URL input
  const handleAnalyzeUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customGithubUrl.trim()) {
      triggerNotification('Please provide a valid GitHub repository URL.', 'error');
      return;
    }
    try {
      triggerNotification(`Fetching repository from ${customGithubUrl}...`, 'info');
      const { jobId: newJobId, metadata } = await api.upload(undefined, customGithubUrl);
      setJobId(newJobId);
      setCurrentMetadata(metadata);
      triggerNotification(`Repository fetched. Metadata ready for analysis.`, 'success');
      setCurrentFrame('pre-analysis');
    } catch (err) {
      console.error(err);
      triggerNotification('Failed to fetch repository.', 'error');
    }
  };

  // Real scan pipeline
  const runScanPipeline = async () => {
    if (!jobId) return;
    
    setIsScanning(true);
    setScanProgress(0);
    setScannedLogs([]);
    setCurrentFrame('live-analysis');
    
    // Reset agent states
    setAgentStatuses({
      security: { id: 'security', name: 'Security Shield', status: 'queued', progress: 0, activityText: 'Initializing module...' },
      architecture: { id: 'architecture', name: 'Architecture Blueprint', status: 'queued', progress: 0, activityText: 'Queued...' },
      performance: { id: 'performance', name: 'Performance Speedometer', status: 'queued', progress: 0, activityText: 'Queued...' },
      maintainability: { id: 'maintainability', name: 'Maintainability Wrench', status: 'queued', progress: 0, activityText: 'Queued...' },
    });

    // Connect to WebSocket
    const ws = api.connectWebSocket(
      jobId,
      (state) => {
        setScannedLogs(state.logs);
        setAgentStatuses(state.agentStatuses);
        setScanProgress(state.progress);
      },
      async () => {
        // Fetch report when complete
        const report = await api.getReport(jobId);
        setCurrentReport(report);
        setIsScanning(false);
        setScanProgress(100);
        triggerNotification('Scan successfully finalized! Compiled deep telemetry reports.', 'success');
        setCurrentFrame('report-exec');
        setActiveReportTab('exec');
      }
    );
  };

  // Filter & Sort logic for agent findings
  const getFilteredFindings = (agentId: string) => {
    let list = activeProject.findings.filter(f => f.agentId === agentId);
    
    if (filterSeverity !== 'all') {
      list = list.filter(f => f.severity === filterSeverity);
    }

    if (sortBy === 'file') {
      list.sort((a, b) => a.filePath.localeCompare(b.filePath));
    } else {
      const severityWeight = { critical: 4, high: 3, medium: 2, low: 1 };
      list.sort((a, b) => severityWeight[b.severity] - severityWeight[a.severity]);
    }

    return list;
  };

  // Severity CSS theme resolver
  const getSeverityStyles = (severity: Severity) => {
    switch (severity) {
      case 'critical':
        return {
          bg: 'bg-red-500/10 border-red-500/30 text-red-400',
          badge: 'bg-red-600 text-white font-semibold',
          text: 'text-red-400',
          dot: 'bg-red-500'
        };
      case 'high':
        return {
          bg: 'bg-orange-500/10 border-orange-500/30 text-orange-400',
          badge: 'bg-orange-500 text-white font-semibold',
          text: 'text-orange-400',
          dot: 'bg-orange-500'
        };
      case 'medium':
        return {
          bg: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-300',
          badge: 'bg-yellow-500 text-neutral-900 font-semibold',
          text: 'text-yellow-400',
          dot: 'bg-yellow-400'
        };
      case 'low':
        return {
          bg: 'bg-sky-500/10 border-sky-500/20 text-sky-400',
          badge: 'bg-sky-600 text-white font-semibold',
          text: 'text-sky-300',
          dot: 'bg-sky-400'
        };
    }
  };

  // Custom Health Score color resolver
  const getHealthColor = (score: number) => {
    if (score >= 85) return { stroke: 'stroke-emerald-500', text: 'text-emerald-400', bg: 'bg-emerald-500/10' };
    if (score >= 65) return { stroke: 'stroke-yellow-500', text: 'text-yellow-400', bg: 'bg-yellow-500/10' };
    return { stroke: 'stroke-red-500', text: 'text-red-500', bg: 'bg-red-500/10' };
  };

  // Trigger quick dynamic export actions
  const handleExport = (format: 'pdf' | 'json' | 'share') => {
    if (format === 'json') {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(activeProject, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `${activeProject.metadata.name}-codeguard-report.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      triggerNotification('Exported complete report payload as JSON!', 'success');
    } else if (format === 'pdf') {
      try {
        triggerNotification('Generating PDF report...', 'info');
        const doc = new jsPDF();
        
        // Header Banner
        doc.setFillColor(11, 15, 25);
        doc.rect(0, 0, 210, 40, 'F');
        
        doc.setFont("helvetica", "bold");
        doc.setFontSize(22);
        doc.setTextColor(255, 255, 255);
        doc.text("CodeGuard AI - Audit Report", 20, 25);
        
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(170, 185, 210);
        doc.text(`Generated on: ${new Date().toLocaleString()}`, 20, 32);
        
        // Metadata Title
        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.setTextColor(33, 37, 41);
        doc.text("Codebase Telemetry Summary", 20, 55);
        
        // Grid Information
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(80, 80, 80);
        
        doc.text(`Project Name: ${activeProject.metadata.name}`, 20, 65);
        doc.text(`Target Language: ${activeProject.metadata.language}`, 20, 71);
        doc.text(`Overall Health Score: ${currentScore}/100`, 20, 77);
        doc.text(`Total Scan Findings: ${totalFindingsCount}`, 20, 83);
        
        // Findings Breakdown Column
        doc.text(`Critical Severity Findings: ${criticalCount}`, 120, 65);
        doc.text(`High Severity Findings: ${highCount}`, 120, 71);
        doc.text(`Medium Severity Findings: ${mediumCount}`, 120, 77);
        doc.text(`Low Severity Findings: ${lowCount}`, 120, 83);
        
        // Divider
        doc.setDrawColor(220, 225, 235);
        doc.line(20, 92, 190, 92);
        
        // Detailed Findings Title
        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.setTextColor(33, 37, 41);
        doc.text("Telemetry Scan Findings", 20, 102);
        
        let y = 112;
        
        if (activeProject.findings.length === 0) {
          doc.setFont("helvetica", "italic");
          doc.setFontSize(11);
          doc.setTextColor(120, 120, 120);
          doc.text("No issues detected by CodeGuard AI agents. Excellent code health!", 20, y);
        } else {
          activeProject.findings.forEach((finding, index) => {
            // Check for page overflow before rendering finding block
            if (y > 260) {
              doc.addPage();
              y = 25;
            }
            
            // Draw a subtle border/line above each finding (except first)
            if (index > 0 && y < 250) {
              doc.setDrawColor(240, 242, 245);
              doc.line(20, y - 4, 190, y - 4);
            }
            
            // Severity color selection
            let severityColor = [70, 80, 95]; // Default dark gray
            if (finding.severity === 'critical') severityColor = [220, 38, 38]; // Red
            if (finding.severity === 'high') severityColor = [234, 88, 12]; // Orange
            if (finding.severity === 'medium') severityColor = [202, 138, 4]; // Yellow/Gold
            if (finding.severity === 'low') severityColor = [8, 145, 178]; // Cyan
            
            // Render finding title
            doc.setFont("helvetica", "bold");
            doc.setFontSize(10.5);
            doc.setTextColor(severityColor[0], severityColor[1], severityColor[2]);
            doc.text(`${index + 1}. [${finding.severity.toUpperCase()}] ${finding.title}`, 20, y);
            y += 5.5;
            
            // Render location
            doc.setFont("helvetica", "normal");
            doc.setFontSize(9);
            doc.setTextColor(110, 120, 135);
            doc.text(`File: ${finding.filePath}:${finding.lineNumber} (Agent: ${finding.agentId})`, 20, y);
            y += 5;
            
            // Render description (wrapped)
            doc.setFontSize(9.5);
            doc.setTextColor(60, 65, 75);
            const splitDesc = doc.splitTextToSize(finding.description, 170);
            splitDesc.forEach((line: string) => {
              if (y > 275) {
                doc.addPage();
                y = 25;
              }
              doc.text(line, 20, y);
              y += 4.5;
            });
            
            y += 4; // Spacing to next finding
          });
        }
        
        doc.save(`${activeProject.metadata.name}-codeguard-report.pdf`);
        triggerNotification('PDF report generated and downloaded successfully.', 'success');
      } catch (err) {
        console.error(err);
        triggerNotification('Failed to generate PDF report.', 'error');
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      triggerNotification('Dynamic report link copied to clipboard! Share with your team.', 'success');
    }
  };

  // Select preset and transition to configuration
  const handleLoadPreset = (projectId: string) => {
    setSelectedProjectId(projectId);
    setCustomGithubUrl('');
    triggerNotification(`Switched metadata scope to "${projectId === 'react-retail' ? 'React Portal' : 'Django Secure API'}"`, 'info');
    setCurrentFrame('pre-analysis');
  };

  // Calculate high-level stats from findings list
  const totalFindingsCount = activeProject.findings.length;
  const criticalCount = activeProject.findings.filter(f => f.severity === 'critical').length;
  const highCount = activeProject.findings.filter(f => f.severity === 'high').length;
  const mediumCount = activeProject.findings.filter(f => f.severity === 'medium').length;
  const lowCount = activeProject.findings.filter(f => f.severity === 'low').length;

  const currentScore = activeProject.history[activeProject.history.length - 1].healthScore;

  return (
    <div className="min-h-screen bg-[#0b0f19] text-gray-100 font-sans selection:bg-sky-500/30 selection:text-white relative pb-20">
      
      {/* GLOBAL NOTIFICATION TOAST */}
      {notification && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-3 bg-[#161b22] border border-[#30363d] px-4 py-3 rounded-xl shadow-2xl animate-fade-in text-sm text-gray-200 backdrop-blur-md">
          {notification.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
          {notification.type === 'error' && <AlertTriangle className="w-5 h-5 text-red-400" />}
          {notification.type === 'info' && <Sparkles className="w-5 h-5 text-sky-400" />}
          <span>{notification.message}</span>
          <button onClick={() => setNotification(null)} className="text-gray-400 hover:text-gray-200 ml-2">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TOP NAVIGATION HEADER */}
      <header className="border-b border-[#1f293d]/80 bg-[#0d111a]/95 backdrop-blur-sm sticky top-0 z-40 px-6 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setCurrentFrame('upload')}>
            <div className="bg-gradient-to-tr from-sky-600 to-indigo-600 p-2 rounded-lg text-white accent-glow">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <span className="font-sans font-bold tracking-tight text-lg bg-gradient-to-r from-white via-gray-100 to-sky-400 bg-clip-text text-transparent">
                CodeGuard AI
              </span>
              <span className="text-[10px] font-mono block text-sky-400/80 uppercase tracking-widest font-bold">
                Multi-Agent Review
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm text-gray-400">
            <button 
              onClick={() => setCurrentFrame('upload')} 
              className={`hover:text-white transition-colors py-1 px-2.5 rounded-md ${currentFrame === 'upload' ? 'text-white bg-sky-500/10 font-medium' : ''}`}
            >
              Scanner Node
            </button>
            <button 
              onClick={() => {
                if (currentFrame === 'upload') {
                  triggerNotification('Please upload or select a codebase first.', 'info');
                } else {
                  setCurrentFrame('report-exec');
                  setActiveReportTab('exec');
                }
              }} 
              className={`hover:text-white transition-colors py-1 px-2.5 rounded-md ${(currentFrame === 'report-exec' || currentFrame === 'report-agents') ? 'text-white bg-sky-500/10 font-medium' : ''}`}
            >
              Audits & Reports
            </button>
            <a href="#docs" onClick={(e) => { e.preventDefault(); triggerNotification('Opening developers API framework reference...', 'info'); }} className="hover:text-white transition-colors">
              Docs
            </a>
            <span className="h-4 w-px bg-gray-800"></span>
            <div className="flex items-center gap-2 bg-[#161b22] py-1 px-3 border border-[#30363d] rounded-lg">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-xs font-mono text-gray-400">Node-01: Ready</span>
            </div>
          </nav>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="max-w-7xl mx-auto px-6 py-8">

        {/* ------------------------------------------------------------- */}
        {/* FRAME 1: UPLOAD SCREEN                                        */}
        {/* ------------------------------------------------------------- */}
        {currentFrame === 'upload' && (
          <div className="max-w-3xl mx-auto space-y-8 py-6 animate-fade-in">
            
            {/* Aesthetic greeting banner */}
            <div className="text-center space-y-3">
              <h1 className="text-3xl md:text-4xl font-sans tracking-tight font-extrabold text-white">
                Multi-Agent Code Security &amp; Architecture Auditor
              </h1>
              <p className="text-gray-400 text-sm md:text-base max-w-lg mx-auto leading-relaxed">
                Empower your development stack with deep static scans, design diagnostics, and automated code corrections powered by dedicated specialist agents.
              </p>
            </div>

            {/* Centered Upload Card */}
            <div className="bg-[#121824] border border-[#222c3f] rounded-2xl p-8 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-sky-500 via-indigo-500 to-teal-500"></div>
              
              {/* Drag Zone */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-8 transition-all flex flex-col items-center justify-center text-center cursor-pointer min-h-[220px] ${
                  isDragging 
                    ? 'border-sky-400 bg-sky-950/20 scale-[0.99] accent-glow' 
                    : 'border-[#2d3a52] hover:border-sky-500/40 bg-[#161c2b] hover:bg-[#1a2337]'
                }`}
                onClick={() => document.getElementById('project-file-upload')?.click()}
              >
                <input
                  id="project-file-upload"
                  type="file"
                  className="hidden"
                  accept=".zip,.gz,.tar,.tgz"
                  onChange={handleFileSelect}
                />
                
                {/* Scanner SVG illustration */}
                <div className="relative mb-4 p-4 bg-sky-950/30 rounded-full border border-sky-500/20">
                  <UploadCloud className="w-10 h-10 text-sky-400 animate-bounce" />
                  <div className="absolute inset-0 border border-sky-400/40 rounded-full animate-ping opacity-40"></div>
                </div>

                <h3 className="font-sans font-semibold text-white text-base">
                  Drag your project folder/zip here
                </h3>
                <p className="text-gray-400 text-xs mt-1">
                  or click to browse your local computer explorer
                </p>
                <div className="mt-4 inline-flex items-center gap-1.5 bg-[#202b41] px-3 py-1 rounded-full border border-[#2b3956] text-[11px] text-gray-300 font-mono">
                  <span>Supported formats: .zip, .tar.gz, .tgz</span>
                </div>
              </div>

              {/* Secondary Paste URL Option */}
              <div className="relative my-8 text-center">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="w-full border-t border-[#232f46]"></div>
                </div>
                <div className="relative">
                  <span className="bg-[#121824] px-4 text-xs font-mono text-gray-500 uppercase tracking-widest">
                    OR PASTE REPOSITORY URL
                  </span>
                </div>
              </div>

              <form onSubmit={handleAnalyzeUrl} className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-grow">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-500">
                    <Github className="w-5 h-5" />
                  </div>
                  <input
                    type="url"
                    value={customGithubUrl}
                    onChange={(e) => setCustomGithubUrl(e.target.value)}
                    placeholder="https://github.com/your-username/your-repository"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#172031] text-sm text-gray-200 border border-[#283750] rounded-xl focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition-all placeholder:text-gray-500 font-mono"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-sky-950/20 active:scale-95"
                >
                  <Play className="w-4 h-4" />
                  Analyze Project
                </button>
              </form>
            </div>

            {/* Bullet list explaining system capabilities */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-[#101522] border border-[#1f293d] rounded-xl flex gap-3">
                <div className="p-2.5 bg-red-500/10 rounded-lg text-red-400 h-fit">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Security Vulnerability Agent</h4>
                  <p className="text-xs text-gray-400 mt-1">Parses AST nodes to surface high-impact injection, hardcoded tokens, secret key leakage, and XSS patterns.</p>
                </div>
              </div>

              <div className="p-4 bg-[#101522] border border-[#1f293d] rounded-xl flex gap-3">
                <div className="p-2.5 bg-emerald-500/10 rounded-lg text-emerald-400 h-fit">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Architecture &amp; Design Agent</h4>
                  <p className="text-xs text-gray-400 mt-1">Identifies component coupling, circular module loops, session leaks, and patterns breaching clean architecture.</p>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* FRAME 2: PRE-ANALYSIS SUMMARY                                 */}
        {/* ------------------------------------------------------------- */}
        {currentFrame === 'pre-analysis' && (
          <div className="max-w-3xl mx-auto space-y-6 py-4 animate-fade-in">
            
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-xs font-mono text-sky-400 tracking-wider font-bold block uppercase">
                  Step 02 • Pipeline Configuration
                </span>
                <h1 className="text-2xl font-sans font-bold text-white flex items-center gap-2">
                  <FileCheck className="w-6 h-6 text-emerald-400" />
                  Codebase Topology Mapping
                </h1>
              </div>
              <button
                onClick={() => setCurrentFrame('upload')}
                className="text-xs px-3 py-1.5 bg-[#172031] border border-[#273752] text-gray-400 rounded-lg hover:text-white transition-all"
              >
                Change Codebase
              </button>
            </div>

            {/* Target metadata information cards */}
            <div className="bg-[#121824] border border-[#222c3f] rounded-2xl p-6 shadow-xl space-y-6">
              
              <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-[#212c40] gap-4">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-sky-950/50 border border-sky-400/20 text-xs font-mono text-sky-400">
                    {currentMetadata?.source === 'upload' ? <UploadCloud className="w-3.5 h-3.5" /> : <Github className="w-3.5 h-3.5" />}
                    <span>{currentMetadata?.source === 'upload' ? 'Standard Archive' : 'GitHub Repo Sync'}</span>
                  </div>
                  <h2 className="text-xl font-mono font-bold text-white">
                    {currentMetadata?.name || 'Codebase'}
                  </h2>
                  {currentMetadata?.url && (
                    <a href={currentMetadata.url} className="text-xs text-gray-400 hover:text-sky-400 transition-colors inline-flex items-center gap-1">
                      {currentMetadata.url}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                  <div className="text-left">
                    <span className="text-[10px] uppercase font-mono text-gray-500 block">Framework Type</span>
                    <span className="text-xs font-bold text-white font-mono">{currentMetadata?.framework || 'Unknown'}</span>
                  </div>
                  <div className="text-left">
                    <span className="text-[10px] uppercase font-mono text-gray-500 block">Identified Files</span>
                    <span className="text-xs font-bold text-white font-mono">{currentMetadata?.fileCount || 0} items</span>
                  </div>
                  <div className="text-left">
                    <span className="text-[10px] uppercase font-mono text-gray-500 block">Dependency Nodes</span>
                    <span className="text-xs font-bold text-white font-mono">{currentMetadata?.dependencyCount || 0} packages</span>
                  </div>
                  <div className="text-left">
                    <span className="text-[10px] uppercase font-mono text-gray-500 block">Total Volume</span>
                    <span className="text-xs font-bold text-white font-mono">{currentMetadata?.size || '0 KB'}</span>
                  </div>
                </div>
              </div>

              {/* Language breakdown visualization */}
              <div className="space-y-2">
                <h3 className="text-xs font-mono font-bold text-gray-400 uppercase tracking-widest">
                  Language Distribution
                </h3>
                <div className="h-2.5 w-full bg-slate-900 rounded-full overflow-hidden flex">
                  {(currentMetadata?.languages || []).map(lang => (
                    <div
                      key={lang.name}
                      style={{ width: `${lang.percentage}%`, backgroundColor: lang.color }}
                      className="h-full transition-all"
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-4 mt-2">
                  {(currentMetadata?.languages || []).map(lang => (
                    <div key={lang.name} className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: lang.color }}></span>
                      <span className="text-xs text-gray-300 font-mono">{lang.name} ({lang.percentage}%)</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* CascadeFlow Routing Section */}
              <div className="space-y-3 pt-4 border-t border-[#212c40]">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-mono font-bold text-gray-400 uppercase tracking-widest">
                    CascadeFlow Orchestrator Routing Map
                  </h3>
                  <span className="text-[10px] font-mono text-teal-400 bg-teal-500/10 px-2.5 py-0.5 rounded-md border border-teal-500/20">
                    4 active nodes mapped
                  </span>
                </div>
                <p className="text-xs text-gray-400 leading-relaxed">
                  These 4 independent specialist agents will run concurrently. Their findings compile into a single cohesive report with shared Hindsight Memory traces.
                </p>

                {/* Grid of 4 agent cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                  {[
                    { id: 'security', label: 'Security Shield', desc: 'Analyzes vulnerability patterns & secrets', icon: Shield, color: 'text-red-400 bg-red-500/10 border-red-500/20' },
                    { id: 'architecture', label: 'Architecture Blueprint', desc: 'Evaluates component separation & design constraints', icon: Layers, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
                    { id: 'performance', label: 'Performance Speedometer', desc: 'Identifies memory, load & bundle size triggers', icon: Zap, color: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20' },
                    { id: 'maintainability', label: 'Maintainability Wrench', desc: 'Calculates complexity index & style duplications', icon: Wrench, color: 'text-sky-400 bg-sky-500/10 border-sky-500/20' }
                  ].map(agent => (
                    <div key={agent.id} className="p-3.5 bg-[#172031] border border-[#29374f] rounded-xl flex items-start gap-3.5 hover:border-[#384c6c] transition-all">
                      <div className={`p-2 rounded-lg ${agent.color}`}>
                        <agent.icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white font-mono">{agent.label}</h4>
                        <p className="text-[11px] text-gray-400 mt-1 leading-normal">{agent.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Start Review trigger */}
              <div className="pt-4 flex flex-col items-center">
                <button
                  onClick={runScanPipeline}
                  className="w-full sm:w-auto px-8 py-3.5 bg-gradient-to-r from-sky-500 via-indigo-500 to-teal-500 hover:from-sky-400 hover:via-indigo-400 hover:to-teal-400 text-white text-sm font-extrabold rounded-xl shadow-lg transition-all transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer flex items-center justify-center gap-2 accent-glow"
                >
                  <Play className="w-5 h-5 fill-white" />
                  Deploy CascadeFlow Pipeline &amp; Start Review
                </button>
                <span className="text-[11px] font-mono text-gray-500 mt-2.5">
                  Analyzing via server-side security context • Estimated scan duration: ~5 seconds
                </span>
              </div>

            </div>

          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* FRAME 3: LIVE ANALYSIS DASHBOARD                              */}
        {/* ------------------------------------------------------------- */}
        {currentFrame === 'live-analysis' && (
          <div className="space-y-6 py-2 animate-fade-in">
            
            {/* Header with overall progress bar */}
            <div className="bg-[#121824] border border-[#222c3f] rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-2.5 w-2.5 rounded-full bg-sky-500 animate-ping"></span>
                    <span className="text-xs font-mono text-sky-400 font-bold uppercase tracking-wider">
                      Executing Multi-Agent Code Audit
                    </span>
                  </div>
                  <h1 className="text-xl font-sans font-bold text-white">
                    CascadeFlow Pipeline Active: {currentMetadata?.name || 'Codebase'}
                  </h1>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="text-xs text-gray-400 block">Overall Telemetry progress</span>
                    <span className="text-sm font-mono font-bold text-sky-400">{scanProgress}% completed</span>
                  </div>
                  {/* Hindsight Memory Indicator */}
                  <div className="bg-[#1b253b] border border-sky-500/20 rounded-xl px-3 py-1.5 flex items-center gap-2 text-xs font-mono">
                    <Clock className="w-4 h-4 text-sky-400 animate-pulse" />
                    <div>
                      <span className="text-gray-400 block text-[10px]">Hindsight Memory</span>
                      <span className="text-sky-300 font-bold">Comparing 2 previous scans</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Progress bar */}
              <div className="h-3 w-full bg-slate-900 rounded-full overflow-hidden">
                <div
                  style={{ width: `${scanProgress}%` }}
                  className="h-full bg-gradient-to-r from-sky-500 via-indigo-500 to-teal-500 transition-all duration-300 rounded-full"
                />
              </div>
            </div>

            {/* Split Grid for Agent Status Cards vs Scrolling Live Terminal Logs */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Left Column: 4 Agent Cards */}
              <div className="lg:col-span-2 space-y-4">
                <h3 className="text-xs font-mono font-bold text-gray-400 uppercase tracking-widest pl-1">
                  Concurrent Agent Operations
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    { id: 'security', title: 'Security Shield', icon: Shield, themeColor: 'text-red-400', progressColor: 'bg-red-500' },
                    { id: 'architecture', title: 'Architecture Blueprint', icon: Layers, themeColor: 'text-emerald-400', progressColor: 'bg-emerald-500' },
                    { id: 'performance', title: 'Performance Speedometer', icon: Zap, themeColor: 'text-yellow-400', progressColor: 'bg-yellow-500' },
                    { id: 'maintainability', title: 'Maintainability Wrench', icon: Wrench, themeColor: 'text-sky-400', progressColor: 'bg-sky-500' }
                  ].map(item => {
                    const status = agentStatuses[item.id] || { status: 'queued', progress: 0, activityText: 'Queued' };
                    return (
                      <div
                        key={item.id}
                        className={`bg-[#121824] border rounded-2xl p-5 shadow-lg space-y-4 transition-all ${
                          status.status === 'running' 
                            ? 'border-sky-500/40 ring-1 ring-sky-500/20' 
                            : status.status === 'completed'
                            ? 'border-emerald-500/20'
                            : 'border-[#222c3f]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg bg-[#182030] ${item.themeColor}`}>
                              <item.icon className="w-5 h-5" />
                            </div>
                            <span className="font-mono text-sm font-bold text-white">{item.title}</span>
                          </div>

                          {/* Badge Status */}
                          {status.status === 'queued' && (
                            <span className="text-[10px] font-mono text-gray-400 bg-neutral-900 border border-gray-800 px-2 py-0.5 rounded">
                              Queued
                            </span>
                          )}
                          {status.status === 'running' && (
                            <span className="text-[10px] font-mono text-sky-400 bg-sky-500/10 border border-sky-400/20 px-2 py-0.5 rounded flex items-center gap-1.5 font-bold animate-pulse">
                              <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping"></span>
                              Running
                            </span>
                          )}
                          {status.status === 'completed' && (
                            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded flex items-center gap-1.5 font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Complete
                            </span>
                          )}
                        </div>

                        {/* Live Log Message Line */}
                        <div className="space-y-1">
                          <span className="text-[10px] font-mono text-gray-500 block">Agent activity state</span>
                          <span className="text-xs font-mono text-gray-300 block min-h-[32px] line-clamp-2">
                            {status.activityText}
                          </span>
                        </div>

                        {/* Individual Agent Progress Bar */}
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] font-mono text-gray-500">
                            <span>Scan Progress</span>
                            <span>{status.progress}%</span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden">
                            <div
                              style={{ width: `${status.progress}%` }}
                              className={`h-full ${item.progressColor} transition-all duration-300 rounded-full`}
                            />
                          </div>
                        </div>

                      </div>
                    );
                  })}
                </div>

                {/* Empty Scan HUD simulation */}
                <div className="p-4 bg-[#111622] border border-gray-800 rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 text-sky-400" />
                    <span className="text-xs text-gray-400">Did you know? CodeGuard AI evaluates historical diff patterns to prune false positives.</span>
                  </div>
                  <button 
                    onClick={() => {
                      setIsScanning(false);
                      setCurrentFrame('report-exec');
                      setActiveReportTab('exec');
                      triggerNotification('Interrupted scan. Displaying last cached results.', 'info');
                    }}
                    className="text-xs text-red-400 hover:text-red-300 font-mono"
                  >
                    Cancel Scan
                  </button>
                </div>
              </div>

              {/* Right Column: Monospace Scrollable Terminal logs */}
              <div className="bg-[#090d16] border border-[#212c40] rounded-2xl p-5 shadow-2xl flex flex-col h-[480px]">
                <div className="flex items-center justify-between pb-3 border-b border-[#212c40] mb-3">
                  <div className="flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-sky-400" />
                    <span className="text-xs font-mono text-white font-bold">CascadeFlow Live Terminal</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span className="text-[10px] font-mono text-gray-400">FEED_STREAMING</span>
                  </div>
                </div>

                {/* Log stream viewport */}
                <div ref={terminalContainerRef} className="flex-grow overflow-y-auto font-mono text-[11px] space-y-2.5 pr-2 custom-scrollbar">
                  {scannedLogs.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-gray-500 space-y-2">
                      <Terminal className="w-8 h-8 text-gray-700 animate-pulse" />
                      <span>Establishing socket connection...</span>
                    </div>
                  ) : (
                    scannedLogs.map((log, idx) => {
                      let tagColor = 'text-gray-400 bg-gray-800';
                      if (log.agentId === 'security') tagColor = 'text-red-400 bg-red-500/10';
                      if (log.agentId === 'architecture') tagColor = 'text-emerald-400 bg-emerald-500/10';
                      if (log.agentId === 'performance') tagColor = 'text-yellow-400 bg-yellow-500/10';
                      if (log.agentId === 'maintainability') tagColor = 'text-sky-400 bg-sky-500/10';

                      let messageColor = 'text-gray-300';
                      if (log.type === 'error') messageColor = 'text-red-300 font-bold';
                      if (log.type === 'warning') messageColor = 'text-yellow-200';
                      if (log.type === 'success') messageColor = 'text-emerald-300';

                      return (
                        <div key={idx} className="space-y-1 animate-fade-in border-l-2 border-slate-800 pl-2">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-gray-600">{log.timestamp}</span>
                            <span className={`text-[9px] px-1.5 py-0.2 rounded uppercase tracking-wider font-bold ${tagColor}`}>
                              {log.agentId}
                            </span>
                          </div>
                          <div className={messageColor}>{log.message}</div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="pt-3 border-t border-[#1a2335] mt-3 flex items-center justify-between text-[10px] font-mono text-gray-500">
                  <span>Logged count: {scannedLogs.length} events</span>
                  <span>Press Space to Pause</span>
                </div>
              </div>

            </div>

          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* FRAME 4 & 5: FINAL REPORT VIEWS                               */}
        {/* ------------------------------------------------------------- */}
        {((currentFrame === 'report-exec' || currentFrame === 'report-agents') && !isScanning) && (
          <div className="space-y-6 animate-fade-in">
            
            {/* Target info top block */}
            <div className="bg-[#121824] border border-[#222c3f] rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl">
              <div className="flex items-center gap-3.5">
                <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-400 border border-emerald-500/20">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 font-bold">
                      SCAN COMPLETE
                    </span>
                    <span className="text-xs font-mono text-gray-400">
                      Executed: {new Date().toLocaleDateString()}
                    </span>
                  </div>
                  <h2 className="text-lg font-mono font-bold text-white mt-1">
                    {activeProject.metadata.name}
                  </h2>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  onClick={() => {
                    setSelectedProjectId(activeProject.id);
                    runScanPipeline();
                  }}
                  className="px-4 py-2 bg-[#1b253b] hover:bg-[#23314e] text-white border border-[#2a3c5d] text-xs font-mono font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Re-run Scan
                </button>
                <button
                  onClick={() => handleExport('json')}
                  className="px-4 py-2 bg-[#1b253b] hover:bg-[#23314e] text-white border border-[#2a3c5d] text-xs font-mono font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <FileJson className="w-3.5 h-3.5" />
                  JSON
                </button>
                <button
                  onClick={() => handleExport('pdf')}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-mono font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-lg shadow-sky-950/20"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export PDF
                </button>
              </div>
            </div>

            {/* TAB SELECTOR CONTAINER */}
            <div className="border-b border-[#212c40] flex items-center justify-between pb-px">
              <div className="flex gap-1 overflow-x-auto">
                <button
                  onClick={() => {
                    setCurrentFrame('report-exec');
                    setActiveReportTab('exec');
                  }}
                  className={`px-4 py-2.5 text-xs font-mono font-bold border-b-2 transition-all flex items-center gap-2 shrink-0 ${
                    activeReportTab === 'exec' && currentFrame === 'report-exec'
                      ? 'text-sky-400 border-sky-400 bg-sky-500/5'
                      : 'text-gray-400 border-transparent hover:text-white hover:border-gray-800'
                  }`}
                >
                  <BarChart3 className="w-4 h-4" />
                  Executive Summary
                </button>

                {[
                  { id: 'security', label: 'Security Shield', icon: Shield, count: activeProject.findings.filter(f => f.agentId === 'security').length },
                  { id: 'architecture', label: 'Architecture', icon: Layers, count: activeProject.findings.filter(f => f.agentId === 'architecture').length },
                  { id: 'performance', label: 'Performance', icon: Zap, count: activeProject.findings.filter(f => f.agentId === 'performance').length },
                  { id: 'maintainability', label: 'Maintainability', icon: Wrench, count: activeProject.findings.filter(f => f.agentId === 'maintainability').length }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setCurrentFrame('report-agents');
                      setActiveReportTab(tab.id as any);
                    }}
                    className={`px-4 py-2.5 text-xs font-mono font-bold border-b-2 transition-all flex items-center gap-2 shrink-0 ${
                      activeReportTab === tab.id && currentFrame === 'report-agents'
                        ? 'text-sky-400 border-sky-400 bg-sky-500/5'
                        : 'text-gray-400 border-transparent hover:text-white hover:border-gray-800'
                    }`}
                  >
                    <tab.icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      tab.count > 0 
                        ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20' 
                        : 'bg-gray-800 text-gray-500'
                    }`}>
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>

              {/* Hindsight indicator */}
              <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-mono text-gray-400 pr-2">
                <Clock className="w-3.5 h-3.5 text-sky-400" />
                <span>Hindsight Memory Active</span>
              </div>
            </div>

            {/* ------------------------------------------------------------- */}
            {/* TAB CONTENT: EXECUTIVE SUMMARY                                */}
            {/* ------------------------------------------------------------- */}
            {activeReportTab === 'exec' && currentFrame === 'report-exec' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Score gauge and Key stats card */}
                <div className="bg-[#121824] border border-[#222c3f] rounded-2xl p-6 shadow-lg flex flex-col md:flex-row lg:flex-col items-center justify-around gap-6">
                  
                  {/* Dynamic circular SVG health score gauge */}
                  <div className="text-center space-y-3 flex flex-col items-center">
                    <span className="text-xs font-mono text-gray-400 uppercase tracking-widest block font-bold">
                      Codebase Health Score
                    </span>
                    <div className="relative w-44 h-44">
                      
                      {/* Circle Gauge SVG */}
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                        {/* Grey base track */}
                        <circle
                          cx="50"
                          cy="50"
                          r="42"
                          className="stroke-gray-800 fill-none"
                          strokeWidth="8"
                        />
                        {/* Progressive colored ring */}
                        <circle
                          cx="50"
                          cy="50"
                          r="42"
                          className={`${getHealthColor(currentScore).stroke} fill-none transition-all duration-1000 ease-out`}
                          strokeWidth="8"
                          strokeDasharray={263.8}
                          strokeDashoffset={263.8 - (263.8 * currentScore) / 100}
                          strokeLinecap="round"
                        />
                      </svg>
                      
                      {/* Score display inside circle */}
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-4xl font-sans font-black text-white">
                          {currentScore}
                        </span>
                        <span className="text-[10px] font-mono uppercase tracking-widest text-gray-400 font-bold mt-1">
                          out of 100
                        </span>
                      </div>
                    </div>

                    <div className="text-center space-y-1">
                      <span className={`text-xs font-mono font-bold px-3 py-1 rounded-full ${getHealthColor(currentScore).bg} ${getHealthColor(currentScore).text}`}>
                        {currentScore >= 85 ? 'Grade A: Strong Shield' : currentScore >= 65 ? 'Grade B: Warning triggers' : 'Grade C: Insecure Pipeline'}
                      </span>
                    </div>
                  </div>

                  {/* Vertical stats stack for screen spacing balance */}
                  <div className="w-full space-y-4 max-w-[240px]">
                    <div className="flex items-center justify-between border-b border-gray-800 pb-2.5">
                      <span className="text-xs text-gray-400">Total Findings</span>
                      <span className="text-sm font-mono font-bold text-white">{totalFindingsCount} cases</span>
                    </div>
                    <div className="flex items-center justify-between border-b border-gray-800 pb-2.5">
                      <span className="text-xs text-gray-400">Files Scanned</span>
                      <span className="text-sm font-mono font-bold text-white">{activeProject.metadata.fileCount} source files</span>
                    </div>
                    <div className="flex items-center justify-between border-b border-gray-800 pb-2.5">
                      <span className="text-xs text-gray-400">Total Lines of Code</span>
                      <span className="text-sm font-mono font-bold text-white">{activeProject.metadata.linesOfCode} LOC</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-400">Scan Duration</span>
                      <span className="text-sm font-mono font-bold text-sky-400">4.8s total</span>
                    </div>
                  </div>

                </div>

                {/* Severity metrics and trend history graph (2/3 size) */}
                <div className="lg:col-span-2 space-y-6">
                  
                  {/* Grid of severity counts */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {[
                      { label: 'Critical', value: criticalCount, color: 'text-red-400', border: 'border-red-500/20', bg: 'bg-red-500/5' },
                      { label: 'High Severity', value: highCount, color: 'text-orange-400', border: 'border-orange-500/20', bg: 'bg-orange-500/5' },
                      { label: 'Medium Severity', value: mediumCount, color: 'text-yellow-400', border: 'border-yellow-500/20', bg: 'bg-yellow-500/5' },
                      { label: 'Low Severity', value: lowCount, color: 'text-sky-300', border: 'border-sky-500/20', bg: 'bg-sky-500/5' }
                    ].map(item => (
                      <div key={item.label} className={`p-4 border ${item.border} ${item.bg} rounded-2xl flex flex-col justify-between h-24 shadow-md`}>
                        <span className="text-xs font-mono text-gray-400 block">{item.label}</span>
                        <span className={`text-2xl font-mono font-extrabold ${item.color}`}>{item.value}</span>
                      </div>
                    ))}
                  </div>

                  {/* Trend chart card (SVG) */}
                  <div className="bg-[#121824] border border-[#222c3f] rounded-2xl p-5 shadow-lg space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider">
                          Hindsight Memory Trend Log
                        </h3>
                        <p className="text-[11px] text-gray-400">Health index rating across historic analysis milestones</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-sky-500"></span>
                        <span className="text-[10px] font-mono text-gray-400">Health Score</span>
                      </div>
                    </div>

                    {/* Custom SVG Line Graph */}
                    <div className="h-44 relative">
                      <svg className="w-full h-full overflow-visible" viewBox="0 0 400 120" preserveAspectRatio="none">
                        
                        {/* Linear Gradients for fill */}
                        <defs>
                          <linearGradient id="chart-glow" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.25"/>
                            <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.00"/>
                          </linearGradient>
                        </defs>

                        {/* Grid lines */}
                        <line x1="0" y1="20" x2="400" y2="20" stroke="#1f293d" strokeWidth="0.5" strokeDasharray="4 4" />
                        <line x1="0" y1="60" x2="400" y2="60" stroke="#1f293d" strokeWidth="0.5" strokeDasharray="4 4" />
                        <line x1="0" y1="100" x2="400" y2="100" stroke="#1f293d" strokeWidth="0.5" strokeDasharray="4 4" />

                        {/* Chart path logic: Points mapped to SVG coordinates */}
                        {/* May 15 (68) -> x: 20, y: 120 - 68 = 52 */}
                        {/* Jun 02 (72) -> x: 140, y: 120 - 72 = 48 */}
                        {/* Jun 18 (79) -> x: 260, y: 120 - 79 = 41 */}
                        {/* Current (88) -> x: 380, y: 120 - 88 = 32 */}
                        
                        {/* Area fill */}
                        <path
                          d="M 20,120 L 20,52 L 140,48 L 260,41 L 380,32 L 380,120 Z"
                          fill="url(#chart-glow)"
                          className="transition-all duration-500"
                        />

                        {/* Connector line */}
                        <path
                          d="M 20,52 L 140,48 L 260,41 L 380,32"
                          fill="none"
                          stroke="#0ea5e9"
                          strokeWidth="2.5"
                          className="transition-all duration-500"
                        />

                        {/* Data point dots & text tags */}
                        {[
                          { x: 20, y: 52, score: 68, label: 'May 15' },
                          { x: 140, y: 48, score: 72, label: 'Jun 02' },
                          { x: 260, y: 41, score: 79, label: 'Jun 18' },
                          { x: 380, y: 32, score: 88, label: 'Current' }
                        ].map((pt, index) => (
                          <g key={index} className="cursor-pointer" onMouseEnter={() => setHoveredHistoryIndex(index)} onMouseLeave={() => setHoveredHistoryIndex(null)}>
                            {/* Inner circle */}
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={hoveredHistoryIndex === index ? "6" : "4.5"}
                              className="fill-sky-400 stroke-[#0b0f19] stroke-2 transition-all duration-150"
                            />
                            {/* Score value display */}
                            <text
                              x={pt.x}
                              y={pt.y - 12}
                              textAnchor="middle"
                              className="fill-gray-300 font-mono text-[10px] font-bold"
                            >
                              {pt.score}%
                            </text>
                            {/* Date label */}
                            <text
                              x={pt.x}
                              y="118"
                              textAnchor="middle"
                              className="fill-gray-500 font-mono text-[9px]"
                            >
                              {pt.label}
                            </text>
                          </g>
                        ))}
                      </svg>
                    </div>

                    <div className="flex justify-between items-center bg-[#172031]/50 p-2.5 rounded-xl border border-[#222f46] text-[10px] font-mono text-gray-400">
                      <span>✓ Positive trend detected! Resolving critical issues raised your index by +9 points.</span>
                      <span className="text-emerald-400">+11% change overall</span>
                    </div>
                  </div>

                </div>

                {/* Top Priority Fixes (Full width bottom block) */}
                <div className="lg:col-span-3 bg-[#121824] border border-[#222c3f] rounded-2xl p-6 shadow-lg space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider">
                        ⚠️ Critical Backlog: Top Priority Fixes
                      </h3>
                      <p className="text-[11px] text-gray-400">Most severe vulnerabilities and performance degradation patterns that should be resolved immediately</p>
                    </div>
                    <span className="text-xs text-orange-400 bg-orange-500/10 border border-orange-500/20 px-2.5 py-0.5 rounded-full font-mono font-bold">
                      Impact Action Required
                    </span>
                  </div>

                  <div className="divide-y divide-[#212c40]">
                    {activeProject.findings.slice(0, 5).map(finding => {
                      const styles = getSeverityStyles(finding.severity);
                      return (
                        <div
                          key={finding.id}
                          className="py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 group"
                        >
                          <div className="flex items-start gap-3">
                            <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase tracking-wider shrink-0 mt-0.5 ${styles.badge}`}>
                              {finding.severity}
                            </span>
                            <div className="space-y-0.5">
                              <span className="text-xs font-bold text-white group-hover:text-sky-400 transition-colors">
                                {finding.title}
                              </span>
                              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-gray-400">
                                <span className="bg-[#1b253b] px-1.5 py-0.2 rounded text-gray-300">{finding.filePath}</span>
                                <span>•</span>
                                <span>Line {finding.lineNumber}</span>
                              </div>
                            </div>
                          </div>

                          <button
                            onClick={() => {
                              setCurrentFrame('report-agents');
                              setActiveReportTab(finding.agentId);
                              setExpandedFindingId(finding.id);
                              // Smooth scroll to finding if needed
                              triggerNotification(`Routing context to agent detail: ${finding.id}`, 'info');
                            }}
                            className="text-xs text-sky-400 hover:text-sky-300 font-mono flex items-center gap-1 py-1 px-3 bg-[#172031] hover:bg-[#202b41] border border-[#263550] rounded-lg transition-all"
                          >
                            <span>Inspect &amp; Resolve</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* TAB CONTENT: PER-AGENT REPORTS                                */}
            {/* ------------------------------------------------------------- */}
            {currentFrame === 'report-agents' && (
              <div className="space-y-6">
                
                {/* Dynamic Filters bar */}
                <div className="bg-[#121824] border border-[#222c3f] rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono text-gray-400 uppercase tracking-widest font-bold pr-2">
                      Severity:
                    </span>
                    {['all', 'critical', 'high', 'medium', 'low'].map(sev => (
                      <button
                        key={sev}
                        onClick={() => setFilterSeverity(sev as any)}
                        className={`text-xs px-2.5 py-1 rounded-md font-mono border capitalize transition-all ${
                          filterSeverity === sev
                            ? 'bg-sky-500/10 text-sky-400 border-sky-400 font-bold'
                            : 'bg-neutral-900 text-gray-400 border-gray-800 hover:text-gray-200'
                        }`}
                      >
                        {sev}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span className="text-gray-400 uppercase font-bold text-[11px]">Sort:</span>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      className="bg-neutral-900 border border-gray-800 rounded px-2 py-1 text-gray-300 focus:outline-none focus:border-sky-500 font-mono"
                    >
                      <option value="severity">Worst Severity First</option>
                      <option value="file">File Directory Path</option>
                    </select>
                  </div>
                </div>

                {/* Subheading stat counter */}
                <div className="bg-[#172031]/55 border border-[#263550] px-4 py-3 rounded-xl flex items-center justify-between text-xs font-mono">
                  <div className="flex items-center gap-2 text-gray-400">
                    <Sparkles className="w-4 h-4 text-sky-400" />
                    <span>
                      Detected {getFilteredFindings(activeReportTab as string).length} cases for agent context
                    </span>
                  </div>
                  <span className="text-sky-400">Filtering is dynamically computed</span>
                </div>

                {/* Findings Table List (Expandable Rows) */}
                <div className="space-y-3">
                  {getFilteredFindings(activeReportTab as string).length === 0 ? (
                    <div className="bg-[#121824] border border-[#222c3f] rounded-2xl p-12 text-center space-y-3">
                      <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                      <h4 className="font-sans font-bold text-white text-base">Perfect Integrity Score!</h4>
                      <p className="text-gray-400 text-xs max-w-sm mx-auto leading-relaxed">
                        No findings matching the selected parameters were surfaced by this agent scanner. Your source files meet the designated security criteria.
                      </p>
                    </div>
                  ) : (
                    getFilteredFindings(activeReportTab as string).map(finding => {
                      const isExpanded = expandedFindingId === finding.id;
                      const severityStyle = getSeverityStyles(finding.severity);

                      return (
                        <div
                          key={finding.id}
                          className={`bg-[#121824] border rounded-2xl transition-all overflow-hidden shadow-md ${
                            isExpanded ? 'border-sky-500/40' : 'border-[#222c3f] hover:border-[#384a6c]'
                          }`}
                        >
                          {/* Row Header Accordion */}
                          <div
                            onClick={() => setExpandedFindingId(isExpanded ? null : finding.id)}
                            className="p-4 flex items-center justify-between gap-4 cursor-pointer select-none"
                          >
                            <div className="flex items-start sm:items-center gap-3">
                              <span className={`text-[10px] font-mono px-2 py-0.5 rounded tracking-wider uppercase font-extrabold shrink-0 mt-0.5 sm:mt-0 ${severityStyle.badge}`}>
                                {finding.severity}
                              </span>
                              
                              <div className="space-y-0.5">
                                <h4 className="text-xs sm:text-sm font-bold text-white group-hover:text-sky-400">
                                  {finding.title}
                                </h4>
                                <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-gray-400">
                                  <span className="text-gray-300 font-bold bg-[#1b253b] px-1.5 py-0.2 rounded">
                                    {finding.filePath}
                                  </span>
                                  <span>•</span>
                                  <span>Line {finding.lineNumber}</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="text-xs font-mono text-gray-500 hidden sm:inline">
                                {isExpanded ? 'Collapse' : 'Show Fix'}
                              </span>
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4 text-gray-400" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-gray-400" />
                              )}
                            </div>
                          </div>

                          {/* Expanded detail box */}
                          {isExpanded && (
                            <div className="border-t border-[#1e2738] bg-[#0c101a] p-5 space-y-5 animate-slide-down">
                              
                              {/* Severity and rationale explanation description */}
                              <div className="space-y-2">
                                <h5 className="text-[10px] font-mono text-sky-400 uppercase tracking-widest font-bold">
                                  SCANNING RATIONALE &amp; EXPLANATION
                                </h5>
                                <p className="text-xs text-gray-300 leading-relaxed max-w-4xl">
                                  {finding.description}
                                </p>
                              </div>

                              {/* Dual view: Left is original code snippet, Right is diff fix */}
                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                                
                                {/* Left side: Original snippet highlight */}
                                <div className="space-y-2">
                                  <span className="text-[10px] font-mono text-red-400 uppercase tracking-widest font-bold flex items-center gap-1">
                                    <AlertTriangle className="w-3.5 h-3.5" />
                                    Identified Vulnerable Context
                                  </span>

                                  <div className="bg-[#0b0f19] border border-[#212c40] rounded-xl overflow-hidden font-mono text-[11px] p-4 text-gray-300">
                                    <div className="text-[9px] text-gray-500 pb-2 mb-2 border-b border-gray-800">
                                      {finding.filePath} • Context block starting at line {finding.codeSnippet.lineStart}
                                    </div>
                                    <div className="space-y-1">
                                      {finding.codeSnippet.lines.map((line, lidx) => (
                                        <div
                                          key={lidx}
                                          className={`flex gap-3 px-2 py-0.5 rounded ${
                                            line.highlight ? 'bg-red-500/10 border-l-2 border-red-500 text-red-200' : ''
                                          }`}
                                        >
                                          <span className="text-gray-600 w-6 shrink-0 text-right select-none">{line.num}</span>
                                          <span className="whitespace-pre overflow-x-auto select-all">{line.text}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                </div>

                                {/* Right side: Suggested code diff block */}
                                <div className="space-y-2">
                                  <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest font-bold flex items-center gap-1">
                                    <Check className="w-3.5 h-3.5" />
                                    Suggested Agent Patch
                                  </span>

                                  <div className="bg-[#0b0f19] border border-[#212c40] rounded-xl overflow-hidden font-mono text-[11px] p-4 text-gray-300">
                                    <div className="text-[9px] text-gray-500 pb-2 mb-2 border-b border-gray-800 flex justify-between">
                                      <span>Code patch diff suggestion</span>
                                      <span className="text-sky-400">Green is additive</span>
                                    </div>

                                    <div className="space-y-1">
                                      {finding.suggestedFix.diff.map((diffLine, dlidx) => {
                                        let lineBg = '';
                                        let prefix = ' ';
                                        let color = 'text-gray-400';

                                        if (diffLine.type === 'addition') {
                                          lineBg = 'bg-emerald-500/10 border-l-2 border-emerald-500';
                                          prefix = '+';
                                          color = 'text-emerald-300';
                                        } else if (diffLine.type === 'deletion') {
                                          lineBg = 'bg-red-500/10 border-l-2 border-red-500 line-through';
                                          prefix = '-';
                                          color = 'text-red-300';
                                        }

                                        return (
                                          <div key={dlidx} className={`flex gap-3 px-2 py-0.5 rounded ${lineBg}`}>
                                            <span className="text-gray-600 w-3 shrink-0 text-right select-none">{prefix}</span>
                                            <span className={`whitespace-pre overflow-x-auto select-all ${color}`}>
                                              {diffLine.text}
                                            </span>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                </div>

                              </div>

                              {/* Apply Patch Button */}
                              <div className="flex justify-end pt-2">
                                <button
                                  onClick={() => triggerNotification(`Applying patch to workspace repository files automatically!`, 'success')}
                                  className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-mono text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all shadow shadow-emerald-950"
                                >
                                  <Sparkles className="w-3.5 h-3.5 text-white" />
                                  Apply Dynamic Refactor
                                </button>
                              </div>

                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

              </div>
            )}

          </div>
        )}

      </main>

      {/* ------------------------------------------------------------- */}
      {/* FRAME 6: REPORT EXPORT/SHARE STICKY FOOTER ACTION BAR          */}
      {/* ------------------------------------------------------------- */}
      {((currentFrame === 'report-exec' || currentFrame === 'report-agents') && !isScanning) && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#0d111a]/95 backdrop-blur-md border-t border-[#1f293d] py-3.5 px-6 shadow-2xl animate-fade-in">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
            
            <div className="flex items-center gap-2.5">
              <div className="bg-sky-500/10 p-1.5 rounded text-sky-400 hidden sm:block">
                <Shield className="w-4 h-4" />
              </div>
              <div className="text-left">
                <span className="text-[10px] font-mono text-gray-400 block uppercase">Telemetry Export Panel</span>
                <span className="text-xs font-bold text-white">CodeGuard AI • {activeProject.metadata.name} (v1.0)</span>
              </div>
            </div>

            {/* Complete suite of Export features */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                onClick={() => handleExport('pdf')}
                className="px-3.5 py-2 bg-[#172031] hover:bg-[#202b41] border border-[#273752] text-xs font-mono font-bold text-gray-200 hover:text-white rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-red-400" />
                <span>Download PDF</span>
              </button>

              <button
                onClick={() => handleExport('json')}
                className="px-3.5 py-2 bg-[#172031] hover:bg-[#202b41] border border-[#273752] text-xs font-mono font-bold text-gray-200 hover:text-white rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <FileJson className="w-3.5 h-3.5 text-sky-400" />
                <span>Export JSON</span>
              </button>

              <button
                onClick={() => handleExport('share')}
                className="px-3.5 py-2 bg-[#172031] hover:bg-[#202b41] border border-[#273752] text-xs font-mono font-bold text-gray-200 hover:text-white rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5 text-teal-400" />
                <span>Share Link</span>
              </button>

              <div className="h-6 w-px bg-[#202b41]"></div>

              <button
                onClick={() => {
                  setSelectedProjectId(activeProject.id);
                  runScanPipeline();
                }}
                className="px-4 py-2 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white text-xs font-mono font-extrabold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
              >
                <RefreshCw className="w-3.5 h-3.5 text-white" />
                <span>Re-run Analysis</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* FOOTER METRICS INFO */}
      <footer className="max-w-7xl mx-auto px-6 pt-12 pb-24 text-center border-t border-slate-900 mt-16 text-xs text-gray-500 space-y-2">
        <div className="flex justify-center items-center gap-2">
          <Shield className="w-4 h-4 text-sky-500/70" />
          <span className="font-mono text-[10px] tracking-wider uppercase">CodeGuard AI Secure Scan Ecosystem v3.8.4</span>
        </div>
        <p className="max-w-md mx-auto leading-relaxed">
          Propelled by serverless telemetry and real-time AI security auditors. Standardized on OWASP Core rulesets and design complexity patterns.
        </p>
      </footer>

    </div>
  );
}
