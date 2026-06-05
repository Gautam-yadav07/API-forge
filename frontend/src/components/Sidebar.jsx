import { useState, useRef, useEffect } from 'react';
import { Folder, ChevronRight, ChevronDown, Plus, Globe, Clock, Upload, MoreHorizontal, Edit2, Copy, Trash2, Share2, FilePlus, FolderPlus } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

const Sidebar = ({ 
  workspace, 
  collections, 
  folders = [],
  environments,
  history,
  onSelectRequest, 
  activeRequest, 
  onCreateCollection, 
  onRefreshEnvironments,
  onRefreshHistory,
  workspaceId,
  onOpenEnvironments,
  onCreateFolder,
  onCreateRequest,
  onRenameFolder,
  onDeleteFolder,
  onRenameRequest,
  onDeleteRequest,
  onDuplicateRequest
}) => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('collections');
  const [isOpen, setIsOpen] = useState(true);
  const [isCreatingCollection, setIsCreatingCollection] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [expandedCollections, setExpandedCollections] = useState({});
  const [sidebarWidth, setSidebarWidth] = useState(256); // Default 16rem
  const isResizing = useRef(false);
  
  const [activeMenu, setActiveMenu] = useState(null);
  const [renamingId, setRenamingId] = useState(null);
  const [renameVal, setRenameVal] = useState('');
  const [expandedFolders, setExpandedFolders] = useState({});
  const inputRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = () => setActiveMenu(null);
    const handleTriggerCreateCollection = () => {
      setActiveTab('collections');
      setIsOpen(true);
      setIsCreatingCollection(true);
    };
    document.addEventListener('click', handleClickOutside);
    window.addEventListener('trigger-create-collection', handleTriggerCreateCollection);
    return () => {
      document.removeEventListener('click', handleClickOutside);
      window.removeEventListener('trigger-create-collection', handleTriggerCreateCollection);
    };
  }, []);

  const handleAddNewRequest = async (collectionId, folderId = null) => {
    try {
      const req = await onCreateRequest("New Request", collectionId, folderId);
      if (req && req._id) {
        if (folderId) {
          setExpandedFolders(prev => ({ ...prev, [folderId]: true }));
        } else {
          setExpandedCollections(prev => ({ ...prev, [collectionId]: true }));
        }
        setRenamingId(req._id);
        setRenameVal(req.name);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddNewFolder = async (collectionId, parentFolderId = null) => {
    try {
      const f = await onCreateFolder("New Folder", collectionId, parentFolderId);
      if (f && f._id) {
        if (parentFolderId) {
          setExpandedFolders(prev => ({ ...prev, [parentFolderId]: true }));
        } else {
          setExpandedCollections(prev => ({ ...prev, [collectionId]: true }));
        }
        setRenamingId(f._id);
        setRenameVal(f.name);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (renamingId && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [renamingId]);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isResizing.current) return;
      const newWidth = e.clientX - 48;
      if (newWidth > 150 && newWidth < 800) {
        setSidebarWidth(newWidth);
      }
    };

    const handleMouseUp = () => {
      isResizing.current = false;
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

  const handleMouseDown = (e) => {
    e.preventDefault();
    isResizing.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  const toggleTab = (tab) => {
    if (activeTab === tab) {
      setIsOpen(!isOpen);
    } else {
      setActiveTab(tab);
      setIsOpen(true);
    }
  };

  const toggleCollection = (id) => {
    setExpandedCollections(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const toggleFolder = (id) => {
    setExpandedFolders(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const handleCreateCollection = async (e) => {
    e.preventDefault();
    if (!newCollectionName.trim()) return;

    try {
      await api.post('/collections', {
        name: newCollectionName,
        workspaceId
      });
      setNewCollectionName('');
      setIsCreatingCollection(false);
      onCreateCollection(); 
    } catch (error) {
      console.error('Error creating collection:', error);
    }
  };

  const handleRenameSubmit = async (id, type) => {
    if (!renameVal.trim()) {
      setRenamingId(null);
      return;
    }
    try {
      if (type === 'collection') {
        await api.put(`/collections/${id}`, { name: renameVal });
        onCreateCollection();
      } else if (type === 'folder') {
        await onRenameFolder(id, renameVal);
      } else if (type === 'request') {
        await onRenameRequest(id, renameVal);
      }
    } catch (e) {
      showToast(`Error renaming ${type}`, 'error');
    }
    setRenamingId(null);
  };

  const handleKeyDown = (e, id, type) => {
    if (e.key === 'Enter') {
      handleRenameSubmit(id, type);
    } else if (e.key === 'Escape') {
      setRenamingId(null);
    }
  };

  const handleDeleteCollection = async (collection) => {
    if (!window.confirm(`Are you sure you want to delete the collection "${collection.name}"?`)) return;
    try {
      await api.delete(`/collections/${collection._id}`);
      onCreateCollection(); 
    } catch (e) {
      showToast('Error deleting collection', 'error');
    }
  };

  const methodColors = {
    GET: 'text-green-500',
    POST: 'text-yellow-500',
    PUT: 'text-blue-500',
    PATCH: 'text-purple-500',
    DELETE: 'text-red-500',
  };

  const handleImportCollection = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('workspaceId', workspaceId);

    try {
      await api.post('/collections/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      showToast('Collection imported successfully', 'success');
      onCreateCollection();
    } catch (error) {
      showToast('Error importing collection', 'error');
      console.error(error);
    }
  };

  const renderRequest = (req, level) => {
    const isSelected = activeRequest?._id === req._id;
    return (
      <div 
        key={req._id}
        style={{ paddingLeft: `${level * 12 + 12}px` }}
        className={`group w-full flex items-center py-1.5 pr-2 text-xs rounded-md transition-colors relative ${
          isSelected 
            ? 'bg-primary-950/40 text-white border border-primary-500/30' 
            : 'text-gray-400 hover:bg-gray-800/50 hover:text-gray-200'
        }`}
      >
        <button 
          onClick={() => onSelectRequest(req)} 
          className="flex items-center flex-1 text-left truncate min-w-0 mr-1"
        >
          <span className={`w-8 font-bold text-left shrink-0 ${methodColors[req.method] || 'text-gray-500'}`}>
            {req.method}
          </span>
          {renamingId === req._id ? (
            <input
              ref={inputRef}
              type="text"
              value={renameVal}
              onChange={(e) => setRenameVal(e.target.value)}
              onBlur={() => handleRenameSubmit(req._id, 'request')}
              onKeyDown={(e) => handleKeyDown(e, req._id, 'request')}
              onClick={(e) => e.stopPropagation()}
              className="bg-gray-950 text-white px-1.5 py-0.5 rounded border border-primary-500 focus:outline-none w-full text-xs"
            />
          ) : (
            <span className="truncate flex-1 text-left">{req.name}</span>
          )}
        </button>

        <button 
          onClick={(e) => { 
            e.stopPropagation(); 
            setActiveMenu(activeMenu === req._id ? null : req._id); 
          }} 
          className="p-0.5 rounded opacity-0 group-hover:opacity-100 hover:bg-gray-700 hover:text-white transition-all focus:opacity-100 shrink-0"
        >
          <MoreHorizontal className="w-3.5 h-3.5 text-gray-400" />
        </button>

        {activeMenu === req._id && (
          <div 
            className="absolute right-2 top-6 w-40 bg-gray-800 border border-gray-700 shadow-xl rounded-md z-50 py-1"
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              onClick={() => { 
                setRenamingId(req._id); 
                setRenameVal(req.name); 
                setActiveMenu(null); 
              }} 
              className="w-full flex items-center px-3 py-1.5 text-xs text-gray-300 hover:bg-gray-700 hover:text-white"
            >
              <Edit2 className="w-3.5 h-3.5 mr-2" /> Rename
            </button>
            <button 
              onClick={() => { 
                onDuplicateRequest(req._id); 
                setActiveMenu(null); 
              }} 
              className="w-full flex items-center px-3 py-1.5 text-xs text-gray-300 hover:bg-gray-700 hover:text-white"
            >
              <Copy className="w-3.5 h-3.5 mr-2" /> Duplicate
            </button>
            <div className="h-px bg-gray-700 my-1"></div>
            <button 
              onClick={() => { 
                if (window.confirm(`Are you sure you want to delete request "${req.name}"?`)) {
                  onDeleteRequest(req._id);
                }
                setActiveMenu(null); 
              }} 
              className="w-full flex items-center px-3 py-1.5 text-xs text-red-400 hover:bg-gray-700 hover:text-red-300"
            >
              <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderFolder = (folder, level) => {
    const childFolders = folders.filter(f => f.parentFolderId === folder._id);
    const collection = collections.find(c => c._id === folder.collectionId);
    const folderRequests = collection?.requests?.filter(r => r.folderId === folder._id) || [];
    const isExpanded = !!expandedFolders[folder._id];

    return (
      <div key={folder._id} className="w-full">
        <div 
          style={{ paddingLeft: `${level * 12 + 8}px` }}
          className="group w-full flex items-center py-1.5 pr-2 text-xs text-gray-300 hover:bg-gray-800/60 rounded-md transition-colors relative"
        >
          <button 
            onClick={() => toggleFolder(folder._id)} 
            className="flex items-center flex-1 text-left truncate mr-2"
          >
            <span className="mr-1 text-gray-500">
              {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </span>
            <Folder className="w-3.5 h-3.5 mr-1.5 text-yellow-500/80" />
            
            {renamingId === folder._id ? (
              <input
                ref={inputRef}
                type="text"
                value={renameVal}
                onChange={(e) => setRenameVal(e.target.value)}
                onBlur={() => handleRenameSubmit(folder._id, 'folder')}
                onKeyDown={(e) => handleKeyDown(e, folder._id, 'folder')}
                onClick={(e) => e.stopPropagation()}
                className="bg-gray-950 text-white px-1.5 py-0.5 rounded border border-primary-500 focus:outline-none w-full text-xs font-medium"
              />
            ) : (
              <span className="truncate flex-1 text-left font-medium">{folder.name}</span>
            )}
          </button>

          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-all">
            <button 
              onClick={(e) => { 
                e.stopPropagation(); 
                handleAddNewRequest(folder.collectionId, folder._id); 
              }} 
              className="p-0.5 rounded hover:bg-gray-700 hover:text-white transition-colors"
              title="Add Request"
            >
              <Plus className="w-3.5 h-3.5 text-gray-400" />
            </button>
            <button 
              onClick={(e) => { 
                e.stopPropagation(); 
                setActiveMenu(activeMenu === folder._id ? null : folder._id); 
              }} 
              className="p-0.5 rounded hover:bg-gray-700 hover:text-white transition-colors"
            >
              <MoreHorizontal className="w-3.5 h-3.5 text-gray-400" />
            </button>
          </div>

          {activeMenu === folder._id && (
            <div 
              className="absolute right-2 top-6 w-44 bg-gray-800 border border-gray-700 shadow-xl rounded-md z-50 py-1"
              onClick={(e) => e.stopPropagation()}
            >
              <button 
                onClick={() => { 
                  handleAddNewRequest(folder.collectionId, folder._id);
                  setActiveMenu(null); 
                }} 
                className="w-full flex items-center px-3 py-1.5 text-xs text-gray-300 hover:bg-gray-700 hover:text-white"
              >
                <FilePlus className="w-3.5 h-3.5 mr-2" /> Add Request
              </button>
              <button 
                onClick={() => { 
                  handleAddNewFolder(folder.collectionId, folder._id);
                  setActiveMenu(null); 
                }} 
                className="w-full flex items-center px-3 py-1.5 text-xs text-gray-300 hover:bg-gray-700 hover:text-white"
              >
                <FolderPlus className="w-3.5 h-3.5 mr-2" /> Add Folder
              </button>
              <div className="h-px bg-gray-700 my-1"></div>
              <button 
                onClick={() => { 
                  setRenamingId(folder._id); 
                  setRenameVal(folder.name); 
                  setActiveMenu(null); 
                }} 
                className="w-full flex items-center px-3 py-1.5 text-xs text-gray-300 hover:bg-gray-700 hover:text-white"
              >
                <Edit2 className="w-3.5 h-3.5 mr-2" /> Rename
              </button>
              <div className="h-px bg-gray-700 my-1"></div>
              <button 
                onClick={() => { 
                  if (window.confirm(`Are you sure you want to delete folder "${folder.name}" and all its contents?`)) {
                    onDeleteFolder(folder._id);
                  }
                  setActiveMenu(null); 
                }} 
                className="w-full flex items-center px-3 py-1.5 text-xs text-red-400 hover:bg-gray-700 hover:text-red-300"
              >
                <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete
              </button>
            </div>
          )}
        </div>

        {isExpanded && (
          <div className="mt-0.5">
            {childFolders.map(subfolder => renderFolder(subfolder, level + 1))}
            {folderRequests.map(req => renderRequest(req, level + 1))}
            {childFolders.length === 0 && folderRequests.length === 0 && (
              <p style={{ paddingLeft: `${(level + 1) * 12 + 20}px` }} className="text-[10px] text-gray-500 italic py-0.5">Empty folder</p>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderCollectionsTab = () => (
    <div className="flex-1 overflow-y-auto w-full p-2 space-y-1 scrollbar-thin">
      {isCreatingCollection && (
        <div className="p-2 bg-gray-800/50 rounded-lg mb-2">
          <form onSubmit={handleCreateCollection} className="flex flex-col gap-2">
            <input
              autoFocus
              type="text"
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
              placeholder="Collection Name"
              className="bg-gray-900 text-sm text-white px-3 py-1.5 rounded border border-gray-700 focus:outline-none focus:border-primary-500 w-full"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setIsCreatingCollection(false)} className="text-xs text-gray-400 hover:text-white">Cancel</button>
              <button type="submit" className="text-xs bg-primary-600 hover:bg-primary-500 text-white px-2 py-1 rounded">Save</button>
            </div>
          </form>
        </div>
      )}

      {collections.map(collection => {
        const directFolders = folders.filter(f => f.collectionId === collection._id && !f.parentFolderId);
        const directRequests = collection.requests?.filter(r => !r.folderId) || [];
        const isExpanded = !!expandedCollections[collection._id];

        return (
          <div key={collection._id} className="w-full">
            <div className="group w-full flex items-center py-2 px-2 text-sm text-gray-300 hover:bg-gray-800 rounded-md transition-colors relative">
              <button onClick={() => toggleCollection(collection._id)} className="flex items-center flex-1 text-left truncate mr-2">
                <span className="mr-1.5 text-gray-500">
                  {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </span>
                <Folder className="w-4 h-4 mr-2 text-gray-400 shrink-0" />
                
                {renamingId === collection._id ? (
                  <input
                    ref={inputRef}
                    type="text"
                    value={renameVal}
                    onChange={(e) => setRenameVal(e.target.value)}
                    onBlur={() => handleRenameSubmit(collection._id, 'collection')}
                    onKeyDown={(e) => handleKeyDown(e, collection._id, 'collection')}
                    onClick={(e) => e.stopPropagation()}
                    className="bg-gray-950 text-white px-1.5 py-0.5 rounded border border-primary-500 focus:outline-none w-full text-xs font-semibold"
                  />
                ) : (
                  <span className="truncate flex-1 text-left font-semibold">{collection.name}</span>
                )}
              </button>

              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-all">
                <button 
                  onClick={(e) => { 
                    e.stopPropagation(); 
                    handleAddNewRequest(collection._id, null); 
                  }} 
                  className="p-1 rounded hover:bg-gray-700 hover:text-white transition-colors"
                  title="Add Request"
                >
                  <Plus className="w-3.5 h-3.5 text-gray-400" />
                </button>
                <button 
                  onClick={(e) => { 
                    e.stopPropagation(); 
                    setActiveMenu(activeMenu === collection._id ? null : collection._id); 
                  }} 
                  className="p-1 rounded hover:bg-gray-700 hover:text-white transition-colors"
                >
                  <MoreHorizontal className="w-4 h-4 text-gray-400" />
                </button>
              </div>

              {activeMenu === collection._id && (
                <div 
                  className="absolute right-2 top-8 w-48 bg-gray-800 border border-gray-700 shadow-xl rounded-md z-50 py-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button 
                    onClick={() => { 
                      handleAddNewRequest(collection._id, null);
                      setActiveMenu(null); 
                    }} 
                    className="w-full flex items-center px-3 py-1.5 text-xs text-gray-300 hover:bg-gray-700 hover:text-white"
                  >
                    <FilePlus className="w-3.5 h-3.5 mr-2" /> Add Request
                  </button>
                  <button 
                    onClick={() => { 
                      handleAddNewFolder(collection._id, null);
                      setActiveMenu(null); 
                    }} 
                    className="w-full flex items-center px-3 py-1.5 text-xs text-gray-300 hover:bg-gray-700 hover:text-white"
                  >
                    <FolderPlus className="w-3.5 h-3.5 mr-2" /> Add Folder
                  </button>
                  <div className="h-px bg-gray-700 my-1"></div>
                  <button 
                    onClick={() => { 
                      setRenamingId(collection._id); 
                      setRenameVal(collection.name); 
                      setActiveMenu(null); 
                    }} 
                    className="w-full flex items-center px-3 py-1.5 text-xs text-gray-300 hover:bg-gray-700 hover:text-white"
                  >
                    <Edit2 className="w-3.5 h-3.5 mr-2" /> Rename
                  </button>
                  <div className="h-px bg-gray-700 my-1"></div>
                  <button 
                    onClick={() => { 
                      handleDeleteCollection(collection); 
                      setActiveMenu(null); 
                    }} 
                    className="w-full flex items-center px-3 py-1.5 text-xs text-red-400 hover:bg-gray-700 hover:text-red-300"
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete
                  </button>
                </div>
              )}
            </div>
            {isExpanded && (
              <div className="pl-4 mt-0.5">
                {directFolders.map(folder => renderFolder(folder, 1))}
                {directRequests.map(req => renderRequest(req, 1))}
                {directFolders.length === 0 && directRequests.length === 0 && (
                  <p className="text-xs text-gray-500 italic py-1 pl-4">No contents</p>
                )}
              </div>
            )}
          </div>
        );
      })}
      {collections.length === 0 && !isCreatingCollection && (
        <div className="p-4 text-center text-sm text-gray-500 flex flex-col items-center">
          <Folder className="w-8 h-8 opacity-20 mb-2" /><p>No collections found.</p>
          <button onClick={() => setIsCreatingCollection(true)} className="mt-2 text-primary-400 hover:text-primary-300">Create one</button>
        </div>
      )}
    </div>
  );

  const renderHistoryTab = () => (
    <div className="flex-1 overflow-y-auto w-full p-2 space-y-1 scrollbar-thin">
      {history.length === 0 ? (
        <div className="p-4 text-center text-sm text-gray-500 flex flex-col items-center"><Clock className="w-8 h-8 opacity-20 mb-2" /><p>No history yet.</p></div>
      ) : (
        history.map(item => (
          <button key={item._id} onClick={() => onSelectRequest(item)} className="w-full flex flex-col items-start py-2 px-3 text-sm text-gray-300 hover:bg-gray-800 rounded-md transition-colors">
            <div className="flex items-center w-full mb-1"><span className={`text-[10px] ml-auto text-gray-500 font-mono`}>{new Date(item.createdAt).toLocaleTimeString()}</span></div>
            <div className="flex items-center w-full">
              <span className={`w-10 text-xs font-bold ${methodColors[item.method] || 'text-gray-500'}`}>{item.method}</span>
              <span className="truncate text-xs flex-1 text-left opacity-80 font-mono">{item.url}</span>
            </div>
          </button>
        ))
      )}
    </div>
  );

  const renderEnvironmentsTab = () => (
    <div className="flex-1 overflow-y-auto w-full p-2 space-y-1 scrollbar-thin text-left mt-2">
      {environments.length === 0 ? (
        <div className="p-4 text-center text-sm text-gray-500 flex flex-col items-center">
          <Globe className="w-8 h-8 opacity-20 mb-2" />
          <p>No environments found.</p>
          <button onClick={() => onOpenEnvironments()} className="mt-2 text-primary-400 hover:text-primary-300">Create one</button>
        </div>
      ) : (
        environments.map(env => (
          <button 
            key={env._id} 
            onClick={() => onOpenEnvironments(env)} 
            className="w-full flex items-center p-2.5 hover:bg-gray-800/50 rounded-md transition-all text-sm text-gray-300 hover:text-white truncate border border-transparent hover:border-gray-800/40"
          >
            <Globe className="w-4 h-4 mr-2.5 text-gray-500 shrink-0" />
            <span className="truncate flex-1 text-left">{env.name}</span>
          </button>
        ))
      )}
    </div>
  );

  return (
    <div className="flex h-full shrink-0 border-r border-gray-800 bg-gray-900 z-20">
      <div className="w-12 border-r border-gray-800 flex flex-col items-center py-2 gap-2 z-10 bg-[#0d1117]">
        <button onClick={() => toggleTab('collections')} title="Collections" className={`p-2 w-full flex justify-center border-l-2 transition-colors ${activeTab === 'collections' && isOpen ? 'border-primary-500 text-white bg-gray-800/50' : 'border-transparent text-gray-500 hover:text-gray-300'}`}><Folder className="w-5 h-5" /></button>
        <button onClick={() => toggleTab('environments')} title="Environments" className={`p-2 w-full flex justify-center border-l-2 transition-colors ${activeTab === 'environments' && isOpen ? 'border-primary-500 text-white bg-gray-800/50' : 'border-transparent text-gray-500 hover:text-gray-300'}`}><Globe className="w-5 h-5" /></button>
        <button onClick={() => toggleTab('history')} title="History" className={`p-2 w-full flex justify-center border-l-2 transition-colors ${activeTab === 'history' && isOpen ? 'border-primary-500 text-white bg-gray-800/50' : 'border-transparent text-gray-500 hover:text-gray-300'}`}><Clock className="w-5 h-5" /></button>
      </div>

      {isOpen && (
        <div 
          className="flex flex-col h-full bg-gray-900 shadow-xl relative top-0 bottom-0"
          style={{ width: sidebarWidth }}
        >
          {/* Drag Handle */}
          <div 
            className="absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-primary-500/50 z-50 transition-colors"
            onMouseDown={handleMouseDown}
          />
          
          <div className="px-4 py-3 border-b border-gray-800 flex justify-between items-center shrink-0 min-w-max">
            <span className="text-xs font-semibold text-gray-300 uppercase tracking-wider">{activeTab}</span>
            {activeTab === 'collections' && (
              <div className="flex gap-1">
                <button onClick={() => setIsCreatingCollection(true)} className="p-1 text-gray-400 hover:text-white hover:bg-gray-800 rounded transition-colors" title="New Collection"><Plus className="w-4 h-4" /></button>
                <label className="p-1 text-gray-400 hover:text-white hover:bg-gray-800 rounded transition-colors cursor-pointer" title="Import Collection"><Upload className="w-4 h-4" /><input type="file" accept=".json" className="hidden" onChange={handleImportCollection} /></label>
              </div>
            )}
            {activeTab === 'environments' && (
              <button onClick={() => onOpenEnvironments()} className="p-1 text-gray-400 hover:text-white hover:bg-gray-800 rounded transition-colors" title="New Environment"><Plus className="w-4 h-4" /></button>
            )}
          </div>
          <div className="flex-1 overflow-x-hidden min-w-[16rem] bg-[#0a0c10]/30 shadow-inner">
            {activeTab === 'collections' && renderCollectionsTab()}
            {activeTab === 'history' && renderHistoryTab()}
            {activeTab === 'environments' && renderEnvironmentsTab()}
          </div>
        </div>
      )}
    </div>
  );
};

export default Sidebar;
