import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Send, Plus, MessageSquare, Settings, User, Bot,
  Trash2, Copy, ChevronDown, Search, Sparkles,
  Cpu, Brain, AlertCircle, Check, Zap,
  Paperclip, Code, ArrowUp, Image as ImageIcon, Video, Layers,
  Sparkle, Square, LogOut, X, RotateCcw
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { auth, logout, db } from '../firebase';
import { collection, addDoc, doc, updateDoc, onSnapshot, query, orderBy, where, serverTimestamp } from 'firebase/firestore';
import PreviewPanel from './PreviewPanel';
import './ChatWrapper.css';
import {
  FEATURED_MODELS,
  FEATURES,
  COREX_PROMPT,
  BUILDER_PROMPT,
  FEATURE_PROMPTS,
  ALL_SUGGESTIONS,
  PLACEHOLDERS
} from './ChatConstants';
import ChatInput from './ChatInput';


const API_URL = 'http://localhost:5001/api/chat';
const MESSAGE_LIMIT = 100;


function formatTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function ChatWrapper({ user }) {
  const [activeMode, setActiveMode] = useState('builder');

  // ── BUILDER STATE ──
  const [bMessages, setBMessages] = useState([]);
  const [bInput, setBInput] = useState('');
  const [bLoading, setBLoading] = useState(false);
  const [bChatId, setBChatId] = useState(null);
  const [bAttachments, setBAttachments] = useState([]);
  const [bLoadingStatus, setBLoadingStatus] = useState('');
  const bAbortRef = useRef(null);

  // ── COREX STATE ──
  const [cMessages, setCMessages] = useState([]);
  const [cInput, setCInput] = useState('');
  const [cLoading, setCLoading] = useState(false);
  const [cChatId, setCChatId] = useState(null);
  const [cAttachments, setCAttachments] = useState([]);
  const [cLoadingStatus, setCLoadingStatus] = useState('');
  const cAbortRef = useRef(null);

  // ── DYNAMIC GETTERS ──
  const messages = activeMode === 'builder' ? bMessages : cMessages;
  const setMessages = activeMode === 'builder' ? setBMessages : setCMessages;
  const input = activeMode === 'builder' ? bInput : cInput;
  const setInput = activeMode === 'builder' ? setBInput : setCInput;
  const loading = activeMode === 'builder' ? bLoading : cLoading;
  const setLoading = activeMode === 'builder' ? setBLoading : setCLoading;
  const currentChatId = activeMode === 'builder' ? bChatId : cChatId;
  const setCurrentChatId = activeMode === 'builder' ? setBChatId : setCChatId;
  const attachments = activeMode === 'builder' ? bAttachments : cAttachments;
  const setAttachments = activeMode === 'builder' ? setBAttachments : setCAttachments;
  const loadingStatus = activeMode === 'builder' ? bLoadingStatus : cLoadingStatus;
  const setLoadingStatus = activeMode === 'builder' ? setBLoadingStatus : setCLoadingStatus;
  const abortControllerRef = activeMode === 'builder' ? bAbortRef : cAbortRef;

  const [chats, setChats] = useState([]);
  const [allModels, setAllModels] = useState(FEATURED_MODELS);
  const [model, setModel] = useState(FEATURED_MODELS[0]);
  const [activeFeature, setActiveFeature] = useState(FEATURES[0]);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [recommendation, setRecommendation] = useState(null);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [previewErrors, setPreviewErrors] = useState(null);


  // Auto-select "Code" feature in Builder mode
  useEffect(() => {
    if (activeMode === 'builder') {
      setActiveFeature(FEATURES.find(f => f.id === 'code'));
      setIsSidebarCollapsed(true);
    } else {
      setActiveFeature(FEATURES.find(f => f.id === 'conversational'));
      setIsSidebarCollapsed(false);
    }
  }, [activeMode]);

  // ── PREVIEW STATE ──
  const [showPreview, setShowPreview] = useState(false);
  const [extractedCode, setExtractedCode] = useState({});
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);
  const [previewWidth, setPreviewWidth] = useState(62); // percentage
  const [isResizing, setIsResizing] = useState(false);

  const skipTimestampUpdate = useRef(false);
  const threadRef = useRef(null);
  const fileInputRef = useRef(null);
  const resizerRef = useRef(null);

  const startResizing = useCallback((e) => {
    setIsResizing(true);
  }, []);

  const stopResizing = useCallback(() => {
    setIsResizing(false);
  }, []);

  const resize = useCallback((e) => {
    if (isResizing) {
      const newWidth = 100 - (e.clientX / window.innerWidth) * 100;
      if (newWidth > 20 && newWidth < 80) {
        setPreviewWidth(newWidth);
      }
    }
  }, [isResizing]);

  useEffect(() => {
    window.addEventListener('mousemove', resize);
    window.addEventListener('mouseup', stopResizing);
    return () => {
      window.removeEventListener('mousemove', resize);
      window.removeEventListener('mouseup', stopResizing);
    };
  }, [resize, stopResizing]);

  const handleClosePreview = useCallback(() => {
    setShowPreview(false);
  }, []);

  const stopResponse = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setLoading(false);
    }
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    files.forEach(file => {
      if (file.size > 20 * 1024 * 1024) {
        showToast("File too large (max 20MB)");
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        setAttachments(prev => [...prev, {
          id: Math.random().toString(36).substr(2, 9),
          name: file.name,
          type: file.type,
          size: file.size,
          data: event.target.result, // base64
          isImage: file.type.startsWith('image/')
        }]);
      };
      reader.readAsDataURL(file);
    });
    // Reset input so the same file can be picked again
    e.target.value = '';
  };

  const removeAttachment = (id) => {
    setAttachments(prev => prev.filter(a => a.id !== id));
  };

  // Fetch all models
  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'chats'),
      where('userId', '==', user.uid),
      orderBy('updatedAt', 'desc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const allChats = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      // Filter in-memory to handle legacy chats (no mode field) correctly
      const filtered = allChats.filter(chat => {
        const chatMode = chat.mode || 'corex'; // Legacy chats default to corex
        return chatMode === activeMode;
      });
      setChats(filtered);
    });
    return () => unsubscribe();
  }, [user, activeMode]); // Re-run when mode changes

  // Remove the auto-reset effect as we now have persistent states per mode
  // (We deleted the previous useEffect here)

  useEffect(() => {
    const fetchModels = async () => {
      try {
        const res = await fetch('https://openrouter.ai/api/v1/models');
        const data = await res.json();
        if (data.data) {
          const mapped = data.data.map(m => {
            const isFree = parseFloat(m.pricing?.prompt || '0') === 0 && parseFloat(m.pricing?.completion || '0') === 0;

            // Try to find if we already have this model in featured to preserve caps/dots
            const featured = FEATURED_MODELS.find(f => f.id === m.id);
            if (featured) return { ...featured, isFree };

            // Otherwise map new model
            const rawName = m.name || m.id.split('/')[1] || m.id;
            const provider = m.id.split('/')[0];
            const caps = ['conversational'];
            const modalities = m.architecture?.input_modalities || [];
            if (m.id.toLowerCase().includes('coder') || m.id.toLowerCase().includes('code')) caps.push('code');
            if (modalities.includes('image') || m.id.toLowerCase().includes('vision')) caps.push('image');

            return {
              id: m.id,
              name: rawName.length > 30 ? rawName.substring(0, 27) + '...' : rawName,
              provider: provider.charAt(0).toUpperCase() + provider.slice(1),
              dot: isFree ? '#22c55e' : '#71717a',
              caps: caps,
              isFree
            };
          });

          // Sort: Free first, then featured, then alphabetical
          const sorted = mapped.sort((a, b) => {
            if (a.isFree && !b.isFree) return -1;
            if (!a.isFree && b.isFree) return 1;
            const aFeatured = FEATURED_MODELS.some(f => f.id === a.id);
            const bFeatured = FEATURED_MODELS.some(f => f.id === b.id);
            if (aFeatured && !bFeatured) return -1;
            if (!aFeatured && bFeatured) return 1;
            return a.name.localeCompare(b.name);
          });

          setAllModels(sorted);
        }
      } catch (err) {
        console.error('Failed to fetch models:', err);
      }
    };
    fetchModels();
  }, []);

  // Recommendation logic
  useEffect(() => {
    const timer = setTimeout(() => {
      const text = input.toLowerCase().trim();
      if (text.length < 5) {
        setRecommendation(null);
        return;
      }

      if (text.includes('code') || text.includes('debug') || text.includes('function') || text.includes('script')) {
        setRecommendation(allModels.find(m => m.id.includes('coder')) || FEATURED_MODELS.find(m => m.id.includes('coder')));
      } else if (text.includes('image') || text.includes('draw') || text.includes('picture')) {
        setRecommendation(allModels.find(m => m.caps.includes('image')) || FEATURED_MODELS[2]);
      } else if (text.length > 50) {
        setRecommendation(FEATURED_MODELS[4]); // Claude for complex
      } else {
        setRecommendation(FEATURED_MODELS[3]); // GPT-4o mini for quick
      }
    }, 600);

    return () => clearTimeout(timer);
  }, [input, allModels]);

  // ── AUTO-EXTRACT CODE FOR PREVIEW ──
  useEffect(() => {
    if (activeMode !== 'builder') return;

    const timer = setTimeout(() => {
      const lastMsg = messages[messages.length - 1];
      if (lastMsg && lastMsg.role === 'assistant') {
        const content = lastMsg.content;
        const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
        const files = {};
        let match;
        let hasFiles = false;

        while ((match = codeBlockRegex.exec(content)) !== null) {
          const lang = match[1] || 'text';
          const code = match[2].trim();

          // Try to find a filename in the first few lines of the code
          const fileHeaderMatch = code.match(/(?:\/\/|#|<!--)\s*FILE:\s*([a-zA-Z0-9\._\-\/]+)/i);
          let filename = fileHeaderMatch ? fileHeaderMatch[1] : null;

          if (!filename) {
            // Fallback: If it's HTML, assume index.html if we don't have one
            if (lang.toLowerCase() === 'html' && !files['/index.html']) {
              filename = 'index.html';
            } else if (lang.toLowerCase() === 'css' && !files['/style.css']) {
              filename = 'style.css';
            } else if ((lang.toLowerCase() === 'js' || lang.toLowerCase() === 'jsx' || lang.toLowerCase() === 'javascript') && !files['/App.js']) {
              filename = 'App.js';
            }
          }

          if (filename) {
            // Ensure path starts with /
            const path = filename.startsWith('/') ? filename : `/${filename}`;
            files[path] = code;
            hasFiles = true;
          }
        }

        if (hasFiles) {
          setExtractedCode(files);
          setShowPreview(true);
          setIsSidebarCollapsed(true);
        }
      }
    }, 500); // 500ms debounce

    return () => clearTimeout(timer);
  }, [messages, activeMode]);

    // ALL_SUGGESTIONS imported from ChatConstants

    // PLACEHOLDERS imported from ChatConstants

  const textareaRef = useRef(null);


  // Loading text cycler
  useEffect(() => {
    if (!loading) {
      setLoadingStatus('');
      return;
    }

    const statuses = [
      'Understanding the prompt...',
      'Analyzing context...',
      'Generating the UI',
      'Generating response...',
      'Finalizing formatting...',
      'Checking for the error',
      'Almost done...'
    ];

    setLoadingStatus(statuses[0]);
    let index = 0;

    const interval = setInterval(() => {
      index = (index + 1) % statuses.length;
      // Stop cycling at the last message to avoid weird loops if it takes really long
      if (index === statuses.length - 1) {
        clearInterval(interval);
      }
      setLoadingStatus(statuses[index]);
    }, 1200);

    return () => clearInterval(interval);
  }, [loading]);

  // auto-scroll
  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [messages, loading]);

    // dropdown outside click logic moved to ChatInput


  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 1800);
  };

  const copyText = (text) => {
    navigator.clipboard.writeText(text);
    showToast('Copied to clipboard');
  };

  const clearChat = () => {
    if (loading) stopResponse();
    setMessages([]);
    setError('');
    setHasInteracted(false);
    setCurrentChatId(null);
    setShowPreview(false);
    setExtractedCode('');
  };

  const loadChat = (chatId) => {
    if (loading) stopResponse();
    const chat = chats.find(c => c.id === chatId);
    if (chat) {
      skipTimestampUpdate.current = true;
      setMessages(chat.messages || []);
      setCurrentChatId(chatId);
      setHasInteracted(true);
      setShowPreview(false);
      setExtractedCode('');
    }
  };

  const handleInput = (e) => {
    setInput(e.target.value);
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 160) + 'px';
  };

  const sendMessage = async () => {
    const text = input.trim();
    if (!text) return;
    console.log('[CoreX] sendMessage initiated with text:', text);

    if (messages.length >= MESSAGE_LIMIT) {
      setError(`Message limit of ${MESSAGE_LIMIT} reached for this chat. Please start a new chat.`);
      return;
    }

    // If already loading, stop the previous one first
    if (loading) {
      stopResponse();
    }

    setError('');
    const userMsg = { role: 'user', content: text, time: formatTime() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setAttachments([]);
    setLoading(true);

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    const apiMessages = newMessages.map(m => ({ role: m.role, content: m.content }));

    const errorExplanations = {
      'Insufficient Funds': 'Your OpenRouter account is out of credits. Please top up at openrouter.ai.',
      'Unauthorized': 'API Key is invalid or expired. Check your settings.',
      'Model not found': 'The selected model is currently unavailable on OpenRouter.',
      'Overloaded': 'Free models are busy.',
      'Rate limit reached': 'You have sent too many messages quickly. Waiting for a moment...',
      'Free models are currently overloaded': 'Free models are busy.',
      'Provider returned error': 'Free models are busy.',
    };

    const getSpecificError = (rawMsg) => {
      for (const [key, explanation] of Object.entries(errorExplanations)) {
        if (rawMsg.includes(key)) return explanation;
      }
      return rawMsg;
    };

    const callApiStreaming = async (modelId) => {
      abortControllerRef.current = new AbortController();
      const content = [];
      const currentPrompt = activeMode === 'builder' ? BUILDER_PROMPT : COREX_PROMPT;
      const featureInstruction = FEATURE_PROMPTS[activeFeature.id] || "";

      content.push({
        type: 'text',
        text: `${currentPrompt}\n\nFEATURE CONTEXT: ${featureInstruction}\n\n${previewErrors ? `[SYSTEM: The Preview Panel is currently showing the following error. Please fix it in your next response: ${previewErrors}]\n\n` : ''}${apiMessages[apiMessages.length - 1].content}`
      });

      attachments.filter(a => a.isImage).forEach(a => {
        content.push({ type: 'image_url', image_url: { url: a.data } });
      });

      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: abortControllerRef.current.signal,
        body: JSON.stringify({
          model: modelId,
          messages: [
            ...apiMessages.slice(0, -1),
            { role: 'user', content: content.length > 1 ? content : apiMessages[apiMessages.length - 1].content }
          ],
          stream: true,
        }),
      });

      console.log(`[CoreX] Streaming started for model: ${modelId}`);

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error?.message || `HTTP ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let fullText = "";
      let hasStarted = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || trimmed === 'data: [DONE]') continue;
          if (!trimmed.startsWith('data: ')) continue;

          try {
            const data = JSON.parse(trimmed.replace('data: ', ''));
            const delta = data.choices[0]?.delta?.content || "";
              if (delta) {
                if (!hasStarted) {
                  const assistantMsg = { role: 'assistant', content: '', time: formatTime() };
                  if (activeMode === 'builder') {
                    setBMessages(prev => [...prev, assistantMsg]);
                  } else {
                    setCMessages(prev => [...prev, assistantMsg]);
                  }
                  hasStarted = true;
                }
                fullText += delta;

                // Dynamic Status Detection
                const fileHeaderMatch = fullText.match(/(?:\/\/|#|<!--)\s*FILE:\s*([a-zA-Z0-9\._\-\/]+)(?:[^\n]*)$/im);
                if (fileHeaderMatch) {
                  setLoadingStatus(`CoreX is writing ${fileHeaderMatch[1]}...`);
                } else if (fullText.length > 500 && !fullText.includes('// FILE:')) {
                  setLoadingStatus('Finalizing response...');
                }

                const updater = prev => {
                  const newMsgs = [...prev];
                  const lastIdx = newMsgs.length - 1;
                  if (lastIdx >= 0 && newMsgs[lastIdx].role === 'assistant') {
                    newMsgs[lastIdx].content = fullText;
                  }
                  return newMsgs;
                };

                if (activeMode === 'builder') {
                  setBMessages(updater);
                } else {
                  setCMessages(updater);
                }
              }
            } catch (e) {
              console.error('[CoreX] Chunk parse error:', trimmed, e);
            }
          }
        }
        console.log('[CoreX] Stream finished successfully');
        return fullText;
      };

    // 3-tier fallback chain
    const FALLBACK_CHAIN = [
      model.id,
      'google/gemma-4-31b-it:free',
      'qwen/qwen3-coder:free',
      'openrouter/free',
    ].filter((id, i, arr) => arr.indexOf(id) === i);

    let lastError = null;
    for (const modelId of FALLBACK_CHAIN) {
      try {
        if (lastError) {
          setLoadingStatus('Connecting to fallback...');
          await new Promise(r => setTimeout(r, 500));
        }
        await callApiStreaming(modelId);
        lastError = null;
        break;
      } catch (err) {
        if (err.name === 'AbortError') return;
        console.warn(`Model ${modelId} failed:`, err.message);
        lastError = err;
      }
    }

    if (lastError) {
      setError(`All models are busy. Please try again later.`);
    }

    setLoading(false);
  };

  const retryLastMessage = () => {
    const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
    if (!lastUserMsg) return;

    // Remove the last user message from the array before re-sending 
    // because sendMessage will re-add it. 
    // Alternatively, we can just call the internal API logic.
    // For simplicity, I'll just set the input and call sendMessage.
    setInput(lastUserMsg.content);
    setMessages(prev => prev.filter((m, i) => i !== prev.lastIndexOf(lastUserMsg)));
    sendMessage();
  };

  // Sync messages to Firestore whenever they change (if we have a current chat)
  useEffect(() => {
    const syncToDb = async () => {
      if (!user || messages.length === 0) return;

      try {
        if (!currentChatId) {
          // Create new chat document
          const docRef = await addDoc(collection(db, 'chats'), {
            userId: user.uid,
            mode: activeMode, // Store the mode
            title: messages[0].content.substring(0, 30) + '...',
            messages: messages,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
          setCurrentChatId(docRef.id);
        } else {
          // Update existing document
          const updateData = { messages: messages };
          if (!skipTimestampUpdate.current) {
            updateData.updatedAt = serverTimestamp();
          }
          await updateDoc(doc(db, 'chats', currentChatId), updateData);
          skipTimestampUpdate.current = false;
        }
      } catch (err) {
        console.error("Failed to save chat to Firestore:", err);
      }
    };

    const timer = setTimeout(syncToDb, 2000);
    return () => clearTimeout(timer);
  }, [messages, user, loading]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const useSuggestion = (text) => {
    setInput(text);
    textareaRef.current?.focus();
  };

  return (
    <div className={`cw ${isSidebarCollapsed ? 'sidebar-hidden' : ''}`}>
      {/* ── SIDEBAR ── */}
      <aside className={`cw-sidebar ${isSidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="cw-sidebar-head">
          <div className="cw-logo">
            <div className="cw-logo-icon"><Zap size={18} /></div>
            <span className="cw-logo-text">Corex</span>
          </div>
          <button className="cw-new-btn" onClick={clearChat}>
            <Plus size={16} /> New Chat
          </button>
        </div>

        {/* History */}
        <div className="cw-history">
          <span className="cw-label" style={{ padding: '8px 12px 4px' }}>
            {activeMode === 'builder' ? 'Project History' : 'Daily Conversations'}
          </span>
          {chats.map((chat, index) => (
            <button
              key={chat.id}
              className={`cw-history-item ${currentChatId === chat.id ? 'active' : ''}`}
              onClick={() => loadChat(chat.id)}
            >
              <span className="cw-history-index">{index + 1}.</span>
              {activeMode === 'builder' ? <Code size={14} /> : <Sparkles size={14} />}
              <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {chat.title || 'New Chat'}
              </span>
            </button>
          ))}
          {chats.length === 0 && (
            <div style={{ padding: '8px 12px', fontSize: '13px', color: '#71717a' }}>No recent chats</div>
          )}
        </div>

        <div className="cw-sidebar-foot">
          <div className="cw-avatar cw-avatar-user">
            {user?.photoURL ? (
              <img src={user.photoURL} alt={user.displayName} />
            ) : (
              <User size={14} />
            )}
          </div>
          <div className="cw-sidebar-foot-info">
            <span className="cw-sidebar-foot-name">{user?.displayName || 'Developer'}</span>
            <span className="cw-sidebar-foot-email">{user?.email}</span>
          </div>
          <button className="cw-icon-btn" title="Logout" onClick={logout}>
            <LogOut size={14} />
          </button>
        </div>
      </aside>

      {/* ── MAIN ── */}
      <main className={`cw-main ${isResizing ? 'resizing' : ''}`}>
        <div
          className="cw-thread-container"
          style={{ width: showPreview ? `${100 - previewWidth}%` : '100%' }}
        >
          <header className="cw-header">
            <div className="cw-header-left">
              <button
                className="cw-sidebar-toggle-btn"
                onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                title={isSidebarCollapsed ? "Show Sidebar" : "Hide Sidebar"}
              >
                <Layers size={18} />
              </button>
            </div>
            <div className="cw-mode-switch-wrapper">
              <div className={`cw-mode-switch ${activeMode}`}>
                <div className="cw-mode-slider" />
                <button
                  className={`cw-mode-btn ${activeMode === 'builder' ? 'active' : ''}`}
                  onClick={() => setActiveMode('builder')}
                >
                  Builder Mode
                </button>
                <button
                  className={`cw-mode-btn ${activeMode === 'corex' ? 'active' : ''}`}
                  onClick={() => setActiveMode('corex')}
                >
                  CoreX
                </button>
              </div>
            </div>
            <div className="cw-header-right">
              {activeMode === 'builder' && (
                <button
                  className={`cw-preview-toggle ${showPreview ? 'active' : ''}`}
                  onClick={() => setShowPreview(!showPreview)}
                >
                  {showPreview ? 'Hide Preview' : 'Show Preview'}
                </button>
              )}
            </div>
          </header>

          {messages.length === 0 && !loading ? (
            <div className="cw-welcome">
              <div className="cw-welcome-icon"><Sparkles size={28} /></div>
              <h1>{activeMode === 'builder' ? 'Corex Builder' : 'Enter the Prompt and See the Magic'}</h1>
              <p style={{ marginTop: '12px', color: '#a1a1aa', maxWidth: '400px' }}>
                {activeMode === 'builder'
                  ? 'Expert full-stack developer mode. Build apps, websites, and complex systems with production-ready code.'
                  : 'Your daily AI companion. Research, plan, write, and solve life tasks instantly.'}
              </p>
            </div>
          ) : (
            <div className="cw-thread" ref={threadRef}>
              <div className="cw-thread-inner">
                {messages.map((msg, i) => (
                  <div key={i} className="cw-msg">
                    <div className={`cw-avatar ${msg.role === 'user' ? 'cw-avatar-user' : 'cw-avatar-bot'}`}>
                      {msg.role === 'user' ? <User size={14} /> : <Bot size={14} />}
                    </div>
                    <div className="cw-msg-body">
                      <div className="cw-msg-meta">
                        <span className="cw-msg-sender">{msg.role === 'user' ? 'You' : 'Corex AI'}</span>
                        <span className="cw-msg-time">{msg.time}</span>
                      </div>
                      {msg.role === 'user' ? (
                        <div className="cw-msg-text">{msg.content}</div>
                      ) : (
                        <div className="cw-msg-text cw-markdown">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                              code({ node, inline, className, children, ...props }) {
                                const match = /language-(\w+)/.exec(className || '');
                                const codeString = String(children).replace(/\n$/, '');
                                if (!inline && (match || codeString.includes('\n'))) {
                                  return (
                                    <div className="cw-code-block">
                                      <div className="cw-code-header">
                                        <span className="cw-code-lang">{match ? match[1] : 'code'}</span>
                                        <button className="cw-code-copy" onClick={() => copyText(codeString)}>
                                          <Copy size={12} /> Copy
                                        </button>
                                      </div>
                                      <SyntaxHighlighter
                                        style={oneDark}
                                        language={match ? match[1] : 'text'}
                                        PreTag="div"
                                        wrapLongLines={true}
                                        customStyle={{
                                          margin: 0,
                                          borderRadius: '0 0 10px 10px',
                                          fontSize: '13px'
                                        }}
                                        {...props}
                                      >
                                        {codeString}
                                      </SyntaxHighlighter>
                                    </div>
                                  );
                                }
                                return <code className="cw-inline-code" {...props}>{children}</code>;
                              },
                              table({ children }) {
                                return <div className="cw-table-wrap"><table className="cw-table">{children}</table></div>;
                              },
                            }}
                          >
                            {msg.content}
                          </ReactMarkdown>
                        </div>
                      )}
                      <div className="cw-msg-actions">
                        <button className="cw-icon-btn" title="Copy" onClick={() => copyText(msg.content)}><Copy size={13} /></button>
                      </div>
                    </div>
                  </div>
                ))}

                {loading && (
                  <div className="cw-msg">
                    <div className="cw-avatar cw-avatar-bot"><Bot size={14} /></div>
                    <div className="cw-msg-body">
                      <div className="cw-msg-meta">
                        <span className="cw-msg-sender">CoreX AI</span>
                      </div>
                      <div className="cw-typing">
                        <div className="cw-typing-dots">
                          <div className="cw-typing-dot" />
                          <div className="cw-typing-dot" />
                          <div className="cw-typing-dot" />
                        </div>
                        <span className="cw-typing-text">{loadingStatus}</span>
                      </div>
                    </div>
                  </div>
                )}

                {error && (
                  <div className="cw-error">
                    <div style={{ display: 'flex', gap: '10px', flex: 1 }}>
                      <AlertCircle size={16} className="cw-error-icon" />
                      <div><strong>Error:</strong> {error}</div>
                    </div>
                    <button className="cw-retry-btn" onClick={retryLastMessage} title="Retry message">
                      <RotateCcw size={14} /> Retry
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          <ChatInput
            messages={messages}
            MESSAGE_LIMIT={MESSAGE_LIMIT}
            attachments={attachments}
            removeAttachment={removeAttachment}
            activeMode={activeMode}
            input={input}
            handleInput={handleInput}
            handleKeyDown={handleKeyDown}
            hasInteracted={hasInteracted}
            setHasInteracted={setHasInteracted}
            recommendation={recommendation}
            model={model}
            setModel={setModel}
            setRecommendation={setRecommendation}
            allModels={allModels}
            activeFeature={activeFeature}
            setActiveFeature={setActiveFeature}
            fileInputRef={fileInputRef}
            textareaRef={textareaRef}
            handleFileSelect={handleFileSelect}
            loading={loading}
            stopResponse={stopResponse}
            sendMessage={sendMessage}
            useSuggestion={useSuggestion}
          />

        </div>

        {activeMode === 'builder' && showPreview && (
          <>
            <div
              className="cw-resizer"
              onMouseDown={startResizing}
              ref={resizerRef}
            />
            <div style={{ width: `${previewWidth}%`, height: '100%' }}>
              <PreviewPanel
                code={extractedCode}
                onClose={handleClosePreview}
                onErrors={setPreviewErrors}
              />
            </div>
          </>
        )}
      </main>

      {toast && <div className="cw-toast">{toast}</div>}
    </div>
  );
}
