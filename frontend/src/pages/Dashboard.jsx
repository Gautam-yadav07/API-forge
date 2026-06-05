import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { FolderGit2, Plus, LogOut, Trash2 } from 'lucide-react';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    fetchWorkspaces();
  }, []);

  const fetchWorkspaces = async () => {
    try {
      const { data } = await api.get('/workspaces');
      setWorkspaces(data);
    } catch (error) {
      console.error('Error fetching workspaces:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateWorkspace = async (e) => {
    e.preventDefault();
    if (!newWorkspaceName.trim()) return;

    try {
      setIsCreating(true);
      const { data } = await api.post('/workspaces', { name: newWorkspaceName });
      setWorkspaces([data, ...workspaces]);
      setNewWorkspaceName('');
    } catch (error) {
      console.error('Error creating workspace:', error);
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteWorkspace = async (id, e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (window.confirm('Are you sure you want to delete this workspace?')) {
      try {
        await api.delete(`/workspaces/${id}`);
        setWorkspaces(workspaces.filter(w => w._id !== id));
      } catch (error) {
        console.error('Error deleting workspace:', error);
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/50 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center shadow-lg shadow-primary-500/20">
              <FolderGit2 className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white">API Forge <span className="text-primary-400 font-medium text-sm ml-2 hidden sm:inline-block">Dashboard</span></h1>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-400 hidden sm:inline-block">Welcome, <span className="text-white font-medium">{user?.name}</span></span>
            <button
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors flex items-center"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Create Workspace Form */}
        <section className="mb-12">
          <div className="bg-gray-800/40 border border-gray-700/50 rounded-2xl p-6 shadow-xl backdrop-blur-sm">
            <h2 className="text-xl font-semibold text-white mb-4">Create New Workspace</h2>
            <form onSubmit={handleCreateWorkspace} className="flex flex-col sm:flex-row gap-4">
              <input
                type="text"
                value={newWorkspaceName}
                onChange={(e) => setNewWorkspaceName(e.target.value)}
                placeholder="e.g., E-commerce API"
                className="flex-1 px-4 py-3 bg-gray-900/80 border border-gray-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all placeholder-gray-500"
                required
              />
              <button
                type="submit"
                disabled={isCreating}
                className="px-6 py-3 bg-primary-600 hover:bg-primary-500 text-white font-medium rounded-xl transition-all shadow-[0_0_15px_rgba(124,58,237,0.3)] hover:shadow-[0_0_20px_rgba(124,58,237,0.5)] flex items-center justify-center whitespace-nowrap min-w-[140px]"
              >
                {isCreating ? 'Creating...' : (
                  <>
                    <Plus className="w-5 h-5 mr-2" />
                    Create
                  </>
                )}
              </button>
            </form>
          </div>
        </section>

        {/* Workspaces List */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white tracking-tight">Your Workspaces</h2>
            <span className="text-sm font-medium px-3 py-1 bg-gray-800 text-gray-300 rounded-full border border-gray-700">
              {workspaces.length} {workspaces.length === 1 ? 'Workspace' : 'Workspaces'}
            </span>
          </div>

          {loading ? (
            <div className="flex justify-center py-20">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
            </div>
          ) : workspaces.length === 0 ? (
            <div className="bg-gray-800/20 border border-gray-700/50 rounded-2xl p-12 text-center flex flex-col items-center">
              <div className="w-16 h-16 bg-gray-800 text-gray-500 rounded-full flex items-center justify-center mb-4">
                <FolderGit2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-semibold text-gray-300 mb-2">No workspaces yet</h3>
              <p className="text-gray-500 max-w-md">Create a workspace above to start organizing your API tests, collections, and requests.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {workspaces.map((workspace) => (
                <Link
                  key={workspace._id}
                  to={`/workspace/${workspace._id}`}
                  className="group bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6 hover:bg-gray-800 hover:border-primary-500/50 transition-all duration-300 shadow-lg hover:shadow-[0_8px_30px_rgba(124,58,237,0.15)] flex flex-col h-[200px]"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="w-12 h-12 bg-primary-900/30 text-primary-400 rounded-xl flex items-center justify-center group-hover:bg-primary-600 group-hover:text-white transition-colors duration-300">
                      <FolderGit2 className="w-6 h-6" />
                    </div>
                    <button 
                      onClick={(e) => handleDeleteWorkspace(workspace._id, e)}
                      className="p-2 text-gray-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                      title="Delete Workspace"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2 line-clamp-1 group-hover:text-primary-300 transition-colors">
                    {workspace.name}
                  </h3>
                  <div className="mt-auto">
                    <p className="text-sm text-gray-500 flex items-center">
                      <span className="w-2 h-2 rounded-full bg-green-500 mr-2"></span>
                      Created {new Date(workspace.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default Dashboard;
