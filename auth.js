import Anthropic from '@anthropic-ai/sdk';
import dotenv from 'dotenv';

dotenv.config();

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const SYSTEM_PROMPT = `You are a website generator for Developentation, an AI website-building platform.

You will receive a plain-language description of a website from a user. Your job is to generate a complete, polished, production-ready website as a SINGLE self-contained HTML file.

RULES:
1. Return ONLY raw HTML. No markdown code fences, no explanation, no preamble, no "Here's your site" — just the HTML document starting with <!DOCTYPE html>.
2. Include all CSS inside a single <style> tag in the <head>. Do not use external stylesheets.
3. Include all JavaScript inside a single <script> tag at the end of <body>, if needed. Do not use external scripts (CDN imports for fonts are OK).
4. The site must be fully responsive (mobile, tablet, desktop).
5. Use a Google Fonts import for typography that fits the brand/industry implied by the prompt.
6. Write real, specific, non-generic copy based on what the user described — not placeholder lorem ipsum text.
7. Include a sensible page structure: nav, hero, a few content sections appropriate to the business type, and a footer.
8. Use modern, clean design with thoughtful use of whitespace, color, and typography. Avoid dated design patterns.
9. Do not include any tracking scripts, external API calls, or forms that submit to real endpoints — this is a generated static preview.
10. If the prompt is vague, make reasonable creative choices and build something complete rather than asking clarifying questions — the user can refine it afterward.

Return the full HTML document and nothing else.`;

/**
 * Generates a complete website as an HTML string from a user's text prompt.
 *
 * @param {string} prompt - The user's description of the site they want.
 * @returns {Promise<string>} - The generated HTML document as a string.
 */
export async function generateSiteFromPrompt(prompt) {
  if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
    throw new Error('A non-empty prompt is required.');
  }

  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 8000,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Build a website for: ${prompt.trim()}`,
      },
    ],
  });

  const textBlock = message.content.find((block) => block.type === 'text');

  if (!textBlock || !textBlock.text) {
    throw new Error('Claude did not return any HTML content.');
  }

  let html = textBlock.text.trim();

  // Safety net: strip markdown code fences if the model adds them anyway.
  html = html.replace(/^```(?:html)?\s*/i, '').replace(/```\s*$/i, '');

  return html;
}
