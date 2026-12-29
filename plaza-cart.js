/* Lala Ayen Global Plaza: one shared cart for the whole site, currency converter, and US-only checkout (Stripe). We currently ship to US addresses only.
   Prices are stored and charged in USD. Converted prices are approximate. No secret keys are in this file. */
(function(){
  'use strict';
  var KEY='lala_cart_v1',CKEY='lala_currency';
  var CURRENCIES=[['USD','US$ USD'],['EUR','€ EUR'],['GBP','£ GBP'],['CAD','CA$ CAD'],['AUD','A$ AUD'],['PHP','₱ PHP'],['JPY','¥ JPY'],['MXN','MX$ MXN'],['NZD','NZ$ NZD'],['SGD','S$ SGD'],['HKD','HK$ HKD'],['CNY','CN¥ CNY'],['KRW','₩ KRW'],['INR','₹ INR'],['AED','AED'],['BRL','R$ BRL']];
  var rates={USD:1},ratesInfo='';
  var mail='lalaayen@lalaayenglobalplaza.com';
  var byId=function(id){return document.getElementById(id);};
  var el=function(tag,attrs,text){var e=document.createElement(tag);if(attrs)for(var k in attrs){if(k==='class')e.className=attrs[k];else if(k in e&&typeof attrs[k]!=='string')e[k]=attrs[k];else e.setAttribute(k,attrs[k]);}if(text!=null)e.textContent=text;return e;};
  var opts=function(v){return String(v||'').split(/[,/|]/).map(function(x){return x.trim();}).filter(Boolean);};
  function load(){try{var a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a.filter(function(x){return x&&x.id&&x.qty>0&&x.store!=='thrift-store';}):[];/* Dec 13 2026: Thrift store closed; saved Thrift lines are not sold */}catch(e){return [];}}
  function save(c){try{localStorage.setItem(KEY,JSON.stringify(c));}catch(e){}render();}
  function currency(){var c='USD';try{c=localStorage.getItem(CKEY)||'USD';}catch(e){}return rates[c]?c:'USD';}
  function fmt(usd,cur){cur=cur||'USD';var v=Number(usd)*(rates[cur]||1);try{return v.toLocaleString(undefined,{style:'currency',currency:cur,maximumFractionDigits:(cur==='JPY'||cur==='KRW')?0:2});}catch(e){return cur+' '+v.toFixed(2);}}
  var usd=function(n){return fmt(n,'USD');};
  function count(){return load().reduce(function(s,x){return s+x.qty;},0);}
  function subtotal(){return load().reduce(function(s,x){return s+x.qty*Number(x.price||0);},0);}
  function lineKey(x){return x.id+'|'+(x.size||'')+'|'+(x.color||'');}
  function isDigitalLine(x){return !!(x&&(x.digital===true||/^item-lala-personalized-song/.test(x.id||'')));}
  function signedIn(){return !!(window.LalaAuth&&window.LalaAuth.user);}

  /* ---------- Add to cart ---------- */
  function affiliateHref(p){
    var u=String(p&&p.affiliateUrl||'');
    if(p&&p.purchaseMode&&p.purchaseMode!=='affiliate')return '';
    try{if(new URL(u).protocol==='https:')return u;}catch(e){}
    return '';
  }
  function add(p,qty,size,color){
    if(p&&p.purchaseMode==='external')return;
    if(affiliateHref(p))return;
    var id=String(p.id||'');
    var c=load(),line={id:id,title:String(p.title||'').slice(0,120),price:Number(p.price)||0,image:String(p.image||''),store:String(p.store||''),size:size||'',color:color||'',qty:Math.max(1,qty||1),max:Math.max(1,Math.min(20,Number(p.stock)||1)),digital:p.digital===true||/^item-lala-personalized-song/.test(id)};
    var k=lineKey(line),ex=c.filter(function(x){return lineKey(x)===k;})[0];
    if(ex){ex.qty=Math.min(ex.max||20,ex.qty+line.qty);if(line.digital)ex.digital=true;}else c.push(line);
    save(c);
    toast(signedIn()?(line.title+' added to cart.'):(line.title+' added to cart. Sign in at checkout.'));
  }
  function toast(msg){var t=byId('toast');if(t){t.textContent=msg;t.classList.remove('hidden');clearTimeout(t.lcTimer);t.lcTimer=setTimeout(function(){t.classList.add('hidden');},3500);}else{var s=byId('lc-status');if(s)s.textContent=msg;}}

  /* ---------- Product details / options view ---------- */
  function showDetails(p){
    var d=byId('lc-details');if(!d)return;var body=byId('lc-details-body');body.replaceChildren();
    var sizes=opts(p.sizes),colors=opts(p.colors),buyable=p.status==='ready'&&Number(p.stock)>0&&Number(p.price)>0;
    var pics=[];[p.image].concat(Array.isArray(p.images)?p.images:[]).forEach(function(u){u=String(u||'');if((/^https:\/\//.test(u)||/^assets\/(?!.*\.\.)[A-Za-z0-9_./-]+$/.test(u))&&pics.indexOf(u)<0)pics.push(u);});pics=pics.slice(0,12);
    if(pics.length){var gal=el('div',{class:'lc-gallery'});var main=el('img',{src:pics[0],alt:p.title,class:'lc-details-img',loading:'lazy',referrerpolicy:'no-referrer'});gal.appendChild(main);
      if(pics.length>1){var cur=0,thumbs=el('div',{class:'lc-thumbs'});var show=function(i){cur=(i+pics.length)%pics.length;main.src=pics[cur];main.alt=p.title+' photo '+(cur+1)+' of '+pics.length;Array.prototype.forEach.call(thumbs.children,function(t,k){t.classList.toggle('active',k===cur);});};
        pics.forEach(function(u,i){var t=el('button',{type:'button',class:'lc-thumb'+(i?'':' active'),'aria-label':'Photo '+(i+1)});t.appendChild(el('img',{src:u,alt:'',loading:'lazy',referrerpolicy:'no-referrer'}));t.addEventListener('click',function(){show(i);});thumbs.appendChild(t);});
        var pv=el('button',{type:'button',class:'lc-gal-nav lc-gal-prev','aria-label':'Previous photo'},'‹'),nx=el('button',{type:'button',class:'lc-gal-nav lc-gal-next','aria-label':'Next photo'},'›');pv.addEventListener('click',function(){show(cur-1);});nx.addEventListener('click',function(){show(cur+1);});gal.appendChild(pv);gal.appendChild(nx);
        var sx=null;main.addEventListener('touchstart',function(e){sx=e.touches[0].clientX;},{passive:true});main.addEventListener('touchend',function(e){if(sx===null)return;var dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)>35)show(cur+(dx<0?1:-1));});
        body.appendChild(gal);body.appendChild(thumbs);}else body.appendChild(gal);}
    body.appendChild(el('h3',null,p.title));
    if(p.holidaySale){var badge=el('p',{class:'lc-details-sale-badge'},'Holiday Sale');body.appendChild(badge);}
    var price=el('p',{class:'lc-details-price notranslate','data-usd':String(p.price)});price.textContent=usd(p.price)+' USD';body.appendChild(price);
    if(p.description)body.appendChild(el('p',{class:'lc-details-desc'},String(p.description).slice(0,600)));
    var form=el('div',{class:'lc-details-form'});var selS=null,selC=null;
    if(sizes.length>1){var l=el('label',null,'Size ');selS=el('select',{class:'notranslate'});sizes.forEach(function(s){selS.appendChild(new Option(s,s));});l.appendChild(selS);form.appendChild(l);}
    if(colors.length>1){var l2=el('label',null,'Color ');selC=el('select',{class:'notranslate'});colors.forEach(function(s){selC.appendChild(new Option(s,s));});l2.appendChild(selC);form.appendChild(l2);}
    var lq=el('label',null,'Qty ');var q=el('input',{type:'number',min:'1',max:String(Math.max(1,Math.min(20,Number(p.stock)||1))),value:'1',class:'lc-qty-input'});lq.appendChild(q);form.appendChild(lq);
    body.appendChild(form);
    if(p.purchaseMode==='external'){
      form.hidden=true;
      var sizeBox=el('div',{class:'external-size-prices notranslate'});
      (p.sizePrices||[]).forEach(function(v){sizeBox.appendChild(el('div',null,v.label+': $'+Number(v.price).toFixed(2)));});
      price.after(sizeBox);
      if(p.shipping)body.appendChild(el('p',{class:'pc-ship'},p.shipping));
      var ext=String(p.merchantUrl||''),extOk=false;
      try{extOk=new URL(ext).protocol==='https:';}catch(e){}
      var extAction;
      if(extOk){
        extAction=el('a',{class:'lc-primary',href:ext,target:'_blank',rel:'noopener noreferrer'},'Shop on Fourthwall ↗');
        extAction.style.display='block';extAction.style.textAlign='center';extAction.style.boxSizing='border-box';
      }else{
        extAction=el('button',{type:'button',class:'lc-primary'},'Unavailable');extAction.disabled=true;
      }
      body.appendChild(extAction);applyPrices(body);d.showModal();return;
    }
    var aff=affiliateHref(p);
    if(aff){
      form.hidden=true;
      var a=el('a',{class:'lc-primary',href:aff,target:'_blank',rel:'noopener noreferrer sponsored'},(/aliexpress\.com/i.test(aff)?'Shop on AliExpress':'Shop on Temu'));
      body.appendChild(a);applyPrices(body);d.showModal();return;
    }
    var b=el('button',{type:'button',class:'lc-primary'},buyable?'＋ Add to Cart':'Unavailable');b.disabled=!buyable;
    b.addEventListener('click',function(){add(p,Math.max(1,Math.min(Number(q.max),parseInt(q.value,10)||1)),selS?selS.value:(sizes[0]||''),selC?selC.value:(colors[0]||''));d.close();});
    body.appendChild(b);applyPrices(body);d.showModal();
  }
  function addProduct(p){if(p&&p.purchaseMode==='external'){showDetails(p);return;}if(affiliateHref(p)){showDetails(p);return;}var sizes=opts(p.sizes),colors=opts(p.colors);if(sizes.length>1||colors.length>1)return showDetails(p);add(p,1,sizes[0]||'',colors[0]||'');}

  /* ---------- Currency ---------- */
  function applyPrices(root){
    var cur=currency();
    Array.prototype.forEach.call((root||document).querySelectorAll('[data-usd]'),function(n){
      var ap=n.querySelector('.lc-approx');
      if(cur==='USD'){if(ap)ap.remove();return;}
      if(!ap){ap=el('span',{class:'lc-approx notranslate'});n.appendChild(ap);}
      ap.textContent='≈ '+fmt(n.getAttribute('data-usd'),cur)+' approx.';
    });
  }
  function loadRates(){
    return fetch('/api/rates',{headers:{Accept:'application/json'}}).then(function(r){return r.ok?r.json():null;}).then(function(d){
      if(d&&d.rates){rates=d.rates;ratesInfo='Rates: '+(d.source||'')+(d.updated?', '+d.updated:'');}
      fillCurrency();applyPrices();render();
    }).catch(function(){fillCurrency();});
  }
  function fillCurrency(){
    var s=byId('lc-currency');if(!s)return;var cur=currency();s.replaceChildren();
    CURRENCIES.forEach(function(c){if(rates[c[0]]||c[0]==='USD'){var o=new Option(c[1],c[0]);s.appendChild(o);}});s.value=cur;
    s.title=Object.keys(rates).length>1?'Prices are charged in USD. Converted prices are approximate. '+ratesInfo:'Currency rates are loading or unavailable; prices shown in USD.';
  }

  /* ---------- Cart drawer ---------- */
  function render(){
    var n=count();Array.prototype.forEach.call(document.querySelectorAll('.lc-cart-count'),function(b){b.textContent=String(n);});
    var list=byId('lc-lines');if(!list)return;list.replaceChildren();var c=load(),cur=currency();
    if(!c.length){list.appendChild(el('p',{class:'lc-empty'},'Your cart is empty.'));}
    c.forEach(function(x,i){
      var row=el('div',{class:'lc-line'});
      if((/^https:\/\//.test(x.image||'')||/^assets\/(?!.*\.\.)[A-Za-z0-9_./-]+$/.test(x.image||'')))row.appendChild(el('img',{src:x.image,alt:'',loading:'lazy',referrerpolicy:'no-referrer'}));
      var info=el('div',{class:'lc-line-info'});info.appendChild(el('strong',null,x.title));
      var o=[x.size&&('Size '+x.size),x.color&&('Color '+x.color)].filter(Boolean).join(' · ');if(o)info.appendChild(el('small',null,o));
      var pr=el('small',{class:'notranslate','data-usd':String(x.price*x.qty)},usd(x.price)+' × '+x.qty+' = '+usd(x.price*x.qty));info.appendChild(pr);
      var ctr=el('div',{class:'lc-qty'});
      var minus=el('button',{type:'button','aria-label':'Decrease quantity'},'−'),num=el('span',{class:'notranslate'},String(x.qty)),plus=el('button',{type:'button','aria-label':'Increase quantity'},'+'),rm=el('button',{type:'button',class:'lc-remove'},'Remove');
      minus.addEventListener('click',function(){var a=load();if(a[i]){a[i].qty=Math.max(1,a[i].qty-1);save(a);}});
      plus.addEventListener('click',function(){var a=load();if(a[i]){a[i].qty=Math.min(a[i].max||20,a[i].qty+1);save(a);}});
      rm.addEventListener('click',function(){var a=load();a.splice(i,1);save(a);});
      ctr.append(minus,num,plus,rm);info.appendChild(ctr);row.appendChild(info);list.appendChild(row);
    });
    var allDig=c.length&&c.every(isDigitalLine),anyDig=c.some(isDigitalLine);
    var nt=document.querySelector('#lc-drawer .lc-note'),sub=null,subSt=document.querySelector('#lc-stripe .lc-btn-sub');
    if(nt){if(!nt.getAttribute('data-phys'))nt.setAttribute('data-phys',nt.innerHTML);nt.innerHTML=allDig?'<strong>Delivered by email as an MP3 within 3 days. One free revision within 7 days. No refund after delivery; full refund if we can\'t deliver.</strong> Prices are charged in US dollars; other currencies are an approximate guide.':nt.getAttribute('data-phys')+(anyDig?' Songs: Delivered by email as an MP3 within 3 days. One free revision within 7 days. No refund after delivery; full refund if we can\'t deliver.':'');}
    if(sub)sub.style.display=allDig?'none':'';if(subSt)subSt.style.display=allDig?'none':'';
    var st=byId('lc-subtotal');if(st){st.setAttribute('data-usd',String(subtotal()));st.textContent=usd(subtotal())+' USD';}
    var co=byId('lc-checkout');if(co)co.disabled=!c.length;var stp=byId('lc-stripe');if(stp)stp.disabled=!c.length;var em=byId('lc-email');if(em)em.disabled=!c.length;
    applyPrices(byId('lc-drawer'));
  }
  function emailOrder(){
    var c=load();if(!c.length)return;
    var allDig=c.every(isDigitalLine);
    var lines=['Hello LALA AYEN GLOBAL PLAZA,','I would like to order:',''].concat(c.map(function(x){return x.qty+' × '+x.title+(x.size?' (Size '+x.size+')':'')+(x.color?' (Color '+x.color+')':'')+' at '+usd(x.price)+' each';}),['','Subtotal: '+usd(subtotal())+' USD',allDig?'This order is digital and is delivered by email. No physical shipping address is needed.':'Please confirm US shipping, taxes and the final total before I pay. (We currently ship to US addresses only.)']);
    location.href='mailto:'+mail+'?subject='+encodeURIComponent('LALA AYEN order request')+'&body='+encodeURIComponent(lines.join('\n'));
  }

  /* ---------- Checkout requires an account. Guests keep a visible cart. ---------- */
  var zonosState='idle',pendingPay=null;
  function status(msg){var s=byId('lc-status');if(s)s.textContent=msg;}
  function openAccount(){
    var accountDialog=byId('account-dialog');
    if(accountDialog&&typeof accountDialog.showModal==='function'&&!accountDialog.open)accountDialog.showModal();
  }
  function requestCheckoutLogin(kind){
    if(signedIn())return true;
    pendingPay=kind||'checkout';
    status('Sign in or create an account to check out. Your cart is saved.');
    openAccount();
    return false;
  }
  function createCartId(){
    if(!signedIn())return Promise.reject(new Error('Sign in to check out.'));
    var items=load().map(function(x){return {id:x.id,qty:x.qty,size:x.size||'',color:x.color||''};});
    return fetch('/api/checkout/cart',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({items:items})})
      .then(function(r){return r.json().then(function(d){if(!r.ok||!d.cartId)throw new Error(d.error||'Checkout is unavailable.');return d.cartId;});});
  }
  function initZonos(){
    if(!signedIn())return;
    if(zonosState!=='idle')return;zonosState='loading';
    fetch('/api/checkout/config').then(function(r){return r.json();}).then(function(cfg){
      if(!cfg||!cfg.enabled||!cfg.publicKey||!cfg.storeId){zonosState='off';return;}
      var s=document.createElement('script');s.src='https://js.zonos.com/dist/scripts/loadZonos.js?timestamp='+Date.now();s.async=true;
      s.onload=function(){
        try{
          var p=window.Zonos&&window.Zonos.init({storeId:Number(cfg.storeId),zonosApiKey:cfg.publicKey,checkoutSettings:{placeOrderButtonSelector:'#lc-checkout',createCartId:function(){return createCartId().then(function(id){return id;}).catch(function(e){status(e.message);throw e;});}}});
          Promise.resolve(p).then(function(){zonosState='ready';}).catch(function(){zonosState='off';});
        }catch(e){zonosState='off';}
      };
      s.onerror=function(){zonosState='off';};document.head.appendChild(s);
    }).catch(function(){zonosState='off';});
  }
  function checkoutClick(){
    if(!requestCheckoutLogin('zonos'))return;
    if(zonosState==='ready')return; // Zonos handles the click itself
    // Not ready: still validate the cart with the server, then explain.
    status('Checking your cart…');
    createCartId().then(function(){status('We currently ship to US addresses only. Please use Pay with Stripe (US). Your cart is saved.');})
      .catch(function(e){var m=e&&e.message||'';status(!m||/not enabled|unavailable/i.test(m)?'We currently ship to US addresses only. Please use Pay with Stripe (US). Your cart is saved.':m);});
  }

  function stripeClick(){
    var b=byId('lc-stripe');var items=load().map(function(x){return {id:x.id,qty:x.qty,size:x.size||'',color:x.color||''};});if(!items.length)return;
    if(!requestCheckoutLogin('stripe'))return;
    if(b)b.disabled=true;status('Opening secure Stripe checkout…');
    fetch('/api/checkout/stripe',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({items:items,returnTo:location.href.split('#')[0].split('?')[0]})})
      .then(function(r){return r.json().then(function(d){if(!r.ok||!d.url)throw new Error(d.error||'');return d;});})
      .then(function(d){try{localStorage.setItem('lala_pending_order',d.ref||'');}catch(e){}location.href=d.url;})
      .catch(function(e){if(b)b.disabled=false;var m=e&&e.message||'';status(!m||/not enabled|unavailable/i.test(m)?'Stripe checkout is temporarily unavailable. Your cart is saved. You can use "Email my order".':m);});
  }
  function paidNotice(){
    var m=location.search.match(/[?&]lalaorder=([0-9a-f-]{36})/);if(!m)return;
    var ref=m[1],tries=0;
    toast('Checking your payment…');
    (function poll(){
      fetch('/api/orders/status?order='+ref,{headers:{Accept:'application/json'}}).then(function(r){return r.json();}).then(function(d){
        if(d&&d.paid){try{localStorage.removeItem(KEY);localStorage.removeItem('lala_pending_order');}catch(e){}render();
          toast(d.nonUS?'Thank you! Payment received. We currently ship to US addresses only, so we will email you about this order.':'Thank you! Your payment was received. Your receipt has been emailed to you. Questions? Email us with your order number.');return;}
        if(d&&(d.status==='failed'||d.status==='canceled')){toast('Your payment was not completed. Your cart is saved, so you can try again.');return;}
        if(++tries<10)return setTimeout(poll,3000);
        toast('We are still confirming your payment. Your cart is saved. If you paid, your receipt will be emailed to you.');
      }).catch(function(){if(++tries<10)setTimeout(poll,3000);});
    })();
  }
  function applyCheckoutConfig(){
    fetch('/api/checkout/config',{headers:{Accept:'application/json'}}).then(function(r){return r.json();}).then(function(c){
      var sb=null,zb=document.querySelector('#lc-checkout .lc-test');
      if(sb){if(c.square&&c.squareEnv==='production')sb.remove();else sb.textContent=c.square?'TEST MODE':'COMING SOON';}
      if(zb)zb.textContent=c.enabled?'TEST MODE':'COMING SOON';
      var stBtn=byId('lc-stripe');if(stBtn)stBtn.style.display=c&&c.stripe?'':'none';
      initPayPal(c);
    }).catch(function(){});
  }

  /* ---------- PayPal button OFF: we currently ship to US addresses only (Arlene, Dec 7 2026). Stripe handles US checkout. ---------- */
  var ppState='idle';
  function cartItems(){return load().map(function(x){return {id:x.id,qty:x.qty,size:x.size||'',color:x.color||''};});}
  var PAYPAL_ON=false; // US-only shipping: do not show the non-US PayPal button
  function initPayPal(c){
    if(!PAYPAL_ON)return;
    if(!signedIn())return;
    var box=byId('lc-paypal');if(!box||ppState!=='idle')return;
    var pp=c&&c.paypal;var m=location.search.match(/[?&]lalacountry=([A-Za-z]{2})/);var country=(m?m[1]:(c&&c.country)||'').toUpperCase();
    if(!pp||!pp.enabled||!pp.clientId||!country||country==='US')return; // US buyers keep Square
    ppState='loading';
    var s=document.createElement('script');s.src='https://www.paypal.com/sdk/js?client-id='+encodeURIComponent(pp.clientId)+'&currency=USD&intent=capture&components=buttons';s.async=true;
    s.onload=function(){
      if(!window.paypal||!window.paypal.Buttons){ppState='off';return;}
      box.hidden=false;if(pp.mode!=='live'){var n=el('p',{class:'lc-note'},'PayPal — TEST MODE: no payment will be taken.');box.appendChild(n);}
      var slot=el('div',{id:'lc-paypal-buttons'});box.appendChild(slot);
      window.paypal.Buttons({
        style:{layout:'vertical',shape:'rect',label:'paypal'},
        createOrder:function(){if(!requestCheckoutLogin('paypal'))return Promise.reject(new Error('Sign in to check out.'));status('Opening PayPal…');return fetch('/api/checkout/paypal/create',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({items:cartItems(),country:country})})
          .then(function(r){return r.json().then(function(d){if(!r.ok||!d.id)throw new Error(d.error||'PayPal checkout is unavailable.');try{localStorage.setItem('lala_pending_order',d.ref||'');}catch(e){}status('');return d.id;});})
          .catch(function(e){status(e.message);throw e;});},
        onApprove:function(data){status('Confirming your PayPal payment…');return fetch('/api/checkout/paypal/capture',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({id:data.orderID})})
          .then(function(r){return r.json().then(function(d){
            if(r.ok&&d.paid){try{localStorage.removeItem(KEY);localStorage.removeItem('lala_pending_order');}catch(e){}render();status('');toast('Thank you! Your PayPal payment was received. PayPal emails your receipt.');return;}
            status(d.error||'Payment was not completed. Your cart is saved.');});});},
        onCancel:function(){status('PayPal was closed. Your cart is saved.');},
        onError:function(){status('PayPal checkout is temporarily unavailable. Your cart is saved.');}
      }).render('#lc-paypal-buttons').then(function(){ppState='ready';}).catch(function(){ppState='off';box.hidden=true;});
    };
    s.onerror=function(){ppState='off';};document.head.appendChild(s);
  }

  /* Guests and signed-in shoppers share the same visible cart. Sign-in is required only at checkout. */
  function resumePay(){
    if(!signedIn()||!pendingPay)return;
    var kind=pendingPay;pendingPay=null;
    var d=byId('lc-drawer');
    if(d&&!d.open&&typeof d.showModal==='function')d.showModal();
    render();
    if(kind==='square')stripeClick();
    else if(kind==='stripe')stripeClick();
    else if(kind==='zonos')checkoutClick();
    else if(kind==='paypal'){applyCheckoutConfig();status('We currently ship to US addresses only. Please use Pay with Stripe (US). Your cart is saved.');}
  }
  function onAuth(){
    var btn=byId('lc-cart-open');if(btn)btn.hidden=false;
    if(!signedIn())return;
    var d=byId('lc-drawer');
    if(d&&d.open){initZonos();applyCheckoutConfig();}
    resumePay();
  }

  /* ---------- Build UI ---------- */
  function build(){
    var host=document.querySelector('.topbar-actions')||document.querySelector('.site-account-actions');
    if(!host||byId('lc-cart-open'))return;
    var sel=el('select',{id:'lc-currency',class:'lc-currency notranslate','aria-label':'Currency'});sel.appendChild(new Option('US$ USD','USD'));
    sel.addEventListener('change',function(){try{localStorage.setItem(CKEY,sel.value);}catch(e){}applyPrices();render();});
    var btn=el('button',{type:'button',id:'lc-cart-open',class:'lc-cart-button','aria-label':'Open cart'});btn.append('🛒 Cart ',el('b',{class:'lc-cart-count notranslate'},'0'));
    var lt=document.getElementById('lt-lang');var ref=lt?lt.nextSibling:host.firstChild;host.insertBefore(btn,ref);host.insertBefore(sel,btn);
    var d=el('dialog',{id:'lc-drawer',class:'lc-drawer','aria-labelledby':'lc-title'});
    d.innerHTML='<div class="lc-head"><h2 id="lc-title">Your cart</h2><button type="button" class="lc-close" aria-label="Close cart">×</button></div><div id="lc-lines" class="lc-lines"></div><div class="lc-foot"><div class="lc-subtotal-row"><span>Subtotal</span><strong id="lc-subtotal" class="notranslate" data-usd="0">$0.00 USD</strong></div><p class="lc-note"><strong>Direct checkout is for Lala Ayen items offered directly.</strong> Affiliate products are ordered on Temu or AliExpress. Prices are charged in US dollars; other currencies are an approximate guide. See <a href="returns.html">Returns &amp; Refunds</a>.</p><div class="lc-pay-row"><button type="button" id="lc-stripe" class="lc-primary lc-stripe" style="display:none">Pay with Stripe (US)<small class="lc-btn-sub">Card checkout for US buyers</small></button></div><div id="lc-paypal" class="lc-paypal" hidden></div><button type="button" id="lc-email" class="lc-secondary">Email my order</button><p id="lc-status" class="lc-status" role="status" aria-live="polite"></p></div>';
    document.body.appendChild(d);
    var dd=el('dialog',{id:'lc-details',class:'lc-details','aria-label':'Product details'});dd.innerHTML='<button type="button" class="lc-close" aria-label="Close">×</button><div id="lc-details-body"></div>';document.body.appendChild(dd);
    dd.querySelector('.lc-close').addEventListener('click',function(){dd.close();});
    d.querySelector('.lc-close').addEventListener('click',function(){d.close();});
    d.addEventListener('click',function(e){if(e.target===d)d.close();});dd.addEventListener('click',function(e){if(e.target===dd)dd.close();});
    btn.addEventListener('click',function(){render();status(signedIn()?'':'Your cart is saved in this browser. Sign in when you are ready to check out.');d.showModal();applyCheckoutConfig();if(signedIn())initZonos();});
    var _zco=byId('lc-checkout');if(_zco)_zco.addEventListener('click',checkoutClick);var _stp=byId('lc-stripe');if(_stp)_stp.addEventListener('click',stripeClick);byId('lc-email').addEventListener('click',emailOrder);
    var grid=byId('product-grid');if(grid&&window.MutationObserver)new MutationObserver(function(){applyPrices(grid);}).observe(grid,{childList:true});
    window.addEventListener('storage',function(e){if(e.key===KEY)render();});
    var ad=byId('account-dialog');if(ad)ad.addEventListener('close',function(){if(!signedIn())pendingPay=null;});
    document.addEventListener('lala-auth',onAuth);
    onAuth();
    render();loadRates();paidNotice();render();
  }
  window.LalaCart={add:add,addProduct:addProduct,showDetails:showDetails,items:load,count:count,applyPrices:applyPrices};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',build);else build();
})();
