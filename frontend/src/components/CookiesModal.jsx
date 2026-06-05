import { useState, useEffect } from 'react';
import { X, Cookie, Trash2 } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

const CookiesModal = ({ workspaceId, onClose }) => {
  const { showToast } = useToast();
  const [cookies, setCookies] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadCookies();
  }, [workspaceId]);

  const loadCookies = async () => {
    if (!workspaceId) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/proxy/cookies/${workspaceId}`);
      setCookies(data || []);
    } catch (error) {
      showToast('Failed to load workspace cookies', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCookie = async (name) => {
    try {
      await api.delete(`/proxy/cookies/${workspaceId}/${name}`);
      showToast(`Cookie "${name}" deleted successfully`, 'success');
      loadCookies();
    } catch (error) {
      showToast('Failed to delete cookie', 'error');
    }
  };

  const handleClearAllCookies = async () => {
    if (!window.confirm('Are you sure you want to clear all cookies in this workspace?')) return;
    try {
      await api.delete(`/proxy/cookies/${workspaceId}`);
      showToast('All cookies cleared successfully', 'success');
      loadCookies();
    } catch (error) {
      showToast('Failed to clear cookies', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-gray-900 border border-gray-800 rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800 bg-gray-900">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Cookie className="w-5 h-5 text-amber-500" />
            Workspace Cookie Jar
          </h3>
          <button 
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 bg-gray-950/20">
          {loading ? (
            <div className="flex justify-center items-center py-12 text-sm text-gray-400">Loading cookies...</div>
          ) : cookies.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-500 text-center">
              <Cookie className="w-16 h-16 mb-4 opacity-20 text-amber-500" />
              <p className="text-sm font-medium">No cookies stored in this workspace.</p>
              <p className="text-xs text-gray-500 mt-2 max-w-sm">
                Cookies set via HTTP response headers (Set-Cookie) from your API requests will automatically appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex justify-between items-center text-xs text-gray-400 font-semibold mb-2 uppercase tracking-wider">
                <span>Active Workspace Cookies</span>
                <button 
                  onClick={handleClearAllCookies}
                  className="text-red-400 hover:text-red-300 font-bold hover:underline text-xs flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Clear All
                </button>
              </div>

              {cookies.map((cookie, index) => (
                <div key={index} className="flex items-center justify-between bg-[#0d1117] border border-gray-800 rounded-lg p-3 hover:border-gray-700 transition-colors">
                  <div className="flex-1 overflow-hidden mr-4">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="text-xs font-bold text-primary-400 font-mono bg-primary-950/30 px-2 py-0.5 rounded border border-primary-500/20">{cookie.key}</span>
                      <span className="text-[10px] text-gray-500 font-medium">Domain: {cookie.domain}</span>
                    </div>
                    <div className="text-xs text-gray-300 truncate font-mono bg-gray-900 p-2 rounded border border-gray-800 select-all">
                      {cookie.value}
                    </div>
                  </div>
                  <button 
                    onClick={() => handleDeleteCookie(cookie.key)}
                    className="p-2 text-gray-500 hover:text-red-400 hover:bg-red-950/30 rounded-lg border border-transparent hover:border-red-900/40 transition-all"
                    title="Delete Cookie"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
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

export default CookiesModal;
