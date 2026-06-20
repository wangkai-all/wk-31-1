import type { SelectorResult } from '../../types';
import { allStrategies } from './strategies';

const generateHierarchicalSelector = (element: Element, maxDepth: number = 3): string => {
  const parts: string[] = [];
  let current: Element | null = element;
  let depth = 0;

  while (current && depth < maxDepth) {
    let bestPart: string | null = null;
    
    for (const strategy of allStrategies) {
      const result = strategy.generate(current);
      if (result) {
        bestPart = result;
        break;
      }
    }

    if (!bestPart) {
      const tagName = current.tagName.toLowerCase();
      bestPart = tagName;
    }

    parts.unshift(bestPart);
    current = current.parentElement;
    depth++;
  }

  return parts.join(' > ');
};

const isSelectorUnique = (selector: string, element: Element, doc: Document): boolean => {
  try {
    const elements = doc.querySelectorAll(selector);
    return elements.length === 1 && elements[0] === element;
  } catch {
    return false;
  }
};

export const generateSelector = (element: Element, doc: Document): SelectorResult => {
  for (const strategy of allStrategies) {
    const selector = strategy.generate(element);
    if (selector) {
      if (isSelectorUnique(selector, element, doc)) {
        return {
          selector,
          strategy: strategy.name,
          confidence: strategy.priority,
        };
      }
    }
  }

  let hierarchicalSelector = generateHierarchicalSelector(element, 3);
  
  if (isSelectorUnique(hierarchicalSelector, element, doc)) {
    return {
      selector: hierarchicalSelector,
      strategy: 'hierarchical',
      confidence: 30,
    };
  }

  hierarchicalSelector = generateHierarchicalSelector(element, 5);
  
  return {
    selector: hierarchicalSelector,
    strategy: 'hierarchical-fallback',
    confidence: 20,
  };
};

export const generateSelectorWithFallback = (element: Element, doc: Document): string[] => {
  const selectors: string[] = [];
  
  for (const strategy of allStrategies) {
    const selector = strategy.generate(element);
    if (selector) {
      selectors.push(selector);
    }
  }
  
  selectors.push(generateHierarchicalSelector(element, 3));
  selectors.push(generateHierarchicalSelector(element, 5));
  
  return [...new Set(selectors)];
};
