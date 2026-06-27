
import { ProjectMetadata, Report, LogEvent, AgentStatus } from './types';

const API_BASE_URL = 'http://localhost:8000';

export const api = {
  /**
   * Upload a zip file or GitHub URL to start a code review
   */
  async upload(
    file?: File,
    githubUrl?: string
  ): Promise<{ jobId: string; metadata: ProjectMetadata }> {
    const formData = new FormData();
    if (file) {
      formData.append('file', file);
    }
    if (githubUrl) {
      formData.append('github_url', githubUrl);
    }

    const response = await fetch(`${API_BASE_URL}/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error('Upload failed');
    }

    const data = await response.json();
    return {
      jobId: data.job_id,
      metadata: data.metadata,
    };
  },

  /**
   * Connect to WebSocket for real-time status updates
   */
  connectWebSocket(
    jobId: string,
    onUpdate: (state: {
      status: string;
      progress: number;
      logs: LogEvent[];
      agentStatuses: Record<string, AgentStatus>;
    }) => void,
    onComplete: () => void
  ): WebSocket {
    const ws = new WebSocket(`ws://localhost:8000/ws/${jobId}`);
    let receivedLogs: LogEvent[] = [];

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'state') {
          // Add new logs
          const newLogs = data.data.logs.filter((log: LogEvent) => 
            !receivedLogs.some(existing => existing.timestamp === log.timestamp && existing.message === log.message)
          );
          receivedLogs = [...receivedLogs, ...newLogs];
          
          onUpdate({
            ...data.data,
            logs: receivedLogs,
          });

          if (data.data.status === 'completed' || data.data.status === 'failed') {
            onComplete();
          }
        }
      } catch (e) {
        console.error('Error parsing WebSocket message:', e);
      }
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    return ws;
  },

  /**
   * Get the final report for a job
   */
  async getReport(jobId: string): Promise<Report> {
    const response = await fetch(`${API_BASE_URL}/report/${jobId}`);
    if (!response.ok) {
      throw new Error('Failed to get report');
    }
    return response.json();
  },

  /**
   * Get current status of a job
   */
  async getStatus(jobId: string): Promise<{ status: string; progress?: number }> {
    const response = await fetch(`${API_BASE_URL}/status/${jobId}`);
    if (!response.ok) {
      throw new Error('Failed to get status');
    }
    return response.json();
  }
};

