import { useState, useEffect } from 'react';
import { X, Plus, Trash2, Globe, Save } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

const EnvironmentsModal = ({ workspaceId, onClose, onRefresh }) => {
  const { showToast } = useToast();
  const [environments, setEnvironments] = useState([]);
  const [selectedEnv, setSelectedEnv] = useState(null);
  const [envName, setEnvName] = useState('');
  const [variables, setVariables] = useState([{ key: '', value: '', enabled: true }]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchEnvironments();
  }, [workspaceId]);

  const fetchEnvironments = async () => {
    try {
      const { data } = await api.get(`/environments/workspace/${workspaceId}`);
      setEnvironments(data);
      if (data.length > 0) {
        selectEnvironment(data[0]);
      } else {
        setSelectedEnv(null);
        setEnvName('');
        setVariables([{ key: '', value: '', enabled: true }]);
      }
    } catch (error) {
      showToast('Error loading environments', 'error');
    }
  };

  const selectEnvironment = (env) => {
    setSelectedEnv(env);
    setEnvName(env.name);
    setVariables(
      env.variables && env.variables.length > 0
        ? [...env.variables, { key: '', value: '', enabled: true }]
        : [{ key: '', value: '', enabled: true }]
    );
  };

  const handleAddEnv = () => {
    const newEnv = {
      _id: 'temp-' + Date.now(),
      name: 'New Environment',
      variables: [{ key: '', value: '', enabled: true }]
    };
    setEnvironments([...environments, newEnv]);
    selectEnvironment(newEnv);
  };

  const handleDeleteEnv = async (env, e) => {
    e.stopPropagation();
    if (!window.confirm(`Are you sure you want to delete "${env.name}"?`)) return;
    
    try {
      if (!env._id.startsWith('temp-')) {
        await api.delete(`/environments/${env._id}`);
        showToast('Environment deleted successfully', 'success');
      }
      const updated = environments.filter(e => e._id !== env._id);
      setEnvironments(updated);
      if (selectedEnv?._id === env._id) {
        if (updated.length > 0) {
          selectEnvironment(updated[0]);
        } else {
          setSelectedEnv(null);
          setEnvName('');
          setVariables([{ key: '', value: '', enabled: true }]);
        }
      }
      onRefresh();
    } catch (error) {
      showToast('Error deleting environment', 'error');
    }
  };

  const handleVariableChange = (index, field, value) => {
    const list = [...variables];
    list[index][field] = value;
    
    // Add dynamic last row if typing
    const hasValue = typeof value === 'string' && value.trim() !== '';
    if (index === list.length - 1 && (field === 'key' || field === 'value') && hasValue) {
      list.push({ key: '', value: '', enabled: true });
    }
    setVariables(list);
  };

  const handleRemoveVariable = (index) => {
    const list = [...variables];
    list.splice(index, 1);
    if (list.length === 0) {
      list.push({ key: '', value: '', enabled: true });
    }
    setVariables(list);
  };

  const handleSave = async () => {
    if (!envName.trim()) {
      return showToast('Environment name is required', 'error');
    }

    setLoading(true);
    const cleanedVariables = variables.filter(v => v.key.trim() !== '');

    try {
      if (selectedEnv?._id && selectedEnv._id.startsWith('temp-')) {
        // Create new environment
        const { data } = await api.post('/environments', {
          name: envName,
          workspaceId,
          variables: cleanedVariables
        });
        showToast('Environment created successfully', 'success');
        
        // Update list
        const updated = environments.map(e => e._id === selectedEnv._id ? data : e);
        setEnvironments(updated);
        setSelectedEnv(data);
      } else if (selectedEnv?._id) {
        // Update environment
        const { data } = await api.put(`/environments/${selectedEnv._id}`, {
          name: envName,
          variables: cleanedVariables
        });
        showToast('Environment updated successfully', 'success');
        
        const updated = environments.map(e => e._id === selectedEnv._id ? data : e);
        setEnvironments(updated);
        setSelectedEnv(data);
      }
      onRefresh();
    } catch (error) {
      showToast('Error saving environment', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-gray-900 border border-gray-800 rounded-xl shadow-2xl w-full max-w-4xl h-[75vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800 bg-gray-900">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Globe className="w-5 h-5 text-primary-400" />
            Manage Environments
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body split pane */}
        <div className="flex-1 flex overflow-hidden">
          
          {/* Left Pane: Environment List */}
          <div className="w-64 border-r border-gray-800 flex flex-col bg-gray-900/50">
            <div className="p-3 border-b border-gray-800 flex justify-between items-center bg-[#0d1117]/30">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Environments</span>
              <button 
                onClick={handleAddEnv} 
                className="p-1 text-primary-400 hover:text-primary-300 hover:bg-gray-800 rounded transition-all flex items-center gap-1 text-xs font-semibold"
                title="Create Environment"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {environments.length === 0 ? (
                <div className="text-center text-xs text-gray-500 py-6 italic">No environments</div>
              ) : (
                environments.map(env => (
                  <button 
                    key={env._id} 
                    onClick={() => selectEnvironment(env)} 
                    className={`w-full group flex items-center justify-between px-3 py-2 text-xs rounded-md transition-all ${
                      selectedEnv?._id === env._id 
                        ? 'bg-primary-900/30 text-white font-medium border border-primary-500/30' 
                        : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200 border border-transparent'
                    }`}
                  >
                    <span className="truncate flex-1 text-left mr-2">{env.name}</span>
                    <button 
                      onClick={(e) => handleDeleteEnv(env, e)}
                      className="text-gray-500 hover:text-red-400 p-0.5 rounded transition-all opacity-0 group-hover:opacity-100 hover:bg-gray-700/50"
                      title="Delete Environment"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Right Pane: Selected Environment Variables Editor */}
          <div className="flex-1 flex flex-col bg-gray-950/20">
            {selectedEnv ? (
              <div className="flex-1 flex flex-col overflow-hidden p-6">
                
                {/* Environment Name Input */}
                <div className="mb-4">
                  <label className="block text-xs font-medium text-gray-400 mb-1.5 uppercase tracking-wider">Environment Name</label>
                  <input 
                    type="text" 
                    value={envName} 
                    onChange={(e) => setEnvName(e.target.value)} 
                    className="w-full bg-[#0d1117] border border-gray-700 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-primary-500 transition-colors"
                    placeholder="e.g. Production, Staging"
                  />
                </div>

                {/* Variables Header */}
                <div className="flex items-center justify-between pb-2 border-b border-gray-800 text-xs font-semibold text-gray-405 mb-2 px-3">
                  <div className="w-8 text-center">ACTIVE</div>
                  <div className="flex-1 ml-4">VARIABLE KEY</div>
                  <div className="flex-[2]">VARIABLE VALUE</div>
                  <div className="w-8"></div>
                </div>

                {/* Variables List */}
                <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                  {variables.map((v, index) => (
                    <div key={index} className="flex items-center gap-2">
                      {/* Active Checkbox */}
                      <div className="w-8 flex justify-center">
                        {v.key && (
                          <input 
                            type="checkbox" 
                            checked={v.enabled !== false} 
                            onChange={(e) => handleVariableChange(index, 'enabled', e.target.checked)} 
                            className="w-3.5 h-3.5 accent-primary-500 cursor-pointer rounded"
                          />
                        )}
                      </div>
                      
                      {/* Key Input */}
                      <input 
                        type="text" 
                        value={v.key} 
                        onChange={(e) => handleVariableChange(index, 'key', e.target.value)} 
                        placeholder="Key" 
                        className="flex-1 bg-transparent border border-transparent hover:border-gray-800 focus:border-primary-500/50 focus:bg-gray-900/60 text-xs px-3 py-1.5 focus:outline-none transition-all rounded font-mono text-white"
                      />
                      
                      {/* Value Input */}
                      <input 
                        type="text" 
                        value={v.value} 
                        onChange={(e) => handleVariableChange(index, 'value', e.target.value)} 
                        placeholder="Value" 
                        className="flex-[2] bg-transparent border border-transparent hover:border-gray-800 focus:border-primary-500/50 focus:bg-gray-900/60 text-xs px-3 py-1.5 focus:outline-none transition-all rounded font-mono text-white"
                      />
                      
                      {/* Delete Action */}
                      <button 
                        onClick={() => handleRemoveVariable(index)} 
                        className="w-8 flex items-center justify-center text-gray-500 hover:text-red-400 transition-colors"
                        disabled={variables.length === 1 && index === 0}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Save Button for Right Pane */}
                <div className="mt-4 flex justify-end">
                  <button 
                    onClick={handleSave} 
                    disabled={loading} 
                    className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-lg text-xs font-semibold shadow-lg shadow-primary-900/10 transition-all disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {loading ? 'Saving...' : 'Save Environment'}
                  </button>
                </div>

              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-gray-500">
                <Globe className="w-12 h-12 mb-3 opacity-25" />
                <p className="text-sm">Create or select an environment to manage variables.</p>
              </div>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-800 bg-[#0d1117] rounded-b-xl flex justify-end">
          <button 
            onClick={onClose} 
            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-xs font-semibold border border-gray-700 transition-colors"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};

export default EnvironmentsModal;
