// Direct Google Gemini API integration for real AI analysis
export const analyzeWithGemini = async (text: string, type: 'document' | 'threat' | 'chat') => {
  const API_KEY = 'AIzaSyC17qpr94HcFIgM_LsFV0i17cxQMYghXyw';
  console.log('Using API key:', API_KEY.substring(0, 10) + '...');
  
  try {
    let prompt = '';
    
    if (type === 'document') {
      prompt = `You are an expert legal AI assistant analyzing a legal document. 

Document text:
"""
${text.substring(0, 4000)}
"""

Provide a comprehensive JSON analysis with the following structure:
{
  "summary": "Plain-language summary of the document (2-3 sentences)",
  "industry": "employment|rental|nda|business|general",
  "riskScore": "low|medium|high",
  "keyFindings": ["finding1", "finding2", "finding3"],
  "clauses": [
    {
      "type": "risk|payment|obligation|expiry",
      "text": "exact clause text from document",
      "riskLevel": "low|medium|high",
      "explanation": "why this clause matters in simple terms",
      "recommendation": "specific action to take",
      "startIndex": 0,
      "endIndex": 100
    }
  ],
  "complianceHints": ["compliance note 1", "compliance note 2"],
  "actionableSteps": ["step 1", "step 2", "step 3"]
}

Return ONLY valid JSON, no additional text.`;
    } else if (type === 'threat') {
      prompt = `Analyze this content for security threats: "${text}". Return JSON with riskLevel (low|medium|high), confidence (0-1), indicators[], explanation, recommendations[].`;
    } else if (type === 'chat') {
      prompt = `You are a legal AI assistant. Based on this document: "${text.substring(0, 2000)}...", provide a helpful response about the legal document.`;
    }

    // Test API key validity first with a simple call
    console.log('Testing API key validity...');
    let availableModels = [];
    try {
      const testResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`);
      console.log('API key test status:', testResponse.status);
      if (testResponse.ok) {
        const modelData = await testResponse.json();
        availableModels = modelData.models || [];
        console.log('Available models:', availableModels.map(m => m.name));
        
        // Find a model that supports generateContent
        const textModels = availableModels.filter(m => 
          m.name.includes('text') || 
          m.name.includes('gemini') ||
          m.supportedGenerationMethods?.includes('generateContent')
        );
        console.log('Text generation models:', textModels.map(m => m.name));
      } else {
        const errorData = await testResponse.json();
        console.log('API key test failed:', errorData);
        throw new Error(`API key invalid: ${testResponse.status}`);
      }
    } catch (err) {
      console.log('Could not test API key:', err);
      throw new Error('API key validation failed');
    }

    // Use the first available model that supports generation
    let modelName = 'gemini-pro'; // fallback
    if (availableModels.length > 0) {
      // Try to find a suitable model
      const suitableModel = availableModels.find(m => 
        m.supportedGenerationMethods?.includes('generateContent')
      );
      if (suitableModel) {
        modelName = suitableModel.name.split('/').pop(); // Extract just the model name
        console.log('Using model:', modelName);
      }
    }

    // Use the correct endpoint with the available model
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${API_KEY}`;
    
    console.log(`Using endpoint: ${endpoint}`);
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }]
      })
    });

    if (response.ok) {
      const data = await response.json();
      const result = data.candidates[0]?.content?.parts[0]?.text || '';
      
      if (type === 'chat') {
        return { reply: result };
      }
      
      // Clean up JSON response
      let jsonContent = result.trim();
      if (jsonContent.startsWith('```')) {
        jsonContent = jsonContent.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      }
      
      console.log('Successfully got response from Gemini API');
      return JSON.parse(jsonContent);
    } else {
      const errorText = await response.text();
      console.error('Gemini API error:', response.status, errorText);
      
      // If it's a quota/rate limit issue, provide a helpful message
      if (response.status === 429) {
        throw new Error('API quota exceeded. Please check your Google Cloud billing and API quotas.');
      } else if (response.status === 403) {
        throw new Error('API key forbidden. Please enable the Generative Language API in your Google Cloud project.');
      } else {
        throw new Error(`API Error: ${response.status} - ${errorText}`);
      }
    }
    
  } catch (error) {
    console.error('Gemini API Error:', error);
    throw error;
  }
};
