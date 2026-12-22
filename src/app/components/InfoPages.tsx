import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Leaf, ArrowLeft, Shield, FileText, Truck, RefreshCw, Cookie, Info, 
  Phone, Users, Target, Award, Heart, CheckCircle2 
} from 'lucide-react';
import { 
  deliveryPolicy, privacyPolicy, refundPolicy, termsPolicy, aboutDoc, cookiePolicy 
} from '../../data/policies';

interface InfoPagesProps {
  activeTab: 'about' | 'privacy' | 'terms' | 'delivery' | 'refund' | 'cookie';
}

export function InfoPages({ activeTab: initialTab }: InfoPagesProps) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [initialTab]);

  const tabs = [
    { id: 'about', label: 'About Us', icon: Info },
    { id: 'privacy', label: 'Privacy Policy', icon: Shield },
    { id: 'terms', label: 'Terms & Conditions', icon: FileText },
    { id: 'delivery', label: 'Delivery Policy', icon: Truck },
    { id: 'refund', label: 'Return & Refund', icon: RefreshCw },
    { id: 'cookie', label: 'Cookie Policy', icon: Cookie },
  ] as const;

  const handleTabChange = (tabId: typeof tabs[number]['id']) => {
    setActiveTab(tabId);
    navigate(`/${tabId}`);
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#F7F8F5] dark:bg-gray-950 text-gray-800 dark:text-gray-200 transition-colors duration-200">
      {/* Header */}
      <header className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 sticky top-0 z-50 shadow-sm transition-colors" id="info-header">
        <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-4 flex justify-between items-center">
          <button 
            type="button" 
            onClick={() => navigate('/')} 
            id="info-logo" 
            className="flex items-center gap-2 sm:gap-3 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500 rounded-lg p-1 text-left"
            aria-label="Return to FreshChain home page"
          >
            <div className="w-7 h-7 sm:w-8 sm:h-8 bg-emerald-700 rounded flex items-center justify-center">
              <Leaf className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
            </div>
            <span className="text-base sm:text-lg text-gray-900 dark:text-white font-bold tracking-tight">FreshChain</span>
          </button>
          
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors"
            id="back-home-button"
          >
            <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="hidden sm:inline">Back to Home</span>
            <span className="sm:hidden">Home</span>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12" id="info-main-container">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          
          {/* Left Sidebar Navigation (Desktop) */}
          <aside className="w-full lg:w-64 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sticky top-24 shadow-sm hidden lg:block" id="info-sidebar">
            <h3 className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider px-3 mb-3">Documents</h3>
            <nav className="space-y-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => handleTabChange(tab.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer text-left ${
                      activeTab === tab.id
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400'
                        : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/50 hover:text-gray-900 dark:hover:text-white'
                    }`}
                    id={`sidebar-tab-${tab.id}`}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Mobile Top Navigation */}
          <div className="w-full lg:hidden bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-3 mb-2 flex flex-wrap gap-1 shadow-sm" id="info-mobile-nav">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => handleTabChange(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400'
                      : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                  }`}
                  id={`mobile-tab-${tab.id}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Right Content Area */}
          <div className="flex-1 w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-6 sm:p-8 lg:p-10 shadow-sm" id="info-content-panel">
            {activeTab === 'about' && <AboutContent />}
            {activeTab === 'privacy' && <StandardPolicyContent document={privacyPolicy} />}
            {activeTab === 'terms' && <StandardPolicyContent document={termsPolicy} />}
            {activeTab === 'delivery' && <StandardPolicyContent document={deliveryPolicy} />}
            {activeTab === 'refund' && <StandardPolicyContent document={refundPolicy} />}
            {activeTab === 'cookie' && <StandardPolicyContent document={cookiePolicy} />}
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 py-8 text-center text-xs text-gray-500 dark:text-gray-400 transition-colors">
        <div className="w-full max-w-7xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <Leaf className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span className="font-semibold text-gray-800 dark:text-slate-200">FreshChain Platform</span>
          </div>
          <div>© 2026 FreshChain Initiative. All rights reserved.</div>
        </div>
      </footer>
    </div>
  );
}

/* ==========================================================================
   STANDARD POLICY RENDERER
   ========================================================================== */
interface StandardPolicyContentProps {
  document: typeof privacyPolicy;
}

function StandardPolicyContent({ document }: StandardPolicyContentProps) {
  return (
    <div className="space-y-6" id={`policy-content-${document.title.toLowerCase().replace(/\s+/g, '-')}`}>
      <div className="border-b border-gray-100 dark:border-gray-800 pb-6">
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">{document.title}</h1>
        <p className="text-xs text-gray-500 mt-2 font-mono whitespace-pre-line">
          {document.subtitle} <br />
          {document.meta}
        </p>
      </div>

      <div className="space-y-6">
        {document.sections.map((sec, i) => (
          <div key={i} className="space-y-3">
            <h3 className="text-sm sm:text-base font-bold text-gray-900 dark:text-white">{sec.heading}</h3>
            {sec.paragraphs.map((p, pIdx) => (
              <p key={pIdx} className="text-xs sm:text-sm text-gray-650 dark:text-gray-300 leading-relaxed font-normal">{p}</p>
            ))}
            
            {sec.listGroup && sec.listGroup.map((group, gIdx) => (
              <div key={gIdx} className="space-y-2 mt-2 pl-2">
                <h4 className="text-xs font-bold text-gray-800 dark:text-slate-200">{group.title}</h4>
                <ul className="space-y-1.5 pl-4 list-disc text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                  {group.items.map((item, itIdx) => (
                    <li key={itIdx}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}

            {sec.bullets && (
              <ul className="space-y-1.5 pl-6 list-disc text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                {sec.bullets.map((bullet, bIdx) => (
                  <li key={bIdx}>{bullet}</li>
                ))}
              </ul>
            )}

            {sec.additionalText && (
              <p className="text-xs sm:text-sm text-gray-650 dark:text-gray-350 leading-relaxed font-normal mt-2">{sec.additionalText}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==========================================================================
   ABOUT CONTENT COMPONENT
   ========================================================================== */
function AboutContent() {
  const doc = aboutDoc;
  return (
    <div className="space-y-8" id="about-content">
      <div className="border-b border-gray-100 dark:border-gray-800 pb-6">
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight sm:text-4xl">{doc.title}</h1>
        <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 mt-2 uppercase tracking-wide">{doc.subtitle}</p>
        <p className="text-xs text-gray-450 dark:text-gray-500 mt-1 font-mono">{doc.meta}</p>
      </div>

      {/* Who We Are */}
      <div className="space-y-4" id="about-who-we-are">
        <div className="flex items-center gap-2 text-emerald-750 dark:text-emerald-400">
          <Users className="w-5 h-5" />
          <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">Who We Are</h2>
        </div>
        <div className="text-sm sm:text-base text-gray-650 dark:text-gray-300 leading-relaxed space-y-4">
          {doc.whoWeAre.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>
      </div>

      {/* Our Mission */}
      <div className="space-y-4" id="about-our-mission">
        <div className="flex items-center gap-2 text-emerald-750 dark:text-emerald-400">
          <Target className="w-5 h-5" />
          <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">Our Mission</h2>
        </div>
        <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border-l-4 border-emerald-600 p-4 rounded-r-lg">
          <p className="text-sm sm:text-base text-gray-750 dark:text-gray-200 leading-relaxed font-semibold italic">
            "{doc.mission}"
          </p>
        </div>
      </div>

      {/* Our Story */}
      <div className="space-y-4" id="about-our-story">
        <div className="flex items-center gap-2 text-emerald-750 dark:text-emerald-400">
          <Award className="w-5 h-5" />
          <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">Our Story</h2>
        </div>
        <div className="text-sm sm:text-base text-gray-650 dark:text-gray-300 leading-relaxed space-y-4">
          {doc.story.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </div>

      {/* What Makes Us Different */}
      <div className="space-y-4" id="about-what-makes-us-different">
        <div className="flex items-center gap-2 text-emerald-750 dark:text-emerald-400">
          <CheckCircle2 className="w-5 h-5" />
          <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">What Makes Us Different</h2>
        </div>
        <div className="text-sm sm:text-base text-gray-650 dark:text-gray-300 leading-relaxed space-y-4">
          {doc.whatMakesUsDifferent.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </div>

      {/* Our Values */}
      <div className="space-y-4" id="about-our-values">
        <div className="flex items-center gap-2 text-emerald-750 dark:text-emerald-400">
          <Heart className="w-5 h-5" />
          <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">Our Values</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
          {doc.values.map((val, idx) => (
            <div key={idx} className="border border-gray-100 dark:border-gray-800 p-4 rounded-xl bg-gray-50/50 dark:bg-gray-900/40">
              <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-1.5">{val.title}</h4>
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 leading-relaxed">{val.text}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Meet the Team */}
      <div className="space-y-4" id="about-meet-the-team">
        <div className="flex items-center gap-2 text-emerald-750 dark:text-emerald-400">
          <Users className="w-5 h-5" />
          <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">Meet the Team</h2>
        </div>
        <div className="space-y-4 divide-y divide-gray-100 dark:divide-gray-800">
          {doc.team.map((member, idx) => (
            <div key={idx} className={`pt-4 ${idx === 0 ? 'pt-0' : ''}`}>
              <h4 className="text-sm sm:text-base font-bold text-gray-950 dark:text-white">{member.name}</h4>
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-bold mb-1.5">{member.role}</p>
              <p className="text-xs sm:text-sm text-gray-650 dark:text-gray-350 leading-relaxed font-normal">{member.bio}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Our Impact Goals */}
      <div className="space-y-4 border-t border-gray-100 dark:border-gray-800 pt-6" id="about-impact-goals">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">Our Impact Goals</h2>
        <ul className="space-y-2 text-xs sm:text-sm text-gray-650 dark:text-gray-350 list-none pl-0">
          {doc.impactGoals.map((goal, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 bg-emerald-600 dark:bg-emerald-400 rounded-full mt-2 flex-shrink-0" />
              <span>{goal}</span>
            </li>
          ))}
        </ul>
        <div className="pt-6 text-center text-xs font-semibold text-gray-400 border-t border-gray-50 dark:border-gray-850 mt-4">
          <p>FreshChain — From Farm to Family, Powered by Innovation.</p>
          <p className="mt-0.5">FreshChain About Page Content — ChainBuilders — 2025</p>
        </div>
      </div>
    </div>
  );
}
