# StudyBuddy AI

An AI-powered student assistant web app built with HTML, CSS, JavaScript, Node.js, Express, and the Google Gemini API.

## Features
- **3 Study Modes:** Explain Simply, Quiz Me, and Summarize Notes
- **Formatted Responses:** Clean Markdown rendering (bold text, lists, code)
- **Topic Illustrations:** Automatically fetches related educational images via Wikipedia API
- **Saved History & Clear Chat:** Persists chat sessions locally using `localStorage`

## How to Run Locally
1. Clone this repository
2. Run `npm install`
3. Create a `.env` file and add `GEMINI_API_KEY=your_api_key_here`
4. Run `node server.js` and open `http://localhost:3000`