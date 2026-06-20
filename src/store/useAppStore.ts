import { create } from 'zustand';
import type { RecordedStep, AssertionConfig, WaitConfig, TemplateConfig, EventType } from '../types';
import { generateCode } from '../modules/template/codeGenerator';

const generateId = (): string => {
  return Math.random().toString(36).substring(2, 11);
};

interface AppState {
  isRecording: boolean;
  isPaused: boolean;
  currentUrl: string;
  steps: RecordedStep[];
  selectedStepId: string | null;
  exportConfig: TemplateConfig;
  highlightedStepId: string | null;

  startRecording: () => void;
  stopRecording: () => void;
  pauseRecording: () => void;
  resumeRecording: () => void;
  addStep: (step: Omit<RecordedStep, 'id' | 'timestamp'> & { timestamp?: number }) => void;
  updateStep: (id: string, updates: Partial<RecordedStep>) => void;
  deleteStep: (id: string) => void;
  reorderSteps: (startIndex: number, endIndex: number) => void;
  insertAssertion: (afterStepId: string, assertion: AssertionConfig) => void;
  insertWait: (afterStepId: string, waitConfig: WaitConfig) => void;
  setCurrentUrl: (url: string) => void;
  setExportConfig: (config: Partial<TemplateConfig>) => void;
  selectStep: (id: string | null) => void;
  highlightStep: (id: string | null) => void;
  clearAll: () => void;
  generateCode: () => string;
}

export const useAppStore = create<AppState>((set, get) => ({
  isRecording: false,
  isPaused: false,
  currentUrl: '',
  steps: [],
  selectedStepId: null,
  highlightedStepId: null,
  exportConfig: {
    framework: 'playwright',
    format: 'javascript',
    options: {
      headless: true,
      browserType: 'chromium',
    },
  },

  startRecording: () => {
    const state = get();
    if (state.steps.length === 0 && state.currentUrl) {
      const navigateStep: RecordedStep = {
        id: generateId(),
        type: 'navigate',
        timestamp: Date.now(),
        url: state.currentUrl,
      };
      set({
        isRecording: true,
        isPaused: false,
        steps: [navigateStep],
      });
    } else {
      set({
        isRecording: true,
        isPaused: false,
      });
    }
  },

  stopRecording: () => {
    set({
      isRecording: false,
      isPaused: false,
    });
  },

  pauseRecording: () => {
    set({ isPaused: true });
  },

  resumeRecording: () => {
    set({ isPaused: false });
  },

  addStep: (step) => {
    const state = get();
    if (!state.isRecording || state.isPaused) return;

    const lastStep = state.steps[state.steps.length - 1];
    
    if (lastStep && lastStep.type === 'scroll' && step.type === 'scroll') {
      const updatedSteps = [...state.steps];
      updatedSteps[updatedSteps.length - 1] = {
        ...lastStep,
        scrollTop: step.scrollTop,
        scrollLeft: step.scrollLeft,
        timestamp: step.timestamp || Date.now(),
      };
      set({ steps: updatedSteps, highlightedStepId: lastStep.id });
      setTimeout(() => set({ highlightedStepId: null }), 500);
      return;
    }

    if (lastStep && lastStep.type === 'input' && step.type === 'input' && lastStep.selector === step.selector) {
      const updatedSteps = [...state.steps];
      updatedSteps[updatedSteps.length - 1] = {
        ...lastStep,
        value: step.value,
        timestamp: step.timestamp || Date.now(),
      };
      set({ steps: updatedSteps, highlightedStepId: lastStep.id });
      setTimeout(() => set({ highlightedStepId: null }), 500);
      return;
    }

    const newStep: RecordedStep = {
      ...step,
      id: generateId(),
      timestamp: step.timestamp || Date.now(),
    } as RecordedStep;

    set({
      steps: [...state.steps, newStep],
      highlightedStepId: newStep.id,
    });

    setTimeout(() => set({ highlightedStepId: null }), 500);
  },

  updateStep: (id, updates) => {
    const state = get();
    const updatedSteps = state.steps.map(step =>
      step.id === id ? { ...step, ...updates } : step
    );
    set({ steps: updatedSteps });
  },

  deleteStep: (id) => {
    const state = get();
    const filteredSteps = state.steps.filter(step => step.id !== id);
    set({
      steps: filteredSteps,
      selectedStepId: state.selectedStepId === id ? null : state.selectedStepId,
    });
  },

  reorderSteps: (startIndex, endIndex) => {
    const state = get();
    const result = Array.from(state.steps);
    const [removed] = result.splice(startIndex, 1);
    result.splice(endIndex, 0, removed);
    set({ steps: result });
  },

  insertAssertion: (afterStepId, assertion) => {
    const state = get();
    const index = state.steps.findIndex(s => s.id === afterStepId);
    if (index === -1) return;

    const newStep: RecordedStep = {
      id: generateId(),
      type: 'assertion',
      timestamp: Date.now(),
      assertion,
    };

    const updatedSteps = [...state.steps];
    updatedSteps.splice(index + 1, 0, newStep);
    set({ steps: updatedSteps, highlightedStepId: newStep.id });
    setTimeout(() => set({ highlightedStepId: null }), 500);
  },

  insertWait: (afterStepId, waitConfig) => {
    const state = get();
    const index = state.steps.findIndex(s => s.id === afterStepId);
    if (index === -1) return;

    const newStep: RecordedStep = {
      id: generateId(),
      type: 'wait',
      timestamp: Date.now(),
      waitConfig,
    };

    const updatedSteps = [...state.steps];
    updatedSteps.splice(index + 1, 0, newStep);
    set({ steps: updatedSteps, highlightedStepId: newStep.id });
    setTimeout(() => set({ highlightedStepId: null }), 500);
  },

  setCurrentUrl: (url) => {
    set({ currentUrl: url });
  },

  setExportConfig: (config) => {
    const state = get();
    set({
      exportConfig: {
        ...state.exportConfig,
        ...config,
        options: {
          ...state.exportConfig.options,
          ...config.options,
        },
      },
    });
  },

  selectStep: (id) => {
    set({ selectedStepId: id });
  },

  highlightStep: (id) => {
    set({ highlightedStepId: id });
  },

  clearAll: () => {
    set({
      steps: [],
      selectedStepId: null,
      highlightedStepId: null,
      isRecording: false,
      isPaused: false,
    });
  },

  generateCode: () => {
    const state = get();
    return generateCode(state.steps, state.exportConfig);
  },
}));
