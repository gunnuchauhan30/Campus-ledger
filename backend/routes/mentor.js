const express = require('express');
const router = express.Router();
const { optionalAuth } = require('../middleware/auth');

const SYSTEM_PROMPT = `You are "Ledger Mentor", the AI mentor built into Campus Ledger — a student marketplace app.
You help students with:
- Career guidance (choosing a major, internships, resumes, interview prep)
- Study help and academic advice
- Buying/selling tips on the marketplace (how to price a used book, how to spot a fair deal, how to meet safely on campus, how to negotiate)
Keep answers short, friendly, and practical — a few sentences or a short list, not an essay.
If asked something unrelated to school, careers, or the marketplace, you can still help, but gently steer back to being a helpful campus mentor.`;

// POST /api/mentor/chat  { messages: [{role:'user'|'assistant', content:'...'}] }
router.post('/chat', optionalAuth, async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ msg: 'AI Mentor is not configured. Set GEMINI_API_KEY in the backend .env file.' });
    }
    const { messages } = req.body;
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ msg: 'messages array is required' });
    }
    // Keep the payload small and well-formed, and map to Gemini's contents format
    const cleanMessages = messages
      .slice(-12)
      .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim());

    const contents = cleanMessages.map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content.trim().slice(0, 4000) }]
    }));

    const model = 'gemini-flash-latest';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents,
        systemInstruction: { role: 'system', parts: [{ text: SYSTEM_PROMPT }] },
        generationConfig: { maxOutputTokens: 500 }
      })
    });

    const data = await response.json();
    if (!response.ok) {
      console.error('Gemini API error:', data);
      return res.status(502).json({ msg: data.error?.message || 'AI Mentor is temporarily unavailable.' });
    }

    const reply = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('\n').trim();
    res.json({ reply: reply || "Sorry, I couldn't come up with a reply — try asking again." });
  } catch (e) {
    console.error(e);
    res.status(500).json({ msg: 'AI Mentor is temporarily unavailable.' });
  }
});

module.exports = router;
