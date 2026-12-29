// Presentation only. app.js owns all catalog data, filtering, ordering and WhatsApp links.
(() => {
  'use strict';
  const id = key => document.getElementById(key);
  const nodes = selector => Array.from(document.querySelectorAll(selector));
  const content = id('content');
  const art = new Map([
    ['Steel & Iron',0],['Cement',1],['Electrical',2],['Plumbing',3],['Tools',4],['Paint',5],
    ['Roofing',6],['Box Bar',7],['Box Bars',7],['Sand & Aggregate',8],['Adhesives',9],
    ['Hardware',10],['Door & Window',11],['Safety',12],['Nails & Screws',13],['Pipes & Fittings',14]
  ]);
  const artwork = name => 'url("mac-style/cat-' + art.get(name) + '.webp")';
  const shopName = () => id('shop-name').textContent;
  const section = id('products-content');

  // Keep every original category button and its POS click handler.
  function styleCategories() {
    const gallery = id('category-showcase');
    const buttons = nodes('#category-showcase .cat-card');
    const rank = name => art.get(name) ?? 100;
    buttons.sort((a,b)=>rank(a.dataset.cat)-rank(b.dataset.cat));
    for (const button of buttons) {
      const name=button.dataset.cat;
      button.classList.add('cat');
      const category = categories.find(c=>c.name===name);
      const explicitPhoto = category && ['image','imageUrl','img','thumbnail','photo','picture']
        .some(key => typeof category[key]==='string' && category[key].trim().length>20);
      if (art.has(name) && !explicitPhoto) {
        // Standard artwork is only for navigation. Custom POS category photos take precedence.
        button.querySelector('.cat-card-img').style.setProperty('--cover', 'url("mac-style/3d/c-' + art.get(name) + '.webp")');
        button.classList.add('illustrated');
      }
      gallery.append(button);
    }
    id('expand').hidden = buttons.length<=6;
    id('expand').onclick = () => {
      const open = gallery.classList.toggle('expanded');
      id('expand').textContent=open?'Show fewer categories':'Show all categories';
      id('expand').setAttribute('aria-expanded',String(open));
      if(!open) gallery.closest('section').scrollIntoView();
    };
  }

  // Only decorate the placeholder produced by app.js after a photo fails.
  // The source URL, POS-supplied SVGs, and error handler remain untouched.
  function decoratePlaceholder(img) {
    const modal = img.id==='modal-img';
    const box = img.parentElement;
    if (!box || !(modal || box.classList.contains('card-img'))) return;
    const originalFallback = modal
      ? img.src.startsWith('data:image/svg+xml;utf8,') && img.src.includes('id%3D%22p%22')
      : img.src===img.dataset.fallback;
    const name = modal ? id('modal-cat').textContent : box.closest('.card').querySelector('.card-cat')?.textContent;
    const show = originalFallback && art.has(name);
    box.classList.toggle('category-art',show);
    if(show) box.style.setProperty('--cover',artwork(name));
    else box.style.removeProperty('--cover');
  }
  document.addEventListener('load',e=>{
    if (e.target instanceof HTMLImageElement) decoratePlaceholder(e.target);
  },true);

  function mirrorLink(from,to) {
    const source=id(from), copy=id(to);
    copy.hidden=source.hidden || !source.hasAttribute('href');
    if (!copy.hidden) {
      copy.href=source.href;
      if(source.target) copy.target=source.target;
      copy.rel=source.rel;
    }
  }
  function styleShop(){
    nodes('[data-shop]').forEach(el=>el.textContent=shopName());
    id('number').textContent=id('phone-text').textContent;
    mirrorLink('phone-btn','contact-phone');
    for (const key of ['header-quote','footer-quote']) mirrorLink('bulk-cta',key);
    const address=id('footer-visit').querySelector('.static')?.textContent;
    if (address && address!=='—'){
      id('address').textContent=address;
      id('directions').href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(shopName()+', '+address+', Sri Lanka');
      id('directions').hidden=false;
      id('place').textContent=/addalaichenai/i.test(address)?'Addalaichenai, Sri Lanka':address;
    } else id('place').parentElement.hidden=true;
    // Crop only the whitespace in padded, embedded wordmarks like the supplied shop logo.
    const logo=id('logo-img');
    function fitLogo(){
      if (!logo.src.startsWith('data:image/') || logo.naturalWidth!==logo.naturalHeight) return;
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=40;
      const ctx=canvas.getContext('2d');
      if(!ctx) return;
      ctx.drawImage(logo,0,0,40,40);
      const pixels=ctx.getImageData(0,0,40,40).data;
      for(let i=0;i<pixels.length;i+=4){
        const x=(i/4)%40, y=Math.floor(i/160);
        if(x>=5 && x<35 && y>=14 && y<26) continue;
        if(pixels[i+3]>40 && Math.min(pixels[i],pixels[i+1],pixels[i+2])<180) return;
      }
      document.body.classList.add('padded-mark');
      // Use the dark masthead for MAC and keep the POS wordmark in the footer.
      if(/^mac enterprises$/i.test(shopName().trim())){
        logo.hidden=true;
        id('logo-svg').hidden=false;
      }
    }
    if(logo.complete) fitLogo();
    else logo.addEventListener('load',fitLogo,{once:true});
  }

  // The showcase stays usable with the local stills when WebGL is unavailable.
  const slides = ['Adjustable Wrench','Claw Hammer','Tape Measure'];
  const viewer = id('viewer');
  let slide = 0;
  function showSlide(index){
    slide=(index+slides.length)%slides.length;
    id('model-name').textContent=slides[slide];
    id('position').textContent='0'+(slide+1);
    id('tool-model').setAttribute('aria-label',slides[slide]+'. Drag or use the arrow keys to rotate. Press Home to reset.');
    id('still').src='mac-style/3d/model-'+slide+'.webp';
    viewer.dataset.model=slide;
    viewer.dispatchEvent(new Event('modelchange'));
  }
  // Auto slide every 5 seconds. Waits while the visitor is using the viewer,
  // when the tab or hero is out of view, and for reduced-motion users.
  const stage=viewer.closest('.hero');
  const calm=window.matchMedia('(prefers-reduced-motion: reduce)');
  let timer, holding=false;
  function autoplay(){
    clearInterval(timer);
    timer=setInterval(()=>{
      const box=stage.getBoundingClientRect();
      if(holding || calm.matches || document.hidden || id('home').hidden || box.bottom<120) return;
      showSlide(slide+1);
    },5000);
  }
  const hold=on=>{holding=on; if(!on) autoplay()};
  viewer.addEventListener('pointerdown',()=>hold(true));
  for(const type of ['pointerup','pointercancel']) window.addEventListener(type,()=>{if(holding)hold(false)});
  viewer.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hold(true)});
  viewer.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')hold(false)});
  id('previous-slide').onclick=()=>{showSlide(slide-1);autoplay()};
  id('next-slide').onclick=()=>{showSlide(slide+1);autoplay()};
  autoplay();

  function menu(open){
    id('departments').hidden=!open;
    id('product-menu').setAttribute('aria-expanded',String(open));
  }
  function mobile(open){
    id('nav').classList.toggle('active',open);
    id('open-mobile').setAttribute('aria-expanded',String(open));
    id('open-mobile').setAttribute('aria-label',open?'Close menu':'Open menu');
    if(!open) menu(false);
  }
  id('product-menu').onclick=()=>menu(id('departments').hidden);
  id('open-mobile').onclick=e=>{
    const open=!id('nav').classList.contains('active');
    mobile(open);
    if(open&&!e.detail) id('nav').querySelector('a').focus();
  };
  for(const type of ['click','focusin']) document.addEventListener(type,e=>{
    if(!e.target.closest('.dropdown')) menu(false);
    if(!e.target.closest('#nav,#open-mobile') || (type==='click' && e.target.closest('a'))) mobile(false);
  });
  window.matchMedia('(max-width:850px)').addEventListener('change',()=>mobile(false));
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape') return;
    if(!id('departments').hidden){menu(false); id('product-menu').focus()}
    else if(id('nav').classList.contains('active')){mobile(false);id('open-mobile').focus()}
  });

  // The POS still renders every card. Only the page of cards in view is displayed.
  const pageSize=12;
  let page=1;
  function displayPage(index){
    const items=nodes('#content .card');
    const pages=Math.ceil(items.length/pageSize);
    page=Math.max(1,Math.min(index,pages));
    items.forEach((el,i)=>el.hidden=Math.floor(i/pageSize)!==page-1);
    id('catalog-pager').hidden=pages<=1;
    id('page-num').textContent='Page '+page+' of '+pages;
    id('prev-page').disabled=page===1;
    id('next-page').disabled=page>=pages;
  }
  function movePage(delta){
    displayPage(page+delta);
    section.scrollIntoView({behavior:'instant'});
    content.querySelector('.card:not([hidden])')?.focus({preventScroll:true});
  }
  id('prev-page').onclick=()=>movePage(-1);
  id('next-page').onclick=()=>movePage(1);
  const setLayout=rows=>{
    content.classList.toggle('rows',rows);
    id('cards').setAttribute('aria-pressed',String(!rows));
    id('rows').setAttribute('aria-pressed',String(rows));
  };
  id('cards').onclick=()=>setLayout(false);
  id('rows').onclick=()=>setLayout(true);
  function refreshLayout(){
    displayPage(1);
    setLayout(id('rows').getAttribute('aria-pressed')==='true');
    content.querySelectorAll('.card-wa').forEach(btn=>btn.addEventListener('keydown',e=>e.stopPropagation()));
    const selected=document.querySelector('.cat-tab.active');
    id('catalog-title').textContent=selected?.dataset.cat || 'All Products';
    if(selected) {
      const bar=id('category-bar');
      bar.scrollLeft=selected.offsetLeft-(bar.clientWidth-selected.offsetWidth)/2;
    }
  }
  function displaySection(){
    const hash=location.hash || '#home';
    const catalog=['#products','#products-content'].includes(hash);
    id('home').hidden=catalog;
    section.hidden=!catalog;
    id('wa-fab').classList.toggle('visible',catalog);
    nodes('#nav>a').forEach(a=>a.toggleAttribute('data-current',a.hash===hash));
    id('product-menu').toggleAttribute('data-current',catalog);
    if(hash==='#about' || hash==='#contact') id(hash.slice(1)).scrollIntoView({behavior:'instant'});
    else if(hash!=='#main') window.scrollTo({top:0,behavior:'instant'});
  }
  function openCatalog(){
    mobile(false);
    if(location.hash!=='#products') history.pushState(null,'','#products');
    displaySection();
  }
  function reset(){window.clearAllFilters();id('category-bar').scrollLeft=0}
  function ready(){
    styleShop();
    styleCategories();
    showSlide(slide);
    displaySection();
    refreshLayout();
    nodes('.card-img img').filter(img=>img.complete).forEach(decoratePlaceholder);
    new MutationObserver(refreshLayout).observe(content,{childList:true});
    id('category-bar').addEventListener('click',e=>{
      if(e.target.closest('.cat-tab')) openCatalog();
    });
    document.querySelector('.reset-filters').onclick=reset;
    nodes('a[href="#products"]').forEach(a=>a.addEventListener('click',e=>{
      e.preventDefault(); reset(); openCatalog();
    }));
    id('open-search').onclick=()=>{
      if(section.hidden) {reset();openCatalog()}
      else section.scrollIntoView({behavior:'instant'});
      id('search-input').focus({preventScroll:true});
    };
    window.addEventListener('hashchange',displaySection);
    id('back-top').onclick=()=>window.scrollTo(0,0);
    const dialog=id('modal');
    // Phone or browser Back closes the open product instead of leaving the page.
    new MutationObserver(()=>{
      if(!dialog.hidden && !history.state?.product) history.pushState({product:true},'');
      else if(dialog.hidden && history.state?.product) history.back();
    }).observe(dialog,{attributes:true,attributeFilter:['hidden']});
    window.addEventListener('popstate',()=>{
      if(!dialog.hidden && !history.state?.product) id('modal-close').click();
    });
    let origin;
    new MutationObserver(()=>{
      if(dialog.hidden){
        nodes('body>header,body>main,body>footer,#wa-fab').forEach(el=>el.inert=false);
        origin?.focus({preventScroll:true});
      } else {
        origin=document.activeElement;
        nodes('body>header,body>main,body>footer,#wa-fab').forEach(el=>el.inert=true);
        dialog.querySelector('.modal-card').scrollTop=0;
      }
    }).observe(dialog,{attributes:true,attributeFilter:['hidden']});
  }
  // app.js sets aria-busy to false after its three POS files have loaded.
  if(content.getAttribute('aria-busy')==='false') ready();
  else {
    const observer=new MutationObserver(()=>{
      if(content.getAttribute('aria-busy')!=='false') return;
      observer.disconnect();
      ready();
    });
    observer.observe(content,{attributes:true,attributeFilter:['aria-busy']});
  }
})();
