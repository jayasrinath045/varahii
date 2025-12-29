import express from 'express';
import cors from 'cors';
import { GoogleGenerativeAI } from '@google/generative-ai';
import multer from 'multer';
import * as pdfParse from 'pdf-parse';
import * as mammoth from 'mammoth';

const app = express();
const port = 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// File upload setup
const upload = multer({ storage: multer.memoryStorage() });

// Initialize Google AI with correct API version
const genAI = new GoogleGenerativeAI('AIzaSyA0SHTLghq6u4m_uvy7YIg7ivuc94WQgVo');

// Test endpoint
app.get('/api/test', (req, res) => {
  console.log('Received GET request to /api/test');
  res.json({ message: 'Local API is working!', timestamp: new Date().toISOString() });
});

// Document Analysis Endpoint
app.post('/api/analyze-document', upload.single('file'), async (req, res) => {
  console.log('Received request to /api/analyze-document');
  try {
    let text = '';
    
    if (req.file) {
      // Extract text from uploaded file
      if (req.file.mimetype === 'application/pdf') {
        const pdfData = await pdfParse(req.file.buffer);
        text = pdfData.text;
      } else if (req.file.mimetype.includes('word')) {
        const result = await mammoth.extractRawText({ buffer: req.file.buffer });
        text = result.value;
      } else if (req.file.mimetype === 'text/plain') {
        text = req.file.buffer.toString('utf-8');
      }
    } else if (req.body.text) {
      text = req.body.text;
    }

    if (!text) {
      return res.status(400).json({ error: 'No text provided' });
    }

    console.log('Testing Google AI API...');
    const model = genAI.getGenerativeModel({ model: 'gemini-1.0-pro' });
    
    const prompt = `You are an expert legal AI assistant analyzing a legal document. 

Document text:
"""
${text}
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

    console.log('Sending request to Google AI...');
    const result = await model.generateContent(prompt);
    console.log('Received response from Google AI');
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

    const model = genAI.getGenerativeModel({ model: 'gemini-1.0-pro' });

    const threatPrompts = {
      phishing: `Analyze this email for phishing indicators: "${content}". Return JSON with riskLevel, confidence, indicators[], explanation, recommendations[].`,
      fake_profile: `Analyze this profile for authenticity: "${content}". Return JSON with riskLevel, confidence, indicators[], explanation, recommendations[].`,
      scam_message: `Analyze this message for scam indicators: "${content}". Return JSON with riskLevel, confidence, indicators[], explanation, recommendations[].`,
      url: `Analyze this URL for threats: "${content}". Return JSON with riskLevel, confidence, indicators[], explanation, recommendations[].`
    };

    const prompt = threatPrompts[type] || threatPrompts.scam_message;
    const result = await model.generateContent(prompt);
    const response = await result.response;
    let jsonContent = response.text().trim();
    
    if (jsonContent.startsWith('```')) {
      jsonContent = jsonContent.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    }

    const analysis = JSON.parse(jsonContent);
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

    const model = genAI.getGenerativeModel({ model: 'gemini-1.0-pro' });

    const context = `Document context: "${documentText.substring(0, 2000)}..."`;

    const chatHistory = messages.map(msg => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }]
    }));

    const chat = model.startChat({
      history: chatHistory,
      generationConfig: {
        maxOutputTokens: 1000,
      },
    });

    const result = await chat.sendMessage(`Context: ${context}\n\nUser: ${messages[messages.length - 1].content}`);
    const response = await result.response;

    res.json({ reply: response.text() });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.listen(port, () => {
  console.log(`Local AI server running on http://localhost:${port}`);
  console.log('Ready to analyze documents!');
});