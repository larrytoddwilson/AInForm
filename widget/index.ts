// AInForm Embeddable Widget
// Provides a simple API to embed conversational forms on any website

interface ConvoConfig {
  formId: string;
  target?: string;
  mode?: 'inline' | 'bubble';
  appUrl?: string;
}

interface ConvoWidget {
  mount: (config: ConvoConfig) => void;
  unmount: () => void;
}

class ConvoWidgetImpl implements ConvoWidget {
  private iframe: HTMLIFrameElement | null = null;
  private container: HTMLElement | null = null;
  private bubble: HTMLElement | null = null;
  private config: ConvoConfig | null = null;

  mount(config: ConvoConfig): void {
    if (this.iframe) {
      console.warn('Convo widget is already mounted. Unmount first.');
      return;
    }

    this.config = config;

    const appUrl = config.appUrl || this.getAppUrl();
    const mode = config.mode || 'inline';

    if (mode === 'bubble') {
      this.mountBubble(appUrl, config.formId);
    } else {
      this.mountInline(appUrl, config.formId, config.target);
    }
  }

  unmount(): void {
    if (this.iframe) {
      this.iframe.remove();
      this.iframe = null;
    }

    if (this.bubble) {
      this.bubble.remove();
      this.bubble = null;
    }

    if (this.container) {
      this.container.innerHTML = '';
      this.container = null;
    }

    this.config = null;
  }

  private mountInline(appUrl: string, formId: string, target?: string): void {
    // Find target element
    const targetElement = target
      ? document.querySelector(target)
      : document.getElementById('convo');

    if (!targetElement) {
      console.error(
        `Convo widget: target element "${target || '#convo'}" not found`
      );
      return;
    }

    this.container = targetElement as HTMLElement;

    // Create iframe
    this.iframe = this.createIframe(appUrl, formId);
    this.iframe.style.width = '100%';
    this.iframe.style.height = '600px';
    this.iframe.style.border = '1px solid #e5e7eb';
    this.iframe.style.borderRadius = '8px';

    this.container.appendChild(this.iframe);
  }

  private mountBubble(appUrl: string, formId: string): void {
    // Create bubble button
    this.bubble = document.createElement('div');
    this.bubble.style.position = 'fixed';
    this.bubble.style.bottom = '20px';
    this.bubble.style.right = '20px';
    this.bubble.style.zIndex = '9999';

    // Create button
    const button = document.createElement('button');
    button.style.width = '60px';
    button.style.height = '60px';
    button.style.borderRadius = '50%';
    button.style.backgroundColor = '#0ea5e9';
    button.style.border = 'none';
    button.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
    button.style.cursor = 'pointer';
    button.style.display = 'flex';
    button.style.alignItems = 'center';
    button.style.justifyContent = 'center';
    button.innerHTML = `
      <svg width="24" height="24" fill="white" viewBox="0 0 24 24">
        <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/>
      </svg>
    `;

    let isOpen = false;

    button.addEventListener('click', () => {
      if (isOpen) {
        this.closeBubbleChat();
      } else {
        this.openBubbleChat(appUrl, formId);
      }
      isOpen = !isOpen;
    });

    this.bubble.appendChild(button);
    document.body.appendChild(this.bubble);
  }

  private openBubbleChat(appUrl: string, formId: string): void {
    if (this.iframe) return;

    // Create chat window
    const chatWindow = document.createElement('div');
    chatWindow.id = 'convo-bubble-chat';
    chatWindow.style.position = 'fixed';
    chatWindow.style.bottom = '90px';
    chatWindow.style.right = '20px';
    chatWindow.style.width = '400px';
    chatWindow.style.height = '600px';
    chatWindow.style.zIndex = '9998';
    chatWindow.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.15)';
    chatWindow.style.borderRadius = '12px';
    chatWindow.style.overflow = 'hidden';

    this.iframe = this.createIframe(appUrl, formId);
    this.iframe.style.width = '100%';
    this.iframe.style.height = '100%';
    this.iframe.style.border = 'none';

    chatWindow.appendChild(this.iframe);
    document.body.appendChild(chatWindow);
  }

  private closeBubbleChat(): void {
    const chatWindow = document.getElementById('convo-bubble-chat');
    if (chatWindow) {
      chatWindow.remove();
    }

    if (this.iframe) {
      this.iframe = null;
    }
  }

  private createIframe(appUrl: string, formId: string): HTMLIFrameElement {
    const iframe = document.createElement('iframe');
    iframe.src = `${appUrl}/embed/${formId}`;
    iframe.setAttribute('frameborder', '0');
    iframe.setAttribute('allowtransparency', 'true');
    return iframe;
  }

  private getAppUrl(): string {
    // Try to get app URL from script tag
    const script = document.currentScript as HTMLScriptElement;
    if (script && script.src) {
      const url = new URL(script.src);
      return url.origin;
    }

    // Fallback to localhost for development
    return 'http://localhost:3000';
  }
}

// Create global Convo object
declare global {
  interface Window {
    Convo: ConvoWidget;
  }
}

// Initialize
if (typeof window !== 'undefined') {
  window.Convo = new ConvoWidgetImpl();
}

export default window.Convo;
