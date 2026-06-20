import { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useAppStore } from '../../store/useAppStore';
import type { RecordedStep } from '../../types';
import { 
  GripVertical, 
  Trash2, 
  Edit3, 
  Plus, 
  Check, 
  X,
  MousePointer,
  Type,
  List,
  Globe,
  ArrowDown,
  AlertCircle,
  Clock,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

interface StepCardProps {
  step: RecordedStep;
  index: number;
}

const getStepIcon = (type: string) => {
  switch (type) {
    case 'click': return <MousePointer className="w-4 h-4" />;
    case 'input': return <Type className="w-4 h-4" />;
    case 'select': return <List className="w-4 h-4" />;
    case 'navigate': return <Globe className="w-4 h-4" />;
    case 'scroll': return <ArrowDown className="w-4 h-4" />;
    case 'assertion': return <AlertCircle className="w-4 h-4" />;
    case 'wait': return <Clock className="w-4 h-4" />;
    default: return <MousePointer className="w-4 h-4" />;
  }
};

const getStepColor = (type: string) => {
  switch (type) {
    case 'click': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    case 'input': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
    case 'select': return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
    case 'navigate': return 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30';
    case 'scroll': return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
    case 'assertion': return 'bg-rose-500/20 text-rose-400 border-rose-500/30';
    case 'wait': return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
    default: return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
  }
};

const getStepDescription = (step: RecordedStep): string => {
  switch (step.type) {
    case 'click':
      return `Click ${step.meta?.textContent || step.selector || 'element'}`;
    case 'input':
      return `Type "${step.value?.slice(0, 30) || ''}"${step.value && step.value.length > 30 ? '...' : ''}`;
    case 'select':
      return `Select "${step.value}"`;
    case 'navigate':
      return `Navigate to ${step.url?.slice(0, 40) || ''}${step.url && step.url.length > 40 ? '...' : ''}`;
    case 'scroll':
      return `Scroll to (${step.scrollTop || 0}, ${step.scrollLeft || 0})`;
    case 'assertion':
      if (step.assertion) {
        switch (step.assertion.type) {
          case 'text': return `Assert text contains "${step.assertion.expectedValue}"`;
          case 'visible': return `Assert element is visible`;
          case 'url': return `Assert URL contains "${step.assertion.expectedValue}"`;
        }
      }
      return 'Assertion';
    case 'wait':
      if (step.waitConfig) {
        if (step.waitConfig.type === 'networkIdle') return 'Wait for network idle';
        return `Wait ${step.waitConfig.timeout || 1000}ms`;
      }
      return 'Wait';
    default:
      return step.type;
  }
};

export const StepCard = ({ step, index }: StepCardProps) => {
  const { 
    selectedStepId, 
    highlightedStepId,
    selectStep, 
    deleteStep, 
    updateStep,
    insertAssertion,
    insertWait
  } = useAppStore();
  
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(step.selector || '');
  const [showMenu, setShowMenu] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: step.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const isSelected = selectedStepId === step.id;
  const isHighlighted = highlightedStepId === step.id;

  const handleSaveEdit = () => {
    updateStep(step.id, { selector: editValue });
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setEditValue(step.selector || '');
    setIsEditing(false);
  };

  const handleInsertAssertion = () => {
    const defaultAssertion = {
      type: 'visible' as const,
      expectedValue: '',
      selector: step.selector,
    };
    insertAssertion(step.id, defaultAssertion);
    setShowMenu(false);
  };

  const handleInsertWait = () => {
    const defaultWait = {
      type: 'networkIdle' as const,
    };
    insertWait(step.id, defaultWait);
    setShowMenu(false);
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('zh-CN', { hour12: false });
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`step-card group relative rounded-lg border transition-all duration-200 ${
        isDragging ? 'opacity-50 scale-[0.98]' : ''
      } ${
        isHighlighted ? 'animate-highlight' : ''
      } ${
        isSelected 
          ? 'border-tech-blue/50 bg-tech-blue/10' 
          : 'border-slate-700/50 bg-space-blue/30 hover:border-slate-600/50 hover:bg-space-blue/50'
      }`}
      onClick={() => selectStep(isSelected ? null : step.id)}
    >
      <div className="flex items-start gap-2 p-3">
        <div
          {...attributes}
          {...listeners}
          className="mt-1 p-1 rounded cursor-grab active:cursor-grabbing text-slate-500 hover:text-slate-300 hover:bg-slate-700/50 transition-colors"
        >
          <GripVertical className="w-4 h-4" />
        </div>

        <div className={`w-8 h-8 flex items-center justify-center rounded-lg border ${getStepColor(step.type)} flex-shrink-0`}>
          {getStepIcon(step.type)}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-slate-500">#{index + 1}</span>
            <span className="text-xs text-slate-400">{formatTime(step.timestamp)}</span>
            <span className="text-xs px-1.5 py-0.5 rounded bg-slate-700/50 text-slate-400 capitalize">
              {step.type}
            </span>
          </div>
          
          <p className="text-sm text-slate-200 font-medium truncate">
            {getStepDescription(step)}
          </p>

          {isEditing ? (
            <div className="mt-2 flex items-center gap-2">
              <input
                type="text"
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                className="flex-1 px-2 py-1 bg-space-dark border border-slate-600 rounded text-xs font-mono text-slate-200 focus:outline-none focus:border-tech-blue"
                onClick={(e) => e.stopPropagation()}
                autoFocus
              />
              <button
                onClick={(e) => { e.stopPropagation(); handleSaveEdit(); }}
                className="p-1 rounded bg-emerald-green/20 text-emerald-400 hover:bg-emerald-green/30"
              >
                <Check className="w-3 h-3" />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); handleCancelEdit(); }}
                className="p-1 rounded bg-rose-red/20 text-rose-400 hover:bg-rose-red/30"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ) : (
            step.selector && (
              <div className="mt-1">
                <code className="text-xs font-mono text-tech-blue/80 bg-tech-blue/5 px-2 py-0.5 rounded break-all">
                  {step.selector}
                </code>
              </div>
            )
          )}

          {expanded && (
            <div className="mt-3 pt-3 border-t border-slate-700/50 space-y-2">
              {step.value && (
                <div>
                  <span className="text-xs text-slate-500">Value:</span>
                  <code className="block text-xs font-mono text-emerald-400 mt-1">
                    {step.value}
                  </code>
                </div>
              )}
              {step.meta && (
                <div>
                  <span className="text-xs text-slate-500">Metadata:</span>
                  <div className="text-xs text-slate-400 mt-1 space-y-0.5">
                    {step.meta.tagName && <div>Tag: {step.meta.tagName}</div>}
                    {step.meta.textContent && <div>Text: {step.meta.textContent.slice(0, 50)}</div>}
                    {step.meta.placeholder && <div>Placeholder: {step.meta.placeholder}</div>}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => { e.stopPropagation(); setExpanded(!expanded); }}
            className="p-1.5 rounded hover:bg-slate-700/50 text-slate-400 hover:text-slate-200 transition-colors"
            title={expanded ? 'Collapse' : 'Expand'}
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          <div className="relative">
            <button
              onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); }}
              className="p-1.5 rounded hover:bg-slate-700/50 text-slate-400 hover:text-slate-200 transition-colors"
              title="Insert after"
            >
              <Plus className="w-4 h-4" />
            </button>

            {showMenu && (
              <div className="absolute right-0 top-full mt-1 bg-space-dark border border-slate-700 rounded-lg shadow-xl z-20 py-1 min-w-[160px]">
                <button
                  onClick={(e) => { e.stopPropagation(); handleInsertAssertion(); }}
                  className="w-full px-3 py-2 text-left text-sm text-slate-200 hover:bg-slate-700/50 flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 text-rose-400" />
                  Insert Assertion
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); handleInsertWait(); }}
                  className="w-full px-3 py-2 text-left text-sm text-slate-200 hover:bg-slate-700/50 flex items-center gap-2"
                >
                  <Clock className="w-4 h-4 text-amber-400" />
                  Insert Wait
                </button>
              </div>
            )}
          </div>

          <button
            onClick={(e) => { e.stopPropagation(); setIsEditing(true); }}
            className="p-1.5 rounded hover:bg-slate-700/50 text-slate-400 hover:text-slate-200 transition-colors"
            title="Edit selector"
          >
            <Edit3 className="w-4 h-4" />
          </button>

          <button
            onClick={(e) => { e.stopPropagation(); deleteStep(step.id); }}
            className="p-1.5 rounded hover:bg-rose-red/20 text-slate-400 hover:text-rose-400 transition-colors"
            title="Delete step"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
