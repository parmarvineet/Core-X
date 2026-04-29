import React, { useState, useEffect, memo, useMemo } from 'react';
import {
  Monitor,
  Smartphone,
  Download,
  X,
  FileCode,
  Layout,
  Eye,
  Code,
  Search,
  Plus,
  Atom,
  Hash,
  Globe,
  Settings
} from 'lucide-react';
import {
  SandpackProvider,
  SandpackLayout,
  SandpackCodeEditor,
  SandpackPreview,
  useSandpack
} from "@codesandbox/sandpack-react";


const getFileIcon = (filename) => {
  const ext = filename.split('.').pop().toLowerCase();
  if (filename.includes('App.js') || filename.includes('App.jsx') || ext === 'jsx' || ext === 'tsx') {
    return { icon: <Atom size={14} />, color: '#61DAFB' };
  }
  if (ext === 'js' || ext === 'mjs') return { icon: <FileCode size={14} />, color: '#F7DF1E' };
  if (ext === 'ts') return { icon: <FileCode size={14} />, color: '#3178C6' };
  if (ext === 'css') return { icon: <Hash size={14} />, color: '#3b82f6' };
  if (ext === 'html') return { icon: <Globe size={14} />, color: '#ff4d4d' };
  if (ext === 'json') return { icon: <Settings size={14} />, color: '#FBC02D' };
  return { icon: <FileCode size={14} />, color: '#71717a' };
};

const CustomFileExplorer = () => {
  const { sandpack } = useSandpack();
  const { files, activeFile, setActiveFile } = sandpack;
  const filePaths = Object.keys(files).filter(path => !path.startsWith('/node_modules'));

  return (
    <div className="cw-custom-explorer">
      {filePaths.map((path) => {
        const filename = path.split('/').pop();
        const { icon, color } = getFileIcon(filename);
        const isActive = activeFile === path;
        return (
          <button
            key={path}
            className={`cw-explorer-item ${isActive ? 'active' : ''}`}
            onClick={() => setActiveFile(path)}
          >
            <span className="cw-explorer-icon" style={{ color }}>{icon}</span>
            <span className="cw-explorer-name">{filename}</span>
          </button>
        );
      })}
    </div>
  );
};

const ErrorWatcher = ({ onErrors }) => {
  const { sandpack } = useSandpack();
  const { status, error } = sandpack;

  useEffect(() => {
    if (error) {
      onErrors(error.message || "Unknown rendering error");
    } else if (status === 'idle') {
      onErrors(null);
    }
  }, [error, status, onErrors]);

  return null;
};

const PreviewPanel = memo(function PreviewPanel({ code, onClose, onErrors }) {
  const [panelMode, setPanelMode] = useState('preview'); // preview or code
  const [viewMode, setViewMode] = useState('desktop'); // desktop or mobile
  const [localCode, setLocalCode] = useState(code);

  // Sync with incoming code from props
  useEffect(() => {
    console.log('[PreviewPanel] Received files:', Object.keys(code));
    setLocalCode(code);
  }, [code]);

  const isReact = useMemo(() => {
    if (!localCode || typeof localCode !== 'object') return false;
    return Object.keys(localCode).some(path => path.endsWith('.js') || path.endsWith('.jsx'));
  }, [localCode]);

  const dependencies = useMemo(() => {
    const deps = {
      "lucide-react": "latest",
      "framer-motion": "latest",
      "recharts": "latest",
      "canvas-confetti": "latest",
      "clsx": "latest",
      "tailwind-merge": "latest"
    };

    if (!localCode || typeof localCode !== 'object') return deps;

    const importRegex = /import\s+.*\s+from\s+['"]([^'.\/][^'"]*)['"]/g;

    Object.values(localCode).forEach(content => {
      if (typeof content !== 'string') return;
      let match;
      while ((match = importRegex.exec(content)) !== null) {
        const pkgName = match[1];
        if (!pkgName.startsWith('.') && pkgName !== 'react' && pkgName !== 'react-dom') {
          const parts = pkgName.split('/');
          const cleanPkg = pkgName.startsWith('@') ? `${parts[0]}/${parts[1]}` : parts[0];
          deps[cleanPkg] = "latest";
        }
      }
    });

    return deps;
  }, [localCode]);


  const handleDownload = () => {
    const htmlContent = localCode['/index.html'] || Object.values(localCode)[0] || '';
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'index.html';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="cw-preview-panel">
      <div className="cw-preview-header">
        <div className="cw-preview-left">
          <div className="cw-mode-toggle">
            <button
              className={`cw-mode-btn-pnl ${panelMode === 'preview' ? 'active' : ''}`}
              onClick={() => setPanelMode('preview')}
            >
              <Eye size={14} /> <span>Preview</span>
            </button>
            <button
              className={`cw-mode-btn-pnl ${panelMode === 'code' ? 'active' : ''}`}
              onClick={() => setPanelMode('code')}
            >
              <Code size={14} /> <span>Code</span>
            </button>
          </div>
        </div>

        <div className="cw-preview-center">
          <div className="cw-view-toggle">
            <button
              className={`cw-view-btn ${viewMode === 'desktop' ? 'active' : ''}`}
              onClick={() => setViewMode('desktop')}
              title="Desktop View"
            >
              <Monitor size={14} />
            </button>
            <button
              className={`cw-view-btn ${viewMode === 'mobile' ? 'active' : ''}`}
              onClick={() => setViewMode('mobile')}
              title="Mobile View"
            >
              <Smartphone size={14} />
            </button>
          </div>
        </div>

        <div className="cw-preview-right">
          <button className="cw-preview-action-btn" title="Export HTML" onClick={handleDownload}>
            <Download size={14} />
          </button>
          <div className="cw-preview-divider" />
          <button className="cw-preview-close-btn" title="Close" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="cw-preview-body">
        {Object.keys(localCode).length > 0 ? (
          <SandpackProvider
            key={isReact ? `react-${Object.keys(dependencies).join('-')}` : "static-key"}
            template={isReact ? "react" : "static"}
            theme="dark"
            customSetup={{
              dependencies: dependencies
            }}
            files={localCode}
            options={{
              classes: {
                "sp-layout": "cw-sp-layout",
                "sp-editor": "cw-sp-editor",
                "sp-preview": "cw-sp-preview",
              },
            }}
            style={{ height: '100%' }}
          >

            <SandpackLayout style={{ height: '100%', border: 'none' }}>
              <ErrorWatcher onErrors={onErrors} />
              {panelMode === 'code' && (
                <>
                  <div className="cw-sp-explorer-container">
                    <div className="cw-sp-explorer-header">
                      <span>File explorer...</span>
                      <div className="cw-sp-explorer-actions">
                        <button className="cw-sp-explorer-btn"><Search size={14} /></button>
                        <button className="cw-sp-explorer-btn"><Plus size={14} /></button>
                      </div>
                    </div>
                    <CustomFileExplorer />
                  </div>
                  <SandpackCodeEditor
                    showTabs={true}
                    showLineNumbers={true}
                    showInlineErrors={true}
                    wrapContent={true}
                    style={{ height: '100%' }}
                  />
                </>
              )}

              {panelMode === 'preview' && (
                <div className={`cw-preview-frame-wrap ${viewMode}`}>
                  <SandpackPreview
                    showOpenInCodeSandbox={false}
                    showRefreshButton={true}
                    style={{ height: '100%' }}
                  />
                </div>
              )}
            </SandpackLayout>
          </SandpackProvider>
        ) : (
          <div className="cw-preview-empty">
            <Layout size={40} />
            <h3>No code to preview</h3>
            <p>Generate some code in Builder Mode to see it in action.</p>
          </div>
        )}
      </div>
    </div>
  );
});

export default PreviewPanel;
