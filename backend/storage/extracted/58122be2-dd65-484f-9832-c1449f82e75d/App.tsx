
import React, { useState, useCallback, useRef } from 'react';
import { agentExtract, agentValidate, agentCompare, agentFormat } from './services/geminiService';
import { ValidationStep, ValidatedExplanation } from './types';
import { parseFile } from './services/fileParser';

const App: React.FC = () => {
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [steps, setSteps] = useState<ValidationStep[]>([
    { agentName: 'Agent 1: Extraction', status: 'idle' },
    { agentName: 'Agent 2: Validation', status: 'idle' },
    { agentName: 'Agent 3: Comparison', status: 'idle' },
    { agentName: 'Agent 4: Formatting', status: 'idle' },
  ]);
  const [finalResult, setFinalResult] = useState<string | null>(null);
  const [combinedData, setCombinedData] = useState<{ employeeNotes: string; missingItems: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateStepStatus = (index: number, status: ValidationStep['status'], output?: any) => {
    setSteps(prev => {
      const newSteps = [...prev];
      newSteps[index] = { ...newSteps[index], status, output };
      return newSteps;
    });
  };

  const handleMultipleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    try {
      const fileArray = Array.from(files);
      setUploadedFiles(fileArray);
      
      // Parse all files and combine their data
      let combinedNotes = '';
      let combinedItems = new Set<string>();
      
      for (const file of fileArray) {
        try {
          const parsed = await parseFile(file);
          combinedNotes += parsed.employeeNotes + '\n';
          
          // Add missing items to set to avoid duplicates
          const items = parsed.missingItems.split('\n').filter(item => item.trim());
          items.forEach(item => combinedItems.add(item.trim()));
        } catch (error) {
          console.error(`Failed to parse ${file.name}:`, error);
          alert(`Failed to parse ${file.name}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }
      
      setCombinedData({
        employeeNotes: combinedNotes.trim(),
        missingItems: Array.from(combinedItems).join('\n')
      });
    } catch (error) {
      console.error("File parsing failed", error);
      alert(`Failed to process files: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleMultipleFileUpload(e.target.files);
  };

  const removeFile = (index: number) => {
    const newFiles = uploadedFiles.filter((_, i) => i !== index);
    setUploadedFiles(newFiles);
    
    if (newFiles.length === 0) {
      setCombinedData(null);
    } else {
      // Re-parse remaining files
      const dataTransfer = new DataTransfer();
      newFiles.forEach(file => dataTransfer.items.add(file));
      handleMultipleFileUpload(dataTransfer.files);
    }
  };

  const handleValidate = async () => {
    if (!combinedData || !combinedData.employeeNotes.trim() || !combinedData.missingItems.trim()) {
      alert("Please upload at least one file with data.");
      return;
    }

    setIsProcessing(true);
    setFinalResult(null);
    setSteps(steps.map(s => ({ ...s, status: 'idle', output: undefined })));

    try {
      // Step 1: Extraction
      updateStepStatus(0, 'processing');
      console.log('=== VERBOSE: Starting Agent 1 - Extraction ===');
      const extracted = await agentExtract(combinedData.employeeNotes);
      updateStepStatus(0, 'completed', extracted);

      // Step 2: Validation
      updateStepStatus(1, 'processing');
      const validated = await agentValidate(extracted);
      updateStepStatus(1, 'completed', validated);

      // Step 3: Comparison
      updateStepStatus(2, 'processing');
      const itemsList = combinedData.missingItems.split('\n').map(i => i.trim()).filter(Boolean);
      const unexplained = agentCompare(itemsList, validated);
      updateStepStatus(2, 'completed', unexplained);

      // Step 4: Formatting
      updateStepStatus(3, 'processing');
      const formatted = await agentFormat(unexplained);
      updateStepStatus(3, 'completed', formatted);
      
      setFinalResult(formatted);
    } catch (error) {
      console.error("Pipeline failed", error);
      let errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      
      // Check if it's a quota error
      const isQuotaError = errorMessage.includes('Quota') || errorMessage.includes('quota') || errorMessage.includes('RESOURCE_EXHAUSTED');
      
      // Update the step that failed
      const failedStepIndex = steps.findIndex(s => s.status === 'processing');
      if (failedStepIndex >= 0) {
        updateStepStatus(failedStepIndex, 'error', errorMessage);
      }
      
      // Show appropriate error message
      if (isQuotaError) {
        alert(`⚠️ API Quota Exceeded\n\n${errorMessage}\n\nTo resolve this:\n1. Check your usage: https://ai.dev/rate-limit\n2. Review rate limits: https://ai.google.dev/gemini-api/docs/rate-limits\n3. Upgrade your plan or wait for quota reset\n4. Consider using a different API key with available quota`);
      } else {
        alert(`An error occurred during validation: ${errorMessage}\n\nPlease check:\n1. Your .env file has GEMINI_API_KEY set\n2. The API key is valid\n3. Check the browser console for more details`);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="text-center space-y-2">
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Agentic Explanation Validator
          </h1>
          <p className="text-slate-500">
            Multi-step AI workflow for high-accuracy missing item verification.
          </p>
        </header>

        <main className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
            {/* Multiple File Upload */}
            <div className="p-6 bg-indigo-50 rounded-lg border-2 border-dashed border-indigo-200">
              <label className="block text-sm font-semibold text-indigo-700 mb-2">
                📄 Upload Files (Excel, PDF, TXT, CSV)
              </label>
              <p className="text-xs text-slate-600 mb-3">
                Upload one or multiple files. All files will be analyzed together.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.pdf,.txt,.csv"
                multiple
                onChange={handleFileChange}
                className="w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700 file:cursor-pointer"
              />
              
              {uploadedFiles.length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="text-xs font-semibold text-slate-700">Uploaded Files ({uploadedFiles.length}):</p>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {uploadedFiles.map((file, index) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-white rounded border border-slate-200">
                        <span className="text-xs text-slate-700 flex items-center gap-2">
                          <span className="text-emerald-600">✓</span>
                          {file.name}
                          <span className="text-slate-400">({(file.size / 1024).toFixed(1)} KB)</span>
                        </span>
                        <button
                          onClick={() => removeFile(index)}
                          className="text-xs px-2 py-1 bg-red-100 hover:bg-red-200 text-red-700 rounded transition-colors"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                  {combinedData && (
                    <div className="mt-3 p-2 bg-emerald-50 rounded border border-emerald-200">
                      <p className="text-xs text-emerald-700">
                        ✓ Data extracted from {uploadedFiles.length} file{uploadedFiles.length > 1 ? 's' : ''}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              onClick={handleValidate}
              disabled={isProcessing || !combinedData || uploadedFiles.length === 0}
              className={`w-full py-4 rounded-xl font-bold text-white transition-all shadow-lg ${
                isProcessing || !combinedData || uploadedFiles.length === 0
                  ? 'bg-slate-400 cursor-not-allowed' 
                  : 'bg-indigo-600 hover:bg-indigo-700 hover:-translate-y-0.5 active:translate-y-0'
              }`}
            >
              {isProcessing ? 'Agents Working...' : uploadedFiles.length === 0 ? 'Upload Files First' : 'Analyze & Validate'}
            </button>
          </section>

          <section className="space-y-6">
            <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-xl overflow-hidden min-h-[400px]">
              <h2 className="text-xl font-bold mb-4 flex items-center">
                <span className="mr-2">⚡</span> Execution Pipeline
              </h2>
              
              <div className="space-y-4">
                {steps.map((step, idx) => (
                  <StepIndicator key={idx} step={step} />
                ))}
              </div>

              {finalResult && (
                <div className="mt-8 pt-8 border-t border-slate-800 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <h3 className="text-indigo-400 font-bold uppercase text-xs tracking-widest mb-3">Final Output</h3>
                  <div className="bg-slate-800 p-4 rounded-xl font-mono text-sm border border-slate-700 leading-relaxed whitespace-pre-wrap">
                    {finalResult}
                  </div>
                </div>
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};

interface StepIndicatorProps {
  step: ValidationStep;
}

const StepIndicator: React.FC<StepIndicatorProps> = ({ step }) => {
  const isIdle = step.status === 'idle';
  const isProcessing = step.status === 'processing';
  const isCompleted = step.status === 'completed';
  const isError = step.status === 'error';

  return (
    <div className={`p-4 rounded-xl border transition-all ${
      isProcessing ? 'border-indigo-500 bg-indigo-500/10' : 
      isCompleted ? 'border-emerald-500/30 bg-emerald-500/5' : 
      isError ? 'border-red-500/30 bg-red-500/5' :
      'border-slate-800 bg-slate-800/50 opacity-60'
    }`}>
      <div className="flex justify-between items-center">
        <span className="font-semibold text-sm">{step.agentName}</span>
        {isProcessing && (
          <div className="flex space-x-1">
            <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce"></div>
            <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.2s]"></div>
            <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.4s]"></div>
          </div>
        )}
        {isCompleted && <span className="text-emerald-400">✓</span>}
        {isError && <span className="text-red-400">✗</span>}
      </div>
      
      {isCompleted && step.output && (
        <div className="mt-2 text-[10px] text-slate-400 font-mono truncate bg-black/30 p-2 rounded">
          {JSON.stringify(step.output)}
        </div>
      )}
      
      {isError && step.output && (
        <div className="mt-2 text-xs text-red-400 font-mono bg-red-900/30 p-2 rounded">
          Error: {typeof step.output === 'string' ? step.output : JSON.stringify(step.output)}
        </div>
      )}
    </div>
  );
};

export default App;
