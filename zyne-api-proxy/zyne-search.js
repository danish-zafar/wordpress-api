console.log("Zyne Search script loaded!", ZyneApi);
// Example: call your custom API endpoint
fetch(ZyneApi.endpoint, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-WP-Nonce': ZyneApi.nonce
  },
  body: JSON.stringify({ filter: '123 Main St' })
})
  .then(res => res.json())
  .then(data => console.log('API Response:', data))
  .catch(err => console.error(err));


  (function () {
  const input = document.getElementById('zyne-search-input');
  const suggestions = document.getElementById('zyne-suggestions');

  if (!input) return;

  function debounce(fn, delay) {
    let t;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  async function searchAPI(q) {
    if (!q || q.length < 2) { // minimum chars
      suggestions.innerHTML = '';
      return;
    }

    try {
      const res = await fetch(ZyneApi.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-WP-Nonce': ZyneApi.nonce
        },
        body: JSON.stringify({ filter: q })
      });
      if (!res.ok) {
        suggestions.innerHTML = '<div class="zyne-error">Search error</div>';
        return;
      }
      const data = await res.json();
      renderSuggestions(data.response || []);
    } catch (err) {
      suggestions.innerHTML = '<div class="zyne-error">Network error</div>';
      console.error(err);
    }
  }

  function renderSuggestions(items) {
    if (!items.length) {
      suggestions.innerHTML = '<div class="zyne-nores">No results</div>';
      return;
    }
    suggestions.innerHTML = items.map(item => {
      // use data-account attribute so we can redirect
      return `<div class="zyne-item" data-account="${encodeURIComponent(item.account)}" data-address="${encodeURIComponent(item.site_address)}">
                <div class="zyne-item-address">${escapeHtml(item.site_address)}</div>
                <div class="zyne-item-county">${escapeHtml(item.county || '')} • $${item.total_appraised_value || 'N/A'}</div>
              </div>`;
    }).join('');
  }

  function escapeHtml(text) {
    if (!text) return '';
    return text.replace(/[&<>"']/g, function (m) {
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]);
    });
  }

  suggestions.addEventListener('click', function (e) {
    let target = e.target;
    while (target && !target.classList.contains('zyne-item')) {
      target = target.parentElement;
    }
    if (!target) return;
    const account = target.getAttribute('data-account');
    const address = target.getAttribute('data-address');
    // Redirect to address details page with query param (account)
    // Example: /address-details/?account=R000075265
    const detailsUrl = `${ZyneApi.siteUrl}/address-details/?account=${account}&address=${address}`;
    window.location.href = detailsUrl;
  });

  input.addEventListener('input', debounce(function (e) {
    const q = e.target.value.trim();
    searchAPI(q);
  }, 350));
})();


