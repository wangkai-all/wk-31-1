import { useAppStore } from '../../store/useAppStore';
import { 
  Play, 
  Square, 
  Pause, 
  Trash2, 
  Download, 
  PlayCircle,
  Video
} from 'lucide-react';
import { downloadFile } from '../../modules/template/codeGenerator';

export const Toolbar = () => {
  const { 
    isRecording, 
    isPaused, 
    startRecording, 
    stopRecording, 
    pauseRecording, 
    resumeRecording,
    clearAll,
    generateCode,
    exportConfig,
    steps
  } = useAppStore();

  const handleExport = () => {
    const code = generateCode();
    downloadFile(code, exportConfig);
  };

  const handleReplay = () => {
    alert('回放预览功能占位 - 实际回放需要真实浏览器环境执行');
  };

  return (
    <div className="h-16 bg-gradient-to-r from-space-blue to-space-dark border-b border-slate-700/50 px-6 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Video className="w-6 h-6 text-tech-blue" />
          <h1 className="text-xl font-bold bg-gradient-to-r from-tech-blue to-tech-blue-glow bg-clip-text text-transparent font-display">
            Web Recorder
          </h1>
        </div>
        
        {isRecording && (
          <div className="flex items-center gap-2 ml-4">
            <span className="w-3 h-3 rounded-full bg-rose-red recording-dot" />
            <span className="text-sm text-rose-red font-medium">
              {isPaused ? 'PAUSED' : 'RECORDING'}
            </span>
            <span className="text-xs text-slate-400 ml-2">
              {steps.length} steps
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        {!isRecording ? (
          <button
            onClick={startRecording}
            className="flex items-center gap-2 px-5 py-2 bg-emerald-green hover:bg-emerald-green/90 text-white rounded-full font-medium transition-all duration-200 shadow-lg shadow-emerald-green/20 hover:shadow-emerald-green/40"
          >
            <Play className="w-4 h-4" />
            Start Recording
          </button>
        ) : (
          <>
            {!isPaused ? (
              <button
                onClick={pauseRecording}
                className="flex items-center gap-2 px-4 py-2 bg-amber-orange hover:bg-amber-orange/90 text-white rounded-full font-medium transition-all duration-200"
              >
                <Pause className="w-4 h-4" />
                Pause
              </button>
            ) : (
              <button
                onClick={resumeRecording}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-green hover:bg-emerald-green/90 text-white rounded-full font-medium transition-all duration-200"
              >
                <Play className="w-4 h-4" />
                Resume
              </button>
            )}
            <button
              onClick={stopRecording}
              className="flex items-center gap-2 px-4 py-2 bg-rose-red hover:bg-rose-red/90 text-white rounded-full font-medium transition-all duration-200"
            >
              <Square className="w-4 h-4" />
              Stop
            </button>
          </>
        )}

        <button
          onClick={handleReplay}
          className="flex items-center gap-2 px-4 py-2 bg-space-light hover:bg-space-light/80 text-slate-200 rounded-full font-medium transition-all duration-200 border border-slate-600/50"
        >
          <PlayCircle className="w-4 h-4" />
          Replay
        </button>

        <div className="w-px h-8 bg-slate-600/50 mx-1" />

        <button
          onClick={clearAll}
          className="flex items-center gap-2 px-4 py-2 bg-transparent hover:bg-rose-red/10 text-slate-300 hover:text-rose-red rounded-full font-medium transition-all duration-200 border border-slate-600/50 hover:border-rose-red/50"
        >
          <Trash2 className="w-4 h-4" />
          Clear
        </button>

        <button
          onClick={handleExport}
          disabled={steps.length === 0}
          className="flex items-center gap-2 px-5 py-2 bg-tech-blue hover:bg-tech-blue/90 disabled:bg-slate-700 disabled:cursor-not-allowed text-white rounded-full font-medium transition-all duration-200 shadow-lg shadow-tech-blue/20 hover:shadow-tech-blue/40 disabled:shadow-none"
        >
          <Download className="w-4 h-4" />
          Export
        </button>
      </div>
    </div>
  );
};
