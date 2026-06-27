export type FrameId = 'upload' | 'pre-analysis' | 'live-analysis' | 'report-exec' | 'report-agents' | 'export-bar';

export type Severity = 'critical' | 'high' | 'medium' | 'low';

export interface ProjectMetadata {
  name: string;
  source: 'upload' | 'github';
  url?: string;
  languages: { name: string; percentage: number; color: string }[];
  framework: string;
  fileCount: number;
  dependencyCount: number;
  linesOfCode: number;
  size: string;
}

export interface AgentConfig {
  id: 'security' | 'architecture' | 'performance' | 'maintainability';
  name: string;
  description: string;
  iconName: string;
}

export interface AgentStatus {
  id: 'security' | 'architecture' | 'performance' | 'maintainability';
  name: string;
  status: 'queued' | 'running' | 'completed';
  progress: number;
  activityText: string;
}

export interface Finding {
  id: string;
  agentId: 'security' | 'architecture' | 'performance' | 'maintainability';
  severity: Severity;
  filePath: string;
  lineNumber: number;
  title: string;
  description: string;
  codeSnippet: {
    lineStart: number;
    lines: { num: number; text: string; highlight?: boolean }[];
  };
  suggestedFix: {
    lineStart: number;
    diff: { type: 'addition' | 'deletion' | 'normal'; text: string }[];
  };
}

export interface LogEvent {
  timestamp: string;
  agentId: 'system' | 'security' | 'architecture' | 'performance' | 'maintainability';
  message: string;
  type: 'info' | 'warning' | 'success' | 'error';
}

export interface HistoryRecord {
  date: string;
  healthScore: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
}
