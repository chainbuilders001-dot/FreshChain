import { Globe } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { Language } from '../../utils/i18n';

export function LanguageToggle() {
  const { language, setLanguage } = useTheme();

  return (
    <div className="relative inline-flex items-center gap-2 bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700/80 rounded-xl px-3 py-2 shadow-xs hover:border-green-500 dark:hover:border-green-400 transition-all">
      <Globe className="w-4 h-4 text-green-600 dark:text-green-400 animate-pulse" />
      <select
        value={language}
        onChange={(e) => setLanguage(e.target.value as Language)}
        className="bg-transparent text-sm font-semibold text-gray-700 dark:text-gray-200 focus:outline-none cursor-pointer border-none pr-1"
      >
        <option value="English" className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">English</option>
        <option value="Yoruba" className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">Yoruba</option>
        <option value="Hausa" className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">Hausa</option>
        <option value="Igbo" className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">Igbo</option>
        <option value="Pidgin" className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">Pidgin English (Naija)</option>
      </select>
    </div>
  );
}
