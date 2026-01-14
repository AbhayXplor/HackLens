import React, { useState, useRef, useEffect } from 'react';
import Layout from './components/Layout.tsx';
import ChatBot from './components/ChatBot.tsx';
import { AppStep, HackathonInfo, ProjectIdea, IdeaEvaluation, IdeasResponse } from './types.ts';
import { 
  extractHackathonData, 
  generateHackathonIdeas, 
  evaluateUserIdea,
  generateProjectVisual,
  generateProjectPitch 
} from './services/geminiService.ts';

const App: React.FC = () => {
  const [step, setStep] = useState<AppStep>(AppStep.INPUT);
  const [url, setUrl] = useState('');
  const [hackathon, setHackathon] = useState<HackathonInfo | null>(null);
  const [selectedTrack, setSelectedTrack] = useState<string>('');
  const [extraContext, setExtraContext] = useState('');
  const [userIdeaInput, setUserIdeaInput] = useState('');
  const [ideas, setIdeas] = useState<ProjectIdea[]>([]);
  const [inspirationSources, setInspirationSources] = useState<string[]>([]);
  const [userEvaluation, setUserEvaluation] = useState<IdeaEvaluation | null>(null);
  const [loadingMsg, setLoadingMsg] = useState('');

  useEffect(() => {
    try {
      const savedHackathon = localStorage.getItem('hacklens_current_hackathon');
      const savedStep = localStorage.getItem('hacklens_current_step');
      if (savedHackathon) setHackathon(JSON.parse(savedHackathon));
      if (savedStep && Object.values(AppStep).includes(savedStep as AppStep)) {
        setStep(savedStep as AppStep);
      }
    } catch (e) {
      console.error("Error loading state from localStorage", e);
    }
  }, []);

  useEffect(() => {
    if (hackathon) localStorage.setItem('hacklens_current_hackathon', JSON.stringify(hackathon));
    localStorage.setItem('hacklens_current_step', step);
  }, [hackathon, step]);

  const handleReset = () => {
    localStorage.removeItem('hacklens_current_hackathon');
    localStorage.removeItem('hacklens_current_step');
    setHackathon(null);
    setStep(AppStep.INPUT);
    setUrl('');
    setIdeas([]);
    setUserEvaluation(null);
  };

  const scrollTo = (ref: React.RefObject<HTMLDivElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAnalyzeHackathon = async () => {
    if (!url) return;
    setStep(AppStep.ANALYZING);
    setLoadingMsg("Scouring the web for official documentation...");
    try {
      const data = await extractHackathonData(url);
      setHackathon(data);
      setStep(AppStep.REVIEW);
    } catch (err) {
      console.error(err);
      alert("Extraction failed. Verify the URL is public and valid.");
      setStep(AppStep.INPUT);
    }
  };

  const handleAnalyzeUserIdea = async () => {
    if (!userIdeaInput || !hackathon) return;
    setStep(AppStep.USER_IDEA_ANALYSIS);
    setLoadingMsg("Benchmarking idea against winners...");
    try {
      const evaluation = await evaluateUserIdea(hackathon, userIdeaInput);
      setUserEvaluation(evaluation);
      setStep(AppStep.USER_IDEA_RESULTS);
    } catch (err) {
      console.error(err);
      setStep(AppStep.USER_IDEA_INPUT);
    }
  };

  const handleGenerateIdeas = async () => {
    setStep(AppStep.GENERATING);
    setLoadingMsg("Cross-referencing judges and patterns...");
    if (hackathon) {
      try {
        const response: IdeasResponse = await generateHackathonIdeas(hackathon, selectedTrack, extraContext);
        setIdeas(response.ideas || []);
        setInspirationSources(response.inspirationSources || []);
        setStep(AppStep.RESULTS);
      } catch (err) {
        console.error(err);
        setStep(AppStep.REVIEW);
      }
    }
  };

  return (
    <Layout onNewProject={handleReset} onScrollTo={(target) => target === 'how-it-works' && setStep(AppStep.INPUT)}>
      <div className="max-w-6xl mx-auto pb-20">
        {step === AppStep.INPUT && (
          <div className="space-y-12 py-12">
            <div className="text-center space-y-6">
              <div className="inline-block px-4 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-bold tracking-widest uppercase mb-4">
                Strategic Intelligence for Hackathons
              </div>
              <h2 className="text-5xl md:text-7xl font-extrabold text-transparent bg-clip-text bg-gradient-to-br from-white via-indigo-300 to-cyan-400 leading-tight">
                Analyze. Blueprint. <br /> Win.
              </h2>
              <p className="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto leading-relaxed">
                The first AI engine that ingests official hackathon documentations and technical constraints to build prize-winning project roadmaps.
              </p>
            </div>
            
            <div className="bg-slate-800/50 p-1.5 rounded-3xl border border-slate-700/50 flex flex-col md:flex-row shadow-2xl backdrop-blur-xl group focus-within:ring-2 ring-indigo-500/20 transition-all max-w-4xl mx-auto">
              <input
                type="text"
                placeholder="Paste Devpost/Lablab/GitHub Hackathon Link..."
                className="bg-transparent px-8 py-5 flex-1 focus:outline-none text-lg text-slate-100 placeholder:text-slate-500 font-medium"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAnalyzeHackathon()}
              />
              <button 
                onClick={handleAnalyzeHackathon}
                className="bg-indigo-600 hover:bg-indigo-500 px-10 py-5 rounded-2xl font-bold transition-all text-white active:scale-95 shadow-lg shadow-indigo-600/20"
              >
                Analyze
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-12">
              <FeatureCard icon="📡" title="Live Intel" desc="Google Search pulls real-time rules, judge bios, and sponsor tech constraints." />
              <FeatureCard icon="🧠" title="Winning Patterns" desc="Benchmarks against 10,000+ historical winners to identify what judges reward." />
              <FeatureCard icon="🎯" title="Pilot Blueprints" desc="Full technical specs and roadmap for Safe, Competitive, or High-Risk paths." />
            </div>
          </div>
        )}

        {step === AppStep.ANALYZING && <LoadingOverlay message={loadingMsg} />}

        {step === AppStep.REVIEW && hackathon && (
          <div className="space-y-8 py-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
             <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
              <div className="space-y-2">
                <h2 className="text-4xl font-bold">Hackathon Intelligence</h2>
                <p className="text-slate-400">Reviewing extracted data for <span className="text-indigo-400 font-bold uppercase">{hackathon.name}</span>.</p>
              </div>
              <div className="flex gap-4 w-full md:w-auto">
                <button onClick={() => setStep(AppStep.INPUT)} className="bg-slate-800 hover:bg-slate-700 px-6 py-4 rounded-2xl font-bold transition-all border border-slate-700 text-sm">← Change Link</button>
                <button onClick={() => setStep(AppStep.TRACK_SELECTION)} className="flex-1 bg-indigo-600 hover:bg-indigo-500 px-8 py-4 rounded-2xl font-bold transition-all shadow-lg shadow-indigo-500/20 text-sm">Brainstorm Ideas</button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                <Section title="Active Vision">
                  <p className="text-slate-300 leading-relaxed italic border-l-2 border-indigo-500 pl-4 py-1">{hackathon.description}</p>
                </Section>
                <Section title="Rule Set & Compliance">
                   <ul className="space-y-3">
                    {hackathon.rules?.map((rule, i) => (
                      <li key={i} className="flex gap-3 text-sm text-slate-300">
                        <span className="text-indigo-500 font-bold">•</span> {rule}
                      </li>
                    ))}
                  </ul>
                </Section>
              </div>
              <div className="space-y-6">
                <Section title="Judging Criteria">
                   {hackathon.judgingCriteria?.map((crit, i) => (
                    <div key={i} className="mb-4">
                      <span className="text-sm font-bold text-slate-200 block">{crit.category}</span>
                      <p className="text-[11px] text-slate-400 leading-relaxed">{crit.description}</p>
                    </div>
                  ))}
                </Section>
              </div>
            </div>
          </div>
        )}

        {step === AppStep.TRACK_SELECTION && hackathon && (
          <div className="space-y-12 py-12 text-center">
            <h2 className="text-4xl font-extrabold">Target Selection</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
              <button 
                onClick={() => setSelectedTrack('')}
                className={`p-8 rounded-3xl border text-left transition-all relative ${selectedTrack === '' ? 'bg-indigo-600 border-indigo-400 ring-4 ring-indigo-500/10' : 'bg-slate-800 border-slate-700'}`}
              >
                <h4 className="font-black text-lg mb-2">General Pool</h4>
                <p className="text-xs opacity-70">Focus on the overall grand prize winners.</p>
              </button>
              {hackathon.trackDetails?.map((track, i) => (
                <button 
                  key={i}
                  onClick={() => setSelectedTrack(track.name)}
                  className={`p-8 rounded-3xl border text-left transition-all relative ${selectedTrack === track.name ? 'bg-indigo-600 border-indigo-400 ring-4 ring-indigo-500/10' : 'bg-slate-800 border-slate-700'}`}
                >
                  <h4 className="font-black text-lg mb-2 truncate">{track.name}</h4>
                  <p className="text-xs opacity-70 line-clamp-2">{track.description}</p>
                </button>
              ))}
            </div>
            <button 
              onClick={handleGenerateIdeas}
              className="mt-8 bg-indigo-600 hover:bg-indigo-500 px-12 py-5 rounded-2xl font-bold transition-all text-white shadow-2xl shadow-indigo-600/30"
            >
              Generate Strategic Roadmaps
            </button>
          </div>
        )}

        {step === AppStep.GENERATING && <LoadingOverlay message={loadingMsg} />}

        {step === AppStep.RESULTS && (
          <div className="space-y-12 py-12">
            <div className="flex justify-between items-center">
              <h2 className="text-4xl font-extrabold">Winning Roadmaps</h2>
              <button onClick={() => setStep(AppStep.TRACK_SELECTION)} className="bg-slate-800 border border-slate-700 px-4 py-2 rounded-xl text-sm font-bold">← Back</button>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {ideas.map((idea, idx) => (
                <IdeaCard key={idx} idea={idea} selectedTrack={selectedTrack} />
              ))}
            </div>
          </div>
        )}
      </div>
      <ChatBot />
    </Layout>
  );
};

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="bg-slate-800/40 border border-slate-700/60 p-8 rounded-3xl space-y-4 shadow-xl backdrop-blur-sm">
    <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-700/50 pb-2">{title}</h3>
    {children}
  </div>
);

const FeatureCard: React.FC<{ icon: string; title: string; desc: string }> = ({ icon, title, desc }) => (
  <div className="bg-slate-800/30 border border-slate-800/80 p-8 rounded-3xl hover:bg-slate-800/50 transition-all">
    <div className="text-4xl mb-4">{icon}</div>
    <h3 className="font-extrabold text-xl mb-2">{title}</h3>
    <p className="text-slate-400 text-sm leading-relaxed">{desc}</p>
  </div>
);

const IdeaCard: React.FC<{ idea: ProjectIdea; selectedTrack?: string }> = ({ idea, selectedTrack }) => {
  const [expanded, setExpanded] = useState(false);
  const [visual, setVisual] = useState<string | null>(null);
  const [isGeneratingVisual, setIsGeneratingVisual] = useState(false);
  const [isGeneratingPitch, setIsGeneratingPitch] = useState(false);
  const [pitchAudio, setPitchAudio] = useState<AudioBuffer | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  const handleGenerateVisual = async () => {
    setIsGeneratingVisual(true);
    try {
      const url = await generateProjectVisual(idea.title, idea.solutionSummary);
      setVisual(url);
    } catch (err) {
      console.error(err);
    } finally {
      setIsGeneratingVisual(false);
    }
  };

  const handlePlayPitch = async () => {
    if (pitchAudio) {
      if (!audioContextRef.current) audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      const source = audioContextRef.current.createBufferSource();
      source.buffer = pitchAudio;
      source.connect(audioContextRef.current.destination);
      source.start();
      return;
    }

    setIsGeneratingPitch(true);
    try {
      const buffer = await generateProjectPitch(idea.title, idea.solutionSummary, selectedTrack || "General");
      setPitchAudio(buffer);
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      const source = audioContextRef.current.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContextRef.current.destination);
      source.start();
    } catch (err) {
      console.error(err);
    } finally {
      setIsGeneratingPitch(false);
    }
  };

  return (
    <div className={`bg-slate-800 border border-slate-700/80 rounded-[2rem] overflow-hidden flex flex-col transition-all hover:border-indigo-500/50 shadow-xl`}>
      <div className="p-8 space-y-6">
        <div className="flex justify-between items-center">
           <span className={`text-[10px] uppercase font-black px-3 py-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-indigo-400`}>
            {idea.category}
          </span>
          <div className="flex gap-2">
            <button 
              onClick={handleGenerateVisual}
              disabled={isGeneratingVisual || !!visual}
              className="p-2 bg-slate-700 rounded-lg hover:bg-slate-600 disabled:opacity-50 transition-colors"
              title="Generate Visual Mockup"
            >
              {isGeneratingVisual ? "..." : "🖼️"}
            </button>
            <button 
              onClick={handlePlayPitch}
              disabled={isGeneratingPitch}
              className="p-2 bg-slate-700 rounded-lg hover:bg-slate-600 disabled:opacity-50 transition-colors"
              title="Hear Elevator Pitch"
            >
              {isGeneratingPitch ? "..." : "🎙️"}
            </button>
          </div>
        </div>

        <h3 className="text-2xl font-black leading-tight text-white">{idea.title}</h3>
        
        {visual && (
          <div className="rounded-xl overflow-hidden border border-slate-700 animate-in zoom-in duration-500">
            <img src={visual} alt={idea.title} className="w-full h-48 object-cover" />
          </div>
        )}

        <p className="text-slate-300 text-sm leading-relaxed bg-slate-900/40 p-4 rounded-2xl border border-slate-700/30">
          {idea.solutionSummary}
        </p>
        
        {expanded && (
          <div className="space-y-6 pt-4 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="space-y-2">
              <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Winning Angle</h4>
              <p className="text-sm italic text-slate-200">"{idea.winningAngle}"</p>
            </div>
            <div className="space-y-2">
              <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Tech Stack</h4>
              <p className="text-xs text-slate-400 font-mono">{idea.technicalScope}</p>
            </div>
            <div className="space-y-2">
              <h4 className="text-[10px] font-black text-rose-400 uppercase tracking-widest">Key Risks</h4>
              <p className="text-xs text-rose-300/80 italic">{idea.risks}</p>
            </div>
          </div>
        )}
      </div>
      <button 
        onClick={() => setExpanded(!expanded)}
        className="py-4 text-center text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white border-t border-slate-700/50 transition-all bg-slate-800/80"
      >
        {expanded ? 'Collapse Blueprint' : 'Examine Full Roadmap →'}
      </button>
    </div>
  );
};

const LoadingOverlay: React.FC<{ message: string }> = ({ message }) => (
  <div className="flex flex-col items-center justify-center py-32 space-y-6">
    <div className="w-16 h-16 border-4 border-indigo-500/10 border-t-indigo-500 rounded-full animate-spin"></div>
    <div className="text-center">
      <p className="text-xl text-slate-100 font-bold">{message}</p>
      <p className="text-slate-500 text-xs mt-1 uppercase tracking-widest">Consulting Winning Databases...</p>
    </div>
  </div>
);

export default App;