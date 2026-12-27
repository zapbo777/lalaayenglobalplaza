/* Digital Service Packages page. No server needed.
   PAYMENT: Square only. For each package Arlene pastes a Square payment link below (create it in the Square Dashboard:
   Online > Payment links). Until a link is pasted, the button says "Request this package" and the order email asks us
   to send the customer a secure Square link. The order form is a prefilled email (no paid form service). */
(function(){
  'use strict';
  var EMAIL='lalaayen@lalaayenglobalplaza.com';
  // Square payment links. Leave '' for packages that do not have a Square link yet (those stay on the request form).
  var SQUARE_LINKS={
    'photo-enhance':'https://square.link/u/7d3LJ30x',      // $35  Product Photo Enhancement (10 images)
    'listing-services':'',   // $50  Product Listing Services (10 products)
    'promo-video':'https://square.link/u/z8MPGTHw',        // $75  Business Promotional Video
    'menu-design':'https://square.link/u/l7IeBETz',        // $49  Restaurant Menu Design
    'wedding-invite':'',     // $39  Digital Wedding Invitation
    'ad-jingle':'',          // $79  Custom Advertising Jingle
    'promo-package':'https://square.link/u/U7yrXTc5',      // $99  Small-Business Promo Package
    'branding-package':'',   // $149 Business Branding Package
    'monthly-content':''     // $299 Monthly Business Content Subscription (first month; renewals need a Square recurring invoice or a new link each month)
  };
  var $=function(id){return document.getElementById(id);};
  var okLink=function(u){return typeof u==='string'&&/^https:\/\/(square\.link|checkout\.square\.site)\//.test(u);};
  function pkgInfo(id){var c=document.querySelector('.ds-card[data-pkg="'+id+'"]');return c?{id:id,name:c.getAttribute('data-name'),price:c.getAttribute('data-price')}:null;}
  function selectPkg(id){var s=$('ds-package');if(s&&id){s.value=id;showPay();}}
  function showPay(){
    var id=$('ds-package').value,slot=$('ds-pay-slot');if(!slot)return;
    slot.innerHTML='';
    if(!id){slot.hidden=true;return;}
    var info=pkgInfo(id),link=SQUARE_LINKS[id];slot.hidden=false;
    var p=document.createElement('div');
    if(okLink(link)){
      p.textContent='Step 1: pay securely with Square. Step 2: send this form with your details. Work starts after payment and your materials are received.';
      var a=document.createElement('a');a.className='ds-btn ds-btn--gold';a.href=link;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Pay $'+info.price+' with Square';
      slot.appendChild(p);slot.appendChild(a);
    }else{
      p.textContent='A Square payment link for this package is being set up. Send your request below and we will email you a secure Square payment link. Work starts after payment.';
      slot.appendChild(p);
    }
  }
  function initButtons(){
    document.querySelectorAll('[data-pay]').forEach(function(b){
      var id=b.getAttribute('data-pay'),info=pkgInfo(id),link=SQUARE_LINKS[id];
      if(okLink(link)){b.href=link;b.target='_blank';b.rel='noopener noreferrer';b.textContent='Pay $'+info.price+' with Square';}
      else{b.addEventListener('click',function(){selectPkg(id);});}
    });
    document.querySelectorAll('[data-select]').forEach(function(b){b.addEventListener('click',function(){selectPkg(b.getAttribute('data-select'));});});
  }
  function msg(t,err){var m=$('ds-msg');m.textContent=t;m.className='ds-msg'+(err?' error':'');}
  function submitForm(e){
    e.preventDefault();
    var id=$('ds-package').value,name=$('ds-name').value.trim(),email=$('ds-email').value.trim();
    if(!id){msg('Please choose a package.',true);return;}
    if(!name){msg('Please enter your name.',true);return;}
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){msg('Please enter a valid email address.',true);return;}
    if(!$('ds-agree-terms').checked||!$('ds-agree-rights').checked){msg('Please tick both boxes to continue.',true);return;}
    var info=pkgInfo(id),paid=okLink(SQUARE_LINKS[id]);
    var body=['Hello Lala Ayen,','','I would like to order: '+info.name+' ($'+info.price+')','Name: '+name,'Email: '+email,'Business: '+$('ds-business').value.trim(),'','Project details:',$('ds-details').value.trim(),'','Files/photos link: '+($('ds-links').value.trim()||'(I will attach files to this email)'),'',
      paid?'I paid with Square (or will pay now using the Pay button).':'Please send me the secure Square payment link.',
      'I have read the Service Terms and I own or have permission to use the files I send.'];
    var href='mailto:'+EMAIL+'?subject='+encodeURIComponent('Service order: '+info.name+' ($'+info.price+')')+'&body='+encodeURIComponent(body.join('\n'));
    msg('Your email app is opening with your request. Please attach your photos or files, then press send.');
    window.location.href=href;
  }
  function init(){
    initButtons();
    var s=$('ds-package');if(s)s.addEventListener('change',showPay);
    var f=$('ds-form');if(f)f.addEventListener('submit',submitForm);
    var q=(location.hash||'').match(/^#pkg-(.+)$/);if(q)selectPkg(q[1]);
    var b=$('sidebarToggle'),sb=$('sidebar');
    if(b&&sb)b.addEventListener('click',function(){var o=sb.classList.toggle('open');b.setAttribute('aria-expanded',o?'true':'false');});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
