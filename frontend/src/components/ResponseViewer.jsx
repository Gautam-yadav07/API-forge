import { useState } from 'react';
import { Clock, Activity, X } from 'lucide-react';

const ResponseViewer = ({ response, onClose }) => {
  const [activeTab, setActiveTab] = useState('Body');

  if (!response) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-gray-500 p-8 h-full bg-[#0a0c10] relative">
        {onClose && (
          <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        )}
        <div className="w-24 h-24 rounded-full border border-gray-800 flex items-center justify-center mb-6 bg-[#0d1117]">
          <svg className="w-10 h-10 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
        </div>
        <p className="text-lg">Hit Send to get a response</p>
      </div>
    );
  }

  if (response.loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center h-full bg-[#0a0c10] relative">
        {onClose && (
          <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        )}
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-primary-500 mb-4"></div>
        <p className="text-gray-400">{response.message || 'Sending Request...'}</p>
      </div>
    );
  }

  if (response.type === 'load-test') {
    return (
      <div className="flex flex-col h-full bg-[#0a0c10]">
        <div className="px-6 py-3 border-b border-gray-800 bg-[#161b22] flex justify-between items-center min-h-[56px]">
          <div className="flex items-center">
            <Activity className="w-5 h-5 text-purple-400 mr-2" />
            <h3 className="text-sm font-semibold text-gray-300">Load Test Results</h3>
          </div>
          {onClose && (
            <button onClick={onClose} className="text-gray-500 hover:text-white p-1 rounded hover:bg-gray-800 transition-colors">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        
        <div className="flex-1 overflow-auto bg-[#0d1117] p-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <div className="text-xs text-gray-500 uppercase tracking-wider mb-1">Requests</div>
              <div className="text-2xl font-bold text-white">{response.totalRequests || 0}</div>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <div className="text-xs text-green-500/70 uppercase tracking-wider mb-1">Success</div>
              <div className="text-2xl font-bold text-green-400">{response.successCount || 0}</div>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <div className="text-xs text-red-500/70 uppercase tracking-wider mb-1">Failed</div>
              <div className="text-2xl font-bold text-red-400">{response.failCount || 0}</div>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <div className="text-xs text-blue-500/70 uppercase tracking-wider mb-1">Avg Time</div>
              <div className="text-2xl font-bold text-blue-400">{response.avgTime || 0}ms</div>
            </div>
          </div>

          <h4 className="text-sm font-semibold text-gray-300 mb-3">Timing Breakdown</h4>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-gray-900/50 border border-gray-800 rounded p-4 flex justify-between items-center">
              <span className="text-sm text-gray-400">Min Response Time</span>
              <span className="font-mono text-white">{response.minTime || 0}ms</span>
            </div>
            <div className="bg-gray-900/50 border border-gray-800 rounded p-4 flex justify-between items-center">
              <span className="text-sm text-gray-400">Max Response Time</span>
              <span className="font-mono text-white">{response.maxTime || 0}ms</span>
            </div>
          </div>

          {response.errors && response.errors.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-red-400 mb-3">Encountered Errors</h4>
              <ul className="text-xs text-red-300 font-mono list-disc pl-5 space-y-1">
                {response.errors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Standard response rendering
  const isError = response.error || response.status >= 400;
  
  const getStatusColor = (status) => {
    if (!status) return 'text-red-500';
    if (status >= 200 && status < 300) return 'text-green-500';
    if (status >= 300 && status < 400) return 'text-yellow-500';
    return 'text-red-500';
  };

  const renderData = () => {
    try {
      if (typeof response.data === 'string') {
        const parsed = JSON.parse(response.data);
        return JSON.stringify(parsed, null, 2);
      }
      return JSON.stringify(response.data, null, 2);
    } catch (e) {
      return response.data || 'No content';
    }
  };

  const renderHeaders = () => {
    if (!response.headers) return <div className="text-gray-500">No headers returned</div>;
    return (
      <div className="w-full border border-gray-800 rounded text-sm divide-y divide-gray-800">
        <div className="flex bg-[#161b22] font-semibold text-gray-300">
          <div className="w-1/3 px-4 py-2 border-r border-gray-800">Key</div>
          <div className="w-2/3 px-4 py-2">Value</div>
        </div>
        {Object.entries(response.headers).map(([key, value]) => (
          <div key={key} className="flex">
            <div className="w-1/3 px-4 py-2 border-r border-gray-800 font-mono text-xs text-gray-400">{key}</div>
            <div className="w-2/3 px-4 py-2 font-mono text-xs text-green-400/90 break-all">{value}</div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-[#0a0c10]">
      <div className="px-4 py-3 border-b border-gray-800 bg-[#161b22] flex flex-wrap items-center justify-between min-h-[56px] shrink-0">
        <h3 className="text-sm font-semibold text-gray-300">Response</h3>
        
        <div className="flex items-center space-x-3 text-xs">
          <div className={`flex items-center font-medium ${getStatusColor(response.status)} bg-gray-900/50 px-2 py-1 rounded border border-gray-800`}>
            Status: {response.status} {response.statusText}
          </div>
          
          <div className="flex items-center text-gray-400 bg-gray-900/50 px-2 py-1 rounded border border-gray-800">
            <Clock className="w-3 h-3 mr-1" />
            Time: <span className="text-green-400 ml-1 font-mono">{response.time} ms</span>
          </div>

          <div className="flex items-center text-gray-400 bg-gray-900/50 px-2 py-1 rounded border border-gray-800">
            Size: <span className="text-gray-300 ml-1 font-mono">{!response.size ? '0 B' : response.size < 1024 ? response.size + ' B' : (response.size/1024).toFixed(2) + ' KB'}</span>
          </div>

          {onClose && (
            <button onClick={onClose} className="text-gray-500 hover:text-white border-l border-gray-700 pl-3 ml-1 transition-colors">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex border-b border-gray-800 bg-[#0d1117] px-4 shrink-0">
        {['Body', 'Headers', 'Cookies', 'Raw'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === tab ? 'border-primary-500 text-primary-400' : 'border-transparent text-gray-500 hover:text-gray-300'}`}
          >
            {tab}
            {tab === 'Headers' && response.headers && <span className="ml-2 text-xs bg-gray-800 px-1.5 py-0.5 rounded text-gray-400">{Object.keys(response.headers).length}</span>}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-auto bg-[#0d1117] p-4 text-sm leading-relaxed">
        {activeTab === 'Body' && (
          <pre className={`w-full font-mono text-xs whitespace-pre-wrap ${isError ? 'text-red-400' : 'text-green-400/90'}`}>{renderData()}</pre>
        )}
        {activeTab === 'Headers' && renderHeaders()}
        {activeTab === 'Cookies' && <div className="text-gray-500 italic">Cookies are not currently extracted directly due to proxy limitations, but can be viewed in the set-cookie header.</div>}
        {activeTab === 'Raw' && (
          <pre className={`w-full font-mono text-xs whitespace-pre-wrap text-gray-400`}>HTTP/1.1 {response.status} {response.statusText}{'\n'}{Object.entries(response.headers || {}).map(([key, value]) => `${key}: ${value}`).join('\n')}{'\n\n'}{renderData()}</pre>
        )}
      </div>
    </div>
  );
};

export default ResponseViewer;
