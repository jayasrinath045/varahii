import { useState, useEffect } from 'react';
import { DocumentUploader } from '@/components/features/DocumentUploader';
import { ProcessingPipeline } from '@/components/features/ProcessingPipeline';
import { AnalysisResults } from '@/components/features/AnalysisResults';
import { VoiceAssistant } from '@/components/features/VoiceAssistant';
import { useDocumentAnalysis } from '@/hooks/useDocumentAnalysis';
import { useTextToSpeech } from '@/hooks/useTextToSpeech';
import { useAppStore } from '@/stores/appStore';
import type { LegalDocument, ProcessingStage } from '@/types';
import { useToast } from '@/hooks/use-toast';

export const LegalModule = () => {
  const [document, setDocument] = useState<LegalDocument | null>(null);
  const [completedStages, setCompletedStages] = useState<ProcessingStage[]>([]);
  const { analyzeDocument, isAnalyzing } = useDocumentAnalysis();
  const { speak } = useTextToSpeech();
  const { speechEnabled } = useAppStore();
  const { toast } = useToast();

  const simulateStages = async (callback: () => Promise<void>) => {
    const stages: ProcessingStage[] = ['upload', 'ocr', 'analysis', 'clause-detection', 'summary'];
    
    for (let i = 0; i < stages.length; i++) {
      await new Promise(resolve => setTimeout(resolve, 800));
      setCompletedStages(stages.slice(0, i + 1));
      
      if (i === stages.length - 1) {
        await callback();
      }
    }
  };

  const handleUpload = async (file: File, text: string) => {
    const newDoc: LegalDocument = {
      id: `doc-${Date.now()}`,
      filename: file.name,
      uploadedAt: new Date(),
      status: 'processing',
      currentStage: 'upload',
      rawText: text,
    };

    setDocument(newDoc);
    setCompletedStages([]);

    await simulateStages(async () => {
      const analysis = await analyzeDocument(text, file.name);
      
      if (analysis) {
        setDocument(prev => prev ? {
          ...prev,
          status: 'completed',
          analysis,
        } : null);

        // Auto-speak document analysis summary
        console.log('Document analysis complete, speechEnabled:', speechEnabled);
        if (speechEnabled) {
          console.log('Speech is ENABLED - starting summary speech...');
          const summaryMessage = `Document analysis complete. This is a ${analysis.industry || 'general'} document with ${analysis.riskScore} risk level. ${analysis.summary}`;
          setTimeout(() => speak(summaryMessage), 500);

          // Speak important clauses
          if (analysis.clauses && analysis.clauses.length > 0) {
            setTimeout(() => {
              const importantClauses = analysis.clauses.slice(0, 3);
              importantClauses.forEach((clause, index) => {
                setTimeout(() => {
                  const clauseMessage = `Clause ${index + 1}: ${clause.type} clause with ${clause.riskLevel} risk`;
                  speak(clauseMessage);
                }, (index + 1) * 4000);
              });
            }, 3000);
          }
        } else {
          console.log('Speech is DISABLED - skipping auto-speech');
        }

        toast({
          title: 'Analysis complete',
          description: `Document analyzed successfully with ${analysis.riskScore} risk level`,
        });
      } else {
        setDocument(prev => prev ? { ...prev, status: 'failed' } : null);
        toast({
          title: 'Analysis failed',
          description: 'Please try again or upload a different document',
          variant: 'destructive',
        });
      }
    });
  };

  return (
    <div className="space-y-6">
      {!document && (
        <DocumentUploader onUpload={handleUpload} />
      )}

      {document && document.status === 'processing' && (
        <ProcessingPipeline
          currentStage={completedStages[completedStages.length - 1] || 'upload'}
          completedStages={completedStages}
        />
      )}

      {document && document.status === 'completed' && document.analysis && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <AnalysisResults analysis={document.analysis} />
          </div>
          <div>
            <VoiceAssistant documentText={document.rawText || ''} />
          </div>
        </div>
      )}

      {document && document.status === 'completed' && (
        <div className="flex justify-center">
          <button
            onClick={() => {
              setDocument(null);
              setCompletedStages([]);
            }}
            className="text-sm text-primary hover:underline"
          >
            Analyze Another Document
          </button>
        </div>
      )}
    </div>
  );
};
