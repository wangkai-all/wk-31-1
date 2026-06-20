import { useState, useEffect, useCallback } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { copyToClipboard, downloadFile } from '../../modules/template/codeGenerator';
import { Code, Copy, Download, Check, FileCode, FileText } from 'lucide-react';
import Prism from 'prismjs';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-yaml';
import Editor from 'react-simple-code-editor';

export const CodePreview = () => {
  const { generateCode, exportConfig, setExportConfig, steps } = useAppStore();
  const [copied, setCopied] = useState(false);
  const [code, setCode] = useState('');

  useEffect(() => {
    const generatedCode = generateCode();
    setCode(generatedCode);
  }, [generateCode, steps, exportConfig]);

  const handleCopy = async () => {
    const success = await copyToClipboard(code);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    downloadFile(code, exportConfig);
  };

  const highlight = useCallback((code: string) => {
    const language = exportConfig.format === 'javascript' ? 'javascript' : 'yaml';
    return Prism.highlight(code, Prism.languages[language], language);
  }, [exportConfig.format]);

  const frameworkOptions: Array<{ value: 'playwright' | 'puppeteer'; label: string }> = [
    { value: 'playwright', label: 'Playwright' },
    { value: 'puppeteer', label: 'Puppeteer' },
  ];

  const formatOptions: Array<{ value: 'javascript' | 'yaml'; label: string }> = [
    { value: 'javascript', label: 'JavaScript' },
    { value: 'yaml', label: 'YAML' },
  ];

  const browserOptions: Array<{ value: 'chromium' | 'firefox' | 'webkit'; label: string }> = [
    { value: 'chromium', label: 'Chromium' },
    { value: 'firefox', label: 'Firefox' },
    { value: 'webkit', label: 'WebKit' },
  ];

  return (
    <div className="flex flex-col h-full bg-space-dark rounded-lg overflow-hidden border border-slate-700/50">
      <div className="flex items-center justify-between p-3 bg-space-blue/50 border-b border-slate-700/50">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Code className="w-5 h-5 text-tech-blue" />
            <h2 className="text-sm font-semibold text-slate-200">Generated Code</h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-400">Framework:</label>
              <div className="flex bg-space-dark rounded-lg p-0.5 border border-slate-700/50">
                {frameworkOptions.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setExportConfig({ framework: option.value })}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors flex items-center gap-1 ${
                      exportConfig.framework === option.value
                        ? 'bg-tech-blue text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <FileCode className="w-3.5 h-3.5" />
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-400">Format:</label>
              <div className="flex bg-space-dark rounded-lg p-0.5 border border-slate-700/50">
                {formatOptions.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setExportConfig({ format: option.value })}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors flex items-center gap-1 ${
                      exportConfig.format === option.value
                        ? 'bg-tech-blue text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {option.value === 'javascript' ? (
                      <FileCode className="w-3.5 h-3.5" />
                    ) : (
                      <FileText className="w-3.5 h-3.5" />
                    )}
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {exportConfig.framework === 'playwright' && (
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-400">Browser:</label>
                <select
                  value={exportConfig.options?.browserType || 'chromium'}
                  onChange={(e) => setExportConfig({ 
                    options: { browserType: e.target.value as 'chromium' | 'firefox' | 'webkit' } 
                  })}
                  className="px-2 py-1 text-xs bg-space-dark border border-slate-700/50 rounded-md text-slate-300 focus:outline-none focus:border-tech-blue/50"
                >
                  {browserOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-400">Headless:</label>
              <button
                onClick={() => setExportConfig({ 
                  options: { headless: !exportConfig.options?.headless } 
                })}
                className={`relative w-10 h-5 rounded-full transition-colors ${
                  exportConfig.options?.headless ?? true ? 'bg-tech-blue' : 'bg-slate-600'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${
                    exportConfig.options?.headless ?? true ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-space-light hover:bg-space-light/80 text-slate-200 rounded-lg text-xs font-medium transition-colors border border-slate-600/50"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-green" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy
              </>
            )}
          </button>
          <button
            onClick={handleDownload}
            disabled={steps.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-tech-blue hover:bg-tech-blue/90 disabled:bg-slate-700 disabled:cursor-not-allowed text-white rounded-lg text-xs font-medium transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Download
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        <Editor
          value={code}
          onValueChange={setCode}
          highlight={highlight}
          padding={16}
          className="h-full code-editor text-sm"
          textareaClassName="outline-none"
          style={{
            backgroundColor: '#0f172a',
            fontFamily: '"JetBrains Mono", monospace',
            minHeight: '100%',
          }}
        />
      </div>

      <div className="px-4 py-2 bg-space-blue/30 border-t border-slate-700/50 text-xs text-slate-400 flex items-center justify-between">
        <span>
          {steps.length} steps • {code.split('\n').length} lines
        </span>
        <span className="text-slate-500">
          {exportConfig.framework} • {exportConfig.format}
        </span>
      </div>
    </div>
  );
};
