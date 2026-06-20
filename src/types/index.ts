export type EventType = 'click' | 'input' | 'select' | 'navigate' | 'scroll' | 'assertion' | 'wait';

export interface AssertionConfig {
  type: 'text' | 'visible' | 'url';
  expectedValue: string;
  selector?: string;
}

export interface WaitConfig {
  type: 'networkIdle' | 'timeout';
  timeout?: number;
}

export interface RecordedStep {
  id: string;
  type: EventType;
  timestamp: number;
  url?: string;
  selector?: string;
  value?: string;
  scrollTop?: number;
  scrollLeft?: number;
  assertion?: AssertionConfig;
  waitConfig?: WaitConfig;
  meta?: {
    tagName?: string;
    textContent?: string;
    placeholder?: string;
  };
}

export type TargetFramework = 'playwright' | 'puppeteer';
export type OutputFormat = 'javascript' | 'yaml';

export interface TemplateConfig {
  framework: TargetFramework;
  format: OutputFormat;
  options?: {
    headless?: boolean;
    browserType?: 'chromium' | 'firefox' | 'webkit';
  };
}

export interface SelectorStrategy {
  name: string;
  priority: number;
  generate: (element: Element) => string | null;
}

export interface SelectorResult {
  selector: string;
  strategy: string;
  confidence: number;
}
