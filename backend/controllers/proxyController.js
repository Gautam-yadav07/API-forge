// Proxy and Cookie Controller

const axios = require('axios');
const FormData = require('form-data');
const Cookie = require('../models/Cookie');
const { validateObjectId } = require('../utils/validation');

const buildAxiosConfig = (config, files) => {
  const { url, method, auth, headers, queryParams, bodyType, body, formData, urlencoded, throttleDelay } = config;

  if (!url) {
    throw new Error('URL is required');
  }

  let targetUrl = url.trim();
  if (!/^https?:\/\//i.test(targetUrl)) {
    targetUrl = 'http://' + targetUrl;
  }

  let headersObject = {};
  if (headers && Array.isArray(headers)) {
    headers.forEach((h) => {
      if (h.enabled !== false && h.key) headersObject[h.key.toLowerCase()] = h.value;
    });
  }

  let paramsObject = {};
  if (queryParams && Array.isArray(queryParams)) {
    queryParams.forEach((q) => {
      if (q.enabled !== false && q.key) paramsObject[q.key] = q.value;
    });
  }

  if (auth && auth.type !== 'none') {
    if (auth.type === 'bearer' && auth.bearerToken) {
      headersObject['authorization'] = `Bearer ${auth.bearerToken}`;
    } else if (auth.type === 'basic' && auth.basicUsername && auth.basicPassword) {
      const credentials = Buffer.from(`${auth.basicUsername}:${auth.basicPassword}`).toString('base64');
      headersObject['authorization'] = `Basic ${credentials}`;
    } else if (auth.type === 'apikey' && auth.apiKeyKey && auth.apiKeyValue) {
      if (auth.apiKeyAddTo === 'header') {
        headersObject[auth.apiKeyKey.toLowerCase()] = auth.apiKeyValue;
      } else {
        paramsObject[auth.apiKeyKey] = auth.apiKeyValue;
      }
    }
  }

  let parsedBody = undefined;
  
  if (method !== 'GET' && method !== 'HEAD') {
    if (bodyType === 'json') {
      try {
        parsedBody = typeof body === 'string' ? JSON.parse(body) : body;
        headersObject['content-type'] = 'application/json';
      } catch (e) {
        parsedBody = body; 
      }
    } else if (bodyType === 'xml' || bodyType === 'html' || bodyType === 'raw') {
      parsedBody = body;
      if (bodyType === 'xml') headersObject['content-type'] = 'application/xml';
      else if (bodyType === 'html') headersObject['content-type'] = 'text/html';
      else headersObject['content-type'] = 'text/plain';
    } else if (bodyType === 'urlencoded') {
      const params = new URLSearchParams();
      if (Array.isArray(urlencoded)) {
        urlencoded.forEach(item => {
          if (item.enabled !== false && item.key) params.append(item.key, item.value);
        });
      }
      parsedBody = params.toString();
      headersObject['content-type'] = 'application/x-www-form-urlencoded';
    } else if (bodyType === 'form-data') {
      const form = new FormData();
      if (Array.isArray(formData)) {
        formData.forEach((item) => {
          if (item.enabled !== false && item.key) {
            if (item.type === 'file' && files) {
              const fileToUpload = files.find(f => f.fieldname === item.key);
              if (fileToUpload) {
                form.append(item.key, fileToUpload.buffer, {
                  filename: fileToUpload.originalname,
                  contentType: fileToUpload.mimetype
                });
              }
            } else {
              form.append(item.key, item.value || '');
            }
          }
        });
      }
      parsedBody = form;
      const formHeaders = form.getHeaders();
      Object.keys(formHeaders).forEach(key => {
        headersObject[key.toLowerCase()] = formHeaders[key];
      });
    }
  }

  return { url: targetUrl, method: method || 'GET', headersObject, paramsObject, parsedBody, throttleDelay };
};

const { getCookieHeaderStr, saveCookies } = require('../utils/cookieJar');

const executeRequest = async (req, res) => {
  let config = req.body;
  if (req.body.config) {
    try {
      config = JSON.parse(req.body.config);
    } catch (e) {
      console.error('Error parsing config', e);
    }
  }

  let workspaceId = req.body.workspaceId;
  if (!workspaceId && req.body.config) {
    try {
      const parsedConfig = JSON.parse(req.body.config);
      workspaceId = parsedConfig.workspaceId;
    } catch (e) {}
  }

  let axiosParams;
  try {
    axiosParams = buildAxiosConfig(config, req.files);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }

  const { url, method, headersObject, paramsObject, parsedBody, throttleDelay } = axiosParams;

  if (workspaceId) {
    const cookieHeader = await getCookieHeaderStr(url, workspaceId);
    if (cookieHeader) {
      if (headersObject['cookie']) {
        headersObject['cookie'] = `${headersObject['cookie']}; ${cookieHeader}`;
      } else {
        headersObject['cookie'] = cookieHeader;
      }
    }
  }

  if (throttleDelay) {
    await new Promise(resolve => setTimeout(resolve, throttleDelay));
  }

  const startTime = new Date().getTime();

  try {
    const response = await axios({
      url,
      method,
      headers: headersObject,
      params: paramsObject,
      data: parsedBody,
      validateStatus: () => true,
      maxRedirects: 5,
    });

    const endTime = new Date().getTime();
    const time = endTime - startTime;

    const setCookieHeader = response.headers['set-cookie'];
    if (setCookieHeader && workspaceId) {
      await saveCookies(url, setCookieHeader, workspaceId);
    }

    res.json({
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
      data: response.data,
      time,
      size: JSON.stringify(response.data)?.length || 0,
    });
  } catch (error) {
    const endTime = new Date().getTime();
    
    const setCookieHeader = error.response?.headers?.['set-cookie'];
    if (setCookieHeader && workspaceId) {
      await saveCookies(url, setCookieHeader, workspaceId);
    }

    res.json({
      status: error.response?.status || 500,
      statusText: error.response?.statusText || 'Internal Server Error',
      headers: error.response?.headers || {},
      data: error.response?.data || error.message,
      time: endTime - startTime,
      size: 0,
    });
  }
};

const executeLoadTest = async (req, res) => {
  let config = req.body;
  if (req.body.config) {
    try { config = JSON.parse(req.body.config); } catch (e) {}
  }

  let workspaceId = req.body.workspaceId;
  if (!workspaceId && req.body.config) {
    try {
      const parsedConfig = JSON.parse(req.body.config);
      workspaceId = parsedConfig.workspaceId;
    } catch (e) {}
  }

  const iterations = parseInt(config.iterations) || 10;
  const concurrency = parseInt(config.concurrency) || 5;

  let axiosParams;
  try {
    axiosParams = buildAxiosConfig(config, req.files);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }

  const { url, method, headersObject, paramsObject, parsedBody } = axiosParams;

  if (workspaceId) {
    const cookieHeader = await getCookieHeaderStr(url, workspaceId);
    if (cookieHeader) {
      if (headersObject['cookie']) {
        headersObject['cookie'] = `${headersObject['cookie']}; ${cookieHeader}`;
      } else {
        headersObject['cookie'] = cookieHeader;
      }
    }
  }

  let completedCount = 0;
  let successCount = 0;
  let failCount = 0;
  const times = [];
  const errors = [];

  const executeTask = async () => {
    const start = new Date().getTime();
    try {
      const response = await axios({
        url,
        method,
        headers: headersObject,
        params: paramsObject,
        data: parsedBody,
        validateStatus: () => true,
        maxRedirects: 5,
      });
      const time = new Date().getTime() - start;
      times.push(time);
      if (response.status >= 200 && response.status < 400) {
        successCount++;
      } else {
        failCount++;
      }
    } catch (err) {
      const time = new Date().getTime() - start;
      times.push(time);
      failCount++;
      errors.push(err.message);
    }
  };

  const pool = new Set();
  const queue = Array(iterations).fill(0);

  const loop = async () => {
    while (queue.length > 0) {
      queue.pop();
      const task = executeTask();
      pool.add(task);
      task.finally(() => pool.delete(task));
      if (pool.size >= concurrency) {
        await Promise.race(pool);
      }
    }
  };

  await loop();
  await Promise.all(pool);

  const minTime = times.length ? Math.min(...times) : 0;
  const maxTime = times.length ? Math.max(...times) : 0;
  const avgTime = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;

  res.json({
    totalRequests: iterations,
    successCount,
    failCount,
    minTime,
    maxTime,
    avgTime,
    times,
    errors: [...new Set(errors)]
  });
};

const getWorkspaceCookies = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    if (!validateObjectId(workspaceId)) {
      return res.status(400).json({ message: 'Invalid Workspace ID format' });
    }
    const cookies = await Cookie.find({ workspaceId }).sort({ domain: 1, key: 1 });
    res.json(cookies);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteWorkspaceCookie = async (req, res) => {
  try {
    const { workspaceId, name } = req.params;
    if (!validateObjectId(workspaceId)) {
      return res.status(400).json({ message: 'Invalid Workspace ID format' });
    }
    await Cookie.deleteOne({ workspaceId, key: name });
    res.json({ message: 'Cookie deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const clearWorkspaceCookies = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    if (!validateObjectId(workspaceId)) {
      return res.status(400).json({ message: 'Invalid Workspace ID format' });
    }
    await Cookie.deleteMany({ workspaceId });
    res.json({ message: 'All cookies cleared successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  executeRequest,
  executeLoadTest,
  getWorkspaceCookies,
  deleteWorkspaceCookie,
  clearWorkspaceCookies
};
