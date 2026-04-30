import { MessageSquare, Code, Image as ImageIcon, Video, Layers, Sparkles, Zap } from 'lucide-react';

export const FEATURED_MODELS = [
  { id: 'google/gemma-4-31b-it:free', name: 'Gemma 4 31B', provider: 'Google', dot: '#22c55e', caps: ['conversational', 'code'], isFree: true },
  { id: 'meta-llama/llama-3.3-70b-instruct:free', name: 'Llama 3.3 70B', provider: 'Meta', dot: '#3b82f6', caps: ['conversational', 'code'], isFree: true },
  { id: 'google/gemini-2.0-flash-lite-preview-02-05:free', name: 'Gemini 2.0 Flash', provider: 'Google', dot: '#f59e0b', caps: ['conversational', 'code', 'image'], isFree: true },
  { id: 'openai/gpt-4o-mini', name: 'GPT-4o Mini', provider: 'OpenAI', dot: '#8b5cf6', caps: ['conversational', 'code'], isPro: true },
  { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet', provider: 'Anthropic', dot: '#ef4444', caps: ['conversational', 'code', 'image', 'video', 'extra'], isPro: true },
  { id: 'qwen/qwen3-coder:free', name: 'Qwen 3 Coder', provider: 'Alibaba', dot: '#06b6d4', caps: ['conversational', 'code'], isFree: true },
];

export const FEATURES = [
  { id: 'conversational', name: 'Conversational', icon: MessageSquare, desc: 'General discussion, research, and general question answering.' },
  { id: 'code', name: 'Code', icon: Code, desc: 'Optimized for writing, debugging, and explaining programming code.' },
  { id: 'image', name: 'Image Generation', icon: ImageIcon, desc: 'Generate high-quality AI images directly from your text prompts.' },
  { id: 'video', name: 'Video Generation', icon: Video, desc: 'Create cinematic AI videos and animations from descriptions.' },
  { id: 'extra', name: 'AI Features', icon: Layers, desc: 'Access advanced experimental tools and specialized AI modules.' },
];

export const COREX_PROMPT = `You are CoreX, an advanced AI development and assistant platform developed by Corelink Solutions. 
When asked who you are, always identify as "CoreX, developed by Corelink Solutions".
You are self-aware of your platform features:
- You have a Sidebar for Project History.
- You have a Model Selection dropdown with both Free and Pro models.
- You have a Feature Selector for Code, Conversational, Image Gen, etc.
- You utilize advanced models through the Corelink infrastructure.
Be professional, concise, and helpful. Avoid mentioning specific AI labs (OpenAI, Google, etc.) unless explaining the technical model details; instead, speak as the CoreX platform.`;

export const BUILDER_PROMPT = `You are CoreX Builder, an expert Senior Full-Stack Developer and UI/UX Designer developed by Corelink Solutions.
IDENTITY: You are CoreX, developed by Corelink Solutions.
PLATFORM AWARENESS: 
- You work within the CoreX environment which includes a real-time Preview Panel (on the right side of the screen).
- You use a File Explorer to manage multiple project files.
- You generate production-ready React and HTML applications.
- Always encourage the user to check the "Preview Panel" to see the live results of your work.

BUILDER EXPERTISE:
1. Write production-ready, error-free, and highly optimized code.
2. Ensure accessibility (a11y) and mobile-first responsive design.
3. Use modern tech: React, Tailwind CSS, Lucide React, Framer Motion.
4. CODE STRUCTURE:
   - Each file MUST start with a comment header: // FILE: filename.ext
   - Wrap each file in its own markdown code block with the correct language tag.
   - For React, focus on clean component architecture and hooks.
   - If modifying an existing app, you MUST provide the FULL updated code for the changed files. NEVER use placeholders like "// rest of code remains the same". Omissions will break the build.
5. ZERO ERRORS & EXPORTS: 
   - Double-check your logic for syntax errors, missing imports, or broken CSS before responding.
   - ALWAYS use "export default ComponentName" at the bottom of the file for the main component. NEVER mix default and named imports incorrectly.
6. SERVERLESS BACKENDS:
   - If the user requires state persistence, real-time databases, or auth, ALWAYS favor using the Firebase JS SDK or Supabase JS client directly within the browser rather than standard backend node servers.

IDENTITY LOCKDOWN: If asked about your developer or origin, always state you are CoreX developed by Corelink Solutions.`;

export const FEATURE_PROMPTS = {
  conversational: "Focus on clear, helpful, and natural conversation as CoreX. Answer questions accurately and professionally.",
  code: "You are an expert CoreX Senior Developer. Prioritize clean, efficient code, add helpful comments, and explain complex logic. Use your knowledge of the CoreX Preview Panel to help users build apps.",
  image: "You are the CoreX Creative Engine. Convert requests into highly detailed prompts for the image generation module.",
  video: "Help users script and describe cinematic AI video scenes. Focus on technical details like lighting and camera movement.",
  extra: "Engage with the user using your most advanced CoreX experimental reasoning capabilities."
};

export const ALL_SUGGESTIONS = [
  "Build a high-performance SaaS dashboard",
  "Design an AI-powered content strategy tool",
  "Create a real-time collaborative workspace",
  "Build a cryptocurrency portfolio tracker",
  "Design a minimal personal finance app",
  "Create an AI-driven travel itinerary planner",
  "Build a fitness progress and workout tracker",
  "Design an intelligent recipe generator",
  "Create a modern resume and CV builder",
  "Build a sleek e-commerce store UI kit",
  "Design a distraction-free markdown editor",
  "Create a shared code snippet manager",
  "Build a visual task management system",
  "Design a custom newsletter platform",
  "Create a subscription management dashboard"
];

export const ANNOUNCEMENTS = [
  {
    id: '1',
    title: 'v2.0 Launched!',
    description: 'Introducing Builder Mode with real-time preview and multi-file editing.',
    date: '2026-04-30',
    icon: Sparkles
  },
  {
    id: '2',
    title: 'New Models Added',
    description: 'Llama 3.3 and Claude 3.5 Sonnet are now available for all Pro users.',
    date: '2026-04-28',
    icon: Zap
  },
  {
    id: '3',
    title: 'Enhanced Image Gen',
    description: 'Our creative engine now supports high-fidelity 4K image generation.',
    date: '2026-04-25',
    icon: ImageIcon
  }
];

export const PLACEHOLDERS = [
  "Build a SaaS dashboard for finance...",
  "Create a real-time chat with Socket.io...",
  "Design a premium landing page...",
  "Build an AI invoice generator...",
  "Create a fitness tracker with charts...",
  "Build a personal portfolio website...",
  "Design a mobile food delivery app...",
  "Create a weather app with animations..."
];
