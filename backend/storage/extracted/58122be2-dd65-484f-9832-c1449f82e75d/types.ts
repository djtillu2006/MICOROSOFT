
export interface ExtractedExplanation {
  item: string;
  reason: string;
}

export interface ValidatedExplanation extends ExtractedExplanation {
  valid: boolean;
}

export interface ValidationStep {
  agentName: string;
  status: 'idle' | 'processing' | 'completed' | 'error';
  output?: any;
}

export interface ValidationResult {
  finalOutput: string;
  steps: ValidationStep[];
}
