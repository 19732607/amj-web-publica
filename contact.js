(() => {
  if (new URLSearchParams(window.location.search).get('utm_source') === 'instagram') {
    window.location.replace('/contratar.html' + window.location.search);
    return;
  }
  const pixelId = '3Ea2Mdfep8rw6jQLfJjPEC';
  let pixelLoaded = false;
  const enableMeasurement = () => {
    if (pixelLoaded) return;
    pixelLoaded = true;
    window.oaiq = window.oaiq || function () { (window.oaiq.q = window.oaiq.q || []).push(arguments); };
    window.oaiq('consent', false);
    window.oaiq('init', {pixelId});
    window.oaiq('consent', true);
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://bzrcdn.openai.com/sdk/oaiq.min.js';
    document.head.appendChild(script);
  };
  const track = (name, props) => {
    if (window.plausible) window.plausible(name, props ? {props} : undefined);
  };

  document.querySelectorAll('a[href^="tel:"]').forEach((link) => {
    link.addEventListener('click', () => track('PhoneClicked'));
  });
  document.querySelectorAll('a[href^="mailto:"]').forEach((link) => {
    link.addEventListener('click', () => track('EmailClicked'));
  });
  document.querySelectorAll('.lang-switch a').forEach((link) => {
    link.addEventListener('click', () => track('LanguageSelected', {language: link.lang || link.textContent.trim()}));
  });
  document.querySelectorAll('.button[href^="#contact"]').forEach((link) => {
    link.addEventListener('click', () => track('ProposalCtaClicked'));
  });

  // Las solicitudes entran en el servidor de AMJ. Un reintento del mismo envío lleva la misma referencia y no se guarda dos veces.
  const sendToAmj = async (form, data) => {
    try {
      form.dataset.envio = form.dataset.envio || crypto.randomUUID();
      const body = {...Object.fromEntries([...data].filter(([, value]) => typeof value === 'string')), envio_id: form.dataset.envio};
      const response = await fetch('https://biwjrbcfupmbpoxnrolt.supabase.co/functions/v1/amj-contacto-web', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body), signal: AbortSignal.timeout(12000)});
      return response.ok && (await response.json()).ok === true;
    } catch {
      return false;
    }
  };

  document.querySelectorAll('.contact-form').forEach((form) => {
    const campaignFields = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];
    const query = new URLSearchParams(window.location.search);
    const attribution = {};
    for (const field of campaignFields) {
      const value = query.get(field);
      if (value && value.length <= 120) attribution[field] = value;
    }
    try {
      if (Object.keys(attribution).length) sessionStorage.setItem('amj_campaign', JSON.stringify(attribution));
    } catch { /* Browsers can disable storage; the form remains usable. */ }
    const measurementConsent = form.querySelector('.measurement-consent input');
    measurementConsent?.addEventListener('change', () => {
      if (measurementConsent.checked) {
        if (pixelLoaded) window.oaiq('consent', true);
        else enableMeasurement();
      }
      else if (pixelLoaded) window.oaiq('consent', false);
    });
    let started = false;
    form.addEventListener('input', () => {
      if (!started) {
        started = true;
        track('ContactFormStarted');
      }
    });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      if (form.querySelector('[name="customer_type"]')?.value === 'Particular') {
        const query = new URLSearchParams();
        try { const saved = JSON.parse(sessionStorage.getItem('amj_campaign') || '{}');
          for (const key of ['utm_source', 'utm_campaign']) if (saved[key]) query.set(key, saved[key]); } catch {}
        window.location.assign('/contratar.html' + (query.size ? '?' + query : ''));
        return;
      }
      const button = form.querySelector('.form-submit');
      const status = form.querySelector('.form-status');
      const defaultLabel = button.textContent;
      button.disabled = true;
      button.textContent = form.dataset.sending;
      status.className = 'form-status';
      status.textContent = '';
      try {
        const data = new FormData(form);
        try {
          const saved = JSON.parse(sessionStorage.getItem('amj_campaign') || '{}');
          for (const field of campaignFields) {
            if (typeof saved[field] === 'string' && saved[field].length <= 120) data.set(field, saved[field]);
          }
        } catch { /* A disabled browser store must not block a request. */ }
        if (!(await sendToAmj(form, data))) {
          // Reserva: si el servidor de AMJ no lo guarda, la solicitud sale por el canal anterior y no se pierde.
          const response = await fetch(form.action, {method: 'POST', body: data, headers: {Accept: 'application/json'}});
          if (!response.ok) throw new Error('Submission failed');
        }
        delete form.dataset.envio;
        const optedIn = measurementConsent?.checked;
        form.reset();
        if (measurementConsent) measurementConsent.checked = optedIn;
        track('ContactFormCompleted');
        if (optedIn && pixelLoaded) {
          window.oaiq('measure', 'lead_created', {type: 'customer_action'});
        }
        status.classList.add('is-success');
        status.textContent = form.dataset.success;
      } catch (error) {
        track('ContactFormError');
        status.classList.add('is-error');
        status.textContent = form.dataset.error;
      } finally {
        button.disabled = false;
        button.textContent = defaultLabel;
      }
    });
  });
})();
