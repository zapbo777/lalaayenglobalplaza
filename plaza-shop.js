const $ = (selector,root=document)=>root.querySelector(selector);
const $$ = (selector,root=document)=>Array.from(root.querySelectorAll(selector));
const catalog = document.body.dataset.store || '';
const storeGroup = String(document.body.dataset.storeGroup || '');
const SHELF_GROUPS=['LALA AYEN GYM & SPORTS','LALA AYEN TEMPLE','LALA AYEN WONDERLAND']; // these show only on their own shelf pages, not in Global Shop // department shelf pages (e.g. LALA AYEN TEMPLE) filter Global Shop items by category prefix
const byId = id => document.getElementById(id);
// Beauty page (data-store=beauty) also shows Global Shop items in the Beauty & Wellness category,
// without moving those items out of Global Shop.
function inThisCatalog(p){
  if(!p.store || p.store===catalog) return true;
  if(catalog==='beauty' && p.store==='global-shop' && p.category==='Beauty & Wellness') return true;
  return false;
}

const mail='lalaayen@lalaayenglobalplaza.com';
// Customer accounts are handled by plaza-auth.js (one shared login for every page). Reviews and the online owner editor are not connected yet.
const configured=false;
let account=null,owner=false;
let inventory=[], basket={},active='All',term='',order='featured',ratingFor='',reviewRows=[];
const categories={
 'author-bookstore':['Children’s Books','Poetry','Inspirational','Novels','Spiritual & Faith','Other Original Writings'],
 'preloved-books':['Children’s Books','Fiction & Novels','Education','Biography','Spiritual & Faith','Cookbooks','Comics','Other Used Books'],
 'affiliate-marketing':['Affiliate Links','Discount Codes','Resources','Other Programs'],
 'lala-merchants':['T-Shirts','Hoodies','Mugs & Drinkware','Tote Bags','Stickers & Prints','Other Merch'],
 'global-shop':['Home & Living','Gadgets & Tech','Beauty & Wellness','Fashion Accessories','Clothing','Kids & Baby','Trending Finds'],
 'diy-craft':['DIY Craft Kits','Painting & Drawing','Sewing & Embroidery','Crochet & Knitting','Beads & Jewelry','Paper & Scrapbooking','Resin & Candle Making','Woodcraft & Home Decor','Kids Creative Crafts','Seasonal & Party Crafts','Craft Tools & Supplies','Storage & Organization'],'party-shop':['Balloons & Backdrops','Birthday Parties','Tableware & Table Decor','Weddings & Anniversaries','Baby Showers','Party Favors & Gift Wrap','DIY Party Supplies','Seasonal Celebrations']
};
const symbols={'author-bookstore':'📚','preloved-books':'📖','affiliate-marketing':'🔗','lala-merchants':'👕','global-shop':'🌐','diy-craft':'✂️','party-shop':'🎉'};
const priceFormat = n => Number(n).toLocaleString('en-US',{style:'currency',currency:'USD'});
const safe = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isHttp = u=>{try{const a=new URL(String(u));return a.protocol==='https:';}catch{return false;}};
// Benefit-led product copy (S1 batch): {intro, sections:[{h,items}], ship}. Text only; escaped on render.
const cleanCopy = c=>{if(!c||typeof c!=='object')return null;const sec=(Array.isArray(c.sections)?c.sections:[]).slice(0,5).map(s=>({h:String(s&&s.h||'').slice(0,60),items:(Array.isArray(s&&s.items)?s.items:[]).slice(0,6).map(i=>String(i).slice(0,160))})).filter(s=>s.h&&s.items.length);return {intro:String(c.intro||'').slice(0,220),sections:sec,ship:String(c.ship||'').slice(0,200)};};
const copyHtml = (c,limit)=>{const sec=limit?c.sections.slice(0,limit):c.sections;return (c.intro?`<p class="pc-intro">${safe(c.intro)}</p>`:'')+sec.map(s=>`<p class="pc-h"><strong>${safe(s.h)}</strong></p><ul class="pc-list">${s.items.map(i=>`<li>${safe(i)}</li>`).join('')}</ul>`).join('');};
const shipHtml = c=>c&&c.ship?`<p class="pc-ship"><span aria-hidden="true">🚚</span> ${safe(c.ship)}</p>`:'';
// SEO: descriptive alt text built only from the product title + category (nothing invented)
const altText = p=>{const cat=String(p.category||'').replace(/^LALA AYEN [^·]+·\s*/,'').trim();return cat&&cat!=='Other'?`${p.title} – ${cat}`:p.title;};
// SEO: basic Product JSON-LD from real listing data only (no ratings or reviews)
function writeProductLd(items){try{const old=document.getElementById('plaza-products-ld');if(old)old.remove();const list=items.filter(p=>p.status==='ready'&&p.price>0).slice(0,100).map((p,i)=>{const img=[p.image,...p.images].filter(u=>/^https:\/\//.test(u));const offer={'@type':'Offer',price:p.price.toFixed(2),priceCurrency:'USD',url:p.purchaseMode==='external'&&isHttp(p.merchantUrl)?p.merchantUrl:location.origin+location.pathname,shippingDetails:{'@type':'OfferShippingDetails',shippingDestination:{'@type':'DefinedRegion',addressCountry:'US'}}};if(p.stock>0)offer.availability='https://schema.org/InStock';const prod={'@type':'Product',name:p.title,sku:p.id,offers:offer};if(img.length)prod.image=[...new Set(img)].slice(0,3);const d=p.copy&&p.copy.intro?p.copy.intro:p.description;if(d)prod.description=String(d).slice(0,300);return {'@type':'ListItem',position:i+1,item:prod};});if(!list.length)return;const el=document.createElement('script');el.type='application/ld+json';el.id='plaza-products-ld';el.textContent=JSON.stringify({'@context':'https://schema.org','@type':'ItemList',name:document.title,itemListElement:list});document.head.appendChild(el);}catch(e){}}
const clean = x=>({colors:String(x.colors||'').slice(0,300),id:String(x.id||'').slice(0,150),store:String(x.store||''),title:String(x.title||'').slice(0,120),category:String(x.category||'Other'),condition:String(x.condition||'New'),description:String(x.description||'').slice(0,2000),sizes:String(x.sizes||'').slice(0,180),price:Math.max(0,Number(x.price)||0),stock:Math.max(0,parseInt(x.stock,10)||0),status:String(x.status)==='ready'?'ready':'draft',image:String(x.image||''),images:(Array.isArray(x.images)?x.images:[]).map(String).filter(u=>/^https:\/\//.test(u)||/^assets\/(?!.*\.\.)[A-Za-z0-9_./-]+$/.test(u)).slice(0,12),merchantUrl:String(x.merchantUrl||''),affiliateUrl:String(x.affiliateUrl||''),purchaseMode:String(x.purchaseMode||''),stockDisplay:String(x.stockDisplay||''),copy:cleanCopy(x.copy),isSample:false,holidaySale:x.holidaySale===true,material:String(x.material||''),shipping:String(x.shipping||''),sizePrices:Array.isArray(x.sizePrices)?x.sizePrices.filter(v=>v&&Number(v.price)>0).map(v=>({label:String(v.label||''),price:Number(v.price)})):[]});
const notify=(s)=>{const el=byId('toast');if(el){el.textContent=s;el.classList.remove('hidden');clearTimeout(el.timer);el.timer=setTimeout(()=>el.classList.add('hidden'),4500);}else{const el=byId('account-status');if(el)el.textContent=s;}};
function openModal(d){if(d && !d.open)d.showModal();}
function closeModal(d){if(d?.open)d.close();}
function authText(msg){const el=byId('account-status');if(el)el.textContent=msg;}
function updateAuthUI(){
 $$('.owner-only').forEach(e=>e.hidden=!owner);
 if(byId('review-form')){const form=byId('review-form');form.querySelector('button[type=submit]').disabled=true;}
}
document.addEventListener('lala-auth',e=>{account=e.detail?.user||null;updateAuthUI();});
async function loadPrepared(){try{const res=await fetch('products.json',{cache:'no-store'});if(res.ok){const data=await res.json();if(Array.isArray(data))inventory=data.map(clean).filter(x=>x.status==='ready'&&x.title&&x.price>=0);}}catch(e){inventory=[];}renderCategories();renderCatalog();if(catalog!=='affiliate-marketing')writeProductLd(matching());}
function subscribeProducts(){return loadPrepared();}
// Beauty page: one "Makeup" chip that gathers the makeup categories plus Global Shop Beauty & Wellness items that are clearly makeup or makeup tools.
const MAKEUP_CATEGORIES=['Face','Lips','Eyes','Lashes & Brows','Makeup Tools'];
const GLOBAL_MAKEUP_TITLE=/\b(make-?up|cosmetic|eyeshadow|eye shadow|mascara|eyeliner|lipstick|lip gloss|lip liner|blush|foundation|concealer|bronzer|highlighter|eyelash curler|lash curler)\b/i;
const GLOBAL_NOT_MAKEUP=/\b(hair|nails?|cuticle|wig|claw|scrunchie)\b/i;
function isMakeupItem(p){
  if(p.store==='beauty'||!p.store) return MAKEUP_CATEGORIES.includes(p.category);
  if(p.store==='global-shop'&&p.category==='Beauty & Wellness'){const t=String(p.title||'');return GLOBAL_MAKEUP_TITLE.test(t)&&!GLOBAL_NOT_MAKEUP.test(t);}
  return false;
}
function inSaleCatalog(p){if(catalog==='global-shop'&&!storeGroup)return true;if(!inThisCatalog(p))return false;if(storeGroup&&!p.category.startsWith(storeGroup))return false;if(!storeGroup&&catalog==='global-shop'&&SHELF_GROUPS.some(g=>p.category.startsWith(g)))return false;return true;}
function renderCategories(){const box=byId('category-row');if(!box)return;box.replaceChildren();const shelfCats=(storeGroup||!categories[catalog])?[...new Set(inventory.filter(p=>inThisCatalog(p)&&(!storeGroup||p.category.startsWith(storeGroup))&&(p.status==='ready'||owner)).map(p=>p.category))]:null;
 const hasSale=inventory.some(p=>p.holidaySale&&(p.status==='ready'||owner)&&inSaleCatalog(p));
 for(const x of ['All',...(hasSale?['Holiday Sale']:[]),...(catalog==='beauty'&&!storeGroup?['Makeup']:[]),...(shelfCats||categories[catalog]||[])]){const button=document.createElement('button');button.type='button';button.className='category-chip'+(x==='Holiday Sale'?' sale-chip':'')+(active===x?' active':'');button.textContent=storeGroup&&x!=='Holiday Sale'?x.replace(storeGroup+' · ',''):x;button.addEventListener('click',()=>{active=x;renderCategories();renderCatalog();});box.append(button);}}
function matching(){const saleAll=active==='Holiday Sale'&&catalog==='global-shop'&&!storeGroup;const x=inventory.filter(p=>{if(!((p.status==='ready')||owner))return false;if(active==='Holiday Sale'){if(!p.holidaySale)return false;if(!saleAll&&!inSaleCatalog(p))return false;}else{if(!inThisCatalog(p))return false;if(storeGroup&&!p.category.startsWith(storeGroup))return false;if(!storeGroup&&catalog==='global-shop'&&SHELF_GROUPS.some(g=>p.category.startsWith(g)))return false;if(active==='Makeup'&&catalog==='beauty'){if(!isMakeupItem(p))return false;}else if(active!=='All'&&p.category!==active)return false;}return [p.title,p.category,p.description,p.sizes].join(' ').toLowerCase().includes(term.toLowerCase());});
 if(order==='low')x.sort((a,b)=>a.price-b.price);if(order==='high')x.sort((a,b)=>b.price-a.price);if(order==='title')x.sort((a,b)=>a.title.localeCompare(b.title));return x;}
const displayStars=(r)=>r?.count>0?`<span class="rating-icon">${'★'.repeat(Math.round(r.avg))}${'☆'.repeat(5-Math.round(r.avg))}</span> ${r.avg.toFixed(1)} (${r.count})`:'☆☆☆☆☆ No reviews yet';
let ratingCache={};
let reviewPreviews={};
const reviewMediaTypes={ 'image/jpeg':'jpg','image/png':'png','image/webp':'webp', 'video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov' };

async function pullRatings(ids){}
function renderCatalog(noFetch=false){const grid=byId('product-grid');if(!grid)return;const items=matching();const count=byId('results-count');if(count)count.textContent=`${items.length} ${items.length===1?'item':'items'} in this department`;
 if(items.length===0){grid.innerHTML='<div class="empty-state"><h3>'+safe(document.body.dataset.emptyTitle||'No items listed yet')+'</h3><p>Our shop is preparing real products. Check back soon, or ask about availability.</p><a href="index.html#contact">Contact the Plaza →</a></div>';return;}
 grid.innerHTML=items.map(p=>{const buyable=p.status==='ready'&&p.stock>0;const affiliate=catalog==='affiliate-marketing';const img=isHttp(p.image)||/^assets\/(?!.*\.\.)[A-Za-z0-9_./-]+$/.test(p.image)||p.image.startsWith('data:image/')?`<img loading="lazy" referrerpolicy="no-referrer" src="${safe(p.image)}" alt="${safe(altText(p))}">`:`<span class="image-placeholder"><span class="emoji">${symbols[catalog]||'🛍️'}</span><small>Photo coming soon</small></span>`;
 const edit=owner?`<button data-action="edit" data-id="${safe(p.id)}">Edit</button>`:'';
 const affUrl=isHttp(p.affiliateUrl)&&(p.purchaseMode===''||p.purchaseMode==='affiliate')?p.affiliateUrl:'';const standardAction=affUrl?`<a class="add" href="${safe(affUrl)}" rel="noopener noreferrer sponsored" target="_blank">${/aliexpress\.com/i.test(affUrl)?'Shop on AliExpress':'Shop on Temu'}</a>`:affiliate&&isHttp(p.merchantUrl)?`<a href="${safe(p.merchantUrl)}" rel="noopener noreferrer sponsored" target="_blank">Visit merchant ↗</a>`:affiliate?'<button disabled>Not available</button>':`<button type="button" class="add" data-action="add" data-id="${safe(p.id)}" ${buyable?'':'disabled'}>${buyable?'＋ Add to Cart':'Unavailable'}</button>`;const action=p.purchaseMode==='external'?(isHttp(p.merchantUrl)?'<a class="add" href="'+safe(p.merchantUrl)+'" rel="noopener noreferrer" target="_blank">Shop on Fourthwall ↗</a>':'<button disabled>Unavailable</button>'):standardAction;
 return `<article class="product-card"><div class="product-image" data-action="details" data-id="${safe(p.id)}" role="button" tabindex="0" aria-label="View details: ${safe(p.title)}" style="cursor:pointer">${img}${p.holidaySale?'<span class="product-badge holiday-sale">Holiday Sale</span>':''}${p.status!=='ready'?'<span class="product-badge draft">OWNER DRAFT</span>':''}</div><div class="product-info"><span class="product-category">${safe(p.category)}</span><h3>${safe(p.title)}</h3><div class="product-description${p.copy?' pc-copy':''}">${p.copy?copyHtml(p.copy,1):safe(p.description)}</div><div class="product-meta">${safe(p.condition)} · ${safe(p.sizes||'Details available on request')} · ${p.stockDisplay==='available'?(p.stock>0?'Available to order':'Unavailable'):'Stock: '+p.stock}</div><div class="product-price notranslate" data-usd="${p.price}">${priceFormat(p.price)} <small>USD</small></div><section class="customer-review-snippet" aria-label="Customer reviews"><div class="review-section-title">Customer Reviews &amp; Comments</div><button type="button" class="reviews-trigger" data-action="reviews" data-id="${safe(p.id)}">${displayStars(ratingCache[p.id])}<span class="review-open-label">Read reviews / Leave your review →</span></button>${reviewPreviews[p.id]?`<p class="review-snippet-text">“${safe(String(reviewPreviews[p.id]).slice(0,110))}”</p>`:''}</section>${shipHtml(p.copy)}<div class="product-actions">${edit}${action}</div></div></article>`;}).join('');

 if(items.some(p=>p.purchaseMode==='external')){
  Array.from(grid.querySelectorAll('.product-card')).forEach((card,i)=>{
   const p=items[i];
   if(!p||p.purchaseMode!=='external')return;
   card.classList.add('product-card-external');
   card.querySelector('.product-description').textContent=p.material||p.description;
   card.querySelector('.product-meta').textContent=p.colors;
   const prices=document.createElement('div');
   prices.className='external-size-prices notranslate';
   p.sizePrices.forEach(v=>{const row=document.createElement('div');row.textContent=v.label+': '+priceFormat(v.price);prices.appendChild(row);});
   card.querySelector('.product-price').after(prices);
   if(p.shipping){const shipping=document.createElement('p');shipping.className='pc-ship';shipping.textContent=p.shipping;card.querySelector('.product-actions').before(shipping);}
  });
 }
 if(!noFetch && configured)pullRatings(items.slice(0,40).map(p=>p.id));}
function renderManager(){const box=byId('manager-list');if(!box||!owner)return;box.replaceChildren();for(const p of inventory){const div=document.createElement('div');div.className='manager-list-item';const info=document.createElement('div');const title=document.createElement('strong');title.textContent=p.title;const caption=document.createElement('small');caption.textContent=`${p.store} · ${p.status} · ${priceFormat(p.price)}`;info.append(title,caption);div.append(info);const edit=document.createElement('button');edit.textContent='Edit';edit.addEventListener('click',()=>openEditor(p.id));const del=document.createElement('button');del.textContent='Delete';del.className='danger';del.addEventListener('click',()=>removeItem(p.id));div.append(edit,del);box.append(div);}}
let imageFile=null,imageUrl='';
function fillCats(value){const box=byId('product-category'),sel=byId('product-store');if(!box||!sel)return;box.replaceChildren();for(const name of categories[sel.value]||[]){const op=new Option(name,name);box.append(op);}if(value&&[...box.options].some(x=>x.value===value))box.value=value;}
function openEditor(id=''){if(!owner){notify('Owner-only feature. Sign in as the approved owner.');return;}const form=byId('product-form');if(!form)return;form.reset();imageFile=null;imageUrl='';byId('product-id').value='';byId('product-store').value=catalog;fillCats();let p=inventory.find(x=>x.id===id);if(p){byId('product-id').value=p.id;for(const [k,v] of Object.entries(p)){const el=form.elements.namedItem(k);if(el&&'value'in el)el.value=String(v);}byId('product-store').value=p.store;fillCats(p.category);imageUrl=p.image;}byId('photo-preview').textContent=p?.image?'Current image saved; select new photo to replace.':'Choose a photo (optional)';byId('manager-heading').textContent=p?'Edit product':'Add real product';byId('manager-modal')?.classList.remove('hidden');byId('overlay')?.classList.remove('hidden');document.body.style.overflow='hidden';renderManager();}
function closeOverlay(){for(const id of ['overlay','manager-modal','cart-drawer'])byId(id)?.classList.add('hidden');document.body.style.overflow='';}
async function resizeImage(file){if(file.size>12*1024*1024)throw Error('Please choose a photo under 12 MB.');const img=await createImageBitmap(file);const scale=Math.min(1,1200/Math.max(img.width,img.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Could not process photo.')),'image/jpeg',.8));}
async function saveItem(ev){ev.preventDefault();notify('The online product editor is not connected yet. Product changes are made in products.json.');}
async function removeItem(id){notify('The online product editor is not connected yet.');}
function basketFromUI(){const arr=Object.entries(basket).filter(([id,q])=>q>0).map(([id,qty])=>({item:inventory.find(p=>p.id===id),qty})).filter(x=>x.item);return arr;}
function renderBasket(){const count=byId('cart-count');if(count)count.textContent=Object.values(basket).reduce((sum,v)=>sum+Number(v||0),0);const el=byId('cart-items');if(!el)return;const arr=basketFromUI();const total=arr.reduce((s,x)=>s+x.item.price*x.qty,0);if(byId('cart-subtotal'))byId('cart-subtotal').textContent=priceFormat(total);el.replaceChildren();if(!arr.length){el.innerHTML='<div class="empty-state"><h3>Your quote basket is empty</h3><p>Add a real available item to ask for a confirmed quote.</p></div>';return;}
 for(const x of arr){const d=document.createElement('div');d.className='cart-item';const t=document.createElement('div');t.className='cart-item-content';t.textContent=`${x.item.title} · ${x.qty} × ${priceFormat(x.item.price)} = ${priceFormat(x.qty*x.item.price)}`;const b=document.createElement('button');b.textContent='Remove';b.addEventListener('click',()=>{delete basket[x.item.id];renderBasket();});d.append(t,b);el.append(d);}}
function sendQuote(){const arr=basketFromUI();if(!arr.length)return notify('Choose an item first.');const text=['Hello LALA AYEN GLOBAL PLAZA,','I would like an order quote for:','',...arr.map(({item,qty})=>`${qty} × ${item.title} (${priceFormat(item.price)} each)`),'','Please confirm availability, shipping, taxes, final total, and payment instructions before I pay.'];const subj='LALA AYEN product order inquiry';window.location.href=`mailto:${mail}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(text.join('\n'))}`;const m=byId('checkout-message');if(m)m.textContent='An email draft should open. No payment or order was submitted automatically.';}
async function showReviews(id){
 ratingFor=id;const dlg=byId('reviews-dialog');if(!dlg)return;
 const item=inventory.find(p=>p.id===id);
 byId('review-item-name').textContent=item?.title||'Product';
 byId('review-form')?.reset();
 byId('review-list').textContent='Customer reviews are coming soon. No ratings have been invented.';
 byId('review-feedback').textContent=account?'You are signed in. Reviews will open here soon.':'Sign in or create an account now, and you can leave reviews once they open.';
 openModal(dlg);
}
async function submitReview(e){e.preventDefault();const f=byId('review-feedback');if(f)f.textContent='Customer reviews are coming soon.';}
function setupCatalog(){if(!catalog)return;try{const q=new URLSearchParams(location.search);if(q.get('sale')==='1'||q.get('sale')==='holiday')active='Holiday Sale';}catch(e){}renderCategories();
 byId('product-search')?.addEventListener('input',e=>{term=e.target.value;renderCatalog();});byId('sort')?.addEventListener('change',e=>{order=e.target.value;renderCatalog();});
 byId('product-grid')?.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;const id=b.dataset.id;const p=inventory.find(x=>x.id===id);if(!p)return;if(b.dataset.action==='edit')openEditor(id);if(b.dataset.action==='reviews')showReviews(id);if(b.dataset.action==='details'&&window.LalaCart&&catalog!=='affiliate-marketing'){window.LalaCart.showDetails(p);return;}if(b.dataset.action==='add'){if(p.purchaseMode==='external'||isHttp(p.affiliateUrl))return;if(p.stock<1||p.status!=='ready')return;if(window.LalaCart){window.LalaCart.addProduct(p);return;}basket[id]=Math.min(p.stock,(basket[id]||0)+1);renderBasket();notify(p.title+' added to quote basket.');}});
 const openManager=()=>openEditor();for(const id of ['open-manager','open-manager-top','manage-inline'])byId(id)?.addEventListener('click',openManager);
 for(const id of ['close-manager','close-cart','overlay'])byId(id)?.addEventListener('click',closeOverlay);
 byId('product-store')?.addEventListener('change',()=>fillCats());
 byId('product-photo')?.addEventListener('change',e=>{imageFile=e.target.files?.[0]||null;byId('photo-preview').textContent=imageFile?`Selected photo: ${imageFile.name}`:'No photo selected';});
 byId('product-form')?.addEventListener('submit',saveItem);
 byId('clear-form')?.addEventListener('click',()=>openEditor());
 byId('open-cart')?.addEventListener('click',()=>{renderBasket();byId('overlay')?.classList.remove('hidden');byId('cart-drawer')?.classList.remove('hidden');});
 byId('checkout-btn')?.addEventListener('click',sendQuote);
 byId('export-json')?.addEventListener('click',()=>{if(!owner)return;const blob=new Blob([JSON.stringify(inventory,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='lala-plaza-products-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
 byId('reviews-form')?.addEventListener('submit',submitReview);byId('review-form')?.addEventListener('submit',submitReview);$$('[data-reviews-close]').forEach(x=>x.addEventListener('click',()=>closeModal(byId('reviews-dialog'))));
 // Shop chat moved to the shared plaza-chat.js widget (all pages, helper personas, AI with preset fallback). It uses the #store-chat-launch button.
 byId('menu-toggle')?.addEventListener('click',()=>$('.sidebar')?.classList.toggle('mobile-open'));
 renderCatalog();renderBasket();}
function enhanceDetails(){const body=byId('lc-details-body');if(!body||body.dataset.pcDone==='1')return;const h=body.querySelector('h3');if(!h)return;const p=inventory.find(x=>x.copy&&x.title===h.textContent);if(!p)return;body.dataset.pcDone='1';const desc=body.querySelector('.lc-details-desc');const box=document.createElement('div');box.className='lc-details-desc pc-copy';box.innerHTML=copyHtml(p.copy);if(desc)desc.replaceWith(box);else h.after(box);const btn=body.querySelector('.lc-primary');if(btn&&p.copy.ship){const s=document.createElement('div');s.innerHTML=shipHtml(p.copy);btn.before(s.firstChild);}}
function watchDetails(){const body=byId('lc-details-body');if(!body){return false;}new MutationObserver(()=>{if(!body.querySelector('h3'))return;if(body.dataset.pcDone==='1'&&body.querySelector('.pc-copy'))return;body.dataset.pcDone='';enhanceDetails();}).observe(body,{childList:true});return true;}
if(catalog){let tries=0;(function w(){if(!watchDetails()&&++tries<40)setTimeout(w,250);})();}
setupCatalog();updateAuthUI();
if(catalog)loadPrepared();
