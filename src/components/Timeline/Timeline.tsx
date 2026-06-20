import { useMemo } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useAppStore } from '../../store/useAppStore';
import { StepCard } from './StepCard';
import { List, Plus, AlertCircle, Clock, Check, X } from 'lucide-react';
import { useState } from 'react';
import type { AssertionConfig, WaitConfig } from '../../types';

export const Timeline = () => {
  const { steps, reorderSteps, insertAssertion, insertWait } = useAppStore();
  
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showAssertionModal, setShowAssertionModal] = useState(false);
  const [showWaitModal, setShowWaitModal] = useState(false);
  const [assertionType, setAssertionType] = useState<'text' | 'visible' | 'url'>('visible');
  const [assertionValue, setAssertionValue] = useState('');
  const [assertionSelector, setAssertionSelector] = useState('');
  const [waitType, setWaitType] = useState<'networkIdle' | 'timeout'>('networkIdle');
  const [waitTimeout, setWaitTimeout] = useState(1000);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = steps.findIndex(s => s.id === active.id);
      const newIndex = steps.findIndex(s => s.id === over.id);
      reorderSteps(oldIndex, newIndex);
    }
  };

  const stepIds = useMemo(() => steps.map(s => s.id), [steps]);

  const handleAddAssertion = () => {
    const assertion: AssertionConfig = {
      type: assertionType,
      expectedValue: assertionValue,
      selector: assertionSelector || undefined,
    };
    
    if (steps.length > 0) {
      insertAssertion(steps[steps.length - 1].id, assertion);
    } else {
      alert('请先添加一些步骤，然后再插入断言');
      return;
    }
    
    setShowAssertionModal(false);
    setAssertionType('visible');
    setAssertionValue('');
    setAssertionSelector('');
  };

  const handleAddWait = () => {
    const waitConfig: WaitConfig = {
      type: waitType,
      timeout: waitType === 'timeout' ? waitTimeout : undefined,
    };
    
    if (steps.length > 0) {
      insertWait(steps[steps.length - 1].id, waitConfig);
    } else {
      alert('请先添加一些步骤，然后再插入等待');
      return;
    }
    
    setShowWaitModal(false);
    setWaitType('networkIdle');
    setWaitTimeout(1000);
  };

  return (
    <div className="flex flex-col h-full bg-space-dark rounded-lg overflow-hidden border border-slate-700/50">
      <div className="flex items-center justify-between p-3 bg-space-blue/50 border-b border-slate-700/50">
        <div className="flex items-center gap-2">
          <List className="w-5 h-5 text-tech-blue" />
          <h2 className="text-sm font-semibold text-slate-200">Timeline</h2>
          <span className="text-xs text-slate-500 bg-slate-700/50 px-2 py-0.5 rounded-full">
            {steps.length} steps
          </span>
        </div>

        <div className="relative">
          <button
            onClick={() => setShowAddMenu(!showAddMenu)}
            className="flex items-center gap-1 px-3 py-1.5 bg-tech-blue hover:bg-tech-blue/90 text-white text-xs rounded-lg font-medium transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>

          {showAddMenu && (
            <div className="absolute right-0 top-full mt-1 bg-space-dark border border-slate-700 rounded-lg shadow-xl z-20 py-1 min-w-[160px]">
              <button
                onClick={() => { setShowAddMenu(false); setShowAssertionModal(true); }}
                className="w-full px-3 py-2 text-left text-sm text-slate-200 hover:bg-slate-700/50 flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 text-rose-400" />
                Add Assertion
              </button>
              <button
                onClick={() => { setShowAddMenu(false); setShowWaitModal(true); }}
                className="w-full px-3 py-2 text-left text-sm text-slate-200 hover:bg-slate-700/50 flex items-center gap-2"
              >
                <Clock className="w-4 h-4 text-amber-400" />
                Add Wait
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {steps.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-500">
            <div className="w-16 h-16 mb-4 rounded-full bg-slate-800/50 flex items-center justify-center">
              <List className="w-8 h-8 text-slate-600" />
            </div>
            <p className="text-sm font-medium text-slate-400 mb-1">No steps recorded</p>
            <p className="text-xs text-slate-500 text-center max-w-[200px]">
              Click "Start Recording" and interact with the page to capture actions
            </p>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={stepIds} strategy={verticalListSortingStrategy}>
              {steps.map((step, index) => (
                <StepCard key={step.id} step={step} index={index} />
              ))}
            </SortableContext>
          </DndContext>
        )}
      </div>

      {showAssertionModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-space-blue border border-slate-700 rounded-xl p-6 w-full max-w-md shadow-2xl">
            <h3 className="text-lg font-semibold text-slate-200 mb-4 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-rose-400" />
              Add Assertion
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Assertion Type</label>
                <div className="flex gap-2">
                  {(['text', 'visible', 'url'] as const).map((type) => (
                    <button
                      key={type}
                      onClick={() => setAssertionType(type)}
                      className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
                        assertionType === type
                          ? 'bg-tech-blue text-white'
                          : 'bg-space-dark text-slate-400 hover:bg-space-light/50'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {assertionType !== 'visible' && (
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    {assertionType === 'url' ? 'Expected URL' : 'Expected Value'}
                  </label>
                  <input
                    type="text"
                    value={assertionValue}
                    onChange={(e) => setAssertionValue(e.target.value)}
                    placeholder={`Enter expected ${assertionType}...`}
                    className="w-full px-3 py-2 bg-space-dark border border-slate-600 rounded-lg text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-tech-blue/50 focus:ring-1 focus:ring-tech-blue/50"
                  />
                </div>
              )}

              {assertionType !== 'url' && (
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Selector (optional)
                  </label>
                  <input
                    type="text"
                    value={assertionSelector}
                    onChange={(e) => setAssertionSelector(e.target.value)}
                    placeholder="e.g., [data-testid='element']"
                    className="w-full px-3 py-2 bg-space-dark border border-slate-600 rounded-lg text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-tech-blue/50 focus:ring-1 focus:ring-tech-blue/50 font-mono"
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => setShowAssertionModal(false)}
                className="px-4 py-2 bg-space-dark hover:bg-space-light/50 text-slate-300 rounded-lg text-sm font-medium transition-colors flex items-center gap-1"
              >
                <X className="w-4 h-4" />
                Cancel
              </button>
              <button
                onClick={handleAddAssertion}
                className="px-4 py-2 bg-tech-blue hover:bg-tech-blue/90 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-1"
              >
                <Check className="w-4 h-4" />
                Add
              </button>
            </div>
          </div>
        </div>
      )}

      {showWaitModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-space-blue border border-slate-700 rounded-xl p-6 w-full max-w-md shadow-2xl">
            <h3 className="text-lg font-semibold text-slate-200 mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-400" />
              Add Wait
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Wait Type</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setWaitType('networkIdle')}
                    className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      waitType === 'networkIdle'
                        ? 'bg-tech-blue text-white'
                        : 'bg-space-dark text-slate-400 hover:bg-space-light/50'
                    }`}
                  >
                    Network Idle
                  </button>
                  <button
                    onClick={() => setWaitType('timeout')}
                    className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      waitType === 'timeout'
                        ? 'bg-tech-blue text-white'
                        : 'bg-space-dark text-slate-400 hover:bg-space-light/50'
                    }`}
                  >
                    Timeout
                  </button>
                </div>
              </div>

              {waitType === 'timeout' && (
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Timeout (ms)
                  </label>
                  <input
                    type="number"
                    value={waitTimeout}
                    onChange={(e) => setWaitTimeout(parseInt(e.target.value) || 1000)}
                    min="100"
                    step="100"
                    className="w-full px-3 py-2 bg-space-dark border border-slate-600 rounded-lg text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-tech-blue/50 focus:ring-1 focus:ring-tech-blue/50 font-mono"
                  />
                  <div className="flex gap-2 mt-2">
                    {[500, 1000, 2000, 5000].map((val) => (
                      <button
                        key={val}
                        onClick={() => setWaitTimeout(val)}
                        className={`px-2 py-1 text-xs rounded transition-colors ${
                          waitTimeout === val
                            ? 'bg-tech-blue text-white'
                            : 'bg-space-dark text-slate-400 hover:bg-space-light/50'
                        }`}
                      >
                        {val}ms
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {waitType === 'networkIdle' && (
                <div className="p-3 bg-amber-orange/10 border border-amber-orange/30 rounded-lg">
                  <p className="text-xs text-amber-orange">
                    ⚠️ Network Idle wait is a placeholder. Playwright will wait for network activity to cease, while Puppeteer will wait for navigation to complete.
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => setShowWaitModal(false)}
                className="px-4 py-2 bg-space-dark hover:bg-space-light/50 text-slate-300 rounded-lg text-sm font-medium transition-colors flex items-center gap-1"
              >
                <X className="w-4 h-4" />
                Cancel
              </button>
              <button
                onClick={handleAddWait}
                className="px-4 py-2 bg-tech-blue hover:bg-tech-blue/90 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-1"
              >
                <Check className="w-4 h-4" />
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
