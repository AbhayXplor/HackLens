import { GoogleGenAI, Type, Modality } from "@google/genai";
import { HackathonInfo, ProjectIdea, IdeasResponse, IdeaEvaluation } from "../types.ts";

const getAI = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.warn("API_KEY is missing from process.env. Ensure it is configured in your environment.");
  }
  return new GoogleGenAI({ apiKey: apiKey || '' });
};

// Audio Helper Functions
function decodeBase64(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export const extractHackathonData = async (url: string): Promise<HackathonInfo> => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: `EXTRACT EXHAUSTIVE HACKATHON DATA FROM THIS URL: ${url}

CRITICAL EXTRACTION REQUIREMENTS:
1. EXHAUSTIVE RULES: Find official rules, FAQ, and T&C.
2. TECHNICAL CONSTRAINTS: Identify required/forbidden APIs/SDKs.
3. DISQUALIFICATION: Specific removal conditions.
4. SUBMISSION: Required deliverables.
5. JUDGING: Exact categories and weights.

DO NOT SUMMARIZE. Mark missing fields as "missing".`,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          description: { type: Type.STRING },
          goals: { type: Type.ARRAY, items: { type: Type.STRING } },
          rules: { type: Type.ARRAY, items: { type: Type.STRING } },
          disqualificationCriteria: { type: Type.ARRAY, items: { type: Type.STRING } },
          technicalConstraints: { type: Type.ARRAY, items: { type: Type.STRING } },
          trackDetails: { 
            type: Type.ARRAY, 
            items: { 
              type: Type.OBJECT, 
              properties: { 
                name: { type: Type.STRING }, 
                description: { type: Type.STRING } 
              },
              required: ["name", "description"]
            } 
          },
          submissionRequirements: { type: Type.ARRAY, items: { type: Type.STRING } },
          prizes: { type: Type.STRING },
          timeline: { 
            type: Type.ARRAY, 
            items: { 
              type: Type.OBJECT, 
              properties: { 
                label: { type: Type.STRING }, 
                date: { type: Type.STRING } 
              },
              required: ["label", "date"]
            } 
          },
          judgingCriteria: { 
            type: Type.ARRAY, 
            items: { 
              type: Type.OBJECT, 
              properties: { 
                category: { type: Type.STRING }, 
                description: { type: Type.STRING } 
              },
              required: ["category", "description"]
            } 
          },
          judges: { 
            type: Type.ARRAY, 
            items: { 
              type: Type.OBJECT, 
              properties: { 
                name: { type: Type.STRING }, 
                affiliation: { type: Type.STRING } 
              },
              required: ["name", "affiliation"]
            } 
          },
          sponsors: { type: Type.ARRAY, items: { type: Type.STRING } },
          eligibility: { type: Type.STRING },
          approxParticipants: { type: Type.STRING },
          fieldMetadata: {
            type: Type.OBJECT,
            properties: {
              timeline: { type: Type.STRING, enum: ['explicit', 'inferred', 'missing'] },
              tracks: { type: Type.STRING, enum: ['explicit', 'inferred', 'missing'] },
              rules: { type: Type.STRING, enum: ['explicit', 'inferred', 'missing'] },
              judges: { type: Type.STRING, enum: ['explicit', 'inferred', 'missing'] },
              prizes: { type: Type.STRING, enum: ['explicit', 'inferred', 'missing'] }
            }
          }
        },
        required: ["name", "description", "trackDetails", "timeline", "fieldMetadata", "rules", "submissionRequirements", "disqualificationCriteria"]
      }
    }
  });

  const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  const groundingSources = groundingChunks?.map((chunk: any) => ({
    title: chunk.web?.title || 'Source',
    url: chunk.web?.uri || '#'
  })).filter((s: any) => s.url !== '#');

  const data = JSON.parse(response.text || '{}');
  return { ...data, url, groundingSources };
};

export const generateHackathonIdeas = async (
  hackathon: HackathonInfo, 
  selectedTrack?: string, 
  additionalContext?: string
): Promise<IdeasResponse> => {
  const ai = getAI();
  const trackContext = selectedTrack ? `The user has chosen the "${selectedTrack}" track.` : "No specific track selected.";
  const userContext = additionalContext ? `Additional User Preferences: ${additionalContext}` : "";

  const prompt = `
    Identify similar past hackathons and winning patterns.
    Generate 6 high-quality project ideas for ${hackathon.name}.
    
    HACKATHON CONTEXT:
    Tracks: ${JSON.stringify(hackathon.trackDetails)}
    Judging: ${JSON.stringify(hackathon.judgingCriteria)}
    Rules: ${JSON.stringify(hackathon.rules)}
    ${trackContext}
    ${userContext}
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: prompt,
    config: {
      thinkingConfig: { thinkingBudget: 24000 },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          inspirationSources: { type: Type.ARRAY, items: { type: Type.STRING } },
          ideas: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                category: { type: Type.STRING, enum: ['Safe', 'Competitive', 'High-Risk'] },
                problemStatement: { type: Type.STRING },
                solutionSummary: { type: Type.STRING },
                whyFit: { type: Type.STRING },
                winningAngle: { type: Type.STRING },
                coreFeatures: { type: Type.ARRAY, items: { type: Type.STRING } },
                technicalScope: { type: Type.STRING },
                extensions: { type: Type.ARRAY, items: { type: Type.STRING } },
                risks: { type: Type.STRING }
              },
              required: ["title", "category", "problemStatement", "solutionSummary", "whyFit", "winningAngle", "coreFeatures", "technicalScope", "extensions", "risks"]
            }
          }
        },
        required: ["inspirationSources", "ideas"]
      }
    }
  });

  return JSON.parse(response.text || '{ "ideas": [], "inspirationSources": [] }');
};

export const generateProjectVisual = async (title: string, summary: string): Promise<string> => {
  const ai = getAI();
  const prompt = `Professional digital product mockup for a software project called '${title}'. Concept: ${summary}. Minimalist, 4k, isometric, tech aesthetic, glowing accents, dark theme background.`;
  
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      imageConfig: { aspectRatio: "16:9" }
    }
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("No image generated");
};

export const generateProjectPitch = async (title: string, summary: string, track: string): Promise<AudioBuffer> => {
  const ai = getAI();
  const prompt = `You are a hackathon participant. Give a high-energy, persuasive 30-second elevator pitch for your project '${title}'. 
  Summary: ${summary}. 
  Track Focus: ${track}. 
  Start with 'Hey judges, we built...' and end with '...and that's why we're going to win!'`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Zephyr' },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) throw new Error("No audio generated");

  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
  return await decodeAudioData(decodeBase64(base64Audio), audioContext, 24000, 1);
};

export const evaluateUserIdea = async (hackathon: HackathonInfo, userIdea: string): Promise<IdeaEvaluation> => {
  const ai = getAI();
  const prompt = `Analyze project: "${userIdea}" for hackathon: "${hackathon.name}". Compare with past winners and judging criteria.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      thinkingConfig: { thinkingBudget: 24000 },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          innovation: { type: Type.OBJECT, properties: { score: { type: Type.NUMBER }, feedback: { type: Type.STRING } } },
          impact: { type: Type.OBJECT, properties: { score: { type: Type.NUMBER }, feedback: { type: Type.STRING } } },
          feasibility: { type: Type.OBJECT, properties: { score: { type: Type.NUMBER }, feedback: { type: Type.STRING } } },
          marketFit: { type: Type.OBJECT, properties: { score: { type: Type.NUMBER }, feedback: { type: Type.STRING } } },
          winningPotential: { type: Type.STRING },
          comparisonToPastWinners: { type: Type.ARRAY, items: { type: Type.STRING } },
          suggestedPivots: { type: Type.ARRAY, items: { type: Type.STRING } },
          recommendedTechStack: { type: Type.ARRAY, items: { type: Type.STRING } },
          overallRating: { type: Type.STRING, enum: ['Low', 'Medium', 'High', 'Elite'] }
        },
        required: ["innovation", "impact", "feasibility", "marketFit", "winningPotential", "comparisonToPastWinners", "suggestedPivots", "recommendedTechStack", "overallRating"]
      }
    }
  });

  return JSON.parse(response.text || '{}');
};

export const chatWithPro = async (history: { role: 'user' | 'model', text: string }[], message: string) => {
  const ai = getAI();
  const chat = ai.chats.create({
    model: 'gemini-3-pro-preview',
    config: {
      systemInstruction: "You are HackLens, an expert hackathon strategist. Provide technical architecture, pitch deck outlines, and winning tips.",
      thinkingConfig: { thinkingBudget: 24000 }
    }
  });

  const response = await chat.sendMessage({ message });
  return response.text;
};

export const getQuickTip = async (hackathonName: string) => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-flash-lite-latest',
    contents: `1-sentence hackathon pro-tip for ${hackathonName}.`
  });
  return response.text;
};