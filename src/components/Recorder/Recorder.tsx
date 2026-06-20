import { useRef, useEffect, useState, useCallback } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { IframeRecorder } from '../../modules/recorder/iframeRecorder';
import { RefreshCw, ArrowLeft, ArrowRight, Globe, Loader2 } from 'lucide-react';

export const Recorder = () => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const recorderRef = useRef<IframeRecorder | null>(null);
  const [urlInput, setUrlInput] = useState('demo-page');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const { 
    isRecording, 
    addStep, 
    setCurrentUrl, 
    currentUrl 
  } = useAppStore();

  const handleEventCaptured = useCallback((event: unknown) => {
    addStep(event as Parameters<typeof addStep>[0]);
  }, [addStep]);

  const handleLoad = useCallback((url: string) => {
    setIsLoading(false);
    setError(null);
    setCurrentUrl(url);
  }, [setCurrentUrl]);

  const handleError = useCallback((err: Error) => {
    setIsLoading(false);
    setError(err.message);
    console.warn('Navigation error (showing demo page):', err.message);
  }, []);

  useEffect(() => {
    if (iframeRef.current) {
      recorderRef.current = new IframeRecorder({
        iframeRef: iframeRef.current,
        onEventCaptured: handleEventCaptured,
        onLoad: handleLoad,
        onError: handleError,
      });

      recorderRef.current.navigateTo('demo-page');
    }

    return () => {
      recorderRef.current?.destroy();
    };
  }, [handleEventCaptured, handleLoad, handleError]);

  useEffect(() => {
    if (recorderRef.current) {
      if (isRecording) {
        recorderRef.current.startRecording();
      } else {
        recorderRef.current.stopRecording();
      }
    }
  }, [isRecording]);

  const handleNavigate = () => {
    if (!urlInput.trim()) return;
    
    setIsLoading(true);
    setError(null);
    recorderRef.current?.navigateTo(urlInput.trim());
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleNavigate();
    }
  };

  const handleRefresh = () => {
    if (currentUrl) {
      setIsLoading(true);
      setError(null);
      recorderRef.current?.navigateTo(currentUrl);
    }
  };

  const handleBack = () => {
    alert('导航后退功能占位 - 需要真实浏览器历史记录');
  };

  const handleForward = () => {
    alert('导航前进功能占位 - 需要真实浏览器历史记录');
  };

  return (
    <div className="flex flex-col h-full bg-space-dark rounded-lg overflow-hidden border border-slate-700/50">
      <div className="flex items-center gap-2 p-3 bg-space-blue/50 border-b border-slate-700/50">
        <button
          onClick={handleBack}
          className="p-2 rounded-lg hover:bg-space-light/50 text-slate-400 hover:text-slate-200 transition-colors"
          title="Back"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <button
          onClick={handleForward}
          className="p-2 rounded-lg hover:bg-space-light/50 text-slate-400 hover:text-slate-200 transition-colors"
          title="Forward"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
        <button
          onClick={handleRefresh}
          className="p-2 rounded-lg hover:bg-space-light/50 text-slate-400 hover:text-slate-200 transition-colors"
          title="Refresh"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>

        <div className="flex-1 flex items-center gap-2 ml-2">
          <Globe className="w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Enter URL or 'demo-page' for demo"
            className="flex-1 px-3 py-1.5 bg-space-dark border border-slate-600/50 rounded-lg text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-tech-blue/50 focus:ring-1 focus:ring-tech-blue/50 transition-all"
          />
        </div>

        <button
          onClick={handleNavigate}
          disabled={isLoading}
          className="px-4 py-1.5 bg-tech-blue hover:bg-tech-blue/90 disabled:bg-slate-700 text-white text-sm rounded-lg font-medium transition-colors"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            'Go'
          )}
        </button>
      </div>

      {error && (
        <div className="px-4 py-2 bg-rose-red/10 border-b border-rose-red/30 text-rose-red text-sm">
          ⚠️ {error} - Showing demo page instead
        </div>
      )}

      <div className="flex-1 relative bg-white overflow-hidden">
        {isLoading && (
          <div className="absolute inset-0 bg-space-dark/50 flex items-center justify-center z-10">
            <div className="flex items-center gap-3 text-slate-300">
              <Loader2 className="w-6 h-6 animate-spin text-tech-blue" />
              <span>Loading page...</span>
            </div>
          </div>
        )}
        
        <iframe
          ref={iframeRef}
          className="w-full h-full border-0"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          title="Recording Sandbox"
        />

        {isRecording && (
          <div className="absolute top-3 right-3 flex items-center gap-2 px-3 py-1.5 bg-rose-red/90 text-white text-xs font-medium rounded-full backdrop-blur-sm z-10">
            <span className="w-2 h-2 rounded-full bg-white recording-dot" />
            RECORDING
          </div>
        )}
      </div>

      <div className="px-4 py-2 bg-space-blue/30 border-t border-slate-700/50 text-xs text-slate-400 flex items-center justify-between">
        <span>
          {currentUrl ? `URL: ${currentUrl}` : 'Enter a URL to start'}
        </span>
        <span className="text-slate-500">
          Sandbox Mode
        </span>
      </div>
    </div>
  );
};
