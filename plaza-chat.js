/* Lala Plaza shared chat widget (all pages). Included once per page: <script defer src="plaza-chat.js?v=..."></script>
   - One AI backend: POST /api/chat on the lala-plaza-chat Worker (Workers AI, free plan, gated by AI_CHAT=off|on).
   - While the AI is off, busy or out of free quota, the helper gives preset answers (never invented).
   - Each page shows a helper persona name. Every persona is the store's AI assistant, never presented as a human.
   - Core HQ bots (Echo, Ara): config slots below stay null until Peter provides their links. */
(function () {
  'use strict';
  if (window.LalaChat) return; // exactly one widget per page
  var EMAIL = 'lalaayen@lalaayenglobalplaza.com';
  var AMB_EMAIL = 'lalaayen@lalaayenglobalplaza.com';
  var VERSION = '20261113a';

  // ===== Helper personas (display name + greeting; the Worker adds a matching one-line persona to the AI prompt) =====
  // coreHqEndpoint: leave null. When Peter gives a real Core HQ bot link, route it through the Worker (a same-origin
  // /api/... path) and put that path here. Never put API keys or tokens in this file.
  var PERSONAS = {
    ethan:  { name: 'Ethan',  greeting: "Hi, I'm Ethan", coreHqEndpoint: null },
    toby:   { name: 'Toby',   greeting: "Hi, I'm Toby", coreHqEndpoint: null },
    gemini: { name: 'Gemini', greeting: "Hi, I'm Gemini", coreHqEndpoint: null },
    // Echo is also a real Core HQ bot. Until its link is connected, this page helper uses the shared Plaza AI.
    echo:   { name: 'Echo',   greeting: "Hi, I'm Echo", coreHqEndpoint: null /* TODO: Echo's Core HQ endpoint from Peter */ },
    mira:   { name: 'Mira',   greeting: "Hi, I'm Mira", coreHqEndpoint: null },
    peter:  { name: 'Peter',  greeting: "Hi, I'm Peter", coreHqEndpoint: null },
    // Party Shop helpers (updated flyer): Gerio = AI Creative Artist, hosts the Party Shop page; Verio = AI Video Creator (video items).
    gerio:  { name: 'Gerio',  greeting: "Hi, I'm Gerio", coreHqEndpoint: null },
    verio:  { name: 'Verio',  greeting: "Hi, I'm Verio", coreHqEndpoint: null },
    // Ara hosts the Custom Portrait Studio. Until her Core HQ link is connected (CORE_HQ.ara below), she uses the shared Plaza AI.
    ara:    { name: 'Ara',    greeting: "Hi, I'm Ara", coreHqEndpoint: null },
    // Store-page shopping helpers (Arlene, Oct 30): Atlas and Jem show on Global Shop, Lingerie, Gym & Sports, Temple,
    // Wonderland, Pet Paradise and DIY & Craft. Toby stays admin-only and is not shown on any public page.
    atlas:  { name: 'Atlas',  greeting: "Hi, I'm Atlas", coreHqEndpoint: null },
    jem:    { name: 'Jem',    greeting: "Hi, I'm Jem", coreHqEndpoint: null }
  };
  // Other Core HQ bots that are not page helpers yet.
  var CORE_HQ = { ara: { name: 'Ara', endpoint: null /* TODO: Ara's Core HQ endpoint from Peter */ } };

  // Page -> helper. Rotates Ethan, Toby, Gemini, Echo, Mira, Peter across the Plaza in sidebar order.
  var ROTATION = ['ethan', 'atlas', 'jem', 'echo', 'mira', 'peter']; // Toby is admin-only
  var PAGE_PERSONA = {
    'home': 'ethan', 'global-shop': 'atlas', 'lingerie': 'jem', 'gym-sports': 'atlas', 'temple': 'jem', 'wonderland': 'atlas',
    'pet-paradise': 'jem', 'author-bookstore': 'atlas', 'preloved-books': 'jem', 'thrift-store': 'atlas', 'affiliate-marketing': 'atlas',
    'lala-merchants': 'jem', 'diy-craft': 'atlas', 'party-shop': 'gerio', 'western': 'atlas', 'fashions': 'jem', 'costume-world': 'atlas', 'creative-studio': 'echo', 'portrait-studio': 'ara',
    'shipping': 'mira', 'returns': 'peter', 'terms': 'ethan', 'privacy': 'atlas', 'ambassador': 'mira'
  };
  // Two-helper store pages: Atlas + Jem cards ([data-chat-persona]); the page host above alternates between them.
  // Two-helper studio pages: Creative Studio = Echo (host, created the studio) + Verio; Custom Portrait Studio = Ara (host) + Gerio.
  // The second helper opens from a [data-chat-persona] button on the page.
  // Optional extra greeting line per page (Echo created the Creative Studio, so Echo hosts it).
  var PAGE_INTRO = { 'creative-studio': ' I created the Creative Studio and guide you through videos and creative projects.', 'ambassador': ' I can help you hire Lala Ayen as a brand ambassador. I will first learn about your business, one question at a time, before any review video is made.' };
  var PERSONA_INTRO = { gerio: " I'm the AI Creative Artist: portraits, posters, invitations, cards and photo edits.", verio: " I'm the AI Video Creator: promotional videos, video greetings, animated greetings, slideshows and social media videos.", ara: " I'm the Custom Portrait Studio guide: portrait styles, prices and how to order.", atlas: " I help you find products, compare items, and answer sizing, shipping and returns questions.", jem: " I help with product ideas, gift picks, sizes, shipping and returns." };
  var PERSONA_TITLE = { ara: 'Queen of All Designers 👑' }; // optional title shown under the name in the chat header (Arlene, Oct 30)
  var ROTATE_BY_DAY = false; // true = shift every page's helper by one name each day

  var PAGES = {
    'index.html': ['home', 'Plaza Home'], '': ['home', 'Plaza Home'],
    'LALA_AYEN_GLOBAL_SHOP_MARK1.html': ['global-shop', 'Global Shop'], 'LALA_LINGERIE_MARK1.html': ['lingerie', 'Lingerie Boutique'], 'LALA_AYEN_PERSONALIZED_SONGS.html': ['personalized-songs', 'Personalized Songs'],
    'LALA_GYM_SPORTS_MARK1.html': ['gym-sports', 'Gym & Sports'], 'LALA_TEMPLE_MARK1.html': ['temple', 'Temple'],
    'LALA_WONDERLAND_MARK1.html': ['wonderland', 'Wonderland'], 'LALA_PET_PARADISE_MARK1.html': ['pet-paradise', 'Pet Paradise'],
    'LALA_AYEN_AUTHOR_BOOKSTORE_MARK1.html': ['author-bookstore', 'Author Bookstore'], 'PRELOVED_BOOKSTORE_MARK1.html': ['preloved-books', 'Preloved Bookstore'],
    'LALA_IRON_THRIFT_STORE_MARK1.html': ['thrift-store', 'Iron Thrift Store'], 'LALA_AYEN_AFFILIATE_MARKETING_MARK1.html': ['affiliate-marketing', 'Affiliate Marketing'],
    'LALA_AYEN_MERCHANTS_MARK1.html': ['lala-merchants', 'Merchants'], 'LALA_AYEN_DIY_CRAFT_MARK1.html': ['diy-craft', 'DIY & Craft'],
    'LALA_PARTY_SHOP_MARK1.html': ['party-shop', 'Party Shop'], 'LALA_COWGIRL_COWBOY_WORLD_MARK1.html': ['western', 'Cowgirl & Cowboy World'], 'LALA_AYEN_FASHIONS_MARK1.html': ['fashions', 'LALA AYEN Fashions'], 'LALA_AYEN_COSTUME_WORLD_MARK1.html': ['costume-world', 'Costume World'], 'creative-studio.html': ['creative-studio', 'Creative Studio'],
    'custom-portrait-studio.html': ['portrait-studio', 'Portrait Studio'], 'ambassador.html': ['ambassador', 'Brand Ambassador'], 'shipping.html': ['shipping', 'Shipping'],
    'returns.html': ['returns', 'Returns'], 'terms.html': ['terms', 'Terms'], 'privacy.html': ['privacy', 'Privacy']
  };
  // Works with or without the .html extension (Cloudflare can serve /page for /page.html).
  var file = decodeURIComponent(location.pathname.split('/').pop() || '').replace(/\.html?$/i, '');
  var page = PAGES[file ? file + '.html' : ''] || ['home', 'Lala Plaza'];
  var pageId = page[0];
  var personaId = (Object.prototype.hasOwnProperty.call(PAGE_PERSONA, pageId) && PAGE_PERSONA[pageId]) || 'ethan';
  if (ROTATE_BY_DAY) { var day = Math.floor(Date.now() / 864e5); personaId = ROTATION[(ROTATION.indexOf(personaId) + day) % ROTATION.length]; }
  function subFor(id) { return Object.prototype.hasOwnProperty.call(PERSONA_TITLE, id) ? PERSONA_TITLE[id] + ' · ' + page[1] : page[1] + ' helper'; }
  var persona = Object.prototype.hasOwnProperty.call(PERSONAS, personaId) ? PERSONAS[personaId] : PERSONAS.ethan;

  // ===== Preset answers (used when the AI is off, and as fallback) =====
  var SHOP = [['How can I buy an item?','Tap "＋ Add to Cart" on any product (choose size or color if asked). Open the 🛒 Cart at the top of the page. US orders use Pay with Square (US); international orders use PayPal, which is live at checkout. One cart works across the whole Plaza.'],['How can I pay?',"US orders are paid on Square's secure checkout page in US dollars. International (non-US) buyers pay with PayPal, which is live at checkout. Your card details are entered with Square or PayPal and never reach our website."],['Do you ship outside the US?','Yes. We ship to US and international addresses. Free shipping is built into the product prices on eligible items. Duties or taxes for international orders (if any) are the buyer\'s responsibility unless noted at checkout.'],['How long does shipping take?','Free shipping is built into the product prices on eligible items for US and international orders. Official estimates, not guarantees: most orders arrive in about 7 to 14 business days, including 1 to 3 business days of processing. Items from US warehouses usually arrive in about 3 to 8 business days. Each product page shows its own estimate. Delivery can take longer during holidays or carrier delays.'],['Where is my order?','Email lalaayen@lalaayenglobalplaza.com with your order number (it is on your Square receipt) and we will check the status for you.'],['Can I return an item?','Yes. Returns are free for any item, including lingerie, for any reason, within 14 days of delivery. Email lalaayen@lalaayenglobalplaza.com with your order number, the item and the reason. We email you a free prepaid return label; ship the item to the address on that label (it may be a supplier or partner warehouse). Refunds go back to your original payment method.'],['It does not fit. Can I exchange it?','Yes. Request a free return (within 14 days of delivery) and place a new order for the size you need, or email lalaayen@lalaayenglobalplaza.com and we will help you choose.'],['My item arrived damaged or wrong.','Sorry about that! Email lalaayen@lalaayenglobalplaza.com with your order number and photos of the item and the package. We will send a replacement or a refund, whichever you prefer.'],['Can I cancel my order?','Yes, before it ships. Email lalaayen@lalaayenglobalplaza.com as soon as possible with your order number. After it ships, you can use our free 14-day returns.'],['Is the lingerie shop for adults only?','Yes. The Lingerie Boutique is for adults 18 and older only.'],['Can I ask about sizes or availability?','Yes. Email lalaayen@lalaayenglobalplaza.com with the product name and your question.'],['How do star reviews work?','Customer reviews are coming soon. Ratings are never fabricated.']];
  // Keyword hints (EN/TL/ES) so a typed question can fall back to a preset answer.
  var KEYS = [[/(where is my order|track|status|nasaan|order ko|mi pedido|rastre|estado)/i,4],[/(cancel|kansel|i-cancel|cancelar)/i,8],[/(damage|broken|wrong|sira|mali|da[ñn]ad|equivocad|roto)/i,7],[/(return|refund|ibalik|isauli|balik|devol|reembolso)/i,5],[/(fit|size|exchange|kasya|sukat|palit|talla|cambio|cambiar)/i,6],[/(outside|international|philippines|pilipinas|canada|abroad|ibang bansa|internacional|fuera)/i,2],[/(how long|shipping|deliver|arrive|gaano katagal|dating|darating|env[ií]o|entrega|tarda|llega)/i,3],[/\b(pay|card|square|bayad|pago|pagar|tarjeta)\b/i,1],[/(18|adult|lingerie|matanda|adulto|lencer)/i,9],[/(review|rating|star|reseñ|opini)/i,11],[/(available|stock|availability|meron|mayroon|disponible)/i,10],[/\b(buy|order|cart|add|bumili|bili|comprar|carrito)\b/i,0]];
  // Topic presets for the homepage service buttons and the studio pages (Arlene's flyer prices).
  var TOPICS = {
    music: [['Where can I listen?', 'Listen using the Apple Music, Spotify, YouTube and SoundCloud links in the Music section of the Plaza Home page.'],
      ['Can I ask about a song?', 'Yes. Email ' + EMAIL + ' or use the contact form on the Plaza Home page.'],
      ['Where is Lala Ayen on TikTok?', 'The TikTok account is @lalaayenmusicartist.']],
    portraits: [['How much is a portrait?', 'Custom digital portraits: Individual $25, Couple $35, Family (up to 5 people) $45, Pet $30. Digital files only, nothing is shipped. Other styles: email us for a quote.'],
      ['How do I order a portrait?', 'On the Custom Portrait Studio page, tap "Request This Style" or scroll to the "Request Your Portrait" form, fill it in and press "Send Portrait Request". Your email app opens so you can attach your reference photo. We confirm the details and total by email before you pay.'],
      ['Can I use my own photo?', 'Yes. Send a clear photo by email with your order. Please never send passwords or card details.']],
    videos: [['How much does a video cost?', 'Promotional video packages: Starter $75, Professional $150, Premium Campaign from $300 (quote).'],
      ['How can I request a video?', 'Open the Creative Studio page or email ' + EMAIL + ' with your idea, length and deadline.'],
      ['Are the sample clips finished orders?', 'No. The sample clips show styles, not a finished customer video.']],
    books: [['Can I buy a book here?', 'The Author Bookstore and Preloved Bookstore are coming soon. Email ' + EMAIL + ' to ask about titles.'],
      ['Can I get a book trailer?', 'Yes. Ask about a promotional video in the Creative Studio or by email.']],
    'party-video': [['How much is a video greeting?', 'Custom Video Greeting (30s) is $24.99: birthday videos, holiday greetings, personalized messages or slideshow videos, delivered as a digital MP4 file.'],
      ['Is there a bundle with a video?', 'Yes. The Complete Party Design Bundle is $39.99: invitation, poster, cards and video.'],
      ['How do I order a video?', 'Tap "Email to request" on the video greeting and attach your photos and message to the email. We confirm the details and total by email, then you pay the agreed amount (signed-in customers) and receive your file.']],
    party: [['How much are custom invitations?', 'Party Creative Suite (digital designs): Birthday Invitation $7.99, Baby Shower $9.99, Graduation $9.99, Anniversary $9.99, Christening/Baptism $9.99, Quinceañera/Sweet 16 $12.99, Wedding Invitation $14.99.'],
      ['How much are cards and posters?', "Valentine's Card $5.99, Thank You Card $5.99, Holiday Card $5.99, Party Poster $14.99, Movie-Style Poster $19.99, Memorial Tribute $19.99, Fantasy Portrait (Party Suite) $9.99, Social Media Design $9.99, Video Greeting (30s) $24.99."],
      ['What bundles do you have?', 'Complete Party Design Bundle $39.99 (invitation, poster, cards and video). Also: Party Essentials $19.99, Birthday Deluxe $29.99, Wedding Memories $39.99, Family Celebration $39.99, Ultimate Creative $59.99. See each bundle on the Party Shop page.'],
      ['How do I order a design?', 'Tap "Email to request" on the design you want and attach your photos to the email. We confirm your design and total by email, then you pay the agreed amount (signed-in customers) and receive your files.'],
      ['What formats do I get?', 'Digital file (hi-res), print-ready PDF, video file (MP4) and multiple sizes for social media. All are digital: nothing is shipped.'],
      ['Do you sell balloons and party supplies?', 'Yes. The Party Shop now has number foil balloons, birthday banners, cake toppers and a foil fringe backdrop; tap + Add to Cart on the item. The Party Creative Suite (digital designs) is also available to order now.']],
    contact: [['How do I contact the Plaza?', 'Email ' + EMAIL + '. You can also prepare an email with the contact form on the Plaza Home page.']],
    ambassador: [['How do I hire Lala Ayen as my ambassador?', 'First I will learn about your business, one question at a time — name, what you do, your products or services, benefits, customers, what makes you special, and your photos or links. I will summarize it back for you to confirm. Only after that research does Lala Ayen record an honest talking-head video review. No review is made without that research first. Type your business name to get started, or email ' + AMB_EMAIL + '.'],
      ['What is Single vs Bundle?', 'Single is one poster or one video, posted once to TikTok, Facebook and Instagram. You get a copy and run it yourself. Bundle means you sit back and relax: you still get a copy, and Lala Ayen\'s team pushes it to all social media with a boost for one or two weeks. AI tool subscriptions and everyone\'s pay are already built into the price. Contact us for rates.'],
      ['How much does it cost?', 'Contact us for rates. Please share your name, business and email (and a phone number if you like) and Lala Ayen will follow up. Email ' + AMB_EMAIL + '. We never ask you to send card or ID details in chat.'],
      ['What is the promise and guarantee?', 'Lala Ayen: Songwriter. Musician. Artist. Author. Publisher. Producer. Content creator. Influencer. Promoter. Business owner. She runs Lala Ayen LLC. Promise: "We deliver a great service. We don\'t scam people." Guarantee: "If we don\'t deliver what we agreed, we fix it, and if we still can\'t, we give you your money back." Terms: one round of changes, payment before work begins, and no promise of sales. Reviews are honest.']]
  };
  var PAGE_TOPIC = { 'party-shop': 'party', 'creative-studio': 'videos', 'portrait-studio': 'portraits', 'author-bookstore': 'books', 'preloved-books': 'books', 'ambassador': 'ambassador' };

  function fallback(q) {
    var aboutThrift=pageId==='thrift-store'||/(thrift|iron thrift|trip store)/i.test(q);
    if(aboutThrift&&/(how long|shipping|deliver|arrive|ship|env[ií]o|entrega|free ship|dating|darating)/i.test(q)){
      return 'At the Lala Iron Thrift Store, US shipping is free on Thrift orders of $25 and up. This store is coming soon and is not taking orders yet. Other Plaza shops still include free shipping in the product price.';
    }
    for (var i = 0; i < KEYS.length; i++) if (KEYS[i][0].test(q)) return SHOP[KEYS[i][1]][1];
    if (/(portrait|larawan|retrato)/i.test(q)) return TOPICS.portraits[0][1];
    if (/(video|vid)/i.test(q)) return TOPICS.videos[0][1];
    if (/(video greeting|slideshow|greeting video|animated)/i.test(q)) return TOPICS['party-video'][0][1];
    if (/(invitation|invite|card|poster|bundle|imbitasyon|invitaci|tarjeta|banner)/i.test(q) && !/(ambassador|brand ambassador|single vs|hire lala)/i.test(q)) return TOPICS.party[0][1];
    if (/(ambassador|hire lala|promote my (business|brand|company)|brand ambassador)/i.test(q) && /(single|bundle|option|package)/i.test(q)) return TOPICS.ambassador[1][1];
    if (/(ambassador|hire lala|promote my (business|brand|company)|brand ambassador).*(cost|price|rate|how much|magkano|presyo)/i.test(q) || /(cost|price|rate|how much|magkano|presyo).*(ambassador|promot|advertise|advertise)/i.test(q)) return TOPICS.ambassador[2][1];
    if (/(ambassador|hire lala|promote my (business|brand|company)|brand ambassador)/i.test(q)) return TOPICS.ambassador[0][1];
    if (/(promise|guarantee|we don.t scam|refund you)/i.test(q) && pageId === 'ambassador') return TOPICS.ambassador[3][1];
    return 'Each product card shows its price, sizes and colors. For anything else, please email ' + EMAIL + ' (include your order number if you have one) and we will help you.';
  }

  // ===== AI (same backend for every persona) =====
  var preview = (function () { try { var u = new URL(location.href), t = u.searchParams.get('aichat');
    if (t && /^[A-Za-z0-9_-]{16,128}$/.test(t)) { sessionStorage.setItem('lala_ai_preview', t); u.searchParams.delete('aichat'); history.replaceState(null, '', u); }
    return sessionStorage.getItem('lala_ai_preview') || ''; } catch (e) { return ''; } })();
  function headers(extra) { var h = preview ? { 'x-lala-chat-preview': preview } : {}; for (var k in extra || {}) h[k] = extra[k]; return h; }
  var aiOn = null, hist = [];
  function aiCheck() {
    if (aiOn !== null) return Promise.resolve(aiOn);
    return fetch('/api/chat', { headers: headers(), credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (d) { return (aiOn = !!(d && d.enabled)); }).catch(function () { return (aiOn = false); });
  }
  function ask(q) {
    // A persona's own Core HQ endpoint (once Peter provides it) would be tried here first; until then everyone uses /api/chat.
    var url = persona.coreHqEndpoint || '/api/chat';
    return fetch(url, { method: 'POST', credentials: 'same-origin', headers: headers({ 'content-type': 'application/json' }),
      body: JSON.stringify({ message: q, history: hist.slice(-6), persona: personaId, page: pageId }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return r.ok && d.reply && !d.fallback ? String(d.reply) : ''; }); })
      .catch(function () { return ''; })
      .then(function (a) { if (!a) return { text: fallback(q), preset: true }; hist.push({ role: 'user', content: q }, { role: 'assistant', content: a }); hist = hist.slice(-6); return { text: a }; });
  }

  // ===== Widget =====
  var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'plaza-chat.css?v=' + VERSION; document.head.appendChild(css);
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var shade = el('div', 'lala-chat-shade'); shade.hidden = true;
  var panel = el('aside', 'lala-chat-panel'); panel.hidden = true; panel.id = 'lala-chat';
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-labelledby', 'lala-chat-name');
  var head = el('div', 'lala-chat-head'), who = el('div'), kicker = el('small', null, 'LALA PLAZA AI HELPER'), name = el('h2', null, persona.name);
  name.id = 'lala-chat-name'; var sub = el('span', 'lala-chat-sub', subFor(personaId));
  var x = el('button', 'lala-chat-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close chat');
  var avatar = el('span', 'lala-chat-avatar', persona.name.charAt(0));
  var log = el('div', 'lala-chat-log'); log.setAttribute('role', 'log'); log.setAttribute('aria-live', 'polite');
  var opts = el('div', 'lala-chat-options'); opts.setAttribute('aria-label', 'Quick questions');
  var form = el('form', 'lala-chat-form'); form.hidden = true;
  var input = el('input'); input.type = 'text'; input.maxLength = 500; input.required = true; input.autocomplete = 'off';
  input.placeholder = 'Ask ' + persona.name + ' a question…'; input.setAttribute('aria-label', 'Type your question');
  var send = el('button', null, 'Send'); send.type = 'submit';
  // Voice (free Web Speech API only; hidden when the browser does not support it)
  var Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  var canListen = typeof Rec === 'function';
  var canSpeak = typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance === 'function';
  var mic = null, listenFlag = null, rec = null, listening = false, speakOn = false, speaker = null;
  function stopSpeak() { if (canSpeak) { try { window.speechSynthesis.cancel(); } catch (err) {} } }
  function speak(text) {
    if (!speakOn || !canSpeak || !text || text === '…') return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = document.documentElement.lang || 'en-US';
      window.speechSynthesis.speak(u);
    } catch (err) {}
  }
  function stopListen() {
    listening = false;
    if (mic) { mic.setAttribute('aria-pressed', 'false'); mic.classList.remove('is-listening'); }
    if (listenFlag) listenFlag.classList.remove('is-on');
    if (rec) { try { rec.stop(); } catch (err) {} rec = null; }
  }
  function startListen() {
    if (!canListen || input.disabled) return;
    try {
      stopListen();
      rec = new Rec();
      rec.lang = document.documentElement.lang || 'en-US';
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;
      rec.onstart = function () {
        listening = true;
        mic.setAttribute('aria-pressed', 'true');
        mic.classList.add('is-listening');
        if (listenFlag) listenFlag.classList.add('is-on');
      };
      rec.onresult = function (ev) {
        var said = '';
        for (var i = ev.resultIndex; i < ev.results.length; i++) said += ev.results[i][0].transcript;
        said = said.replace(/^\s+|\s+$/g, '');
        if (said) input.value = said.slice(0, 500);
        var last = ev.results[ev.results.length - 1];
        if (last && last.isFinal && input.value.trim()) {
          stopListen();
          if (typeof form.requestSubmit === 'function') form.requestSubmit();
          else form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
        }
      };
      rec.onerror = function () { stopListen(); };
      rec.onend = function () { if (listening) stopListen(); };
      rec.start();
    } catch (err) { stopListen(); }
  }
  if (canListen) {
    listenFlag = el('div', 'lala-chat-listen');
    listenFlag.setAttribute('role', 'status');
    listenFlag.setAttribute('aria-live', 'polite');
    listenFlag.textContent = 'Listening… speak your question. Tap the mic to stop.';
    mic = el('button', 'lala-chat-mic', '🎤');
    mic.type = 'button';
    mic.setAttribute('aria-label', 'Speak your question');
    mic.setAttribute('aria-pressed', 'false');
    mic.title = 'Speak your question';
    mic.addEventListener('click', function () { if (listening) stopListen(); else startListen(); });
    form.append(listenFlag, input, mic, send);
  } else {
    form.append(input, send);
  }
  if (canSpeak) {
    speaker = el('button', 'lala-chat-speak', 'Sound off');
    speaker.type = 'button';
    speaker.setAttribute('aria-label', 'Read replies aloud');
    speaker.setAttribute('aria-pressed', 'false');
    speaker.title = 'Read replies aloud';
    speaker.addEventListener('click', function () {
      speakOn = !speakOn;
      speaker.setAttribute('aria-pressed', speakOn ? 'true' : 'false');
      speaker.textContent = speakOn ? 'Sound on' : 'Sound off';
      if (!speakOn) stopSpeak();
    });
  }
  var foot = el('div', 'lala-chat-foot'), note = el('p'), more = el('p');
  more.textContent = 'Live chat with our Core HQ team bots is coming soon.';
  var contactEmail = pageId === 'ambassador' ? AMB_EMAIL : EMAIL;
  var mail = el('a', null, pageId === 'ambassador' ? 'Email Lala Ayen ↗' : 'Email the Plaza ↗'); mail.href = 'mailto:' + contactEmail + '?subject=' + encodeURIComponent((pageId === 'ambassador' ? 'Ambassador inquiry' : 'Plaza question') + ' (' + page[1] + ')');
  foot.append(note, more, mail);
  who.append(kicker, name, sub);
  if (speaker) head.append(avatar, who, speaker, x);
  else head.append(avatar, who, x);
  panel.append(head, log, opts, form, foot);

  function setNote() {
    kicker.textContent = aiOn ? 'LALA PLAZA AI ASSISTANT' : 'LALA PLAZA HELPER';
    note.textContent = aiOn
      ? persona.name + ' is our AI shop assistant, not a human. AI can make mistakes; for orders, returns and refunds, email us.'
      : persona.name + ' is our store helper. Right now ' + persona.name + ' gives preset answers (not a live person or live AI). For anything else, email us.';
  }
  function line(from, text) {
    var p = el('p', 'lala-chat-msg ' + (from === 'you' ? 'from-you' : 'from-bot')); var b = el('strong', null, from === 'you' ? 'You' : persona.name);
    var t = el('span', null, text); p.append(b, t); log.append(p); log.scrollTop = log.scrollHeight; return t;
  }
  function greet() {
    var intro = PERSONA_INTRO[personaId] || PAGE_INTRO[pageId] || '';
    var notice = ' This conversation may be recorded or logged for quality so our team can follow up.';
    return persona.greeting + (aiOn ? ", Lala Plaza's AI shop assistant (not a human)." + intro + notice + ' Tap a question below or type your own.' : ', your Lala Plaza helper.' + intro + notice + ' Tap a question below.');
  }
  var pagePersonaId = personaId;
  function setPersona(id) { // a button can open the chat with another helper (e.g. Verio for the Party Creative Suite)
    if (id === personaId) return; personaId = id; persona = PERSONAS[id]; hist = [];
    name.textContent = persona.name; sub.textContent = subFor(id); avatar.textContent = persona.name.charAt(0); input.placeholder = 'Ask ' + persona.name + ' a question…';
  }
  var lastFocus = null;
  function open(o) {
    var topic = o && o.topic && Object.prototype.hasOwnProperty.call(TOPICS, o.topic) ? o.topic : PAGE_TOPIC[pageId];
    setPersona(o && o.persona && Object.prototype.hasOwnProperty.call(PERSONAS, o.persona) ? o.persona : pagePersonaId);
    lastFocus = document.activeElement; log.replaceChildren(); opts.replaceChildren(); hist = [];
    setNote();
    line('bot', greet());
    var list = (topic ? TOPICS[topic] : []).concat(topic && topic !== 'contact' ? SHOP.slice(0, 4) : SHOP);
    list.forEach(function (qa) { var b = el('button', null, qa[0]); b.type = 'button'; b.addEventListener('click', function () { line('you', qa[0]); line('bot', qa[1]); speak(qa[1]); }); opts.append(b); });
    shade.hidden = false; panel.hidden = false; x.focus();
    aiCheck().then(function (on) { setNote(); form.hidden = !on; if (log.children.length === 1) log.firstChild.lastChild.textContent = greet(); });
  }
  function close() { stopListen(); stopSpeak(); panel.hidden = true; shade.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  x.addEventListener('click', close); shade.addEventListener('click', close);
  document.addEventListener('keydown', function (e) {
    if (panel.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') { var n = panel.querySelectorAll('a[href],button:not([disabled]),input:not([disabled])'), f = n[0], l = n[n.length - 1];
      if (e.shiftKey && document.activeElement === f) { e.preventDefault(); l.focus(); } else if (!e.shiftKey && document.activeElement === l) { e.preventDefault(); f.focus(); } }
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault(); var q = input.value.trim().slice(0, 500); if (!q) return;
    stopListen();
    line('you', q); input.value = ''; input.disabled = send.disabled = true; if (mic) mic.disabled = true; var t = line('bot', '…');
    ask(q).then(function (a) { t.textContent = a.text; input.disabled = send.disabled = false; if (mic) mic.disabled = false; input.focus(); log.scrollTop = log.scrollHeight; speak(a.text); });
  });

  function mount() {
    document.body.append(shade, panel);
    // Reuse the page's own chat buttons (shelf "Chat about this shop", homepage "Ask Plaza Guide" and service buttons); add one only if none exists.
    var launch = document.getElementById('store-chat-launch') || document.querySelector('.floating-chat');
    if (!launch) { launch = el('button', 'lala-chat-launch'); launch.type = 'button'; document.body.append(launch); }
    if (launch.id === 'store-chat-launch') launch.textContent = '💬 Chat with ' + persona.name;
    else if (launch.classList.contains('floating-chat')) { var s = launch.querySelector('span'); if (s) s.textContent = 'Ask ' + persona.name; }
    else launch.textContent = '💬 Ask ' + persona.name;
    launch.setAttribute('aria-label', 'Open chat with ' + persona.name + ', the Lala Plaza AI helper');
    document.querySelectorAll('#store-chat-launch,.chat-open,.lala-chat-launch').forEach(function (b) {
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopImmediatePropagation(); open({ topic: b.getAttribute('data-topic') }); }, true);
    });
    // Second-helper buttons (studio pages): <button data-chat-persona="verio" data-topic="videos">.
    document.querySelectorAll('[data-chat-persona]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopImmediatePropagation(); open({ persona: b.getAttribute('data-chat-persona'), topic: b.getAttribute('data-topic') }); }, true);
    });
    document.addEventListener('lala:open-chat', function (e) { e.preventDefault(); open(e.detail || {}); });
  }
  window.LalaChat = { open: open, close: close, persona: personaId, page: pageId, personas: PERSONAS, pagePersona: PAGE_PERSONA, coreHq: CORE_HQ };
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
