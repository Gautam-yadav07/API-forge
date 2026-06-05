const Cookie = require('../models/Cookie');

const parseSetCookie = (headerStr, defaultDomain) => {
  if (!headerStr) return null;
  const parts = headerStr.split(';');
  const firstPart = parts[0].trim();
  const eqIdx = firstPart.indexOf('=');
  if (eqIdx === -1) return null;
  
  const key = firstPart.substring(0, eqIdx).trim();
  const value = firstPart.substring(eqIdx + 1).trim();

  let domain = defaultDomain;
  let path = '/';
  let expires = null;

  for (let i = 1; i < parts.length; i++) {
    const attribute = parts[i].trim();
    if (!attribute) continue;
    const eq = attribute.indexOf('=');
    let name = attribute.toLowerCase();
    let val = '';
    
    if (eq !== -1) {
      name = attribute.substring(0, eq).trim().toLowerCase();
      val = attribute.substring(eq + 1).trim();
    }

    if (name === 'domain' && val) {
      // Remove leading dot to normalize subdomain matching
      domain = val.toLowerCase().replace(/^\./, '');
    } else if (name === 'path' && val) {
      path = val;
    } else if (name === 'expires' && val) {
      try {
        expires = new Date(val);
      } catch (e) {}
    } else if (name === 'max-age' && val) {
      const maxAge = parseInt(val, 10);
      if (!isNaN(maxAge)) {
        expires = new Date(Date.now() + maxAge * 1000);
      }
    }
  }

  return { key, value, domain, path, expires };
};

const getCookieHeaderStr = async (url, workspaceId) => {
  if (!workspaceId) return '';
  try {
    const urlObj = new URL(url);
    const urlHost = urlObj.hostname.toLowerCase();
    
    // Find all cookies for this workspace
    const cookies = await Cookie.find({ workspaceId });
    const now = new Date();

    const matchedCookies = cookies.filter(c => {
      // Clean up expired cookies on the fly
      if (c.expires && c.expires < now) {
        Cookie.deleteOne({ _id: c._id }).exec();
        return false;
      }
      
      const cookieDomain = c.domain.toLowerCase();
      if (cookieDomain === urlHost) return true;
      if (urlHost.endsWith('.' + cookieDomain)) return true;
      return false;
    });

    if (matchedCookies.length === 0) return '';
    return matchedCookies.map(c => `${c.key}=${c.value}`).join('; ');
  } catch (error) {
    console.error('Error constructing cookie header:', error);
    return '';
  }
};

const saveCookies = async (url, setCookieHeaders, workspaceId) => {
  if (!workspaceId || !setCookieHeaders) return;
  
  // setCookieHeaders can be a string or an array of strings
  const headersArray = Array.isArray(setCookieHeaders) ? setCookieHeaders : [setCookieHeaders];
  
  try {
    const urlObj = new URL(url);
    const defaultDomain = urlObj.hostname.toLowerCase();
    const now = new Date();

    for (const header of headersArray) {
      const parsed = parseSetCookie(header, defaultDomain);
      if (!parsed) continue;

      const { key, value, domain, path, expires } = parsed;

      // Delete cookie if value is empty or expires is in the past
      if (!value || (expires && expires < now)) {
        await Cookie.deleteOne({ workspaceId, domain, key });
        continue;
      }

      // Upsert cookie
      await Cookie.findOneAndUpdate(
        { workspaceId, domain, key },
        { value, expires, path },
        { upsert: true, new: true }
      );
    }
  } catch (error) {
    console.error('Error saving cookies:', error);
  }
};

module.exports = {
  getCookieHeaderStr,
  saveCookies
};
