import React, { useState } from 'react';
import { Bot, Sparkles, RefreshCw, Copy, Check } from 'lucide-react';

export interface AiTypewriterResponseProps {
  message: string;
  senderName?: string;
  timestamp?: string;
  speedMsPerChar?: number;
  className?: string;
}

export const AiTypewriterResponse: React.FC<AiTypewriterResponseProps> = ({
  message,
  senderName = 'FreshChain Agro & Nutrition AI',
  timestamp,
  speedMsPerChar = 35,
  className = '',
}) => {
  const [copied, setCopied] = useState(false);
  const [key, setKey] = useState(0);

  const charCount = Math.max(message.length, 1);
  const calculatedDuration = Math.min(Math.max((charCount * speedMsPerChar) / 1000, 1), 6); // bounded between 1s and 6s

  const handleCopy = () => {
    navigator.clipboard.writeText(message);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReplay = () => {
    setKey((prev) => prev + 1);
  };

  return (
    <div className={`p-4 sm:p-5 bg-emerald-50/60 dark:bg-slate-800/90 border border-emerald-100 dark:border-slate-700/80 rounded-2xl max-w-2xl text-slate-900 dark:text-slate-100 text-sm shadow-sm transition-all ${className}`}>
      {/* AI Assistant Header Badge */}
      <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-emerald-200/50 dark:border-slate-700/60">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-emerald-600 dark:bg-emerald-500 text-white rounded-xl shadow-xs flex items-center justify-center">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400 flex items-center gap-1">
              {senderName}
              <Sparkles className="w-3 h-3 text-amber-500 fill-amber-400" />
            </span>
            {timestamp && <span className="text-[10px] text-slate-400 block">{timestamp}</span>}
          </div>
        </div>

        {/* Quick Utility Actions */}
        <div className="flex items-center gap-1">
          <button
            onClick={handleReplay}
            title="Replay Typing Animation"
            type="button"
            className="p-1.5 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-lg hover:bg-emerald-100/50 dark:hover:bg-slate-700/50 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleCopy}
            title="Copy Response"
            type="button"
            className="p-1.5 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-lg hover:bg-emerald-100/50 dark:hover:bg-slate-700/50 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Pure CSS Typewriter Text Stream Container */}
      <div className="relative overflow-hidden font-mono text-xs sm:text-sm leading-relaxed text-slate-800 dark:text-slate-200">
        <span
          key={key}
          className="ai-typewriter-text-dynamic"
          style={
            {
              '--typewriter-duration': `${calculatedDuration}s`,
              '--typewriter-steps': charCount,
            } as React.CSSProperties
          }
        >
          {message}
        </span>
      </div>
    </div>
  );
};
