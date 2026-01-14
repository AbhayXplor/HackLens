
import React from 'react';

interface LayoutProps {
  children: React.ReactNode;
  onNewProject?: () => void;
  onScrollTo?: (target: 'how-it-works' | 'success') => void;
}

const Layout: React.FC<LayoutProps> = ({ children, onNewProject, onScrollTo }) => {
  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => window.location.reload()}>
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center font-bold text-lg shadow-lg shadow-indigo-500/20">L</div>
            <h1 className="text-xl font-bold tracking-tight">Hack<span className="text-indigo-400">Lens</span></h1>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            <button onClick={() => onScrollTo?.('how-it-works')} className="hover:text-white transition-colors">How it works</button>
            <button 
              onClick={onNewProject} 
              className="bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-full text-white transition-colors border border-slate-700 font-bold"
            >
              New Analysis
            </button>
          </nav>
        </div>
      </header>
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-8">
        {children}
      </main>
      <footer className="border-t border-slate-800 py-8 mt-20 text-center space-y-4">
        <div className="flex items-center justify-center gap-2">
           <div className="w-6 h-6 bg-indigo-600 rounded flex items-center justify-center font-bold text-xs">L</div>
           <span className="font-bold">HackLens AI</span>
        </div>
        <p className="text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
          Powered by Gemini 3 Pro. Every blueprint and evaluation is generated using real-time search data from official hackathon documentations and historical winners.
        </p>
        <p className="text-xs text-slate-600">&copy; 2024 HackLens Intelligence Systems.</p>
      </footer>
    </div>
  );
};

export default Layout;
