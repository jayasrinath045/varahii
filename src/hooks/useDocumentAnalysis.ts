import { useState } from 'react';
import { analyzeWithGemini } from '@/lib/gemini';
import type { DocumentAnalysis } from '@/types';

export const useDocumentAnalysis = () => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const analyzeDocument = async (text: string, filename: string): Promise<DocumentAnalysis | null> => {
    setIsAnalyzing(true);
    setError(null);

    try {
      // Use direct Google Gemini API for real AI analysis
      console.log('Analyzing document with Google Gemini API...');
      const analysis = await analyzeWithGemini(text, 'document');
      
      // Add unique IDs to clauses
      if (analysis.clauses) {
        analysis.clauses = analysis.clauses.map((clause, index) => ({
          ...clause,
          id: `clause-${index}`,
        }));
      }
      
      console.log('Real AI analysis completed successfully');
      return analysis;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Analysis failed';
      console.warn('Gemini API error, using mock data:', message);
      setError('AI API unavailable - showing demo data');
      return getMockAnalysis(filename, text);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Mock analysis for demonstration
  const getMockAnalysis = (filename: string, text: string): DocumentAnalysis => {
    // Real document analysis without API calls
    const analyzeDocumentText = (documentText: string) => {
      const indicators = [];
      let riskScore: 'low' | 'medium' | 'high' = 'low';
      let industry = 'general';
      let confidence = 0.7;
      
      // Detect document type based on keywords
      if (documentText.toLowerCase().includes('employment') || documentText.toLowerCase().includes('employee') || documentText.toLowerCase().includes('salary')) {
        industry = 'employment';
        riskScore = 'medium';
        confidence += 0.1;
      } else if (documentText.toLowerCase().includes('rent') || documentText.toLowerCase().includes('lease') || documentText.toLowerCase().includes('tenant')) {
        industry = 'rental';
        riskScore = 'medium';
        confidence += 0.1;
      } else if (documentText.toLowerCase().includes('confidential') || documentText.toLowerCase().includes('nda') || documentText.toLowerCase().includes('non-disclosure')) {
        industry = 'nda';
        riskScore = 'high';
        confidence += 0.15;
      } else if (documentText.toLowerCase().includes('agreement') || documentText.toLowerCase().includes('contract')) {
        industry = 'business';
        riskScore = 'medium';
        confidence += 0.1;
      }
      
      // Risk indicators
      if (documentText.toLowerCase().includes('unlimited liability')) {
        indicators.push('Unlimited liability clause detected');
        riskScore = 'high';
        confidence += 0.2;
      }
      
      if (documentText.toLowerCase().includes('without limitation') || documentText.toLowerCase().includes('waive')) {
        indicators.push('Waiver clauses present');
        riskScore = 'high';
        confidence += 0.15;
      }
      
      if (documentText.toLowerCase().includes('termination') || documentText.toLowerCase().includes('cancel')) {
        indicators.push('Termination clauses found');
        confidence += 0.1;
      }
      
      if (documentText.toLowerCase().includes('payment') || documentText.toLowerCase().includes('fee') || documentText.toLowerCase().includes('cost')) {
        indicators.push('Financial obligations detected');
        riskScore = riskScore === 'low' ? 'medium' : riskScore;
        confidence += 0.1;
      }
      
      return { indicators, riskScore, industry, confidence: Math.min(confidence, 0.95) };
    };
    
    // Generate clauses based on common patterns
    const generateClauses = (text: string, analysis: any) => {
      const clauses = [];
      let clauseIndex = 0;
      
      if (text.toLowerCase().includes('liability') || text.toLowerCase().includes('responsible')) {
        clauses.push({
          id: `clause-${clauseIndex++}`,
          type: 'risk' as const,
          text: text.substring(Math.max(0, text.toLowerCase().indexOf('liability') - 20), Math.min(text.length, text.toLowerCase().indexOf('liability') + 100)),
          riskLevel: 'high' as const,
          explanation: 'This clause defines liability responsibilities and may expose you to significant risk.',
          recommendation: 'Negotiate liability limits and consider insurance coverage',
          startIndex: Math.max(0, text.toLowerCase().indexOf('liability') - 20),
          endIndex: Math.min(text.length, text.toLowerCase().indexOf('liability') + 100)
        });
      }
      
      if (text.toLowerCase().includes('payment') || text.toLowerCase().includes('fee')) {
        clauses.push({
          id: `clause-${clauseIndex++}`,
          type: 'payment' as const,
          text: text.substring(Math.max(0, text.toLowerCase().indexOf('payment') - 20), Math.min(text.length, text.toLowerCase().indexOf('payment') + 80)),
          riskLevel: 'medium' as const,
          explanation: 'This clause outlines payment obligations and financial commitments.',
          recommendation: 'Review payment terms and ensure they align with your budget',
          startIndex: Math.max(0, text.toLowerCase().indexOf('payment') - 20),
          endIndex: Math.min(text.length, text.toLowerCase().indexOf('payment') + 80)
        });
      }
      
      if (text.toLowerCase().includes('terminate') || text.toLowerCase().includes('cancel')) {
        clauses.push({
          id: `clause-${clauseIndex++}`,
          type: 'expiry' as const,
          text: text.substring(Math.max(0, text.toLowerCase().indexOf('terminate') - 20), Math.min(text.length, text.toLowerCase().indexOf('terminate') + 80)),
          riskLevel: 'medium' as const,
          explanation: 'This clause defines termination conditions and notice periods.',
          recommendation: 'Ensure adequate notice periods and understand termination consequences',
          startIndex: Math.max(0, text.toLowerCase().indexOf('terminate') - 20),
          endIndex: Math.min(text.length, text.toLowerCase().indexOf('terminate') + 80)
        });
      }
      
      return clauses;
    };
    
    const analysis = analyzeDocumentText(text);
    return {
      summary: `Document analysis completed. This ${analysis.industry} document shows ${analysis.riskScore} risk level with ${analysis.indicators.length} key indicator${analysis.indicators.length !== 1 ? 's' : ''}. ${analysis.riskScore === 'high' ? 'Exercise extreme caution and seek legal advice.' : analysis.riskScore === 'medium' ? 'Review carefully before signing.' : 'Appears to be a standard document.'}`,
      industry: analysis.industry as 'employment' | 'rental' | 'nda' | 'business' | 'general',
      riskScore: analysis.riskScore,
      keyFindings: analysis.indicators.length > 0 ? analysis.indicators : ['Document structure appears standard', 'No immediate red flags detected', 'Consider professional review for important agreements'],
      clauses: generateClauses(text, analysis),
      complianceHints: [
        'Ensure all parties understand their obligations',
        'Verify dates and deadlines are accurate',
        'Keep copies of all signed documents'
      ],
      actionableSteps: analysis.riskScore === 'high' ? 
        ['Consult with a legal professional immediately', 'Do not sign until all concerns are addressed', 'Consider negotiating problematic clauses'] :
        analysis.riskScore === 'medium' ?
        ['Review with legal counsel if possible', 'Clarify any unclear terms', 'Document any agreed modifications'] :
        ['Proceed with standard caution', 'Keep records of all communications', 'Store document safely']
    };
  };

  return { analyzeDocument, isAnalyzing, error };
};
