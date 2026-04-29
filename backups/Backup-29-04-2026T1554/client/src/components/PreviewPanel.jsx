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
  const [collapsedFolders, setCollapsedFolders] = useState({});

  // 1. Build directory tree structure
  const root = { files: [], dirs: {} };

  filePaths.forEach(path => {
    const parts = path.replace(/^\//, '').split('/');
    let current = root;

    for (let i = 0; i < parts.length - 1; i++) {
      const dir = parts[i];
      if (!current.dirs[dir]) {
        current.dirs[dir] = { name: dir, files: [], dirs: {} };
      }
      current = current.dirs[dir];
    }

    const filename = parts[parts.length - 1];
    current.files.push({ name: filename, fullPath: path });
  });

  const toggleFolder = (dirPath) => {
    setCollapsedFolders(prev => ({ ...prev, [dirPath]: !prev[dirPath] }));
  };

  // 2. Recursive tree rendering
  const renderTree = (node, pathSoFar = '') => {
    return (
      <div style={{ paddingLeft: pathSoFar ? '8px' : '0px' }}>
        {/* Directories */}
        {Object.values(node.dirs).map(dir => {
          const dirPath = `${pathSoFar}/${dir.name}`;
          const isCollapsed = collapsedFolders[dirPath];
          return (
            <div key={dir.name}>
              <button 
                className="cw-explorer-dir"
                onClick={() => toggleFolder(dirPath)}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  background: 'transparent', 
                  border: 'none', 
                  color: '#a1a1aa', 
                  cursor: 'pointer', 
                  padding: '6px 10px', 
                  width: '100%', 
                  textAlign: 'left', 
                  fontSize: '13px',
                  fontWeight: '500',
                  borderRadius: '4px'
                }}
              >
                <span style={{ fontSize: '10px', color: '#71717a' }}>
                  {isCollapsed ? '▶' : '▼'}
                </span>
                <span>📁 {dir.name}</span>
              </button>
              {!isCollapsed && renderTree(dir, dirPath)}
            </div>
          );
        })}

        {/* Files */}
        {node.files.map(file => {
          const { icon, color } = getFileIcon(file.name);
          const isActive = activeFile === file.fullPath;
          return (
            <button
              key={file.fullPath}
              className={`cw-explorer-item ${isActive ? 'active' : ''}`}
              onClick={() => setActiveFile(file.fullPath)}
              style={{
                marginLeft: pathSoFar ? '6px' : '0px',
                width: pathSoFar ? 'calc(100% - 10px)' : '100%'
              }}
            >
              <span className="cw-explorer-icon" style={{ color }}>{icon}</span>
              <span className="cw-explorer-name">{file.name}</span>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="cw-custom-explorer">
      {renderTree(root)}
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

  // Sync with incoming code from props with auto-corrections for common LLM bugs
  useEffect(() => {
    console.log('[PreviewPanel] Received files:', Object.keys(code));
    if (!code || typeof code !== 'object') {
      setLocalCode(code);
      return;
    }

    const processedCode = { ...code };

    Object.keys(processedCode).forEach(path => {
      if (path.endsWith('.jsx') || path.endsWith('.js')) {
        let content = processedCode[path];
        if (typeof content !== 'string') return;

        // 1. Check for missing default export
        const hasExportDefault = content.includes('export default') || content.match(/export\s+{[^}]*default[^}]*}/);

        if (!hasExportDefault) {
          console.warn(`[PreviewPanel] Auto-correcting missing export default in ${path}`);
          const componentNameMatch = content.match(/(?:const|function|class)\s+([A-Z][a-zA-Z0-9_]*)/);
          
          if (componentNameMatch) {
            const componentName = componentNameMatch[1];
            content += `\n\nexport default ${componentName};`;
            processedCode[path] = content;
          }
        }

        // 2. Check for missing CSS import if a CSS file exists
        const cssFiles = Object.keys(processedCode).filter(p => p.endsWith('.css'));
        if (cssFiles.length > 0) {
          cssFiles.forEach(cssPath => {
            const cssName = cssPath.split('/').pop();
            const hasCssImport = content.includes(cssName);
            if (!hasCssImport && (path.includes('App') || path.includes('index'))) {
              console.warn(`[PreviewPanel] Auto-correcting missing CSS import (${cssName}) in ${path}`);
              content = `import './${cssName}';\n` + content;
              processedCode[path] = content;
            }
          });
        }

        // 3. Auto-correct named imports pointing to default exports
        const namedImportRegex = /import\s+{\s*([a-zA-Z0-9_]+)\s*}\s+from\s+['"]([^'"]+)['"]/g;
        let match;
        let modified = false;

        while ((match = namedImportRegex.exec(content)) !== null) {
          const importedName = match[1];
          const importPath = match[2];

          let targetPath = null;
          const cleanPath = importPath.replace(/^(\.\/|\.\.\/)/, '');
          
          Object.keys(processedCode).forEach(p => {
            const pClean = p.replace(/^\//, '');
            if (pClean === cleanPath || pClean === `${cleanPath}.jsx` || pClean === `${cleanPath}.js`) {
              targetPath = p;
            }
          });

          if (targetPath) {
            const targetContent = processedCode[targetPath];
            if (typeof targetContent === 'string') {
              const hasNamedExport = targetContent.includes(`export const ${importedName}`) || 
                                     targetContent.includes(`export function ${importedName}`) || 
                                     targetContent.includes(`export class ${importedName}`) ||
                                     targetContent.match(new RegExp(`export\\s+{[^}]*\\b${importedName}\\b[^}]*}`));

              const hasDefaultExport = targetContent.includes('export default');

              if (!hasNamedExport && hasDefaultExport) {
                console.warn(`[PreviewPanel] Auto-correcting named import { ${importedName} } to default import in ${path}`);
                const oldImport = match[0];
                const newImport = `import ${importedName} from '${importPath}'`;
                content = content.replace(oldImport, newImport);
                modified = true;
              }
            }
          }
        }
        
        // 4. Auto-correct styled-jsx non-boolean attribute warnings
        const styleJsxRegex = /<style\s+([^>]*\b(jsx|global)\b[^>]*)>/gi;
        if (styleJsxRegex.test(content)) {
          console.warn(`[PreviewPanel] Auto-correcting styled-jsx tags in ${path}`);
          content = content.replace(styleJsxRegex, (match, attributes) => {
            const cleanAttrs = attributes
              .replace(/\bjsx\b/gi, '')
              .replace(/\bglobal\b/gi, '')
              .replace(/\s+/g, ' ')
              .trim();
            return cleanAttrs ? `<style ${cleanAttrs}>` : `<style>`;
          });
          modified = true;
        }
        
        if (modified) {
          processedCode[path] = content;
        }
      }
    });

    setLocalCode(processedCode);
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
