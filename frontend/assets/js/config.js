/* ============================================================
   Campus Ledger — runtime config
   The frontend is a static site that can be deployed separately
   from the backend (e.g. Netlify + Render). This lets anyone
   point the deployed site at their own backend URL without
   rebuilding anything.
   ============================================================ */
(function(){
  const DEFAULT_API_URL = 'http://localhost:5000';

  function getApiUrl(){
    return localStorage.getItem('API_URL') || DEFAULT_API_URL;
  }
  function setApiUrl(url){
    localStorage.setItem('API_URL', url.replace(/\/+$/,''));
  }

  window.APP_CONFIG = { getApiUrl, setApiUrl, DEFAULT_API_URL };
})();
