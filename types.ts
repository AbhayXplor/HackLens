
export interface TrackDetail {
  name: string;
  description: string;
}

export interface JudgingCriterion {
  category: string;
  description: string;
}

export interface Judge {
  name: string;
  affiliation: string;
}

export interface HackathonDate {
  label: string;
  date: string;
}

export interface HackathonInfo {
  name: string;
  description: string;
  goals: string[];
  rules: string[];
  disqualificationCriteria: string[];
  technicalConstraints: string[];
  trackDetails: TrackDetail[];
  submissionRequirements: string[];
  prizes: string;
  timeline: HackathonDate[];
  judgingCriteria: JudgingCriterion[];
  judges: Judge[];
  sponsors: string[];
  eligibility: string;
  approxParticipants: string;
  url: string;
  groundingSources?: { title: string; url: string }[];
  fieldMetadata: Record<string, 'explicit' | 'inferred' | 'missing'>;
}

export interface ProjectIdea {
  title: string;
  category: 'Safe' | 'Competitive' | 'High-Risk';
  problemStatement: string;
  solutionSummary: string;
  whyFit: string;
  winningAngle: string;
  coreFeatures: string[];
  technicalScope: string;
  extensions: string[];
  risks: string;
  visualUrl?: string;
  pitchAudioUrl?: string;
}

export interface IdeaEvaluation {
  innovation: { score: number; feedback: string };
  impact: { score: number; feedback: string };
  feasibility: { score: number; feedback: string };
  marketFit: { score: number; feedback: string };
  winningPotential: string;
  comparisonToPastWinners: string[];
  suggestedPivots: string[];
  recommendedTechStack: string[];
  overallRating: 'Low' | 'Medium' | 'High' | 'Elite';
}

export interface IdeasResponse {
  ideas: ProjectIdea[];
  inspirationSources: string[];
}

export enum AppStep {
  INPUT = 'INPUT',
  ANALYZING = 'ANALYZING',
  REVIEW = 'REVIEW',
  TRACK_SELECTION = 'TRACK_SELECTION',
  GENERATING = 'GENERATING',
  RESULTS = 'RESULTS',
  USER_IDEA_INPUT = 'USER_IDEA_INPUT',
  USER_IDEA_ANALYSIS = 'USER_IDEA_ANALYSIS',
  USER_IDEA_RESULTS = 'USER_IDEA_RESULTS'
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}
