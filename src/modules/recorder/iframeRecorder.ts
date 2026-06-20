import type { RecordedStep, EventType } from '../../types';
import { generateInjectedScript } from './eventCapturer';

export interface IframeRecorderOptions {
  iframeRef: HTMLIFrameElement | null;
  onEventCaptured: (step: Omit<RecordedStep, 'id' | 'timestamp'> & { timestamp?: number }) => void;
  onLoad?: (url: string) => void;
  onError?: (error: Error) => void;
}

export interface IframeEventData {
  eventType: string;
  selector?: string;
  value?: string;
  scrollTop?: number;
  scrollLeft?: number;
  url?: string;
  meta?: {
    tagName?: string;
    textContent?: string;
    placeholder?: string;
  };
  timestamp: number;
}

export class IframeRecorder {
  private iframeRef: HTMLIFrameElement | null;
  private onEventCaptured: IframeRecorderOptions['onEventCaptured'];
  private onLoad?: IframeRecorderOptions['onLoad'];
  private onError?: IframeRecorderOptions['onError'];
  private isRecording: boolean = false;
  private messageHandler: ((event: MessageEvent) => void) | null = null;
  private currentUrl: string = '';

  constructor(options: IframeRecorderOptions) {
    this.iframeRef = options.iframeRef;
    this.onEventCaptured = options.onEventCaptured;
    this.onLoad = options.onLoad;
    this.onError = options.onError;
    this.setupMessageListener();
  }

  private setupMessageListener(): void {
    this.messageHandler = (event: MessageEvent) => {
      if (!this.isRecording) return;
      
      const data = event.data;
      if (data && data.type === 'RECORDER_EVENT') {
        const eventData = data.data as IframeEventData;
        this.handleCapturedEvent(eventData);
      }
    };

    window.addEventListener('message', this.messageHandler);
  }

  private handleCapturedEvent(data: IframeEventData): void {
    const eventType = data.eventType;
    
    if (eventType === 'SCRIPT_INJECTED') {
      this.onLoad?.(data.url || '');
      return;
    }

    const typedEventType = eventType as EventType;

    const baseStep: Omit<RecordedStep, 'id' | 'timestamp'> & { timestamp?: number } = {
      type: typedEventType,
      timestamp: data.timestamp,
    };

    switch (typedEventType) {
      case 'click':
        baseStep.selector = data.selector;
        baseStep.meta = data.meta;
        break;
      case 'input':
        baseStep.selector = data.selector;
        baseStep.value = data.value;
        baseStep.meta = data.meta;
        break;
      case 'select':
        baseStep.selector = data.selector;
        baseStep.value = data.value;
        baseStep.meta = data.meta;
        break;
      case 'scroll':
        baseStep.scrollTop = data.scrollTop;
        baseStep.scrollLeft = data.scrollLeft;
        break;
      case 'navigate':
        baseStep.url = data.url;
        this.currentUrl = data.url || '';
        break;
      default:
        return;
    }

    this.onEventCaptured(baseStep);
  }

  async navigateTo(url: string): Promise<void> {
    if (!this.iframeRef) {
      this.onError?.(new Error('Iframe reference not available'));
      return;
    }

    try {
      const normalizedUrl = this.normalizeUrl(url);
      this.currentUrl = normalizedUrl;
      
      const response = await fetch(normalizedUrl);
      const html = await response.text();
      const injectedScript = generateInjectedScript();
      
      const modifiedHtml = html.replace(
        '</body>',
        `<script>${injectedScript}</script></body>`
      );

      this.iframeRef.srcdoc = modifiedHtml;
      
      this.iframeRef.onload = () => {
        this.onLoad?.(normalizedUrl);
      };
    } catch (error) {
      this.onError?.(error instanceof Error ? error : new Error('Failed to load URL'));
      this.loadMockPage(url);
    }
  }

  private normalizeUrl(url: string): string {
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      return 'https://' + url;
    }
    return url;
  }

  private loadMockPage(url: string): void {
    if (!this.iframeRef) return;

    const injectedScript = generateInjectedScript();
    const mockHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Demo Page - ${url}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      padding: 40px 20px;
    }
    .container {
      max-width: 800px;
      margin: 0 auto;
      background: white;
      border-radius: 16px;
      padding: 40px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
    }
    h1 {
      color: #1e293b;
      font-size: 28px;
      margin-bottom: 12px;
    }
    .subtitle {
      color: #64748b;
      margin-bottom: 32px;
    }
    .demo-section {
      margin-bottom: 32px;
      padding: 24px;
      background: #f8fafc;
      border-radius: 12px;
    }
    .demo-section h2 {
      color: #334155;
      font-size: 18px;
      margin-bottom: 16px;
    }
    .button-group {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
    }
    .btn {
      padding: 10px 20px;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      font-size: 14px;
      font-weight: 500;
      transition: all 0.2s;
    }
    .btn-primary {
      background: #3b82f6;
      color: white;
    }
    .btn-primary:hover { background: #2563eb; }
    .btn-secondary {
      background: #10b981;
      color: white;
    }
    .btn-secondary:hover { background: #059669; }
    .btn-outline {
      background: transparent;
      border: 2px solid #64748b;
      color: #475569;
    }
    .btn-outline:hover { border-color: #3b82f6; color: #3b82f6; }
    .form-group {
      margin-bottom: 16px;
    }
    .form-group label {
      display: block;
      margin-bottom: 6px;
      color: #475569;
      font-size: 14px;
      font-weight: 500;
    }
    .form-control {
      width: 100%;
      padding: 10px 14px;
      border: 2px solid #e2e8f0;
      border-radius: 8px;
      font-size: 14px;
      transition: border-color 0.2s;
    }
    .form-control:focus {
      outline: none;
      border-color: #3b82f6;
    }
    select.form-control {
      background: white;
    }
    .nav-links {
      display: flex;
      gap: 24px;
      margin-bottom: 24px;
      padding-bottom: 16px;
      border-bottom: 1px solid #e2e8f0;
    }
    .nav-links a {
      color: #3b82f6;
      text-decoration: none;
      font-weight: 500;
      cursor: pointer;
    }
    .nav-links a:hover { text-decoration: underline; }
    .content-area {
      min-height: 200px;
      padding: 20px;
      background: white;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
    }
    .info-box {
      padding: 16px;
      background: #dbeafe;
      border-left: 4px solid #3b82f6;
      border-radius: 4px;
      margin-bottom: 20px;
      color: #1e40af;
      font-size: 14px;
    }
    .long-content {
      margin-top: 32px;
      padding: 24px;
      background: #fef3c7;
      border-radius: 8px;
      color: #92400e;
      line-height: 1.8;
    }
    .spacer { height: 500px; }
  </style>
</head>
<body>
  <div class="container">
    <h1 data-testid="page-title">Demo Recording Page</h1>
    <p class="subtitle">This is a demo page for testing the web recorder. Try clicking, typing, selecting, and scrolling!</p>
    
    <div class="info-box">
      🎥 All actions you perform here will be recorded. Try interacting with the elements below!
    </div>

    <nav class="nav-links">
      <a data-testid="nav-home" onclick="showSection('home')">Home</a>
      <a data-testid="nav-form" onclick="showSection('form')">Form</a>
      <a data-testid="nav-about" onclick="showSection('about')">About</a>
    </nav>

    <div id="content" class="content-area">
      <div id="section-home">
        <div class="demo-section">
          <h2>Button Actions</h2>
          <div class="button-group">
            <button class="btn btn-primary" data-testid="btn-primary">Primary Button</button>
            <button class="btn btn-secondary" data-testid="btn-secondary">Secondary Button</button>
            <button class="btn btn-outline" data-testid="btn-outline">Outline Button</button>
          </div>
        </div>

        <div class="demo-section">
          <h2>Text Elements</h2>
          <p id="clickable-text" style="cursor: pointer; padding: 12px; background: #f1f5f9; border-radius: 8px;">
            Click on this text to record a click event on a paragraph element.
          </p>
        </div>
      </div>

      <div id="section-form" style="display: none;">
        <div class="demo-section">
          <h2>Form Inputs</h2>
          <div class="form-group">
            <label for="username">Username</label>
            <input type="text" id="username" class="form-control" data-testid="input-username" placeholder="Enter your username">
          </div>
          <div class="form-group">
            <label for="email">Email</label>
            <input type="email" id="email" class="form-control" data-testid="input-email" placeholder="Enter your email">
          </div>
          <div class="form-group">
            <label for="password">Password</label>
            <input type="password" id="password" class="form-control" data-testid="input-password" placeholder="Enter password">
          </div>
          <div class="form-group">
            <label for="role">Role</label>
            <select id="role" class="form-control" data-testid="select-role">
              <option value="">Select a role</option>
              <option value="admin">Administrator</option>
              <option value="user">Regular User</option>
              <option value="guest">Guest</option>
              <option value="editor">Content Editor</option>
            </select>
          </div>
          <div class="form-group">
            <label for="bio">Biography</label>
            <textarea id="bio" class="form-control" data-testid="input-bio" placeholder="Tell us about yourself..." rows="3"></textarea>
          </div>
        </div>
      </div>

      <div id="section-about" style="display: none;">
        <div class="demo-section">
          <h2>About This Demo</h2>
          <p>This demo page is designed to test the web recording capabilities. It includes various elements that you can interact with:</p>
          <ul style="margin-top: 16px; padding-left: 24px; line-height: 2;">
            <li>Clickable buttons with different styles</li>
            <li>Form inputs (text, email, password)</li>
            <li>Select dropdown</li>
            <li>Textarea for multi-line input</li>
            <li>Navigation links</li>
            <li>Scrollable content below</li>
          </ul>
        </div>
      </div>
    </div>

    <div class="long-content">
      <h3 style="margin-bottom: 16px;">Scroll Down for More Content</h3>
      <p>This section exists to test scroll event recording. Try scrolling down and up to see scroll events being captured.</p>
      <p style="margin-top: 16px;">The recorder will track both horizontal and vertical scroll positions. This is useful for testing pages with long content or horizontal scrolling elements.</p>
    </div>

    <div class="spacer"></div>

    <div class="demo-section" style="background: #dcfce7;">
      <h2>Bottom Section</h2>
      <p>You've scrolled to the bottom! Try clicking the button below.</p>
      <button class="btn btn-secondary" data-testid="btn-bottom" style="margin-top: 16px;">Bottom Button</button>
    </div>
  </div>

  <script>
    function showSection(section) {
      document.getElementById('section-home').style.display = 'none';
      document.getElementById('section-form').style.display = 'none';
      document.getElementById('section-about').style.display = 'none';
      document.getElementById('section-' + section).style.display = 'block';
      history.pushState({ section }, '', '#' + section);
    }
  </script>
  <script>${injectedScript}</script>
</body>
</html>`;

    this.iframeRef.srcdoc = mockHtml;
    this.iframeRef.onload = () => {
      this.onLoad?.(url);
    };
  }

  startRecording(): void {
    this.isRecording = true;
  }

  stopRecording(): void {
    this.isRecording = false;
  }

  getCurrentUrl(): string {
    return this.currentUrl;
  }

  setIframeRef(iframeRef: HTMLIFrameElement | null): void {
    this.iframeRef = iframeRef;
  }

  destroy(): void {
    if (this.messageHandler) {
      window.removeEventListener('message', this.messageHandler);
      this.messageHandler = null;
    }
    this.isRecording = false;
    this.iframeRef = null;
  }
}
