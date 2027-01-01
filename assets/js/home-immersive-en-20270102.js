(() => {
  "use strict";
  const mobile=matchMedia("(max-width:700px)");
  const base="https://asterstyle.jp/en/";
  const routes=new Set(["about","stories","story-hagi","story-maizuru","story-aso-akagyu","story-ensou-haramura","people","person-fujii","person-imai","person-kambayashi","person-yoshida","person-seno","person-kiriko","person-morioka","person-erokumae","films","film-maizuru-01","film-maizuru-02","film-hagi-01","film-aso-01","film-aso-02","event","event-maizuru-tango-seafood-table","event-aso-akagyu-table","projects","kashogama"]);
  const sheet=document.getElementById("as-sheet"), content=document.getElementById("as-sheet-content"), close=document.getElementById("as-close"), back=document.getElementById("as-back"), kind=document.getElementById("as-sheet-kind");
  const hero=document.getElementById("top"), visual=hero.querySelector(".ao-hero-visual"), original=document.getElementById("heroVideo");
  const altBar=document.createElement("div");
  altBar.className="as-alt-controls";altBar.hidden=true;
  altBar.innerHTML='<span id="as-alt-name"></span><div class="as-player-actions"><button id="as-size" type="button" aria-pressed="false">Shrink</button><button id="as-hide" type="button">Hide film</button></div>';
  hero.append(altBar);
  const size=altBar.querySelector("#as-size"), hide=altBar.querySelector("#as-hide");
  back.textContent="Show film";back.setAttribute("aria-label","Show related film again");
  const reel="https://customer-mc1uo1hwp8deqz2h.cloudflarestream.com/";
  const film=(id,label)=>({src:reel+id+"/iframe",label});
  const pairs={
    "story-hagi":film("c9c273feadad616b63b168305354cc43","Hagi · Kenran Farm"),
    "story-maizuru":film("e6819c9d59a1439a9f87aed5ba1046ad","Maizuru · Daiki Kambayashi"),
    "story-aso-akagyu":film("1bc1220406659306587f58171890ca61","Aso · Ryuhei Yoshida")
  };
  const filmPairs={
    "film-hagi-01":{story:"story-hagi",...pairs["story-hagi"]},
    "film-maizuru-01":{story:"story-maizuru",...pairs["story-maizuru"]},
    "film-maizuru-02":{story:"story-maizuru",...film("b33ea36e75a3f3d9856113dcde4577d1","Maizuru · Hironobu Kitagawa")},
    "film-aso-01":{story:"story-aso-akagyu",...pairs["story-aso-akagyu"]}
  };
  let altController=null,chosenFilm=null;
  const body=document.body;
  size.addEventListener("click",()=>{const mini=body.classList.toggle("as-video-mini");size.textContent=mini?"Expand":"Shrink";size.setAttribute("aria-pressed",String(mini))});
  hide.addEventListener("click",hideFilm);
  function resetFilmLayout(){body.classList.remove("as-video-mini","as-video-hidden");size.textContent="Shrink";size.setAttribute("aria-pressed","false");back.hidden=true;back.textContent="Show film";back.setAttribute("aria-label","Show related film again");back.removeAttribute("aria-pressed")}
  function hideFilm(){
    if(!open)return;
    body.classList.add("as-video-hidden");back.hidden=false;
    if(altController){try{altController.pause()}catch{clearAlternate()}}
    else clearAlternate();
    requestAnimationFrame(()=>back.focus({preventScroll:true}));
  }
  function makePairLink(story,filmKey){
    const a=document.createElement("a");a.href=base+story+(story==="story-hagi"?"#watch-read":"");a.className="as-pair-link";a.dataset.asPair=story;if(filmKey)a.dataset.asPairFilm=filmKey;a.textContent="Watch & read";return a
  }
  function installChoices(){
    if(!mobile.matches||document.querySelector(".as-pair-actions"))return;
    const hagiLink=document.querySelector(".home-lead-secondary");
    if(hagiLink){hagiLink.dataset.asPair="story-hagi";hagiLink.classList.add("as-explicit-pair")}
    document.querySelectorAll(".editorial-story-grid .editorial-story-card").forEach(card=>{
      const route=routeOf(card.href);if(!route||!pairs[route.slug])return;
      const wrapper=document.createElement("div");wrapper.className="as-story-entry";
      card.replaceWith(wrapper);wrapper.append(card);
      const row=document.createElement("div");row.className="as-pair-actions";
      const read=document.createElement("a");read.href=route.url;read.className="as-read-link";read.textContent="Read the story";
      row.append(read,makePairLink(route.slug));wrapper.append(row)
    });
    document.querySelectorAll(".home-film-links").forEach(row=>{
      const a=[...row.querySelectorAll("a[href]")].find(a=>routeOf(a.href)?.slug.startsWith("film-"));const key=a&&routeOf(a.href)?.slug;const pair=filmPairs[key];
      if(pair){const combined=makePairLink(pair.story,key);combined.classList.add("as-film-pair-link");row.append(combined)}
    })
  }
  installChoices();
  mobile.addEventListener("change",e=>{if(e.matches)installChoices()});

  let savedScroll=0, priorFocus=null, stack=[],current=null,alternate=null,serial=0,open=false,restoring=false,freeze=[],initialHistory=false,cache=new Map();
  function routeOf(href){
    try{const u=new URL(href,base);if(u.origin!==new URL(base).origin||!u.pathname.startsWith("/en/"))return null;const slug=u.pathname.slice(4).replace(/^\/+|\/+$/g,"").replace(/\.html$/,"");return routes.has(slug)?{slug,hash:u.hash,url:u.href}:null}catch{return null}
  }
  function routeKind(slug){return slug.startsWith("person-")||slug==="people"?"PEOPLE":slug.startsWith("film-")||slug==="films"?"FILMS":slug.startsWith("event")?"TABLE":slug==="projects"||slug==="kashogama"?"PROJECTS":slug==="about"?"ABOUT":"STORIES"}
  function showSheet(keepOpening=false){
    if(open)return;
    document.dispatchEvent(new Event("shizen:pause-home-inline"));
    open=true;priorFocus=document.activeElement;savedScroll=window.scrollY;stack=[];sheet.hidden=false;resetFilmLayout();if(!keepOpening&&typeof pauseHero==="function")pauseHero();
    const nodes=[document.querySelector("header#aster-opening-header"),...Array.from(document.querySelector("main.editorial-home").children).filter(n=>n!==hero),document.querySelector("footer.footer")].filter(Boolean);
    freeze=nodes.map(n=>[n,n.inert]);nodes.forEach(n=>n.inert=true);
    document.body.classList.add("as-sheet-open");
    Object.assign(document.body.style,{position:"fixed",top:-savedScroll+"px",left:"0",right:"0",width:"100%"});
    history.pushState({asPreviewSheet:true},"",location.href);initialHistory=true;
    requestAnimationFrame(()=>close.focus({preventScroll:true}));
  }
  function finishClose(){
    if(!open)return;
    open=false;serial++;stack=[];current=null;clearAlternate();chosenFilm=null;resetFilmLayout();
    sheet.hidden=true;content.replaceChildren();document.body.classList.remove("as-sheet-open","as-about-open");
    for(const [n,v] of freeze)n.inert=v;freeze=[];
    Object.assign(document.body.style,{position:"",top:"",left:"",right:"",width:""});
    window.scrollTo({top:savedScroll,behavior:"instant"});
    try{priorFocus?.focus({preventScroll:true})}catch{}
    initialHistory=false;
  }
  function closeSheet(){
    if(!open)return;
    if(initialHistory&&history.state?.asPreviewSheet){initialHistory=false;history.back();finishClose()}else finishClose();
  }
  window.addEventListener("popstate",()=>{if(open&&!history.state?.asPreviewSheet)finishClose()});
  mobile.addEventListener("change",e=>{if(!e.matches&&open)closeSheet()});
  close.addEventListener("click",closeSheet);
  back.addEventListener("click",()=>{
    if(body.classList.contains("as-about-open")){
      const mini=body.classList.toggle("as-video-mini");
      back.textContent=mini?"Expand":"Shrink";back.setAttribute("aria-label",mini?"Expand opening film":"Shrink opening film");back.setAttribute("aria-pressed",String(mini));return;
    }
    if(!chosenFilm)return;
    body.classList.remove("as-video-hidden");back.hidden=true;
    if(alternate&&altController){try{altController.play()?.catch?.(()=>{})}catch{}}
    else selectFilm(chosenFilm.src,chosenFilm.label)
  });
  document.addEventListener("keydown",e=>{if(!open)return;if(e.key==="Escape"){e.preventDefault();closeSheet()}if(e.key==="Tab"){const focusable=[...sheet.querySelectorAll('a[href],button:not([hidden]),[tabindex="0"]'),...hero.querySelectorAll('button:not([hidden])')].filter(n=>n.getClientRects().length&&!n.disabled);if(!focusable.length)return;let i=focusable.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();focusable.at(-1).focus()}else if(!e.shiftKey&&i===focusable.length-1){e.preventDefault();focusable[0].focus()}}});
  let startY=0;const head=sheet.querySelector(".as-sheet-head");head.addEventListener("touchstart",e=>{startY=e.touches[0].clientY},{passive:true});head.addEventListener("touchend",e=>{if(e.changedTouches[0].clientY-startY>60)closeSheet()},{passive:true});
  function validFilm(src){try{const u=new URL(src);return u.protocol==="https:"&&u.hostname.endsWith(".cloudflarestream.com")&&/\/iframe\/?$/.test(u.pathname)?u:null}catch{return null}}
  function clearAlternate(){
    if(alternate)alternate.remove();alternate=null;altController=null;hero.classList.remove("as-alternate");altBar.hidden=true;
  }
  function selectFilm(src,label){
    const u=validFilm(src);if(!u)return;
    chosenFilm={src,label};
    body.classList.remove("as-video-hidden");back.hidden=true;refreshFilmButtons();
    if(alternate&&new URL(alternate.src).pathname===u.pathname){try{altController?.play()?.catch?.(()=>{})}catch{}return}
    if(typeof pauseHero==="function")pauseHero();
    clearAlternate();u.searchParams.set("autoplay","true");u.searchParams.set("muted","false");u.searchParams.set("controls","true");u.searchParams.set("loop","false");
    alternate=document.createElement("iframe");alternate.className="as-alt-film";alternate.title=label||"Documentary film";alternate.allow="autoplay; encrypted-media; picture-in-picture; fullscreen";alternate.allowFullscreen=true;alternate.src=u.href;visual.append(alternate);
    hero.classList.add("as-alternate");altBar.hidden=false;altBar.querySelector("span").textContent=label||"Documentary film";
    const thisFrame=alternate;
    const attach=()=>{if(thisFrame!==alternate||!window.Stream||altController)return;try{altController=window.Stream(thisFrame)}catch{}};
    alternate.addEventListener("load",attach,{once:true});attach();
  }
  function refreshFilmButtons(){
    const currentPath=chosenFilm&&validFilm(chosenFilm.src)?.pathname;
    content.querySelectorAll(".as-active-film-section").forEach(w=>w.classList.remove("as-active-film-section"));
    content.querySelectorAll(".as-play-film").forEach(b=>{
      const path=validFilm(b.dataset.asFilm)?.pathname;
      const active=!!currentPath&&path===currentPath;
      b.classList.toggle("as-current-film",active);
      const label=path?.includes("f2c7eae92a4b0d9210ccdbbf59b1f56a")?"The Aso Table (56 sec)":b.dataset.asFilmLabel;
      b.textContent="Play "+(label||"related film");
      if(active){
        const w=b.closest(".watch-read,.video-shell,.film-frame,.watch-read-player");
        if(w&&w.querySelectorAll(".as-play-film").length===1&&!w.querySelector("img"))w.classList.add("as-active-film-section");
      }
    })
  }
  async function getPage(slug){
    if(cache.has(slug))return cache.get(slug);
    const url=new URL(slug+".html",location.href);const r=await fetch(url.href,{credentials:"same-origin",headers:{Accept:"text/html"}});if(!r.ok)throw new Error("Unable to load the article");
    const html=await r.text();cache.set(slug,html);return html;
  }
  function makePane(html,route){
    const parsed=new DOMParser().parseFromString(html,"text/html"), root=parsed.querySelector("main");
    if(!root)throw new Error("Unable to load the article content");
    root.querySelectorAll("script,style,noscript,form").forEach(n=>n.remove());
    const pane=document.createElement("div");pane.className="as-pane "+root.className;
    pane.append(...root.childNodes);
    const idMap=new Map();
    pane.querySelectorAll("[id]").forEach(n=>{idMap.set(n.id,"as-inner-"+n.id);n.dataset.originalId=n.id;n.id="as-inner-"+n.id});
    pane.querySelectorAll("[aria-labelledby]").forEach(n=>n.setAttribute("aria-labelledby",n.getAttribute("aria-labelledby").split(" ").map(id=>idMap.get(id)||id).join(" ")));
    pane.querySelectorAll("a[href]").forEach(a=>{const h=a.getAttribute("href");if(h.startsWith("#")){const id=h.slice(1);if(idMap.has(id))a.setAttribute("href","#"+idMap.get(id));else a.href=new URL(h,route.url).href}else{a.href=new URL(h,base).href}});
    pane.querySelectorAll("img").forEach(img=>{const s=img.getAttribute("src");if(s)img.src=new URL(s,base).href;const ss=img.getAttribute("srcset");if(ss){img.srcset=ss.split(",").map(x=>{const [url,...rest]=x.trim().split(/\s+/);return [new URL(url,base).href,...rest].join(" ")}).join(", ")}img.loading="lazy";img.removeAttribute("fetchpriority");img.decoding="async"});
    let firstFilm=null;
    pane.querySelectorAll("iframe,video").forEach(f=>{
      const src=f.getAttribute("src"),u=validFilm(src),label=f.title||pane.querySelector("h1")?.textContent||"Film";
      if(u){firstFilm??={src:u.href,label};const b=document.createElement("button");b.type="button";b.className="as-play-film";b.dataset.asFilm=u.href;b.dataset.asFilmLabel=label;b.textContent="Play film above";f.replaceWith(b)}else f.remove()
    });
    const link=document.createElement("a");link.href=route.url;link.className="as-open-original";link.target="_blank";link.rel="noopener";link.textContent=route.slug==="about"?"Open the About page":"Read the original article";
    pane.append(link);
    return {pane,firstFilm};
  }
  async function render(route,push=true,scroll=0,film=null){
    const about=route.slug==="about";
    if(!open)showSheet(about);else if(push&&current)stack.push({route:current,scroll:content.scrollTop});
    current=route;
    body.classList.toggle("as-about-open",about);
    kind.textContent=about?"ABOUT":"Watch & read";
    sheet.setAttribute("aria-label",about?"About and opening film":"Related film and article");
    if(about){
      // Keep the exact top iframe attached, at its current time and audio state.
      // Moving it visually with fixed positioning must not reload or pause it.
      clearAlternate();chosenFilm=null;resetFilmLayout();
      back.hidden=false;back.textContent="Shrink";back.setAttribute("aria-label","Shrink opening film");back.setAttribute("aria-pressed","false");
    }else back.hidden=!body.classList.contains("as-video-hidden");
    const token=++serial;content.innerHTML='<p class="as-sheet-msg">Loading…</p>';content.scrollTop=0;
    if(film)selectFilm(film.src,film.label);
    try{
      const html=await getPage(route.slug);if(!open||token!==serial)return;
      const {pane,firstFilm}=makePane(html,route);content.replaceChildren(pane);
      // Only the explicit paired choice enters this reader. Other links keep their existing routes.
      if(!about&&!film&&firstFilm)selectFilm(firstFilm.src,firstFilm.label);
      refreshFilmButtons();
      if(scroll>0)content.scrollTop=scroll;
      else if(route.hash&&route.hash!=="#watch-read"){
        const target=[...pane.querySelectorAll("[data-original-id]")].find(n=>n.dataset.originalId===route.hash.slice(1));if(target)target.scrollIntoView({block:"start",behavior:"instant"});
      }
    }catch{
      if(!open||token!==serial)return;
      content.innerHTML='<p class="as-sheet-msg">Unable to load the article.</p>';const a=document.createElement("a");a.href=route.url;a.textContent="Read the original page";a.target="_blank";a.className="as-open-original";content.append(a);
    }
  }
  document.addEventListener("click",e=>{
    if(!mobile.matches||!hero.isConnected||!sheet.isConnected||!(e.target instanceof Element)||e.defaultPrevented)return;
    const b=e.target.closest("[data-as-film],.film-poster-play[data-film-src]");
    if(open&&b&&sheet.contains(b)){
      const src=b.dataset.asFilm||b.dataset.filmSrc,label=b.dataset.asFilmLabel||b.getAttribute("aria-label")||"Related film";
      if(!validFilm(src))return;
      e.preventDefault();e.stopImmediatePropagation();selectFilm(src,label);return
    }
    const a=e.target.closest("a[href]");if(!a||a.classList.contains("as-open-original")||a.target==="_blank"||a.hasAttribute("download")||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    const href=a.getAttribute("href");
    if(open&&href.startsWith("#as-inner-")){e.preventDefault();const n=document.getElementById(href.slice(1));n?.scrollIntoView({behavior:"smooth",block:"start"});return}
    const linkedRoute=routeOf(href);
    if(!open&&linkedRoute?.slug==="about"){
      e.preventDefault();e.stopImmediatePropagation();
      document.querySelector(".ao-nav")?.classList.remove("ao-open");
      document.querySelector(".ao-menu-toggle")?.setAttribute("aria-expanded","false");
      render(linkedRoute);return;
    }
    const story=a.dataset.asPair;if(!story||!pairs[story])return;
    const route=routeOf(base+story);if(!route)return;
    const f=filmPairs[a.dataset.asPairFilm]||pairs[story];
    e.preventDefault();e.stopImmediatePropagation();render(route,true,0,f);
  },true);
  // Preserve explicit desktop navigation and leave every official page untouched.
})();
