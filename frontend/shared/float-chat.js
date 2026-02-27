/**
 * Shared floating chat — shown on all pages except /passport-intelligence/
 */
(function () {
  if (window.location.pathname.includes('/passport-intelligence')) return;

  // Ensure Material Symbols font is loaded for chat icons
  if (!document.querySelector('link[href*="Material+Symbols"]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0';
    document.head.appendChild(link);
  }

  function escapeHtml(s) {
    const div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  const html = `
    <div class="float-chat" id="floatChat">
      <div class="float-chat-window" id="floatChatWindow">
        <div class="chat-header chat-header-brand">
          <span class="chat-avatar chat-avatar-agent">
            <span class="material-symbols-outlined">person</span>
          </span>
          <div class="chat-title-wrap">
            <h4 class="chat-title">AI Consultant</h4>
            <span class="chat-subtitle">Staff use only — available when logged in</span>
          </div>
          <button type="button" class="chat-close" id="floatChatClose" aria-label="Close chat">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>
        <div class="chat-messages" id="floatChatMessages">
          <div class="chat-msg chat-msg-agent">
            <span class="msg-avatar msg-avatar-agent">
              <span class="material-symbols-outlined">person</span>
            </span>
            <div class="msg-bubble msg-bubble-agent">Hi! How can I help you with this case?</div>
          </div>
          <div class="chat-msg chat-msg-user">
            <div class="msg-bubble msg-bubble-user">I need more guidance on the documentation requirements.</div>
            <span class="msg-avatar msg-avatar-user">
              <span class="material-symbols-outlined">person</span>
            </span>
          </div>
          <div class="chat-msg chat-msg-agent">
            <span class="msg-avatar msg-avatar-agent">
              <span class="material-symbols-outlined">person</span>
            </span>
            <div class="msg-bubble msg-bubble-agent">I can help with that. What specific documents are you unsure about?</div>
          </div>
        </div>
        <div class="chat-input-bar">
          <input type="text" class="chat-input" placeholder="Please write your message and press the Send button..." id="chatInput">
          <button type="button" class="chat-btn chat-btn-emoji" aria-label="Add emoji">
            <span class="material-symbols-outlined">mood</span>
          </button>
          <button type="button" class="chat-btn chat-btn-send" aria-label="Send" id="btnAiChat">
            <span class="material-symbols-outlined">send</span>
          </button>
        </div>
      </div>
      <button type="button" class="float-chat-toggle" id="floatChatToggle" aria-label="Open chat">
        <span class="material-symbols-outlined">chat</span>
      </button>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', html);

  const floatChat = document.getElementById('floatChat');
  const floatChatToggle = document.getElementById('floatChatToggle');
  const floatChatClose = document.getElementById('floatChatClose');
  const chatInput = document.getElementById('chatInput');
  const chatMessages = document.getElementById('floatChatMessages');

  floatChatToggle?.addEventListener('click', () => floatChat?.classList.toggle('open'));
  floatChatClose?.addEventListener('click', () => floatChat?.classList.remove('open'));

  function sendChatMessage() {
    const text = (chatInput?.value || '').trim();
    if (!text || !chatMessages) return;
    const userMsg = document.createElement('div');
    userMsg.className = 'chat-msg chat-msg-user';
    userMsg.innerHTML = `<div class="msg-bubble msg-bubble-user">${escapeHtml(text)}</div><span class="msg-avatar msg-avatar-user"><span class="material-symbols-outlined">person</span></span>`;
    chatMessages.appendChild(userMsg);
    chatInput.value = '';
    chatMessages.scrollTop = chatMessages.scrollHeight;
    setTimeout(() => {
      const agentMsg = document.createElement('div');
      agentMsg.className = 'chat-msg chat-msg-agent';
      agentMsg.innerHTML = `<span class="msg-avatar msg-avatar-agent"><span class="material-symbols-outlined">person</span></span><div class="msg-bubble msg-bubble-agent">Thanks for your message. I'm here to help with this case. What would you like to know?</div>`;
      chatMessages.appendChild(agentMsg);
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }, 800);
  }

  document.getElementById('btnAiChat')?.addEventListener('click', sendChatMessage);
  chatInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); sendChatMessage(); }
  });
})();
