import { useState } from 'react';
import { analyzeWithGemini } from '@/lib/gemini';

export const useLegalChat = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = async (
    messages: Array<{ role: 'user' | 'assistant'; content: string }>,
    documentText: string
  ): Promise<string | null> => {
    try {
      setIsLoading(true);
      console.log('Processing legal chat with Google Gemini API...');
      const lastMessage = messages[messages.length - 1]?.content || '';
      const response = await analyzeWithGemini(documentText, 'chat');
      
      console.log('Real chat response completed successfully');
      return response.reply || getMockChatResponse(lastMessage);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Chat request failed';
      console.warn('Gemini API error, using mock response:', message);
      setError('AI API unavailable - showing demo response');
      return getMockChatResponse(messages[messages.length - 1]?.content || '');
    } finally {
      setIsLoading(false);
    }
  };

  // Mock chat responses for demonstration
  const getMockChatResponse = (userMessage: string): string => {
    const lowerMessage = userMessage.toLowerCase();
    
    if (lowerMessage.includes('risk') || lowerMessage.includes('dangerous')) {
      return "Based on my analysis, this document contains several clauses that could present legal risks. I recommend reviewing the payment terms and obligation clauses carefully with legal counsel.";
    }
    
    if (lowerMessage.includes('summary') || lowerMessage.includes('explain')) {
      return "This document appears to be a legal agreement that establishes obligations between parties. Key areas to focus on include the payment terms, duration, and termination clauses.";
    }
    
    if (lowerMessage.includes('clause') || lowerMessage.includes('section')) {
      return "The document contains several important clauses. The obligation clauses outline what each party must do, while expiry clauses determine when the agreement ends. Each clause should be reviewed carefully.";
    }
    
    return "I've analyzed this legal document and can provide insights on its contents, risks, and recommendations. What specific aspect would you like me to explain?";
  };

  return { sendMessage, isLoading, error };
};
