import React from 'react';
import { X, Clock, BookOpen, CheckCircle2, Sparkles } from 'lucide-react';

export interface LearningModule {
  id: string;
  category: string;
  title: string;
  level: string;
  language: string;
  durationMinutes: number;
  summary: string;
  contentMarkdown: string;
}

interface CourseModalProps {
  module: LearningModule | null;
  onClose: () => void;
}

export const CourseModal: React.FC<CourseModalProps> = ({ module, onClose }) => {
  if (!module) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="bg-white dark:bg-gray-900 rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden border border-gray-100 dark:border-gray-800">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-emerald-900 text-white">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-700 text-emerald-100 border border-emerald-600">
                {module.category}
              </span>
              <span className="text-xs text-emerald-200">
                {module.level} • {module.language}
              </span>
            </div>
            <h2 className="text-lg font-bold flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-emerald-300" />
              {module.title}
            </h2>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-emerald-800 text-emerald-200 hover:text-white transition-colors"
            title="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-gray-700 dark:text-gray-300 text-sm leading-relaxed">
          <div className="font-medium text-gray-900 dark:text-gray-100 bg-emerald-50/70 dark:bg-emerald-950/40 p-4 rounded-xl border border-emerald-100 dark:border-emerald-800/60 flex items-start gap-2.5">
            <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-xs uppercase text-emerald-800 dark:text-emerald-300 block mb-0.5">Key Takeaway</span>
              {module.summary}
            </div>
          </div>

          <div className="whitespace-pre-line text-gray-800 dark:text-gray-200 space-y-3 font-normal">
            {module.contentMarkdown}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 flex items-center justify-between">
          <span className="text-xs text-gray-500 dark:text-gray-400 font-medium flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-emerald-600" />
            {module.durationMinutes} mins estimated completion
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl shadow-sm transition-all flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            Complete Module
          </button>
        </div>

      </div>
    </div>
  );
};
