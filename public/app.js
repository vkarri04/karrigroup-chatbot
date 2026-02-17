const messagesEl = document.getElementById("messages");
const formEl = document.getElementById("chat-form");
const inputEl = document.getElementById("chat-input");
const sendButtonEl = document.getElementById("send-button");
const statusPillEl = document.getElementById("status-pill");
const chatCardEl = document.getElementById("chat-card");
const chatLauncherEl = document.getElementById("chat-launcher");
const closeChatEl = document.getElementById("close-chat");

// Toggle Chat logic
chatLauncherEl.addEventListener("click", () => {
  chatCardEl.classList.remove("hidden");
  chatLauncherEl.classList.add("hidden");

  // Wait for animation frame then focus
  setTimeout(() => inputEl.focus(), 100);
});

closeChatEl.addEventListener("click", () => {
  chatCardEl.classList.add("hidden");
  chatLauncherEl.classList.remove("hidden");
});

const history = [];

function addBubble(role, text) {
  const bubble = document.createElement("div");
  bubble.className = `bubble ${role}`;
  bubble.textContent = text;
  messagesEl.appendChild(bubble);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return bubble;
}

function setStatus(label, kind = "") {
  statusPillEl.textContent = label;
  statusPillEl.className = `status-pill ${kind}`.trim();
}

async function checkHealth() {
  try {
    const response = await fetch("/api/health");
    const data = await response.json();
    if (!data.ok) throw new Error("Health check failed.");

    if (!data.hasOpenAIKey) {
      setStatus("No API key", "warn");
      addBubble(
        "system",
        "OPENAI_API_KEY is not configured yet. The bot will still show resume snippets, but full AI answers need the key."
      );
      return;
    }

    setStatus("Online", "ok");
  } catch (error) {
    console.error(error);
    setStatus("Offline", "error");
    addBubble(
      "system",
      "Could not reach the backend. Start the server and refresh the page."
    );
  }
}

async function sendMessage() {
  const message = inputEl.value.trim();
  if (!message) return;

  addBubble("user", message);
  history.push({ role: "user", content: message });
  inputEl.value = "";
  sendButtonEl.disabled = true;

  const pendingBubble = addBubble("assistant", "Thinking...");

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, history })
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Request failed.");
    }

    pendingBubble.textContent = data.reply || "No response.";
    history.push({ role: "assistant", content: pendingBubble.textContent });
  } catch (error) {
    console.error(error);
    pendingBubble.textContent = `Error: ${error.message}`;
    pendingBubble.classList.add("system");
  } finally {
    sendButtonEl.disabled = false;
    inputEl.focus();
  }
}

formEl.addEventListener("submit", async (event) => {
  event.preventDefault();
  await sendMessage();
});

inputEl.addEventListener("keydown", async (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    await sendMessage();
  }
});

addBubble(
  "assistant",
  "Hi! I can tell you about Vinod's experience at top companies, the key projects he's delivered, and the value he brings to engineering teams. What would you like to know?"
);
checkHealth();
inputEl.focus();
