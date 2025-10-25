/**
 * AI Forms Widget - Web Component
 * Embeddable chat and form interface
 */

export class AIFormsWidget extends HTMLElement {
  private shadow: ShadowRoot;
  private apiUrl: string;
  private tenantId: string;
  private formId?: string;
  private sessionId?: string;
  private isOpen: boolean = false;
  private messages: Array<{ role: string; content: string }> = [];

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });
    this.apiUrl = this.getAttribute('api-url') || 'http://localhost:3000/api';
    this.tenantId = this.getAttribute('tenant') || '';
    this.formId = this.getAttribute('form') || undefined;
  }

  async connectedCallback() {
    await this.initSession();
    this.render();
    this.attachEventListeners();
  }

  private async initSession() {
    try {
      const response = await fetch(`${this.apiUrl}/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: this.tenantId,
          formId: this.formId,
        }),
      });

      const data = await response.json();
      this.sessionId = data.sessionId;
    } catch (error) {
      console.error('Failed to initialize session:', error);
    }
  }

  private render() {
    const theme = this.getAttribute('theme') || 'light';
    const position = this.getAttribute('position') || 'bottom-right';

    this.shadow.innerHTML = `
      <style>
        :host {
          --primary-color: ${this.getAttribute('primary-color') || '#0ea5e9'};
          --background-color: ${theme === 'dark' ? '#1f2937' : '#ffffff'};
          --text-color: ${theme === 'dark' ? '#f3f4f6' : '#1f2937'};
          --border-color: ${theme === 'dark' ? '#374151' : '#e5e7eb'};
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
        }

        .launcher {
          position: fixed;
          ${position.includes('bottom') ? 'bottom: 20px;' : 'top: 20px;'}
          ${position.includes('right') ? 'right: 20px;' : 'left: 20px;'}
          width: 60px;
          height: 60px;
          border-radius: 50%;
          background: var(--primary-color);
          color: white;
          border: none;
          cursor: pointer;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          z-index: 9999;
          transition: transform 0.2s;
        }

        .launcher:hover {
          transform: scale(1.1);
        }

        .widget {
          position: fixed;
          ${position.includes('bottom') ? 'bottom: 90px;' : 'top: 90px;'}
          ${position.includes('right') ? 'right: 20px;' : 'left: 20px;'}
          width: 380px;
          height: 600px;
          max-height: calc(100vh - 120px);
          background: var(--background-color);
          border-radius: 12px;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
          display: flex;
          flex-direction: column;
          z-index: 9998;
          overflow: hidden;
          transition: opacity 0.2s, transform 0.2s;
        }

        .widget.hidden {
          opacity: 0;
          transform: translateY(20px);
          pointer-events: none;
        }

        .header {
          padding: 16px;
          background: var(--primary-color);
          color: white;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .header h3 {
          margin: 0;
          font-size: 18px;
          font-weight: 600;
        }

        .close-btn {
          background: transparent;
          border: none;
          color: white;
          font-size: 24px;
          cursor: pointer;
          padding: 0;
          width: 32px;
          height: 32px;
        }

        .messages {
          flex: 1;
          padding: 16px;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .message {
          padding: 12px;
          border-radius: 8px;
          max-width: 80%;
          word-wrap: break-word;
        }

        .message.user {
          background: var(--primary-color);
          color: white;
          align-self: flex-end;
          margin-left: auto;
        }

        .message.assistant {
          background: var(--border-color);
          color: var(--text-color);
          align-self: flex-start;
        }

        .input-area {
          padding: 16px;
          border-top: 1px solid var(--border-color);
          display: flex;
          gap: 8px;
        }

        .input {
          flex: 1;
          padding: 12px;
          border: 1px solid var(--border-color);
          border-radius: 8px;
          font-size: 14px;
          font-family: inherit;
          background: var(--background-color);
          color: var(--text-color);
        }

        .input:focus {
          outline: none;
          border-color: var(--primary-color);
        }

        .send-btn {
          padding: 12px 20px;
          background: var(--primary-color);
          color: white;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          font-weight: 600;
          transition: opacity 0.2s;
        }

        .send-btn:hover {
          opacity: 0.9;
        }

        .send-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .typing-indicator {
          padding: 12px;
          color: var(--text-color);
          opacity: 0.7;
          font-style: italic;
        }
      </style>

      <button class="launcher" aria-label="Open chat">💬</button>

      <div class="widget hidden">
        <div class="header">
          <h3>Chat</h3>
          <button class="close-btn" aria-label="Close chat">&times;</button>
        </div>

        <div class="messages"></div>

        <div class="input-area">
          <input
            type="text"
            class="input"
            placeholder="Type a message..."
            aria-label="Message input"
          />
          <button class="send-btn">Send</button>
        </div>
      </div>
    `;
  }

  private attachEventListeners() {
    const launcher = this.shadow.querySelector('.launcher') as HTMLButtonElement;
    const widget = this.shadow.querySelector('.widget') as HTMLDivElement;
    const closeBtn = this.shadow.querySelector('.close-btn') as HTMLButtonElement;
    const input = this.shadow.querySelector('.input') as HTMLInputElement;
    const sendBtn = this.shadow.querySelector('.send-btn') as HTMLButtonElement;

    launcher?.addEventListener('click', () => this.toggleWidget());
    closeBtn?.addEventListener('click', () => this.toggleWidget());
    sendBtn?.addEventListener('click', () => this.sendMessage());
    input?.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.sendMessage();
    });
  }

  private toggleWidget() {
    this.isOpen = !this.isOpen;
    const widget = this.shadow.querySelector('.widget');
    if (this.isOpen) {
      widget?.classList.remove('hidden');
      const input = this.shadow.querySelector('.input') as HTMLInputElement;
      input?.focus();
    } else {
      widget?.classList.add('hidden');
    }
  }

  private async sendMessage() {
    const input = this.shadow.querySelector('.input') as HTMLInputElement;
    const message = input.value.trim();

    if (!message || !this.sessionId) return;

    // Add user message to UI
    this.addMessage('user', message);
    input.value = '';

    // Show typing indicator
    this.showTyping();

    try {
      // Stream completion
      const response = await fetch(`${this.apiUrl}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: this.sessionId,
          input: message,
          messages: this.messages,
        }),
      });

      if (!response.body) throw new Error('No response body');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let assistantMessage = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = JSON.parse(line.slice(6));
            if (data.text) {
              assistantMessage += data.text;
              this.updateTypingMessage(assistantMessage);
            }
            if (data.finish) {
              this.hideTyping();
              this.addMessage('assistant', assistantMessage);
            }
          }
        }
      }
    } catch (error) {
      console.error('Send message error:', error);
      this.hideTyping();
      this.addMessage('assistant', 'Sorry, something went wrong. Please try again.');
    }
  }

  private addMessage(role: string, content: string) {
    this.messages.push({ role, content });

    const messagesDiv = this.shadow.querySelector('.messages') as HTMLDivElement;
    const messageEl = document.createElement('div');
    messageEl.className = `message ${role}`;
    messageEl.textContent = content;
    messagesDiv.appendChild(messageEl);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
  }

  private showTyping() {
    const messagesDiv = this.shadow.querySelector('.messages') as HTMLDivElement;
    const typingEl = document.createElement('div');
    typingEl.className = 'typing-indicator';
    typingEl.textContent = 'Typing...';
    typingEl.id = 'typing';
    messagesDiv.appendChild(typingEl);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
  }

  private updateTypingMessage(content: string) {
    const typingEl = this.shadow.querySelector('#typing');
    if (typingEl) {
      typingEl.className = 'message assistant';
      typingEl.textContent = content;
    }
  }

  private hideTyping() {
    const typingEl = this.shadow.querySelector('#typing');
    if (typingEl) {
      typingEl.remove();
    }
  }
}
