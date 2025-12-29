import { useState } from 'react';
import { analyzeWithGemini } from '@/lib/gemini';
import type { ThreatAnalysis, ThreatType } from '@/types';

export const useThreatDetection = () => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const analyzeThreat = async (
    content: string,
    type: ThreatType
  ): Promise<Omit<ThreatAnalysis, 'id' | 'timestamp'> | null> => {
    setIsAnalyzing(true);
    setError(null);

    try {
      // Use direct Google Gemini API for real AI analysis
      console.log(`Analyzing ${type} threat with Google Gemini API...`);
      const analysis = await analyzeWithGemini(content, 'threat');
      
      console.log('Real threat analysis completed successfully');
      return {
        type,
        content,
        ...analysis,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Threat detection failed';
      console.warn('Gemini API error, using mock data:', message);
      setError('AI API unavailable - showing demo data');
      // Clean up content - remove console error messages
      const cleanContent = content.includes('installHook.js') ? 'Suspicious URL content' : content;
      return getMockThreatAnalysis(cleanContent, type);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Mock threat analysis for demonstration
  const getMockThreatAnalysis = (content: string, type: ThreatType) => {
    console.log('Getting mock analysis for type:', type, 'content:', content);
    
    // Real URL analysis without API calls
    const analyzeUrl = (url: string) => {
      const indicators = [];
      let riskLevel: 'low' | 'medium' | 'high' = 'low';
      let confidence = 0.5;
      
      try {
        const urlObj = new URL(url);
        
        // Check for suspicious patterns
        if (urlObj.hostname.includes('bit.ly') || urlObj.hostname.includes('tinyurl') || urlObj.hostname.includes('t.co')) {
          indicators.push('URL shortening service detected');
          riskLevel = 'medium';
          confidence += 0.2;
        }
        
        if (urlObj.protocol !== 'https:') {
          indicators.push('Non-HTTPS protocol (insecure connection)');
          riskLevel = 'medium';
          confidence += 0.15;
        }
        
        if (urlObj.hostname.length > 20 || urlObj.hostname.match(/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/)) {
          indicators.push('Suspicious domain format');
          riskLevel = 'high';
          confidence += 0.25;
        }
        
        if (url.includes('chatgpt') || url.includes('openai')) {
          indicators.push('AI service domain detected');
          riskLevel = 'low';
          confidence += 0.1;
        }
        
        if (urlObj.pathname.includes('/c/') || urlObj.pathname.includes('/chat/')) {
          indicators.push('Chat or conversation link detected');
          riskLevel = 'low';
          confidence += 0.1;
        }
        
      } catch (err) {
        indicators.push('Invalid URL format');
        riskLevel = 'high';
        confidence = 0.9;
      }
      
      return { indicators, riskLevel, confidence: Math.min(confidence, 0.95) };
    };
    
    const mockAnalyses = {
      phishing: {
        riskLevel: 'high' as const,
        confidence: 0.92,
        indicators: ['Urgent language requesting immediate action', 'Suspicious links or attachments', 'Requests for sensitive information'],
        explanation: 'This message exhibits characteristics commonly associated with phishing attempts designed to trick recipients into revealing personal or financial information.',
        recommendations: ['Do not click on any links or download attachments', 'Verify the sender through official channels', 'Report as phishing to your email provider']
      },
      fake_profile: {
        riskLevel: 'medium' as const,
        confidence: 0.78,
        indicators: ['Limited profile information', 'Recently created account', 'Generic profile photos'],
        explanation: 'This profile shows signs of being potentially fabricated or used for deceptive purposes.',
        recommendations: ['Search for the person on other platforms', 'Be cautious about sharing personal information', 'Verify identity through mutual connections']
      },
      scam_message: {
        riskLevel: 'high' as const,
        confidence: 0.91,
        indicators: ['Promise of large financial gain', 'Request for upfront payment', 'Poor grammar and spelling'],
        explanation: 'This message contains classic scam indicators including unrealistic promises and payment requests.',
        recommendations: ['Do not send money or share financial details', 'Report the message to platform administrators', 'Block the sender']
      },
      url: {
        riskLevel: 'medium' as const,
        confidence: 0.68,
        indicators: ['URL shortening service detected', 'Domain recently registered', 'Misspelled brand names in URL'],
        explanation: 'This URL shows characteristics that could indicate malicious intent or deceptive practices.',
        recommendations: ['Use URL checking tools before visiting', 'Hover over links to preview actual destination', 'Avoid entering credentials on unfamiliar sites']
      },
      'suspicious-url': {
        riskLevel: 'medium' as const,
        confidence: 0.75,
        indicators: [],
        explanation: '',
        recommendations: []
      }
    };

    // For suspicious URLs, do real analysis
    if (type === 'suspicious-url') {
      const urlAnalysis = analyzeUrl(content);
      return {
        type,
        content,
        riskLevel: urlAnalysis.riskLevel,
        score: Math.round(urlAnalysis.confidence * 100),
        indicators: urlAnalysis.indicators,
        explanation: `URL analysis completed. This ${urlAnalysis.riskLevel === 'high' ? 'high-risk' : urlAnalysis.riskLevel === 'medium' ? 'suspicious' : 'low-risk'} URL shows ${urlAnalysis.indicators.length} potential security indicator${urlAnalysis.indicators.length !== 1 ? 's' : ''}. ${urlAnalysis.riskLevel === 'high' ? 'Exercise extreme caution.' : urlAnalysis.riskLevel === 'medium' ? 'Proceed with caution.' : 'Appears safe for browsing.'}`,
        recommendations: urlAnalysis.riskLevel === 'high' ? 
          ['Do not visit this URL directly', 'Use virus scanning tools to check the link', 'Report the URL to cybersecurity authorities'] :
          urlAnalysis.riskLevel === 'medium' ?
          ['Verify the source before visiting', 'Use preview tools to check the destination', 'Avoid entering personal information'] :
          ['URL appears safe', 'Still exercise normal browsing caution', 'Share with others if helpful']
      };
    }

    const mockAnalysis = mockAnalyses[type];
    console.log('Mock analysis found:', mockAnalysis);
    
    if (!mockAnalysis) {
      console.error('No mock analysis found for type:', type);
      // Return a default analysis
      return {
        type,
        content,
        riskLevel: 'medium' as const,
        score: 75,
        indicators: ['Suspicious content detected'],
        explanation: 'This content shows some characteristics that may require further investigation.',
        recommendations: ['Exercise caution when interacting with this content']
      };
    }
    
    return {
      type,
      content,
      ...mockAnalysis,
      score: mockAnalysis.confidence ? Math.round(mockAnalysis.confidence * 100) : 75
    };
  };

  return { analyzeThreat, isAnalyzing, error };
};
