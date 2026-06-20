import type { SelectorStrategy } from '../../types';

const escapeCssValue = (value: string): string => {
  return value.replace(/"/g, '\\"');
};

export const dataTestIdStrategy: SelectorStrategy = {
  name: 'data-testid',
  priority: 100,
  generate: (element: Element): string | null => {
    const testId = element.getAttribute('data-testid') 
      || element.getAttribute('data-test-id') 
      || element.getAttribute('data-test');
    if (testId) {
      return `[data-testid="${escapeCssValue(testId)}"]`;
    }
    return null;
  },
};

export const idStrategy: SelectorStrategy = {
  name: 'id',
  priority: 90,
  generate: (element: Element): string | null => {
    const id = element.getAttribute('id');
    if (id && !id.includes(':')) {
      return `#${CSS.escape(id)}`;
    }
    return null;
  },
};

export const nameStrategy: SelectorStrategy = {
  name: 'name',
  priority: 80,
  generate: (element: Element): string | null => {
    const tagName = element.tagName.toLowerCase();
    const formElements = ['input', 'select', 'textarea', 'button'];
    if (formElements.includes(tagName)) {
      const name = element.getAttribute('name');
      if (name) {
        return `${tagName}[name="${escapeCssValue(name)}"]`;
      }
    }
    return null;
  },
};

export const ariaLabelStrategy: SelectorStrategy = {
  name: 'aria-label',
  priority: 70,
  generate: (element: Element): string | null => {
    const ariaLabel = element.getAttribute('aria-label');
    if (ariaLabel) {
      return `[aria-label="${escapeCssValue(ariaLabel)}"]`;
    }
    return null;
  },
};

export const placeholderStrategy: SelectorStrategy = {
  name: 'placeholder',
  priority: 65,
  generate: (element: Element): string | null => {
    const tagName = element.tagName.toLowerCase();
    const inputElements = ['input', 'textarea'];
    if (inputElements.includes(tagName)) {
      const placeholder = element.getAttribute('placeholder');
      if (placeholder) {
        return `${tagName}[placeholder="${escapeCssValue(placeholder)}"]`;
      }
    }
    return null;
  },
};

export const textContentStrategy: SelectorStrategy = {
  name: 'text-content',
  priority: 60,
  generate: (element: Element): string | null => {
    const tagName = element.tagName.toLowerCase();
    const textElements = ['button', 'a', 'span', 'div', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'];
    if (textElements.includes(tagName)) {
      const text = element.textContent?.trim();
      if (text && text.length > 0 && text.length <= 50) {
        return `${tagName}:has-text("${escapeCssValue(text)}")`;
      }
    }
    return null;
  },
};

export const classStrategy: SelectorStrategy = {
  name: 'class',
  priority: 50,
  generate: (element: Element): string | null => {
    const classes = Array.from(element.classList).filter(
      cls => !cls.includes('active') && !cls.includes('focus') && !cls.includes('hover')
    );
    if (classes.length > 0) {
      const tagName = element.tagName.toLowerCase();
      const classSelector = classes.slice(0, 3).map(c => `.${CSS.escape(c)}`).join('');
      const selector = `${tagName}${classSelector}`;
      if (classSelector) {
        return selector;
      }
    }
    return null;
  },
};

export const attributeStrategy: SelectorStrategy = {
  name: 'attribute',
  priority: 40,
  generate: (element: Element): string | null => {
    const tagName = element.tagName.toLowerCase();
    const usefulAttributes = ['type', 'value', 'role'];
    for (const attr of usefulAttributes) {
      const value = element.getAttribute(attr);
      if (value && !value.includes('{') && !value.includes('}')) {
        return `${tagName}[${attr}="${escapeCssValue(value)}"]`;
      }
    }
    return null;
  },
};

export const nthChildStrategy: SelectorStrategy = {
  name: 'nth-child',
  priority: 10,
  generate: (element: Element): string | null => {
    const parent = element.parentElement;
    if (!parent) return null;
    
    const siblings = Array.from(parent.children);
    const index = siblings.indexOf(element);
    if (index !== -1) {
      const tagName = element.tagName.toLowerCase();
      return `${tagName}:nth-child(${index + 1})`;
    }
    return null;
  },
};

export const allStrategies: SelectorStrategy[] = [
  dataTestIdStrategy,
  idStrategy,
  nameStrategy,
  ariaLabelStrategy,
  placeholderStrategy,
  textContentStrategy,
  classStrategy,
  attributeStrategy,
  nthChildStrategy,
].sort((a, b) => b.priority - a.priority);
