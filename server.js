require("dotenv").config();
const express = require("express");
const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static("public"));

// Helper function: Fetch a free educational image from Wikipedia
async function fetchTopicImage(topic) {
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(topic)}&gsrlimit=3&prop=pageimages&piprop=thumbnail&pithumbsize=500&format=json`;
    const res = await fetch(url, {
      headers: { "User-Agent": "StudyBuddyAI/1.0" },
    });
    const data = await res.json();

    const pages = Object.values(data.query?.pages || {}).sort((a, b) => a.index - b.index);
    const pageWithImage = pages.find((page) => page.thumbnail?.source);
    return pageWithImage ? pageWithImage.thumbnail.source : null;
  } catch (err) {
    console.error("Image fetch failed:", err);
    return null;
  }
}

app.post("/api/chat", async (req, res) => {
  try {
    const { message, mode } = req.body;

    if (!message || message.trim() === "") {
      return res.status(400).json({ error: "Please enter a question." });
    }

    let systemPrompt = "You are a patient, helpful student tutor. Explain concepts clearly with simple examples.";
    if (mode === "quiz") {
      systemPrompt = "You are a friendly tutor. Create 3 short practice quiz questions about the student's topic and wait for their answers.";
    } else if (mode === "summarize") {
      systemPrompt = "You are a study assistant. Summarize the student's notes into clear, easy-to-memorize bullet points.";
    }

    // Ask Gemini to add a 1-3 word Wikipedia topic tag at the end
    systemPrompt += " At the very end of your response, on a new line, include a 1 to 3 word Wikipedia search topic in this exact format: [TOPIC: Water cycle]";

    // IMPORTANT: Keep YOUR working model name in the URL below!
    const aiResponse = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemPrompt }],
          },
          contents: [
            {
              role: "user",
              parts: [{ text: message }],
            },
          ],
        }),
      }
    );

    const data = await aiResponse.json();

    if (!aiResponse.ok) {
      console.error("Gemini API Error:", data);
      return res.status(500).json({ error: "AI service error. Check your terminal." });
    }

    let rawReply = data.candidates?.[0]?.content?.parts?.[0]?.text || "Sorry, I couldn't generate an answer.";

    // Extract the [TOPIC: ...] tag and remove it from the text shown to the student
    let imageUrl = null;
    const topicMatch = rawReply.match(/\[TOPIC:\s*(.+?)\]/i);
    if (topicMatch) {
      const topic = topicMatch[1].trim();
      rawReply = rawReply.replace(/\[TOPIC:\s*.+?\]/i, "").trim();
      imageUrl = await fetchTopicImage(topic);
    }

    res.json({ reply: rawReply, imageUrl });
  } catch (error) {
    console.error("Server Error:", error);
    res.status(500).json({ error: "Something went wrong on the server." });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running! Open http://localhost:${PORT} in your browser.`);
});