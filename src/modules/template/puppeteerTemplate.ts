import type { RecordedStep, TemplateConfig } from '../../types';

const escapeString = (str: string): string => {
  return str.replace(/'/g, "\\'").replace(/\n/g, '\\n');
};

const generateStepCode = (step: RecordedStep, indent: string = '  '): string => {
  switch (step.type) {
    case 'navigate':
      return `${indent}await page.goto('${escapeString(step.url || '')}', { waitUntil: 'networkidle2' });`;
    
    case 'click':
      return `${indent}await page.click('${escapeString(step.selector || '')}');`;
    
    case 'input':
      return `${indent}await page.type('${escapeString(step.selector || '')}', '${escapeString(step.value || '')}');`;
    
    case 'select':
      return `${indent}await page.select('${escapeString(step.selector || '')}', '${escapeString(step.value || '')}');`;
    
    case 'scroll':
      if (step.scrollLeft && step.scrollLeft > 0) {
        return `${indent}await page.evaluate((x, y) => window.scrollTo(x, y), ${step.scrollLeft}, ${step.scrollTop || 0});`;
      }
      return `${indent}await page.evaluate((y) => window.scrollTo(0, y), ${step.scrollTop || 0});`;
    
    case 'assertion':
      if (step.assertion) {
        switch (step.assertion.type) {
          case 'text':
            return `${indent}const text${step.id.slice(0, 4)} = await page.$eval('${escapeString(step.assertion.selector || '')}', el => el.textContent);\n${indent}expect(text${step.id.slice(0, 4)}).toContain('${escapeString(step.assertion.expectedValue)}');`;
          case 'visible':
            return `${indent}const isVisible${step.id.slice(0, 4)} = await page.evaluate((selector) => {\n${indent}  const el = document.querySelector(selector);\n${indent}  return el && el.offsetParent !== null;\n${indent}}, '${escapeString(step.assertion.selector || '')}');\n${indent}expect(isVisible${step.id.slice(0, 4)}).toBe(true);`;
          case 'url':
            return `${indent}expect(page.url()).toContain('${escapeString(step.assertion.expectedValue)}');`;
        }
      }
      return '';
    
    case 'wait':
      if (step.waitConfig) {
        if (step.waitConfig.type === 'networkIdle') {
          return `${indent}await page.waitForNavigation({ waitUntil: 'networkidle2' });`;
        } else if (step.waitConfig.type === 'timeout') {
          return `${indent}await page.waitForTimeout(${step.waitConfig.timeout || 1000});`;
        }
      }
      return '';
    
    default:
      return '';
  }
};

export const generatePuppeteerJS = (
  steps: RecordedStep[],
  config: TemplateConfig
): string => {
  const navigateStep = steps.find(s => s.type === 'navigate');
  const otherSteps = steps.filter(s => s.type !== 'navigate');
  
  const stepCodes = otherSteps
    .map(step => generateStepCode(step, '    '))
    .filter(code => code.length > 0)
    .join('\n');

  const headless = config.options?.headless ?? true;
  const browserType = config.options?.browserType || 'chromium';

  return `const puppeteer = require('puppeteer');
const expect = require('expect');

describe('Recorded Test', () => {
  let browser;
  let page;

  beforeAll(async () => {
    browser = await puppeteer.launch({
      headless: ${headless},
      slowMo: 10,
    });
    page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720 });
  });

  afterAll(async () => {
    await browser.close();
  });

  test('recorded-flow', async () => {
    await page.goto('${escapeString(navigateStep?.url || 'https://example.com')}', { waitUntil: 'networkidle2' });
${stepCodes}
  });
});
`;
};

export const generatePuppeteerYAML = (
  steps: RecordedStep[],
  config: TemplateConfig
): string => {
  const yamlSteps = steps.map(step => {
    const base: Record<string, unknown> = { action: step.type };
    
    switch (step.type) {
      case 'navigate':
        base.url = step.url;
        base.waitUntil = 'networkidle2';
        break;
      case 'click':
        base.selector = step.selector;
        break;
      case 'input':
        base.selector = step.selector;
        base.value = step.value;
        break;
      case 'select':
        base.selector = step.selector;
        base.value = step.value;
        break;
      case 'scroll':
        base.scrollTop = step.scrollTop;
        base.scrollLeft = step.scrollLeft;
        break;
      case 'assertion':
        if (step.assertion) {
          base.assertionType = step.assertion.type;
          base.expectedValue = step.assertion.expectedValue;
          if (step.assertion.selector) {
            base.selector = step.assertion.selector;
          }
        }
        break;
      case 'wait':
        if (step.waitConfig) {
          base.waitType = step.waitConfig.type;
          if (step.waitConfig.timeout) {
            base.timeout = step.waitConfig.timeout;
          }
        }
        break;
    }
    
    return base;
  });

  const yamlContent = {
    name: 'Recorded Puppeteer Test',
    browser: config.options?.browserType || 'chromium',
    headless: config.options?.headless ?? true,
    viewport: {
      width: 1280,
      height: 720,
    },
    steps: yamlSteps,
  };

  return `# Puppeteer Test Configuration
# Generated by Web Recorder

name: "${yamlContent.name}"
browser: "${yamlContent.browser}"
headless: ${yamlContent.headless}
viewport:
  width: ${yamlContent.viewport.width}
  height: ${yamlContent.viewport.height}

steps:
${yamlContent.steps.map((step, index) => {
  const lines: string[] = [];
  lines.push(`  - step: ${index + 1}`);
  lines.push(`    action: "${step.action}"`);
  
  Object.entries(step)
    .filter(([key]) => key !== 'action')
    .forEach(([key, value]) => {
      if (typeof value === 'string') {
        lines.push(`    ${key}: "${value}"`);
      } else if (value !== undefined && value !== null) {
        lines.push(`    ${key}: ${value}`);
      }
    });
  
  return lines.join('\n');
}).join('\n\n')}
`;
};
