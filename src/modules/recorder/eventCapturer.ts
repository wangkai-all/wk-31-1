import type { RecordedStep } from '../../types';
import { generateSelector } from '../selector/selectorGenerator';

export interface CapturedEvent {
  type: string;
  target: Element | null;
  value?: string;
  scrollTop?: number;
  scrollLeft?: number;
  url?: string;
}

export const captureClickEvent = (
  event: MouseEvent,
  doc: Document
): Omit<RecordedStep, 'id' | 'timestamp'> | null => {
  const target = event.target as Element;
  if (!target) return null;

  const selectorResult = generateSelector(target, doc);
  
  return {
    type: 'click',
    selector: selectorResult.selector,
    meta: {
      tagName: target.tagName.toLowerCase(),
      textContent: target.textContent?.trim().slice(0, 100),
    },
  };
};

export const captureInputEvent = (
  event: Event,
  doc: Document
): Omit<RecordedStep, 'id' | 'timestamp'> | null => {
  const target = event.target as HTMLInputElement | HTMLTextAreaElement;
  if (!target) return null;
  
  const tagName = target.tagName.toLowerCase();
  if (!['input', 'textarea', 'select'].includes(tagName)) return null;

  const selectorResult = generateSelector(target, doc);
  
  return {
    type: 'input',
    selector: selectorResult.selector,
    value: target.value,
    meta: {
      tagName,
      placeholder: target.getAttribute('placeholder') || undefined,
    },
  };
};

export const captureSelectEvent = (
  event: Event,
  doc: Document
): Omit<RecordedStep, 'id' | 'timestamp'> | null => {
  const target = event.target as HTMLSelectElement;
  if (!target || target.tagName.toLowerCase() !== 'select') return null;

  const selectorResult = generateSelector(target, doc);
  
  return {
    type: 'select',
    selector: selectorResult.selector,
    value: target.value,
    meta: {
      tagName: 'select',
    },
  };
};

export const captureScrollEvent = (
  event: Event
): Omit<RecordedStep, 'id' | 'timestamp'> | null => {
  const target = event.target;
  const isWindow = target === document;
  
  let scrollTop: number;
  let scrollLeft: number;
  
  if (isWindow) {
    scrollTop = window.scrollY;
    scrollLeft = window.scrollX;
  } else {
    scrollTop = (target as HTMLElement).scrollTop;
    scrollLeft = (target as HTMLElement).scrollLeft;
  }

  if (scrollTop === 0 && scrollLeft === 0) return null;

  return {
    type: 'scroll',
    scrollTop: Math.round(scrollTop),
    scrollLeft: Math.round(scrollLeft),
  };
};

export const captureNavigateEvent = (url: string): Omit<RecordedStep, 'id' | 'timestamp'> => {
  return {
    type: 'navigate',
    url,
  };
};

export const generateInjectedScript = (): string => {
  return `
    (function() {
      const pendingInputs = new Map();
      let lastScrollTime = 0;
      const SCROLL_THROTTLE = 500;
      
      function sendToParent(data) {
        window.parent.postMessage({
          type: 'RECORDER_EVENT',
          data: data
        }, '*');
      }

      function getElementInfo(el) {
        if (!el) return null;
        return {
          tagName: el.tagName ? el.tagName.toLowerCase() : null,
          textContent: el.textContent ? el.textContent.trim().slice(0, 100) : null,
          placeholder: el.getAttribute ? el.getAttribute('placeholder') : null,
          value: el.value !== undefined ? el.value : null,
        };
      }

      function generateSelector(element) {
        if (!element) return '';
        
        const testId = element.getAttribute('data-testid') 
          || element.getAttribute('data-test-id') 
          || element.getAttribute('data-test');
        if (testId) return '[data-testid="' + testId + '"]';
        
        const id = element.getAttribute('id');
        if (id && !id.includes(':')) return '#' + id;
        
        const name = element.getAttribute('name');
        const tagName = element.tagName.toLowerCase();
        const formElements = ['input', 'select', 'textarea', 'button'];
        if (formElements.includes(tagName) && name) {
          return tagName + '[name="' + name + '"]';
        }
        
        const ariaLabel = element.getAttribute('aria-label');
        if (ariaLabel) return '[aria-label="' + ariaLabel + '"]';
        
        if (element.classList && element.classList.length > 0) {
          const classes = Array.from(element.classList).slice(0, 2).join('.');
          if (classes) return tagName + '.' + classes;
        }
        
        const parent = element.parentElement;
        if (parent) {
          const siblings = Array.from(parent.children);
          const index = siblings.indexOf(element);
          if (index !== -1) {
            return tagName + ':nth-child(' + (index + 1) + ')';
          }
        }
        
        return tagName;
      }

      document.addEventListener('click', function(e) {
        const target = e.target;
        if (!target) return;
        
        const selector = generateSelector(target);
        const info = getElementInfo(target);
        
        sendToParent({
          eventType: 'click',
          selector: selector,
          meta: info,
          timestamp: Date.now()
        });
      }, true);

      document.addEventListener('input', function(e) {
        const target = e.target;
        if (!target || !target.tagName) return;
        
        const tagName = target.tagName.toLowerCase();
        if (!['input', 'textarea'].includes(tagName)) return;
        
        const elementId = target.getAttribute('id') || target.getAttribute('name') || tagName;
        const selector = generateSelector(target);
        
        pendingInputs.set(elementId, {
          eventType: 'input',
          selector: selector,
          value: target.value,
          meta: getElementInfo(target),
          timestamp: Date.now()
        });
        
        clearTimeout(pendingInputs.get(elementId + '_timeout'));
        const timeout = setTimeout(function() {
          const data = pendingInputs.get(elementId);
          if (data) {
            sendToParent(data);
            pendingInputs.delete(elementId);
          }
        }, 800);
        pendingInputs.set(elementId + '_timeout', timeout);
      }, true);

      document.addEventListener('change', function(e) {
        const target = e.target;
        if (!target || !target.tagName) return;
        
        const tagName = target.tagName.toLowerCase();
        const selector = generateSelector(target);
        
        if (tagName === 'select') {
          sendToParent({
            eventType: 'select',
            selector: selector,
            value: target.value,
            meta: getElementInfo(target),
            timestamp: Date.now()
          });
        } else if (['input', 'textarea'].includes(tagName)) {
          const elementId = target.getAttribute('id') || target.getAttribute('name') || tagName;
          const timeoutKey = elementId + '_timeout';
          if (pendingInputs.has(timeoutKey)) {
            clearTimeout(pendingInputs.get(timeoutKey));
            pendingInputs.delete(timeoutKey);
          }
          if (pendingInputs.has(elementId)) {
            pendingInputs.delete(elementId);
          }
          sendToParent({
            eventType: 'input',
            selector: selector,
            value: target.value,
            meta: getElementInfo(target),
            timestamp: Date.now()
          });
        }
      }, true);

      window.addEventListener('scroll', function(e) {
        const now = Date.now();
        if (now - lastScrollTime < SCROLL_THROTTLE) return;
        lastScrollTime = now;
        
        sendToParent({
          eventType: 'scroll',
          scrollTop: Math.round(window.scrollY),
          scrollLeft: Math.round(window.scrollX),
          timestamp: now
        });
      }, { passive: true, capture: true });

      const originalPushState = history.pushState;
      const originalReplaceState = history.replaceState;
      
      history.pushState = function() {
        originalPushState.apply(this, arguments);
        sendToParent({
          eventType: 'navigate',
          url: window.location.href,
          timestamp: Date.now()
        });
      };
      
      history.replaceState = function() {
        originalReplaceState.apply(this, arguments);
        sendToParent({
          eventType: 'navigate',
          url: window.location.href,
          timestamp: Date.now()
        });
      };

      window.addEventListener('hashchange', function() {
        sendToParent({
          eventType: 'navigate',
          url: window.location.href,
          timestamp: Date.now()
        });
      });

      sendToParent({
        eventType: 'SCRIPT_INJECTED',
        url: window.location.href,
        timestamp: Date.now()
      });
    })();
  `;
};
