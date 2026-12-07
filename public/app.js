const chatForm = document.getElementById("chat-form");
const userInput = document.getElementById("user-input");
const chatBox = document.getElementById("chat-box");
const studyMode = document.getElementById("study-mode");
const clearBtn = document.getElementById("clear-btn");

const STORAGE_KEY = "studybuddy_history";

function renderAIContent(element, markdownText, imageUrl = null) {
  const rawHtml = marked.parse(markdownText);
  element.innerHTML = DOMPurify.sanitize(rawHtml);

  // If the server found a related picture, display it inside the bubble
  if (imageUrl) {
    const img = document.createElement("img");
    img.src = imageUrl;
    img.alt = "Topic illustration";
    img.classList.add("topic-image");
    element.appendChild(img);
  }
}

function addMessage(text, senderClass, imageUrl = null) {
  const messageDiv = document.createElement("div");
  messageDiv.classList.add("message", senderClass);

  if (senderClass === "ai-message") {
    renderAIContent(messageDiv, text, imageUrl);
  } else {
    messageDiv.textContent = text;
  }

  chatBox.appendChild(messageDiv);
  chatBox.scrollTop = chatBox.scrollHeight;
  return messageDiv;
}

// Save a message to the browser's localStorage
function saveMessage(text, senderClass, imageUrl = null) {
  const history = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  history.push({ text, senderClass, imageUrl });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
}

// Load saved messages when the page opens
function loadHistory() {
  const history = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  if (history.length > 0) {
    chatBox.innerHTML = ""; // Clear the default welcome message
    history.forEach((msg) => {
      addMessage(msg.text, msg.senderClass, msg.imageUrl);
    });
  }
}

// Clear Chat button click
clearBtn.addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  chatBox.innerHTML = "";
  addMessage(
    "Hi! I'm StudyBuddy. Pick a study mode above and ask me anything you're studying today!",
    "ai-message"
  );
});

// Handle sending a new question
chatForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  const question = userInput.value.trim();
  if (!question) return;

  const selectedMode = studyMode.value;

  addMessage(question, "user-message");
  saveMessage(question, "user-message");
  userInput.value = "";

  const thinkingBubble = addMessage("Tutor is thinking...", "ai-message");

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: question,
        mode: selectedMode,
      }),
    });

    if (!response.ok) {
      throw new Error("Server responded with an error.");
    }

    const data = await response.json();

    renderAIContent(thinkingBubble, data.reply, data.imageUrl);
    saveMessage(data.reply, "ai-message", data.imageUrl);
  } catch (error) {
    console.error(error);
    thinkingBubble.textContent = "Oops! Could not reach the server. Please try again.";
  }

  chatBox.scrollTop = chatBox.scrollHeight;
});

// Load previous chat as soon as the page opens
loadHistory();