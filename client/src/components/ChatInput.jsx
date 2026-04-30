import React, { useState, useEffect, useRef } from 'react';
import {
  AlertCircle, Paperclip, X, Sparkle, Square, ArrowUp,
  Code, MessageSquare, Image as ImageIcon, Video, Layers,
  Search, ChevronDown, Check, Sparkles, Lock
} from 'lucide-react';
import { FEATURES, PLACEHOLDERS, ALL_SUGGESTIONS, FEATURED_MODELS } from './ChatConstants';

export default function ChatInput({
  messages,
  MESSAGE_LIMIT,
  attachments,
  removeAttachment,
  activeMode,
  hasInteracted,
  setHasInteracted,
  model,
  setModel,
  allModels,
  activeFeature,
  setActiveFeature,
  fileInputRef,
  textareaRef,
  handleFileSelect,
  loading,
  stopResponse,
  sendMessage,
  user,
  onShowUpgrade
}) {
  // ── LOCAL INPUT STATE ──
  const [bInput, setBInput] = useState('');
  const [cInput, setCInput] = useState('');
  const input = activeMode === 'builder' ? bInput : cInput;
  const setInput = activeMode === 'builder' ? setBInput : setCInput;
  const [recommendation, setRecommendation] = useState(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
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

  const handleInput = (e) => {
    setInput(e.target.value);
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 160) + 'px';
  };

  const onSend = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    sendMessage(trimmed);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSend();
    }
  };

  const useSuggestion = (text) => {
    setInput(text);
    textareaRef.current?.focus();
  };

  // ── LOCAL UI STATE ──
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [modelSearch, setModelSearch] = useState('');
  const [modelFilter, setModelFilter] = useState('all');
  const [featureDropdownOpen, setFeatureDropdownOpen] = useState(false);
  
  // ── TYPING EFFECT STATE ──
  const [placeholder, setPlaceholder] = useState('');
  const [suggestionIndex, setSuggestionIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showCursor, setShowCursor] = useState(true);
  const [randomSuggestions, setRandomSuggestions] = useState([]);

  // Random suggestions initialization
  useEffect(() => {
    const shuffled = [...ALL_SUGGESTIONS].sort(() => 0.5 - Math.random());
    setRandomSuggestions(shuffled.slice(0, 3));
  }, []);

  // Cursor blinking effect
  useEffect(() => {
    const blinkTimer = setInterval(() => {
      setShowCursor(prev => !prev);
    }, 500);
    return () => clearInterval(blinkTimer);
  }, []);

  // Typing placeholder effect
  useEffect(() => {
    if (hasInteracted) return;

    let timer;
    const coreXPlaceholders = [
      "Write an email...",
      "Generate Image...",
      "Generate Video...",
      "200+ AI Models available..."
    ];
    const currentList = activeMode === 'corex' ? coreXPlaceholders : PLACEHOLDERS;
    const currentFullText = currentList[suggestionIndex % currentList.length] || '';

    if (isDeleting) {
      timer = setTimeout(() => {
        setPlaceholder(currentFullText.substring(0, placeholder.length - 1));
      }, 50);
    } else {
      timer = setTimeout(() => {
        setPlaceholder(currentFullText.substring(0, placeholder.length + 1));
      }, 100);
    }

    if (!isDeleting && placeholder === currentFullText) {
      timer = setTimeout(() => setIsDeleting(true), 2000);
    } else if (isDeleting && placeholder === '') {
      setIsDeleting(false);
      setSuggestionIndex((prev) => (prev + 1) % currentList.length);
    }

    return () => clearTimeout(timer);
  }, [placeholder, isDeleting, suggestionIndex, hasInteracted, activeMode]);

  // close dropdown on outside click
  useEffect(() => {
    if (!dropdownOpen && !featureDropdownOpen) return;
    const handler = (e) => {
      if (!e.target.closest('.cw-dropdown-wrap')) {
        setDropdownOpen(false);
        setFeatureDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [dropdownOpen, featureDropdownOpen]);

  const isStatic = placeholder === PLACEHOLDERS[suggestionIndex] || placeholder === '';
  const displayedPlaceholder = hasInteracted ? "Start Building" : `${placeholder}${(!isStatic || showCursor) ? '|' : ''}`;

  return (
    <div className="cw-input-container-new">
      {messages.length >= MESSAGE_LIMIT * 0.9 && (
        <div className={`cw-limit-warning ${messages.length >= MESSAGE_LIMIT ? 'critical' : ''}`}>
          <AlertCircle size={16} />
          <span>
            {messages.length >= MESSAGE_LIMIT
              ? `Limit reached: ${messages.length}/${MESSAGE_LIMIT} messages used.`
              : `Warning: ${Math.round((messages.length / MESSAGE_LIMIT) * 100)}% of message limit exhausted (${messages.length}/${MESSAGE_LIMIT}).`}
          </span>
        </div>
      )}
      <div className="cw-input-box-new">
        {attachments.length > 0 && (
          <div className="cw-attachments-preview">
            {attachments.map(a => (
              <div key={a.id} className="cw-attachment-chip">
                {a.isImage ? (
                  <img src={a.data} alt={a.name} className="cw-attachment-thumb" />
                ) : (
                  <Paperclip size={14} />
                )}
                <span className="cw-attachment-name">{a.name}</span>
                <button className="cw-attachment-remove" onClick={() => removeAttachment(a.id)}>
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="cw-input-top-row" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="cw-input-sparkle-container">
            <svg width="0" height="0" style={{ position: 'absolute' }}>
              <linearGradient id="sparkle-builder" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#c026d3" />
                <stop offset="100%" stopColor="#8b5cf6" />
              </linearGradient>
              <linearGradient id="sparkle-corex" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#ef4444" />
              </linearGradient>
            </svg>
            <Sparkle
              size={22}
              strokeWidth={2.5}
              style={{ stroke: activeMode === 'builder' ? 'url(#sparkle-builder)' : 'url(#sparkle-corex)' }}
              className="cw-sparkle-icon"
            />
          </div>
          <textarea
            ref={textareaRef}
            className="cw-textarea-new"
            placeholder={displayedPlaceholder}
            value={input}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            onFocus={() => setHasInteracted(true)}
            rows={1}
          />
          {isMobile && (
            <button
              className={`cw-send-btn-new ${loading ? 'loading' : ''}`}
              onClick={loading ? stopResponse : onSend}
              disabled={!loading && !input.trim()}
              title={loading ? "Stop generation" : "Send message"}

            >
              {loading ? <Square size={16} fill="currentColor" /> : <ArrowUp size={18} />}
            </button>
          )}
        </div>

        {recommendation && recommendation.id !== model.id && (
          <div className="cw-recommendation-badge">
            <div className="cw-rec-content">
              <Sparkles size={12} />
              <span style={{ fontFamily: 'inter' }}>Highly recommended for this task: <strong>{recommendation.name}</strong></span>
            </div>
            <button className="cw-rec-switch" onClick={() => { setModel(recommendation); setRecommendation(null); }}>
              Switch
            </button>
          </div>
        )}

        <div className="cw-input-bottom-row">
          {!isMobile && (
            <div className="cw-input-actions-left">
            <button className="cw-action-chip" title="Attach" onClick={() => fileInputRef.current?.click()}>
              <Paperclip size={16} />
            </button>
            <input
              type="file"
              multiple
              ref={fileInputRef}
              style={{ display: 'none' }}
              onChange={handleFileSelect}
            />

            <div className="cw-dropdown-wrap">
              <button className="cw-action-chip cw-model-select" onClick={() => setDropdownOpen(!dropdownOpen)}>
                <span className="cw-dot" style={{ background: model.dot }} />
                {!isMobile && <span className="cw-model-name-text">{model.name}</span>}
                {isMobile && <span className="cw-model-name-text" style={{ maxWidth: '60px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{model.name.split(' ')[0]}</span>}
                <div className="cw-model-caps">
                  {model.caps.includes('code') && <Code size={16} />}
                  {model.caps.includes('conversational') && <MessageSquare size={16} />}
                  {model.caps.includes('image') && <ImageIcon size={16} />}
                  {model.caps.includes('video') && <Video size={16} />}
                  {model.caps.includes('extra') && <Layers size={16} />}
                </div>
                <ChevronDown size={16} />
              </button>
              {dropdownOpen && (
                <div className="cw-dropdown" style={{ bottom: 'calc(100% + 8px)', top: 'auto', maxHeight: '440px' }}>
                  <div className="cw-dropdown-search-wrap">
                    <Search size={14} />
                    <input
                      type="text"
                      placeholder="Search models..."
                      className="cw-dropdown-search"
                      value={modelSearch}
                      onChange={(e) => setModelSearch(e.target.value)}
                      autoFocus
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                  <div className="cw-dropdown-filters">
                    <button className={`cw-filter-tab ${modelFilter === 'all' ? 'active' : ''}`} onClick={(e) => { e.stopPropagation(); setModelFilter('all'); }}>All</button>
                    <button className={`cw-filter-tab ${modelFilter === 'free' ? 'active' : ''}`} onClick={(e) => { e.stopPropagation(); setModelFilter('free'); }}>Free</button>
                    <button className={`cw-filter-tab ${modelFilter === 'pro' ? 'active' : ''}`} onClick={(e) => { e.stopPropagation(); setModelFilter('pro'); }}>Pro</button>
                  </div>
                  <div className="cw-dropdown-scroll">
                    {allModels
                      .filter(m => {
                        const matchesSearch = m.name.toLowerCase().includes(modelSearch.toLowerCase()) ||
                          m.id.toLowerCase().includes(modelSearch.toLowerCase()) ||
                          m.provider.toLowerCase().includes(modelSearch.toLowerCase());
                        const matchesFilter = modelFilter === 'all' || (modelFilter === 'free' && m.isFree) || (modelFilter === 'pro' && !m.isFree);
                        return matchesSearch && matchesFilter;
                      })
                      .map((m) => (
                        <button 
                          key={m.id} 
                          className={`cw-dropdown-item ${m.isPro && !user?.isPro ? 'locked' : ''}`} 
                          onClick={() => { 
                            if (m.isPro && !user?.isPro) {
                              onShowUpgrade();
                            } else {
                              setModel(m); 
                              setDropdownOpen(false); 
                              setModelSearch(''); 
                            }
                          }}
                        >
                          <span className="cw-dot" style={{ background: m.dot }} />
                          <div className="cw-dropdown-item-info">
                            <div className="cw-dropdown-item-row">
                              <span className="cw-dropdown-item-name">
                                {m.name}
                                {m.isPro && <Lock size={12} style={{ marginLeft: '6px', color: '#f59e0b' }} />}
                              </span>
                              <div className="cw-dropdown-item-tags">
                                {m.isPro ? (
                                  <span className="cw-tag cw-tag-pro">Pro</span>
                                ) : (
                                  <span className="cw-tag cw-tag-free">Free</span>
                                )}
                              </div>
                            </div>
                            <span className="cw-dropdown-item-provider">{m.provider}</span>
                          </div>
                          {m.id === model.id && <Check size={14} style={{ color: '#22c55e' }} />}
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>

            <div className="cw-dropdown-wrap">
              <button className="cw-action-chip" onClick={() => setFeatureDropdownOpen(!featureDropdownOpen)}>
                {React.createElement(activeFeature.icon, { size: 16 })} {!isMobile && ` ${activeFeature.name}`} <ChevronDown size={14} />
              </button>
              {featureDropdownOpen && (
                <div className="cw-dropdown" style={{ bottom: 'calc(100% + 8px)', top: 'auto', minWidth: '180px' }}>
                  {FEATURES
                    .filter(f => activeMode !== 'builder' || (f.id === 'code' || f.id === 'conversational'))
                    .map((f) => {
                      const Icon = f.icon;
                      return (
                        <button
                          key={f.id}
                          className="cw-dropdown-item feature-item"
                          onClick={() => { setActiveFeature(f); setFeatureDropdownOpen(false); }}
                          title={f.desc}
                        >
                          <Icon size={14} />
                          <div className="cw-dropdown-item-info">
                            <span className="cw-dropdown-item-name">{f.name}</span>
                            <span className="cw-dropdown-item-desc">{f.desc}</span>
                          </div>
                          {f.id === activeFeature.id && <Check size={14} style={{ color: '#22c55e' }} />}
                        </button>
                      );
                    })}
                </div>
              )}
            </div>
          </div>
          )}

          {!isMobile && (
            <button
              className={`cw-send-btn-new ${loading ? 'loading' : ''}`}
              onClick={loading ? stopResponse : onSend}
              disabled={!loading && !input.trim()}
              title={loading ? "Stop generation" : "Send message"}
            >
              {loading ? <Square size={16} fill="currentColor" /> : <ArrowUp size={18} />}
            </button>
          )}
        </div>
      </div>

      {isMobile && (
        <div className="cw-mobile-selector-row" style={{ display: 'flex', gap: '8px', padding: '10px 14px', justifyContent: 'center', background: 'var(--cw-surface)', border: '1px solid var(--cw-border)', borderRadius: '12px', flexWrap: 'wrap', marginTop: '10px' }}>
            <button className="cw-action-chip" title="Attach" onClick={() => fileInputRef.current?.click()}>
              <Paperclip size={16} />
            </button>
            <input
              type="file"
              multiple
              ref={fileInputRef}
              style={{ display: 'none' }}
              onChange={handleFileSelect}
            />

            <div className="cw-dropdown-wrap">
              <button className="cw-action-chip cw-model-select" onClick={() => setDropdownOpen(!dropdownOpen)}>
                <span className="cw-dot" style={{ background: model.dot }} />
                {!isMobile && <span className="cw-model-name-text">{model.name}</span>}
                {isMobile && <span className="cw-model-name-text" style={{ maxWidth: '60px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{model.name.split(' ')[0]}</span>}
                <div className="cw-model-caps">
                  {model.caps.includes('code') && <Code size={16} />}
                  {model.caps.includes('conversational') && <MessageSquare size={16} />}
                  {model.caps.includes('image') && <ImageIcon size={16} />}
                  {model.caps.includes('video') && <Video size={16} />}
                  {model.caps.includes('extra') && <Layers size={16} />}
                </div>
                <ChevronDown size={16} />
              </button>
              {dropdownOpen && (
                <div className="cw-dropdown" style={{ bottom: 'calc(100% + 8px)', top: 'auto', maxHeight: '300px' }}>
                  <div className="cw-dropdown-search-wrap">
                    <Search size={14} />
                    <input
                      type="text"
                      placeholder="Search models..."
                      className="cw-dropdown-search"
                      value={modelSearch}
                      onChange={(e) => setModelSearch(e.target.value)}
                      autoFocus
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                  <div className="cw-dropdown-filters">
                    <button className={`cw-filter-tab ${modelFilter === 'all' ? 'active' : ''}`} onClick={(e) => { e.stopPropagation(); setModelFilter('all'); }}>All</button>
                    <button className={`cw-filter-tab ${modelFilter === 'free' ? 'active' : ''}`} onClick={(e) => { e.stopPropagation(); setModelFilter('free'); }}>Free</button>
                    <button className={`cw-filter-tab ${modelFilter === 'pro' ? 'active' : ''}`} onClick={(e) => { e.stopPropagation(); setModelFilter('pro'); }}>Pro</button>
                  </div>
                  <div className="cw-dropdown-scroll">
                    {allModels
                      .filter(m => {
                        const matchesSearch = m.name.toLowerCase().includes(modelSearch.toLowerCase()) ||
                          m.id.toLowerCase().includes(modelSearch.toLowerCase()) ||
                          m.provider.toLowerCase().includes(modelSearch.toLowerCase());
                        const matchesFilter = modelFilter === 'all' || (modelFilter === 'free' && m.isFree) || (modelFilter === 'pro' && !m.isFree);
                        return matchesSearch && matchesFilter;
                      })
                      .map((m) => (
                        <button 
                          key={m.id} 
                          className={`cw-dropdown-item ${m.isPro && !user?.isPro ? 'locked' : ''}`} 
                          onClick={() => { 
                            if (m.isPro && !user?.isPro) {
                              onShowUpgrade();
                            } else {
                              setModel(m); 
                              setDropdownOpen(false); 
                              setModelSearch(''); 
                            }
                          }}
                        >
                          <span className="cw-dot" style={{ background: m.dot }} />
                          <div className="cw-dropdown-item-info">
                            <div className="cw-dropdown-item-row">
                              <span className="cw-dropdown-item-name">
                                {m.name}
                                {m.isPro && <Lock size={12} style={{ marginLeft: '6px', color: '#f59e0b' }} />}
                              </span>
                              <div className="cw-dropdown-item-tags">
                                {m.isPro ? (
                                  <span className="cw-tag cw-tag-pro">Pro</span>
                                ) : (
                                  <span className="cw-tag cw-tag-free">Free</span>
                                )}
                              </div>
                            </div>
                            <span className="cw-dropdown-item-provider">{m.provider}</span>
                          </div>
                          {m.id === model.id && <Check size={14} style={{ color: '#22c55e' }} />}
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>

            <div className="cw-dropdown-wrap">
              <button className="cw-action-chip" onClick={() => setFeatureDropdownOpen(!featureDropdownOpen)}>
                {React.createElement(activeFeature.icon, { size: 16 })} {!isMobile && ` ${activeFeature.name}`} <ChevronDown size={14} />
              </button>
              {featureDropdownOpen && (
                <div className="cw-dropdown" style={{ bottom: 'calc(100% + 8px)', top: 'auto', minWidth: '180px' }}>
                  {FEATURES
                    .filter(f => activeMode !== 'builder' || (f.id === 'code' || f.id === 'conversational'))
                    .map((f) => {
                      const Icon = f.icon;
                      return (
                        <button
                          key={f.id}
                          className="cw-dropdown-item feature-item"
                          onClick={() => { setActiveFeature(f); setFeatureDropdownOpen(false); }}
                        >
                          <Icon size={14} />
                          <div className="cw-dropdown-item-info">
                            <span className="cw-dropdown-item-name">{f.name}</span>
                            <span className="cw-dropdown-item-desc">{f.desc}</span>
                          </div>
                          {f.id === activeFeature.id && <Check size={14} style={{ color: '#22c55e' }} />}
                        </button>
                      );
                    })}
                </div>
              )}
            </div>
        </div>
      )}

      {activeFeature.id !== 'code' && !model.caps.includes(activeFeature.id) && (
        <div className="cw-capability-warning">
          <AlertCircle size={16} />
          <span>{model.name} does not support {activeFeature.name}. Switch to a compatible model.</span>
        </div>
      )}

      {!isMobile && (
        <div className="cw-bottom-suggestions">
          {randomSuggestions.map((suggestion, idx) => (
            <button
              key={idx}
              className="cw-suggest-chip-new"
              onClick={() => useSuggestion(suggestion)}
            >
              {suggestion.length > 25 ? suggestion.substring(0, 22) + '...' : suggestion}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
