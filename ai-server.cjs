const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
const port = 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Initialize Google AI
const genAI = new GoogleGenerativeAI('AIzaSyA0SHTLghq6u4m_uvy7YIg7ivuc94WQgVo');

// Test endpoint
app.get('/api/test', (req, res) => {
  console.log('Received GET request to /api/test');
  res.json({ message: 'Local API is working!', timestamp: new Date().toISOString() });
});

// Document Analysis Endpoint
app.post('/api/analyze-document', async (req, res) => {
  console.log('Received request to /api/analyze-document');
  try {
    const { text, filename } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'No text provided' });
    }

    console.log('Analyzing document with Google AI...');
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
    
    const prompt = `You are an expert legal AI assistant analyzing a legal document. 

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

    const result = await model.generateContent(prompt);
    const response = await result.response;
    let jsonContent = response.text().trim();
    
    if (jsonContent.startsWith('```')) {
      jsonContent = jsonContent.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    }

    const analysis = JSON.parse(jsonContent);

    // Add unique IDs to clauses
    if (analysis.clauses) {
      analysis.clauses = analysis.clauses.map((clause, index) => ({
        ...clause,
        id: `clause-${index}`,
      }));
    }

    console.log('Analysis completed successfully');
    res.json({ analysis });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Threat Detection Endpoint
app.post('/api/detect-threat', async (req, res) => {
  try {
    const { content, type } = req.body;

    if (!content || !type) {
      return res.status(400).json({ error: 'Content and type required' });
    }

    console.log(`Analyzing ${type} threat with Google AI...`);
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

    const threatPrompts = {
      phishing: `Analyze this email for phishing indicators: "${content}". Return JSON with riskLevel (low|medium|high), confidence (0-1), indicators[], explanation, recommendations[].`,
      fake_profile: `Analyze this profile for authenticity: "${content}". Return JSON with riskLevel (low|medium|high), confidence (0-1), indicators[], explanation, recommendations[].`,
      scam_message: `Analyze this message for scam indicators: "${content}". Return JSON with riskLevel (low|medium|high), confidence (0-1), indicators[], explanation, recommendations[].`,
      url: `Analyze this URL for threats: "${content}". Return JSON with riskLevel (low|medium|high), confidence (0-1), indicators[], explanation, recommendations[].`
    };

    const prompt = threatPrompts[type] || threatPrompts.scam_message;
    const result = await model.generateContent(prompt);
    const response = await result.response;
    let jsonContent = response.text().trim();
    
    if (jsonContent.startsWith('```')) {
      jsonContent = jsonContent.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    }

    const analysis = JSON.parse(jsonContent);
    console.log('Threat analysis completed successfully');
    res.json({ analysis: { ...analysis, type, content } });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Legal Chat Endpoint
app.post('/api/legal-chat', async (req, res) => {
  try {
    const { messages, documentText } = req.body;

    if (!messages || !documentText) {
      return res.status(400).json({ error: 'Messages and document text required' });
    }

    console.log('Processing legal chat with Google AI...');
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

    const context = `Document context: "${documentText.substring(0, 2000)}..."`;
    const lastMessage = messages[messages.length - 1]?.content || '';

    const prompt = `You are a legal AI assistant. Based on this document context: "${context}", answer this question: "${lastMessage}". Provide a helpful, accurate response about the legal document.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    
    console.log('Chat response completed successfully');
    res.json({ reply: response.text() });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.listen(port, () => {
  console.log(`Local AI server running on http://localhost:${port}`);
  console.log('Ready to analyze documents with real Google Gemini AI!');
});
