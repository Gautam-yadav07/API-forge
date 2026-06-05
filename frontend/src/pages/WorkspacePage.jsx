import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Settings, X, Database, Play, Plus, Activity, Folder } from 'lucide-react';
import api from '../services/api';
import Sidebar from '../components/Sidebar';
import RequestBuilder from '../components/RequestBuilder';
import ResponseViewer from '../components/ResponseViewer';
import EnvironmentsModal from '../components/EnvironmentsModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const DatabasePanel = ({ onClose }) => {
  const { showToast } = useToast();
  const [dbType, setDbType] = useState('postgres');
  const [uri, setUri] = useState('');
  const [query, setQuery] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (dbType === 'postgres' && !query) {
      setQuery('SELECT * FROM users LIMIT 10;');
    } else if (dbType === 'mongodb' && (!query || query.includes('SELECT'))) {
      setQuery('{\n  "collection": "users",\n  "operation": "find",\n  "filter": {}\n}');
    }
  }, [dbType]);

  const handleRunQuery = async () => {
    if (!uri) return showToast('URI is required', 'error');
    setLoading(true);
    setResult(null);
    try {
      const { data } = await api.post('/database/query', { dbType, uri, query });
      setResult(data);
    } catch (err) {
      setResult({ error: true, message: err.response?.data?.error || err.message });
    }
    setLoading(false);
  };

  return (
    <div className="h-full flex flex-col bg-[#0a0c10]">
      <div className="px-4 py-2 border-b border-gray-800 bg-[#161b22] flex justify-between items-center shrink-0">
        <h3 className="text-sm font-semibold text-gray-300 flex items-center">
          <Database className="w-4 h-4 mr-2 text-primary-400" />
          Database Query
        </h3>
        <button onClick={onClose} className="text-gray-500 hover:text-gray-300">
          <X className="w-4 h-4" />
        </button>
      </div>
      
      <div className="flex-1 flex flex-col p-4 overflow-hidden gap-4">
        <div className="flex gap-2 shrink-0">
          <select 
            value={dbType} 
            onChange={e => setDbType(e.target.value)}
            className="bg-gray-900 border border-gray-800 text-sm text-gray-300 rounded px-3 py-1.5 focus:outline-none focus:border-primary-500"
          >
            <option value="postgres">PostgreSQL</option>
            <option value="mongodb">MongoDB</option>
          </select>
          <input 
            type="text" 
            placeholder="Connection URI (e.g. postgresql://user:pass@localhost:5432/db)" 
            value={uri}
            onChange={e => setUri(e.target.value)}
            className="flex-1 bg-gray-900 border border-gray-800 rounded px-3 py-1.5 text-sm text-white focus:outline-none focus:border-primary-500 font-mono"
          />
        </div>

        <div className="flex-1 flex gap-4 min-h-0">
          <div className="flex-[2] flex flex-col">
            <div className="text-xs text-gray-500 font-medium mb-1 shrink-0">Query ({dbType === 'mongodb' ? 'JSON object' : 'SQL'})</div>
            <textarea 
              value={query}
              onChange={e => setQuery(e.target.value)}
              className="flex-1 bg-[#0d1117] border border-gray-800 rounded p-3 text-sm font-mono text-gray-300 focus:outline-none focus:border-primary-500 resize-none"
              spellCheck="false"
            />
            <button 
              onClick={handleRunQuery}
              disabled={loading}
              className="mt-2 bg-primary-600 hover:bg-primary-500 disabled:opacity-50 text-white px-4 py-2 rounded text-sm font-medium flex items-center justify-center transition-colors shrink-0"
            >
              {loading ? <span className="animate-spin w-4 h-4 border-2 border-white rounded-full border-t-transparent mr-2"></span> : <Play className="w-4 h-4 mr-2" />}
              Run Query
            </button>
          </div>

          <div className="flex-[3] flex flex-col border border-gray-800 rounded bg-[#0d1117] overflow-hidden">
             <div className="bg-gray-900 px-3 py-1.5 border-b border-gray-800 text-xs text-gray-400 font-medium shrink-0 flex justify-between">
               <span>Result</span>
               {result?.time !== undefined && <span className="text-green-400 font-mono">{result.time} ms</span>}
             </div>
             <div className="flex-1 overflow-auto p-3 text-xs font-mono">
               {loading && <div className="text-gray-500 text-center mt-10">Running query...</div>}
               {result && result.error && <div className="text-red-400">{result.message}</div>}
               {result && !result.error && (
                 <pre className="text-green-400/90 whitespace-pre-wrap">{JSON.stringify(result.data, null, 2)}</pre>
               )}
               {!result && !loading && <div className="text-gray-600 italic">Execute a query to see results here and verify your API changes side-by-side.</div>}
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const WorkspacePage = () => {
  const { showToast } = useToast();
  const { workspaceId } = useParams();
  const navigate = useNavigate();
  const { logout } = useAuth();
  
  const [workspace, setWorkspace] = useState(null);
  const [collections, setCollections] = useState([]);
  const [folders, setFolders] = useState([]);
  const [environments, setEnvironments] = useState([]);
  const [activeEnvironment, setActiveEnvironment] = useState(null);
  const [history, setHistory] = useState([]);
  const [tabs, setTabs] = useState([]);
  const [activeTabId, setActiveTabId] = useState(null);
  const [activeRequest, setActiveRequest] = useState(null);
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [showEnvironmentsModal, setShowEnvironmentsModal] = useState(false);
  
  const [showDbPanel, setShowDbPanel] = useState(false);
  const [isResponseOpen, setIsResponseOpen] = useState(false);
  const [bottomPanelHeight, setBottomPanelHeight] = useState(400); // Default 400px
  const isResizingBottom = useRef(false);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('viewer');

  useEffect(() => {
    fetchWorkspaceData();
  }, [workspaceId]);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isResizingBottom.current) return;
      // Calculate new height: window height minus mouse Y
      const newHeight = window.innerHeight - e.clientY;
      if (newHeight > 100 && newHeight < window.innerHeight - 150) {
        setBottomPanelHeight(newHeight);
      }
    };

    const handleMouseUp = () => {
      isResizingBottom.current = false;
      document.body.style.cursor = 'default';
      document.body.style.userSelect = 'auto';
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  const handleMouseDownBottom = (e) => {
    e.preventDefault();
    isResizingBottom.current = true;
    document.body.style.cursor = 'row-resize';
    document.body.style.userSelect = 'none';
  };

  const fetchWorkspaceData = async () => {
    try {
      const { data: workspacesData } = await api.get('/workspaces');
      const currentWorkspace = workspacesData.find(w => w._id === workspaceId);
      if (currentWorkspace) setWorkspace(currentWorkspace);
      
      await Promise.all([
        fetchCollections(),
        fetchEnvironments(),
        fetchHistory()
      ]);
    } catch (error) {
      console.error('Error fetching workspace data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchEnvironments = async () => {
    try {
      const { data } = await api.get(`/environments/workspace/${workspaceId}`);
      setEnvironments(data);
      if (data.length > 0 && !activeEnvironment) setActiveEnvironment(data[0]);
    } catch (error) {}
  };

  const fetchHistory = async () => {
    try {
      const { data } = await api.get(`/history/workspace/${workspaceId}`);
      setHistory(data);
    } catch (error) {}
  };

  const fetchCollections = async () => {
    try {
      const { data: cols } = await api.get(`/collections/workspace/${workspaceId}`);
      const { data: foldersData } = await api.get(`/folders/workspace/${workspaceId}`);
      
      const collectionsWithRequests = await Promise.all(
        cols.map(async (collection) => {
          const { data: reqs } = await api.get(`/requests/collection/${collection._id}`);
          return { ...collection, requests: reqs };
        })
      );
      setCollections(collectionsWithRequests);
      setFolders(foldersData);

      // Clean up orphaned tabs
      const allRequestIds = new Set(
        collectionsWithRequests.flatMap(c => c.requests?.map(r => r._id) || [])
      );
      setTabs(prevTabs => {
        const validTabs = prevTabs.filter(t => allRequestIds.has(t._id));
        if (activeTabId && !allRequestIds.has(activeTabId)) {
          if (validTabs.length > 0) {
            setActiveTabId(validTabs[0]._id);
            setActiveRequest(validTabs[0]);
          } else {
            setActiveTabId(null);
            setActiveRequest(null);
          }
        }
        return validTabs;
      });
    } catch (error) {}
  };

  const interpolateConfig = (requestConfig) => {
    let configString = JSON.stringify(requestConfig);
    if (activeEnvironment && activeEnvironment.variables) {
      activeEnvironment.variables.forEach(v => {
        if (v.enabled !== false && v.key) {
          const regex = new RegExp(`{{${v.key}}}`, 'g');
          configString = configString.replace(regex, v.value);
        }
      });
    }
    return JSON.parse(configString);
  };

  const handleSendRequest = async (requestConfig) => {
    try {
      setResponse({ loading: true, type: 'standard' });
      setIsResponseOpen(true);
      const interpolatedConfig = interpolateConfig(requestConfig);
      
      let responseData;
      if (interpolatedConfig.bodyType === 'form-data') {
        const formDataObj = new FormData();
        const cleanedConfig = {
          ...interpolatedConfig,
          formData: interpolatedConfig.formData?.map(f => {
            if (f.type === 'file') {
              return { ...f, value: f.value instanceof File ? f.value.name : '' };
            }
            return f;
          })
        };
        formDataObj.append('config', JSON.stringify(cleanedConfig));
        formDataObj.append('workspaceId', workspaceId);
        if (interpolatedConfig.formData) {
          interpolatedConfig.formData.forEach(item => {
            if (item.enabled !== false && item.type === 'file' && item.value instanceof File) {
              formDataObj.append(item.key, item.value);
            }
          });
        }
        const { data } = await api.post('/proxy', formDataObj, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        responseData = data;
      } else {
        const payload = { config: JSON.stringify(interpolatedConfig), workspaceId };
        const { data } = await api.post('/proxy', payload);
        responseData = data;
      }
      
      setResponse({ ...responseData, type: 'standard' });
      
      const historyConfig = {
        ...interpolatedConfig,
        formData: interpolatedConfig.formData?.map(f => {
          if (f.type === 'file') {
            return { ...f, value: f.value instanceof File ? f.value.name : f.value };
          }
          return f;
        })
      };
      
      await api.post('/history', {
        ...historyConfig,
        requestName: historyConfig.name || 'History Request',
        workspaceId
      });
      fetchHistory();
    } catch (error) {
      setResponse({ error: true, data: error.message, status: 500, type: 'standard' });
      showToast(error.message, 'error');
    }
  };

  const handleLoadTestRequest = async (requestConfig, iterations, concurrency) => {
    try {
      setResponse({ loading: true, type: 'load-test', message: `Running ${iterations} concurrent requests...` });
      setIsResponseOpen(true);
      const interpolatedConfig = interpolateConfig(requestConfig);
      interpolatedConfig.iterations = iterations;
      interpolatedConfig.concurrency = concurrency;
      
      let responseData;
      if (interpolatedConfig.bodyType === 'form-data') {
        const formDataObj = new FormData();
        const cleanedConfig = {
          ...interpolatedConfig,
          formData: interpolatedConfig.formData?.map(f => {
            if (f.type === 'file') {
              return { ...f, value: f.value instanceof File ? f.value.name : '' };
            }
            return f;
          })
        };
        formDataObj.append('config', JSON.stringify(cleanedConfig));
        formDataObj.append('workspaceId', workspaceId);
        if (interpolatedConfig.formData) {
          interpolatedConfig.formData.forEach(item => {
            if (item.enabled !== false && item.type === 'file' && item.value instanceof File) {
              formDataObj.append(item.key, item.value);
            }
          });
        }
        const { data } = await api.post('/proxy/load-test', formDataObj, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        responseData = data;
      } else {
        const payload = { config: JSON.stringify(interpolatedConfig), workspaceId };
        const { data } = await api.post('/proxy/load-test', payload);
        responseData = data;
      }
      
      setResponse({ ...responseData, type: 'load-test' });
    } catch (error) {
      setResponse({ error: true, data: error.message, status: 500, type: 'load-test' });
      showToast(error.message, 'error');
    }
  };

  const handleInviteUser = async (e) => {
    e.preventDefault();
    try {
      if (!inviteEmail) return;
      await api.post(`/workspaces/${workspaceId}/members`, { email: inviteEmail, role: inviteRole });
      showToast('User invited successfully', 'success');
      setInviteEmail('');
      fetchWorkspaceData();
    } catch (error) {
      showToast(error.response?.data?.message || 'Error inviting user', 'error');
    }
  };

  const handleSaveRequest = async (requestConfig, collectionId) => {
    try {
      if (activeRequest?._id) {
        const { data } = await api.put(`/requests/${activeRequest._id}`, { 
          ...requestConfig, 
          collectionId: collectionId || activeRequest.collectionId,
          folderId: requestConfig.folderId !== undefined ? requestConfig.folderId : activeRequest.folderId
        });
        setActiveRequest(data);
        setTabs(prev => prev.map(t => t._id === data._id ? { ...t, ...data } : t));
      } else {
        const { data } = await api.post('/requests', { 
          ...requestConfig, 
          collectionId,
          folderId: requestConfig.folderId || null
        });
        setActiveRequest(data);
        handleSelectRequest(data);
      }
      showToast('Request saved successfully', 'success');
      fetchCollections();
    } catch (error) {
      showToast('Error saving request', 'error');
    }
  };

  const handleCreateFolder = async (name, collectionId, parentFolderId = null) => {
    try {
      const { data } = await api.post('/folders', { name, collectionId, workspaceId, parentFolderId });
      showToast('Folder created successfully', 'success');
      await fetchCollections();
      return data;
    } catch (error) {
      showToast('Error creating folder', 'error');
      return null;
    }
  };

  const handleCreateRequest = async (name, collectionId, folderId = null) => {
    try {
      const { data } = await api.post('/requests', {
        name,
        method: 'GET',
        url: '',
        collectionId,
        folderId,
      });
      showToast('Request created successfully', 'success');
      await fetchCollections();
      handleSelectRequest(data);
      return data;
    } catch (error) {
      showToast('Error creating request', 'error');
      return null;
    }
  };

  const handleRenameFolder = async (folderId, name) => {
    try {
      await api.put(`/folders/${folderId}`, { name });
      fetchCollections();
    } catch (error) {
      showToast('Error renaming folder', 'error');
    }
  };

  const handleDeleteFolder = async (folderId) => {
    try {
      await api.delete(`/folders/${folderId}`);
      showToast('Folder deleted successfully', 'success');
      fetchCollections();
    } catch (error) {
      showToast('Error deleting folder', 'error');
    }
  };

  const handleRenameRequest = async (requestId, name) => {
    try {
      const { data } = await api.put(`/requests/${requestId}`, { name });
      if (activeRequest && activeRequest._id === requestId) {
        setActiveRequest(data);
      }
      setTabs(prev => prev.map(t => t._id === requestId ? { ...t, name } : t));
      fetchCollections();
    } catch (error) {
      showToast('Error renaming request', 'error');
    }
  };

  const handleDeleteRequest = async (requestId) => {
    try {
      await api.delete(`/requests/${requestId}`);
      showToast('Request deleted successfully', 'success');
      
      setTabs(prev => {
        const newTabs = prev.filter(t => t._id !== requestId);
        if (activeTabId === requestId) {
          if (newTabs.length > 0) {
            setActiveTabId(newTabs[0]._id);
            setActiveRequest(newTabs[0]);
          } else {
            setActiveTabId(null);
            setActiveRequest(null);
          }
        }
        return newTabs;
      });
      
      fetchCollections();
    } catch (error) {
      showToast('Error deleting request', 'error');
    }
  };

  const handleDuplicateRequest = async (requestId) => {
    try {
      const { data } = await api.post(`/requests/${requestId}/duplicate`);
      showToast('Request duplicated successfully', 'success');
      await fetchCollections();
      handleSelectRequest(data);
    } catch (error) {
      showToast('Error duplicating request', 'error');
    }
  };

  const handleSelectRequest = (req) => {
    if (!req) {
      setActiveRequest(null);
      setActiveTabId(null);
      return;
    }
    setTabs(prev => {
      const exists = prev.some(t => t._id === req._id);
      if (exists) return prev;
      return [...prev, req];
    });
    setActiveTabId(req._id);
    setActiveRequest(req);
  };

  const handleCloseTab = (id, e) => {
    if (e) e.stopPropagation();
    setTabs(prev => {
      const newTabs = prev.filter(t => t._id !== id);
      if (activeTabId === id) {
        if (newTabs.length > 0) {
          const closedIndex = prev.findIndex(t => t._id === id);
          const nextActiveIndex = Math.min(closedIndex, newTabs.length - 1);
          const nextTab = newTabs[nextActiveIndex];
          setActiveTabId(nextTab._id);
          setActiveRequest(nextTab);
        } else {
          setActiveTabId(null);
          setActiveRequest(null);
        }
      }
      return newTabs;
    });
  };

  const handleLocalChange = (updatedFields) => {
    if (!activeTabId) return;
    setActiveRequest(prev => prev ? { ...prev, ...updatedFields } : null);
    setTabs(prevTabs => prevTabs.map(t => t._id === activeTabId ? { ...t, ...updatedFields } : t));
  };

  if (loading) return <div className="min-h-screen bg-gray-900 flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-primary-500"></div></div>;

  const methodColors = {
    GET: 'text-emerald-500',
    POST: 'text-amber-500',
    PUT: 'text-blue-500',
    PATCH: 'text-purple-500',
    DELETE: 'text-rose-500',
    OPTIONS: 'text-gray-400',
    HEAD: 'text-gray-400'
  };

  const isBottomPanelOpen = isResponseOpen || showDbPanel;

  return (
    <div className="flex h-screen bg-gray-900 text-gray-100 overflow-hidden font-sans">
      <Sidebar 
        workspace={workspace} 
        collections={collections}
        folders={folders}
        environments={environments}
        history={history}
        onSelectRequest={handleSelectRequest}
        activeRequest={activeRequest}
        onCreateCollection={fetchCollections}
        onRefreshEnvironments={fetchEnvironments}
        onRefreshHistory={fetchHistory}
        workspaceId={workspaceId}
        onOpenEnvironments={() => setShowEnvironmentsModal(true)}
        onCreateFolder={handleCreateFolder}
        onCreateRequest={handleCreateRequest}
        onRenameFolder={handleRenameFolder}
        onDeleteFolder={handleDeleteFolder}
        onRenameRequest={handleRenameRequest}
        onDeleteRequest={handleDeleteRequest}
        onDuplicateRequest={handleDuplicateRequest}
      />
      
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 border-b border-gray-800 bg-gray-900/80 backdrop-blur-md flex items-center justify-between px-6 shrink-0 z-10">
          <div className="flex items-center space-x-4">
            <span className="text-gray-400 text-sm flex items-center">
              Workspace <span className="mx-2">/</span>
              <span className="text-white font-medium mr-2">{workspace?.name || 'Loading...'}</span>
              <button title="Settings" onClick={() => setIsSettingsOpen(true)} className="p-1 hover:bg-gray-800 rounded text-gray-400 hover:text-white transition-colors">
                <Settings className="w-4 h-4" />
              </button>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowDbPanel(!showDbPanel)}
              className={`text-sm px-4 py-2 flex items-center gap-2 rounded-lg transition-colors border ${showDbPanel ? 'bg-primary-900/30 border-primary-500/50 text-primary-400' : 'bg-gray-800 hover:bg-gray-700 text-gray-300 border-gray-700'}`}
            >
              <Database className="w-4 h-4" />
              {showDbPanel ? 'Close DB' : 'Open DB'}
            </button>
            <button
              onClick={() => navigate('/dashboard')}
              className="text-sm px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors border border-gray-700"
            >
              Dashboard
            </button>
          </div>
        </header>

        {isSettingsOpen && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-gray-900 border border-gray-800 rounded-lg shadow-xl w-full max-w-md overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center">
                <h3 className="text-lg font-medium text-white">Workspace Settings</h3>
                <button onClick={() => setIsSettingsOpen(false)} className="text-gray-400 hover:text-white"><X className="w-5 h-5" /></button>
              </div>
              <div className="p-6 space-y-6">
                <div>
                  <h4 className="text-sm font-medium text-gray-400 mb-2">Invite Member</h4>
                  <form onSubmit={handleInviteUser} className="flex gap-2">
                    <input type="email" required placeholder="Email address" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} className="flex-1 bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-primary-500" />
                    <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value)} className="bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-gray-300 focus:outline-none focus:border-primary-500">
                      <option value="viewer">Viewer</option>
                      <option value="editor">Editor</option>
                    </select>
                    <button type="submit" className="bg-primary-600 hover:bg-primary-500 text-white px-3 py-2 rounded">Invite</button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Refactored Layout: Top/Bottom Split */}
        <div className="flex-1 flex flex-col overflow-hidden bg-[#0d1117]">
          {/* Top Half: Request Builder */}
          <div className={`flex-1 flex flex-col min-h-0 ${isBottomPanelOpen ? 'border-b border-gray-800' : ''}`}>
            {/* Tab Bar */}
            <div className="flex items-center bg-[#161b22] border-b border-gray-800 h-10 overflow-x-auto scrollbar-none shrink-0">
              {tabs.map(tab => {
                const isActive = tab._id === activeTabId;
                return (
                  <div
                    key={tab._id}
                    onClick={() => handleSelectRequest(tab)}
                    className={`flex items-center gap-2 px-4 h-full border-r border-gray-800 text-xs cursor-pointer select-none transition-colors relative shrink-0 ${
                      isActive 
                        ? 'bg-[#0d1117] text-white border-t-2 border-t-primary-500 font-semibold' 
                        : 'bg-[#161b22] text-gray-400 hover:text-gray-200 hover:bg-[#1f242c]'
                    }`}
                  >
                    <span className={`text-[10px] font-bold uppercase ${methodColors[tab.method] || 'text-gray-400'}`}>
                      {tab.method}
                    </span>
                    <span className="truncate max-w-[120px]">{tab.name}</span>
                    <button
                      onClick={(e) => handleCloseTab(tab._id, e)}
                      className="p-0.5 rounded hover:bg-gray-800 hover:text-red-400 transition-colors ml-1"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
              
              {/* New Tab + Button */}
              <button
                onClick={() => {
                  if (collections.length > 0) {
                    handleCreateRequest("New Request", collections[0]._id, null);
                  } else {
                    showToast("Please create a collection first", "warning");
                  }
                }}
                className="p-2 text-gray-500 hover:text-gray-300 hover:bg-gray-800/50 h-full flex items-center justify-center aspect-square border-r border-gray-800 transition-colors"
                title="New Request"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Request Builder Component (or Blank Placeholder) */}
            {activeTabId ? (
              <RequestBuilder 
                activeRequest={activeRequest}
                onSend={handleSendRequest}
                onLoadTest={handleLoadTestRequest}
                onSave={handleSaveRequest}
                collections={collections}
                environments={environments}
                activeEnvironment={activeEnvironment}
                onEnvironmentChange={setActiveEnvironment}
                historyUrls={Array.from(new Set(history.map(h => h.url).filter(Boolean)))}
                workspaceId={workspaceId}
                onLocalChange={handleLocalChange}
              />
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 bg-[#0d1117] text-center select-none">
                <div className="max-w-md w-full bg-[#161b22]/50 border border-gray-800/80 p-8 rounded-xl shadow-xl backdrop-blur-md">
                  <div className="w-16 h-16 rounded-full bg-primary-950/40 border border-primary-500/20 flex items-center justify-center mx-auto mb-6 text-primary-400 animate-pulse">
                    <Activity className="w-8 h-8" />
                  </div>
                  <h2 className="text-xl font-bold text-white mb-2">Advanced API Client</h2>
                  <p className="text-sm text-gray-400 mb-6 leading-relaxed font-light">
                    Select an existing request from the sidebar, or use the quick actions below to kickstart your API development.
                  </p>
                  
                  <div className="grid grid-cols-2 gap-3 text-left">
                    <button
                      onClick={() => {
                        if (collections.length > 0) {
                          handleCreateRequest("New Request", collections[0]._id, null);
                        } else {
                          showToast("Please create a collection first", "warning");
                        }
                      }}
                      className="flex items-center gap-2 p-3 bg-gray-800/50 hover:bg-gray-800 text-gray-300 hover:text-white rounded-lg border border-gray-700/50 transition-colors text-xs font-medium cursor-pointer"
                    >
                      <Plus className="w-4 h-4 text-primary-400 animate-bounce" />
                      Create Request
                    </button>
                    
                    <button
                      onClick={() => {
                        const event = new CustomEvent('trigger-create-collection');
                        window.dispatchEvent(event);
                      }}
                      className="flex items-center gap-2 p-3 bg-gray-800/50 hover:bg-gray-800 text-gray-300 hover:text-white rounded-lg border border-gray-700/50 transition-colors text-xs font-medium cursor-pointer"
                    >
                      <Folder className="w-4 h-4 text-yellow-500/80" />
                      New Collection
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Half: Response & Database Views */}
          {isBottomPanelOpen && (
            <div 
              className="flex flex-col shrink-0 transition-all duration-300 bg-[#0d1117] relative"
              style={{ height: bottomPanelHeight }}
            >
              {/* Horizontal Drag Handle */}
              <div 
                className="absolute top-0 left-0 w-full h-1 cursor-row-resize hover:bg-primary-500/50 z-50 transition-colors"
                onMouseDown={handleMouseDownBottom}
              />
              
              {isResponseOpen && (
                <div className={`flex flex-col ${showDbPanel ? 'h-1/2 border-b border-gray-800' : 'h-full'} overflow-hidden`}>
                   <ResponseViewer response={response} onClose={() => setIsResponseOpen(false)} />
                </div>
              )}
              {showDbPanel && (
                <div className={`flex flex-col ${isResponseOpen ? 'h-1/2' : 'h-full'} overflow-hidden shrink-0`}>
                  <DatabasePanel onClose={() => setShowDbPanel(false)} />
                </div>
              )}
            </div>
          )}
        </div>

      </div>
      {showEnvironmentsModal && (
        <EnvironmentsModal 
          workspaceId={workspaceId} 
          onClose={() => setShowEnvironmentsModal(false)} 
          onRefresh={fetchEnvironments} 
        />
      )}
    </div>
  );
};

export default WorkspacePage;
