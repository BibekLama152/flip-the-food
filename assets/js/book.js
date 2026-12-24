/* ============================================================
   Flip the Food — book.js  (drawer 3 of 5 scripts)

   The book itself: render() assembles the spread, the photo
   pre-paint system keeps every picture decoded before a flip
   can reveal it. The computer flip bends one sheet around
   the centre seam. The phone flip never swaps in a clone:
   render() pre-mounts the whole stage (next page underneath,
   live page, previous page folded at the left hinge, shade,
   cast shadows, tabs), and a drag only writes transforms on
   those resting layers — forward, the live page itself turns;
   back, the folded previous page rotates in over a live page
   that is never touched. That is what stops the one-frame
   blink at touch-down: nothing is built, inserted, removed,
   reclassed or re-rasterised when the finger lands.

   This is the delicate drawer. The comments marked "why"
   explain fixes for blank-photo and popping-shadow bugs —
   read them before simplifying anything here. A turn frame
   writes transforms and opacities only — the side tabs slide
   by transform too (slideTabs) — never layout.

   Sections: render · photo pre-paint (warm) · turn geometry
   · building the turning sheet · shading a frame · release
   animation · go() page changes · drag gesture · keyboard.
   ============================================================ */
"use strict";

/* ---------- rendering & page turns: bound at the middle seam ----
   The book is an open spread. The seam is fixed in the middle;
   every paper is connected there, full height, and stays put.
   Closed, the cover is a single page on the right of the seam.
   Opening folds it fully to the left at full page width: previous
   page resting on the left, current page on the right. A turning
   sheet bends in one continuous curve travelling with the finger
   (the thick cover barely bends), its back and rolling shadow
   above the spread underneath, and lands exactly as the left
   page — same width, same height, top and bottom aligned, no
   sinking, no squeezing, no snap. The free edge tracks the
   finger 1:1 across the whole spread. A frame updates transforms
   and shading only. */
var flipping=false,drag=null,suppressClick=false;
/* the phone stage render() pre-mounted (see setupPhoneStage):
   references to the resting layers a drag transforms, so
   activation needs no DOM query, build or class change */
var phoneStage=null;
/* The side tabs belong to the menu pages only (the numbered
   PAGES entries, printed pages 1-8): cover, contents, Our
   Story and Visit Us are reading pages and carry none. A
   flip's tabMode says how they ride it — "both" ends in the
   menu (out mid-turn, back in on landing), "in" crossing
   into the menu, "out" crossing out of it (into contents
   going back, into Our Story going forward), "off" between
   two tab-less pages. tabOpenNow is how far in the tabs
   currently sit (1 resting, 0 gone); render() carries it
   onto freshly built tabs so a landing re-render never
   snaps them the last few pixels (see slideTabs' settle). */
function tabsShownOn(i){return typeof PAGES[i]==="number";}
function tabModeFor(fromPage,toPage){
  var a=tabsShownOn(fromPage),b=tabsShownOn(toPage);
  return a&&b?"both":!a&&!b?"off":b?"in":"out";
}
var tabOpenNow=null,tabAnim=null,tabQueued=null;
function applyTabOpen(dots,basket,open){
  var out=(1-Math.max(0,Math.min(1,open)))*135;
  /* no CSS transition while sliding: slideTabs and the settle
     tail write the transform every frame themselves, and the
     desktop rest transition would lag behind those writes */
  if(dots){dots.style.transition="none";
    dots.style.transform="translateX("+(-out).toFixed(3)+"%)";}
  if(basket){basket.style.transition="none";
    basket.style.transform="translateX("+out.toFixed(3)+"%)";}
}
/* How far in the tabs sit before a flip starts: read back
   from the transform a previous flip or settle left on them,
   so grabbing the book mid-settle never snaps them. No
   inline transform means resting: in on a menu page, parked
   off the side anywhere else. */
function tabInitialOpen(fromPage,dots,basket){
  var el=dots||basket,m=el&&el.style.transform
    ?el.style.transform.match(/translateX\((-?[\d.]+)%\)/):null;
  if(m)return Math.max(0,Math.min(1,1-Math.abs(parseFloat(m[1]))/135));
  return tabsShownOn(fromPage)?1:0;
}
/* Independent tab motion (demo tabs5): the icons no longer
   follow a curve derived from the sheet position — that
   target-following made them stall around the middle of the
   return, then complete the landing. Instead slideTabs only
   notices which phase the flip is in (heading out, or return
   begun) and this animator moves the tabs on its own clock:
   one continuous ease-in-out run, fastest through the middle,
   no pause points. Return takes ~700ms for the full travel.
   The out leg is short (~190ms) and a return asked for while
   it is still travelling is QUEUED until the tabs are fully
   out, never retargeted mid-flight: tabs4 retargeted at the
   flip's halfway point, so on every menu-to-menu flip (a
   flick especially) the icons barely left before coming
   back, and only entering page 1 — where the return starts
   at once — showed the full slow motion. Queuing makes the
   same out-then-slow-return run on printed pages 1 to 8,
   both directions, however fast the flip. A reversal before
   halfway clears the queue. The animator looks the tabs up
   by id every frame, so a landing re-render that rebuilds
   them never interrupts the motion. */
function cancelTabAnim(){
  if(tabAnim&&tabAnim.raf)cancelAnimationFrame(tabAnim.raf);
  tabAnim=null;tabQueued=null;
}
function runTabQueued(){
  if(tabQueued===null)return;
  var q=tabQueued;tabQueued=null;
  startTabAnim(q,q?700:190);
}
function startTabAnim(to,fullDur){
  var from=(tabOpenNow===null)?to:tabOpenNow;
  if(reduced||Math.abs(to-from)<0.001){
    var queued=tabQueued;
    cancelTabAnim();tabOpenNow=to;
    var d=document.getElementById("dots"),
        b=document.getElementById("basket");
    if(to>=1){[d,b].forEach(function(el){
      if(el){el.style.transform="";el.style.transition="";}
    });}
    else applyTabOpen(d,b,to);
    tabQueued=queued;runTabQueued();
    return;
  }
  if(tabAnim&&tabAnim.to===to)return; /* already heading there */
  cancelTabAnim();
  /* the return keeps a floor under its duration so it reads
     as the same slow loading on every page, even when a
     short out leg left it less than the full travel */
  var dur=Math.max(to>=1?520:90,fullDur*Math.abs(to-from));
  var anim={to:to,raf:0};
  tabAnim=anim;
  var t0=performance.now();
  function step(now){
    if(tabAnim!==anim)return; /* retargeted or cancelled */
    var k=Math.min(1,(now-t0)/dur);
    var e=(1-Math.cos(Math.PI*k))/2; /* ease-in-out, no stall */
    var open=from+(to-from)*e;
    tabOpenNow=open;
    if(activeFlip)activeFlip.tabOpen=open;
    var d=document.getElementById("dots"),
        b=document.getElementById("basket");
    if(k>=1){
      tabAnim=null;tabOpenNow=to;
      if(activeFlip)activeFlip.tabOpen=to;
      if(to>=1){[d,b].forEach(function(el){
        if(el){el.style.transform="";el.style.transition="";}
      });}
      else applyTabOpen(d,b,to);
      runTabQueued(); /* a return queued behind this out leg */
      return;
    }
    applyTabOpen(d,b,open);
    anim.raf=requestAnimationFrame(step);
  }
  anim.raf=requestAnimationFrame(step);
}
/* Landing: the independent return may still be travelling
   after the page lands — that is the slower, smooth loading
   asked for, so never cut it short here. If the out leg is
   still travelling (a fast flick landed before it finished,
   or a spring-back), queue the return behind it instead of
   leaving the tabs parked out on a menu page. Only start a
   return outright if none is running and the tabs are short
   of home. */
function startTabTail(fromOpen){
  if(!tabsShownOn(state.page)){
    tabQueued=null;
    if(!tabAnim)tabOpenNow=0;
    return;
  }
  if(tabAnim){
    if(tabAnim.to===0)tabQueued=1;
    return;
  }
  if(tabOpenNow!==null&&tabOpenNow>=0.999){tabOpenNow=1;return;}
  if(tabOpenNow===null)tabOpenNow=fromOpen;
  startTabAnim(1,700);
}
/* the order drawer's heading + note (built here because
   render() below assembles drawers with the spread) */
function orderDrawerHTML(){
  return '<p class="eyebrow">Your order</p><h2>Order List</h2><div class="rule"></div>'
    +orderNoteHTML()
    +orderActionsHTML()
     +'<p class="note-fine">Written like a server\'s note, but it stays on this page — '
    +'nothing is sent or paid. Copy it to paste into a message.</p>';
}
/* page element for one side of the spread; i<0 is empty table
   (left of the closed cover), i=0 left is the inside cover */
function pageElHTML(i,side,extraCls){
  if(i<0||i>=PAGES.length)return "";
  /* phone shows one live leaf: no resting left page, ever.
     The neighbours are pre-mounted as right-side live faces —
     next page underneath, previous page folded at the hinge
     (see render) — so this builder is never asked for a left
     page on a phone. */
  if(isPhone()&&side==="left")return "";
  var cls="page "+side+(extraCls?" "+extraCls:"")
    +(i===0?(side==="left"?" is-inside":" is-cover"):"");
  var hidden=extraCls&&(extraCls.indexOf("peek")>=0
    ||extraCls.indexOf("phone-prev")>=0);
  return '<div class="'+cls+'" data-page="'+i+'" data-side="'+side+'"'
    +(hidden?' aria-hidden="true" inert':"")+'>'
    +pageHTML(i,side)+'</div>';
}
var lastRenderedPage=-1;
/* preserve (contents jumps only): the target spread's already-
   painted page nodes, kept through the turn by buildCurl. They are
   swapped in over the freshly built pages below, before bind(), so
   landing reuses the exact nodes whose photos already painted
   instead of rebuilding fresh <img> nodes that paint a beat late.
   Their controls were never bound (peeks are inert), so bind()
   below binds them exactly once. */
function render(preserve){
  /* keep both pages' scroll when re-rendering the same spread
     (add to order, drawers, popup); a new spread starts at top,
     exactly where the turning sheet landed */
  var keepScrolls={};
  if(state.page===lastRenderedPage){
    book.querySelectorAll(".page[data-page] .inner").forEach(function(el){
      var pg=el.parentElement.getAttribute("data-page");
      if(el.scrollTop)keepScrolls[pg]=el.scrollTop;
    });
  }
  /* the popup's info section scrolls under its fixed photo;
     keep that scroll across a re-render (Add, Cold/Hot) */
  var prevPop=book.querySelector(".pop-scroll");
  var keepPopScroll=prevPop?prevPop.scrollTop:0;
  var phone=isPhone();
  book.classList.remove("turning","cover-turn");
  phoneStage=null; /* the innerHTML below rebuilds the stage */
  book.classList.toggle("order-open",state.orderOpen);
  book.classList.toggle("contents-open",state.drawer);
  book.classList.toggle("closed",state.page===0);
  book.classList.toggle("open",state.page>0);
  var overlays='<div class="scrim'+((state.drawer||state.orderOpen)?" open":"")+'" id="scrim"></div>'
    +'<div class="drawer'+(state.drawer?" open":"")+'" id="drawer" aria-label="Contents drawer" aria-hidden="'+(!state.drawer)+'">'
    +'<p class="eyebrow">Flip the Food</p><h2>Contents</h2><div class="rule"></div>'+tocRows()+'</div>'
    +'<div class="order-drawer'+(state.orderOpen?" open":"")+'" id="orderDrawer" aria-label="Order list" aria-hidden="'+(!state.orderOpen)+'">'
    +orderDrawerHTML()+'</div>'
    +(state.pop!==null?popHTML():"");
  if(phone){
    /* THE PHONE STAGE, all of it mounted and painted at rest,
       in stacking order (z-index in mobile.css):
         next page underneath — a forward flip uncovers it;
         live page — a forward flip turns THIS element, the
           exact node already on screen, never a clone;
         cast shadows, one under the live page (forward) and
           one over it (back), both parked out of sight;
         previous page folded edge-on at the left hinge — a
           back flip rotates it in over the untouched live
           page;
         side tabs, parked off the side outside the menu
           (cover, contents, Our Story, Visit Us), slid in
           by the flip into the menu, slid out by the flip
           into Our Story, and slid out and back by every
           flip inside the menu.
       A drag therefore builds, inserts, removes and reclasses
       NOTHING: it only writes transforms on these layers.
       Every earlier phone flip swapped the live page for a
       clone (or lifted a pre-built clone over it) in the
       activation frame, and the phone repainted the screen
       once — the blink at the exact touch moment. */
    book.innerHTML=pageElHTML(state.page+1,"right","peek phone-under")
      +pageElHTML(state.page,"right","phone-live")
      +'<div class="phone-cast phone-cast-under" aria-hidden="true"></div>'
      +'<div class="phone-cast phone-cast-over" aria-hidden="true"></div>'
      +(state.page>=1?pageElHTML(state.page-1,"right","phone-prev"):"")
      +(tabsShownOn(state.page)?tabsHTML()
        :tabsHTML().replace(/class="tab /g,'class="tab pending ')
          .replace(/<button /g,'<button inert aria-hidden="true" '))
      +overlays;
  }else{
    /* peeks first, behind the spread: the next right page a
       forward turn reveals, and the left page a backward turn
       reveals (page-2 rests under the current left page). Both
       paint while the book is at rest, before any flip can
       uncover them. */
    book.innerHTML=(state.page===0?welcomeHTML():"")
      +pageElHTML(state.page-2,"left","peek")
      +pageElHTML(state.page+1,"right","peek")
      +pageElHTML(state.page-1,"left")
      +pageElHTML(state.page,"right")
      +(tabsShownOn(state.page)?tabsHTML():"")
      +overlays;
  }
  if(preserve){
    ["left","right"].forEach(function(side){
      var node=preserve[side];
      if(!node)return;
      var fresh=phone&&side==="right"
        ?book.querySelector(".page.phone-live")
        :book.querySelector('.page[data-side="'+side+'"]:not(.peek)');
      if(!fresh)return;
      node.classList.remove("peek","base","jump-target",
        "phone-under","phone-prev");
      if(phone&&side==="right"){
        node.classList.add("phone-live");
        node.style.transform="";node.style.zIndex="";
      }
      node.removeAttribute("aria-hidden");
      node.removeAttribute("inert");
      if("inert" in node)node.inert=false;
      fresh.replaceWith(node);
    });
  }
  bind();
  /* tabs rebuilt mid-return keep the position the return had
     reached; the animator finds them by id and carries on.
     If a menu page is ever rebuilt at rest with the tabs
     short of home and nothing bringing them back (or only
     an out leg still travelling), queue/start the return
     here too — no page may sit with its icons parked out. */
  if(tabsShownOn(state.page)&&tabOpenNow!==null&&tabOpenNow<0.999){
    applyTabOpen(document.getElementById("dots"),
      document.getElementById("basket"),tabOpenNow);
    if(!flipping&&!(drag&&drag.active)){
      if(tabAnim&&tabAnim.to===0)tabQueued=1;
      else if(!tabAnim)startTabAnim(1,700);
    }
  }
  book.querySelectorAll(".page[data-page] .inner").forEach(function(el){
    var pg=el.parentElement.getAttribute("data-page");
    if(keepScrolls[pg])el.scrollTop=keepScrolls[pg];
  });
  if(keepPopScroll){var np=book.querySelector(".pop-scroll");if(np)np.scrollTop=keepPopScroll;}
  if(phone)setupPhoneStage();
  lastRenderedPage=state.page;
  scheduleWarm();
  scheduleFlipWarm();
}
/* Capture the phone stage's layer references and give each
   page its shade: a gradient child parked off the page's left
   edge (clipped by the page), slid in by transform as the
   leaf lifts — shading with no opacity writes and no layer
   appearing mid-flip. Runs at render, while the book is at
   rest; a drag never calls it. */
function ensurePhoneShade(pageEl){
  if(!pageEl||pageEl.querySelector(":scope > .phone-shade"))return;
  var shade=document.createElement("div");
  shade.className="phone-shade";
  shade.setAttribute("aria-hidden","true");
  pageEl.appendChild(shade);
}
function setupPhoneStage(){
  phoneStage={page:state.page,
    under:book.querySelector(".phone-under:not(.jump-target)"),
    live:book.querySelector(".phone-live"),
    prev:book.querySelector(".phone-prev:not(.jump-target)"),
    castUnder:book.querySelector(".phone-cast-under"),
    castOver:book.querySelector(".phone-cast-over"),
    dots:document.getElementById("dots"),
    basket:document.getElementById("basket")};
  ensurePhoneShade(phoneStage.under);
  ensurePhoneShade(phoneStage.live);
  ensurePhoneShade(phoneStage.prev);
}
/* Pay the next flip's photo-scaling cost while the book sits
   still, phone only: draw the neighbouring photos once at
   their exact display scale so the scaled bitmap is cached
   before a flip reveals them. No stage DOM is built here any
   more — the turning layers themselves are pre-mounted by
   render(), and inserting helper nodes at idle was one more
   chance for the phone to repaint under the reader. */
var flipWarmToken=0;
function scheduleFlipWarm(){
  if(!isPhone())return;
  var token=++flipWarmToken,page=state.page;
  var run=function(){
    if(token!==flipWarmToken||flipping||drag||state.page!==page)return;
    warmScaledPage(page);
    warmScaledPage(page+1);
    warmScaledPage(page-1);
  };
  if(window.requestIdleCallback)requestIdleCallback(run,{timeout:600});
  else setTimeout(run,350);
}
/* Draw one page photo once at the scale the flip will show it
   (object-fit:cover over the .art frame, times device pixel
   ratio), so the browser's scaled-image cache already holds
   that bitmap when the turning leaf and the under-page ask
   for it mid-flip instead of scaling 1000x750 under pressure. */
function warmScaledPage(i){
  var p=PAGES[i];
  if(typeof p!=="number")return;
  var src=choiceSrc(MENU[p]);
  var img=book.querySelector('.page img[src="'+src+'"]');
  var art=img?img.closest(".art"):null;
  if(!art)return;
  var r=art.getBoundingClientRect();
  if(r.width<10||r.height<10)return;
  var dpr=Math.min(3,window.devicePixelRatio||1);
  var scale=Math.max(r.width/1000,r.height/750)*dpr;
  var w=Math.round(1000*scale),h=Math.round(750*scale);
  warm(src).then(function(){
    var rec=warmed[src];
    if(!rec||rec.scaledKey===w+"x"+h)return;
    try{
      var c=document.createElement("canvas");
      c.width=w;c.height=h;
      var ctx=c.getContext("2d");
      if(!ctx)return;
      ctx.drawImage(rec.img,0,0,w,h);
      rec.scaled=c;rec.scaledKey=w+"x"+h;
    }catch(e){/* scaling cache is an optimisation, never a requirement */}
  });
}
/* Every book photo is decoded once and kept referenced for the
   life of the page. A turn rebuilds page DOM (strip clones, the
   newly revealed under-page, the landed spread), and a fresh
   <img> only paints in its first frame if the decoded bitmap is
   still alive to reuse — dropping the warm Image let the browser
   evict it, so photos went blank mid-flip and returned at rest.
   The whole set is ~1.6MB, warmed up front (see scheduleWarm). */
var warmed={};
function warm(src){
  if(!src)return Promise.resolve();
  if(warmed[src])return warmed[src].ready;
  var i=new Image();
  i.decoding="async";
  i.src=src;
  /* strong reference: bitmap stays decoded; ready settles only
     when the photo is fetched AND decoded, so a contents jump
     can wait for the real thing instead of guessing */
  var ready=i.decode?i.decode().catch(function(){}):Promise.resolve();
  warmed[src]={img:i,ready:ready};
  return ready;
}
function warmPage(i){
  var p=PAGES[i];
  if(p==="cover")return warm("assets/images/cover-hero.jpg");
  if(p==="story")return warm("assets/images/story-ad.jpg");
  if(typeof p==="number"){
    var m=MENU[p];
    /* Water: both Cold and Hot photos decoded before landing, so
       the toggle crossfades between ready bitmaps, never a blank */
    if(m.imgs)return Promise.all(m.choice.map(function(c){return warm(m.imgs[c]);}));
    return warm(m.img);
  }
  return Promise.resolve();
}
function warmAll(){
  warm("assets/images/cover-hero.jpg");
  /* First flips first: Chicken and Buff are the pages a
     reader reaches in the opening seconds, so their photos
     decode before everything else. The rest — later pages,
     then the popup "half" photos, which no flip ever shows —
     warm at idle, instead of fifteen decodes competing with
     the Cover -> Contents -> Chicken flips. That competition
     landed hardest on Chicken, the first dish page; by Buff
     and Veg the warming was long done and flips were clean.
     A contents jump still waits for its own photo in go(),
     and pointerdown warms both neighbours, so nothing a
     flip can reveal is ever left cold. */
  warm(MENU[0].img);warm(MENU[1].img);
  var rest=function(){
    MENU.slice(2).forEach(function(m){
      warm(m.img);
      if(m.imgs)m.choice.forEach(function(c){warm(m.imgs[c]);});
    });
    warm("assets/images/story-ad.jpg");
    MENU.forEach(function(m){warm(m.half);});
  };
  if(window.requestIdleCallback)requestIdleCallback(rest,{timeout:2500});
  else setTimeout(rest,600);
}
var warmScheduled=false;
function scheduleWarm(){
  if(warmScheduled)return;warmScheduled=true;
  /* Warm everything right after the cover's first paint — not at
     idle time and not at low priority. Idle+low meant a quick
     first contents jump could beat the warming to a page, so its
     photo lagged on the first try and was instant on the second,
     once warm. The whole set is ~1.6MB; warming it up front is
     what makes the first try behave like the second. */
  requestAnimationFrame(function(){
    requestAnimationFrame(warmAll);
  });
}
function stripIds(html){return html.replace(/ id="[^"]*"/g,"");}
/* ---- turn geometry: one sheet, connected at the middle seam,
   folding fully over to the left at full page width ----
   s=0 sheet flat on the right (exactly the static right page);
   s=1 sheet flat on the left, back showing (exactly the static
   left page). The tangent angle phi(u,s) runs 0 -> 180deg along
   the sheet: near the seam it lags the free edge (the bend), and
   the lag relaxes to zero as the sheet settles, so mid-turn it
   arches like held paper, the bend travelling with the finger,
   and at both ends it is flat and aligned. The sheet keeps its
   full width and height through the whole fold: no compression,
   no perspective, no translation. The seam edge is the hinge —
   top corner at the book's top, bottom corner at the book's
   bottom, at every moment. */
function ss01(k){k=Math.max(0,Math.min(1,k));return k*k*(3-2*k);}
function bump01(s){var b=1-Math.pow(2*s-1,2);return ss01(b);}
function phiAt(f,prof,s){
  var b=f.b0+(1-f.b0)*ss01((s-0.68)/0.32);
  return 180*s*(b+(1-b)*prof);
}
function projAt(f,s){ /* free-edge offset from the seam, +right */
  var proj=0;
  for(var i=0;i<f.widths.length;i++)
    proj+=f.widths[i]*Math.cos(phiAt(f,f.profs[i],s)*Math.PI/180);
  return proj;
}
/* Which sheet turns between two spreads. Forward: the sheet's
   front is the page leaving the right, its back is the page that
   will rest on the left; underneath, the new right page and the
   old left page. Backwards is the mirror. A contents jump turns
   a whole chunk at once, so neither side ever snaps. Page 0 on
   the left is the inside cover; -1 is empty table. */
function turnPlan(fromPage,toPage){
  if(toPage>fromPage)return{dir:1,front:fromPage,back:toPage-1,
    underLeft:fromPage-1,underRight:toPage};
  return{dir:-1,front:toPage,back:fromPage-1,
    underLeft:toPage-1,underRight:fromPage};
}
/* Computer only: build the bending strip sheet. The phone
   never calls this — its leaf is a resting stage layer (see
   buildPhoneFlip), so no sheet is built at touch-down there. */
function buildCurl(plan,A,scrollFront,scrollBack,fromPage,toPage){
  var W=book.clientWidth,H=book.clientHeight;
  var isCover=plan.front===0,dir=plan.dir;
  ["drawer","orderDrawer","scrim","pop"].forEach(function(id){
    var el=document.getElementById(id);if(!el)return;
    el.remove();
  });
  /* the welcome card lives on the table under the cover sheet:
     opening, it is already there and the sheet folds over it;
     closing, it must be under the sheet before it lifts, or it
     would pop in only when the cover lands. renderTurn slides
     and fades it with the turn progress, so a closing cover
     starts with it fully faded and shifted left, out of sight
     under the inside cover, and it eases back as s falls. */
  if(isCover&&!book.querySelector(".welcome")){
    var w=document.createElement("div");
    w.innerHTML=welcomeHTML();
    book.insertBefore(w.firstChild,book.firstChild);
  }
  var welcomeEl=isCover?book.querySelector(".welcome"):null;
  /* keep the closed/open class from before the turn: the seam line
     is carried by the curl's own progress-driven copy, so nothing
     about the book's outline or seam changes in one frame */
  book.classList.add("turning");
  /* hinge at the centre seam; a page is half the book */
  var seamX=W/2,pageW=W/2;
  /* The spread underneath the turning sheet. Both under-pages keep
     their exact DOM nodes — the side already on screen, and the
     revealed side pre-mounted as a peek behind the spread since
     the last render — so both photos are already painted at their
     final size and position before the sheet moves. Building the
     revealed page fresh here left its photo blank for the whole
     flip, however warm the decoded bitmap was: text painted, the
     image raster lost to the turning sheet and only landed at
     settle. A contents jump to a non-neighbour page pre-mounts
     its whole target spread in go() before starting, so the
     revealed side here is an already-painted node too, and the
     sheet-side target page stays mounted behind the spread
     (jump-target) painting at its final size for landing. */
  warmPage(plan.front);warmPage(plan.back);
  warmPage(plan.underLeft);warmPage(plan.underRight);
  var keep={};
  book.querySelectorAll(".page").forEach(function(el){
    var pg=parseInt(el.getAttribute("data-page"),10);
    var side=el.getAttribute("data-side");
    if((side==="left"&&pg===plan.underLeft)
      ||(side==="right"&&pg===plan.underRight)){
      el.classList.add("base");
      el.classList.remove("peek");
      el.removeAttribute("aria-hidden");
      el.removeAttribute("inert");
      if("inert" in el)el.inert=false;
      el.querySelectorAll("[data-add]").forEach(function(b){
        var mm=MENU[parseInt(b.getAttribute("data-add"),10)];
        b.textContent=addLabel(mm);
        b.classList.toggle("has-qty",qtyOf(mm)>0);
      });
      keep[side]=el;
    }else if(!el.classList.contains("jump-target"))el.remove();
    /* jump-target: the contents jump's sheet-side target page,
       left mounted as a peek behind the spread through the turn
       so landing can reuse its already-painted node (see go) */
  });
  var under=document.createElement("div");
  under.innerHTML=(keep.left?"":pageElHTML(plan.underLeft,"left","base"))
    +(keep.right?"":pageElHTML(plan.underRight,"right","base"));
  while(under.firstChild)book.insertBefore(under.firstChild,book.firstChild);
  /* cover turn only: crossfading outer-shadow layers behind the
     pages (see .book-shadow), opacities set by renderTurn below in
     this same task, before anything paints */
  var bookShadows=null;
  if(isCover){
    book.classList.add("cover-turn");
    var bs=document.createElement("div");
    bs.innerHTML='<div class="book-shadow left page-left"></div>'
      +'<div class="book-shadow right page-right"></div>'
      +'<div class="book-shadow right cover"></div>';
    while(bs.firstChild)book.insertBefore(bs.firstChild,book.firstChild);
    bookShadows={
      left:book.querySelector(".book-shadow.page-left"),
      right:book.querySelector(".book-shadow.page-right"),
      cover:book.querySelector(".book-shadow.cover")};
  }
  /* tabs for any flip that touches the menu: already mounted
     when leaving it (back to contents, or forward into Our
     Story), mounted here when entering it. Either way
     renderTurn below sets their slide transform in this same
     task, before anything paints — entering, they start
     parked off the side and slide in with the sheet; no pop
     at the first frame. A flip between tab-less pages
     (cover <-> contents, Our Story <-> Visit Us) mounts
     none: hidden off-side is simply absent there. */
  if((tabsShownOn(fromPage)||tabsShownOn(toPage))
      &&!document.getElementById("dots")){
    var t=document.createElement("div");t.innerHTML=tabsHTML();
    while(t.firstChild)book.appendChild(t.firstChild);
  }
  var frontHTML=stripIds(pageHTML(plan.front,"right"));
  var backHTML=stripIds(pageHTML(plan.back,"left"));
  /* 16 hinged strips (12 for the stiff cover): enough that the
     bend reads as one continuous paper surface, few enough that
     building the sheet and updating a frame stay well inside
     16ms. */
  var N=isCover?12:16;
  var widths=[],profs=[],cum=0,i;
  for(i=0;i<N;i++){
    widths[i]=Math.round((i+1)*pageW/N)-Math.round(i*pageW/N);
    var u=(cum+widths[i]/2)/pageW;
    profs[i]=u*u*(3-2*u);
    cum+=widths[i];
  }
  /* Build strips by cloning two parsed page templates instead of
     parsing the page HTML once per strip — the sheet appears in
     the same frame the finger starts moving, no build hitch. */
  function template(side,html,extra){
    var d=document.createElement("div");
    d.className="clone-page "+side+(extra?" "+extra:"");
    d.style.width=pageW+"px";
    d.innerHTML=html;
    /* turning clones carry no steam (it was display:none in
       the curl anyway — now the blurred layers are never even
       built) and their photos decode async: the bitmap is
       warm, and sync decoding in 16-32 clones could only
       stall the flip's first frame */
    d.querySelectorAll(".steam").forEach(function(el){el.remove();});
    d.querySelectorAll("img").forEach(function(img){img.decoding="async";});
    return d;
  }
  var frontTpl=template("right",frontHTML,isCover?"is-cover":"");
  var backTpl=template("left",backHTML,plan.back===0?"is-inside":"");
  function shade(cls){
    var d=document.createElement("div");
    d.className="seg-shade "+cls;
    return d;
  }
  var sheetEl=document.createElement("div");
  sheetEl.className="sheet";
  var parent=sheetEl,cum2=0;
  for(i=0;i<N;i++){
    var wi=widths[i];
    var seg=document.createElement("div");
    seg.className="seg"+(i===N-1?" last":"");
    /* strips overlap their neighbour by 2px at the hinge (the
       shade insets by the same 2px in desktop.css), so the
       rotating strips never open hairline gaps */
    seg.style.left=i===0?seamX+"px":"calc(100% - 2px)";
    seg.style.width=(wi+2)+"px";
    var faceF=document.createElement("div");
    faceF.className="seg-face";
    var cloneF=frontTpl.cloneNode(true);
    cloneF.style.left=(-cum2)+"px";
    faceF.appendChild(cloneF);
    faceF.appendChild(shade("dark"));
    faceF.appendChild(shade("light"));
    var faceB=document.createElement("div");
    faceB.className="seg-face seg-back";
    var cloneB=backTpl.cloneNode(true);
    cloneB.style.left=(-(pageW-cum2-wi))+"px";
    faceB.appendChild(cloneB);
    faceB.appendChild(shade("dark"));
    faceB.appendChild(shade("light"));
    seg.appendChild(faceF);
    seg.appendChild(faceB);
    parent.appendChild(seg);
    parent=seg;
    cum2+=wi;
  }
  var curl=document.createElement("div");
  curl.className="curl";curl.setAttribute("aria-hidden","true");
  /* corner-led skew pivots on the seam itself: the connected edge
     cannot move, only the free corner leads up or down */
  curl.style.transformOrigin=seamX+"px 50%";
  curl.innerHTML='<div class="under-shadow left"></div>'
    +'<div class="under-shadow right"></div>'
    +'<div class="turn-shadow"></div>'
    +'<div class="seam-shadow"></div>'
    +'<div class="seam-line"></div>';
  curl.insertBefore(sheetEl,curl.querySelector(".seam-shadow"));
  book.appendChild(curl);
  if(scrollFront)curl.querySelectorAll(".clone-page.right .inner")
    .forEach(function(el){el.scrollTop=scrollFront;});
  if(scrollBack)curl.querySelectorAll(".clone-page.left .inner")
    .forEach(function(el){el.scrollTop=scrollBack;});
  var segs=Array.prototype.slice.call(curl.querySelectorAll(".seg"));
  /* grabbed near a corner, paper bends more; grabbed mid-edge, it
     stays stiffer. The cover is stiffest of all, but still bends:
     as a rigid board it read as squashed against the page beneath. */
  var corner=Math.max(-1,Math.min(1,(A.y/H-0.5)*2));
  var tabMode=tabModeFor(fromPage,toPage),
      dotsEl=document.getElementById("dots"),
      basketEl=document.getElementById("basket"),
      tabInit=tabInitialOpen(fromPage,dotsEl,basketEl);
  var f={dir:dir,isCover:isCover,phone:false,W:W,H:H,seamX:seamX,pageW:pageW,
    widths:widths,profs:profs,A:A,corner:corner,
    s:dir>0?0:1,dy:0,curl:curl,segs:segs,
    b0:(isCover?0.64:0.48)-Math.abs(corner)*(isCover?0.05:0.10),
    fromPage:fromPage,toPage:toPage,plan:plan,
    shadesFD:segs.map(function(seg){
      return seg.querySelector(":scope > .seg-face:not(.seg-back) > .seg-shade.dark");}),
    shadesFL:segs.map(function(seg){
      return seg.querySelector(":scope > .seg-face:not(.seg-back) > .seg-shade.light");}),
    shadesBD:segs.map(function(seg){
      return seg.querySelector(":scope > .seg-back > .seg-shade.dark");}),
    shadesBL:segs.map(function(seg){
      return seg.querySelector(":scope > .seg-back > .seg-shade.light");}),
    lastShade:new Float32Array(N*4).fill(-1),
    shadow:curl.querySelector(".turn-shadow"),
    seamShadow:curl.querySelector(".seam-shadow"),
    seamLine:curl.querySelector(".seam-line"),
    bookShadows:bookShadows,welcome:welcomeEl,
    dots:dotsEl,basket:basketEl,
    /* how the tabs ride this flip (see tabModeFor/slideTabs);
       tabOffset carries a mid-settle grab into the flip so
       the tabs start exactly where the settle left them */
    tabMode:tabMode,tabOpen:tabInit,
    tabOffset:(tabMode==="both"||tabMode==="out")?tabInit-1:0,
    underLeft:curl.querySelector(".under-shadow.left"),
    underRight:curl.querySelector(".under-shadow.right")};
  /* Finger mapping: the free edge tracks the finger 1:1 across
     the whole spread, right edge to left edge. Projection is
     monotonic in s, so a lookup table inverts it exactly; the
     edge naturally slows into the landing as the sheet flattens,
     like paper falling the last bit on its own. */
  f.table=[];
  for(i=0;i<=160;i++){
    var v=projAt(f,i/160);
    if(i>0&&v>f.table[i-1])v=f.table[i-1];
    f.table.push(v);
  }
  f.startVirtual=f.table[dir>0?0:160];
  renderTurn(f,f.s,0);
  return f;
}
/* ---------- phone flip: turn a resting stage layer ----------
   No clone is built and the live page is never swapped out.
   Forward, the leaf IS the live page element, rotating on
   the left hinge over the next page pre-mounted underneath.
   Back, the leaf is the previous page pre-mounted folded
   edge-on at the hinge, rotating in over the live page,
   which stays pixel-untouched underneath. buildPhoneFlip
   only collects references render() already mounted; the
   first visual change of a drag is renderPhoneLeaf writing
   transforms, after the activation threshold (see the drag
   gesture, which also absorbs that threshold so the first
   frame moves the leaf by about a pixel, not by the whole
   threshold at once).

   s is the sheet position: 0 flat covering the screen, 0.5
   edge-on at the hinge. Only that half is ever visible on a
   phone, so a turn travels it: forward 0 -> 0.5 reveals the
   next page, back 0.5 -> 0 unfolds the previous page. The
   leaf's free edge sits at x = W*cos(pi*s) and the drag
   anchors it to the finger's travel — identical both ways,
   so going back traces exactly like going in. A contents
   jump reuses the same flip: forward still turns the live
   page (go() swaps the target in underneath, covered, while
   its photo decodes), back turns a target leaf go() mounted
   edge-on during the same wait. */
function buildPhoneFlip(dir,fromPage,toPage,A,jumpLeaf){
  var W=book.clientWidth,H=book.clientHeight;
  var leafEl=dir>0?phoneStage.live:(jumpLeaf||phoneStage.prev);
  var tabMode=tabModeFor(fromPage,toPage),
      tabInit=tabInitialOpen(fromPage,phoneStage.dots,phoneStage.basket);
  var f={dir:dir,isCover:(dir>0?fromPage:toPage)===0,
    phone:true,phoneLeaf:true,W:W,H:H,seamX:0,pageW:W,A:A,
    corner:Math.max(-1,Math.min(1,(A.y/H-0.5)*2)),
    s:dir>0?0:0.5,dy:0,leafEl:leafEl,
    shadeEl:leafEl?leafEl.querySelector(":scope > .phone-shade"):null,
    castEl:dir>0?phoneStage.castUnder:phoneStage.castOver,
    dots:phoneStage.dots,basket:phoneStage.basket,
    /* tabs: parked off the side outside the menu; a flip
       crossing its boundary slides them in or out with the
       leaf (into Our Story counts as out, back to Water as
       in), and a flip inside the menu slides both out to
       their edges and back as the page lands (slideTabs) */
    tabMode:tabMode,tabOpen:tabInit,
    tabOffset:(tabMode==="both"||tabMode==="out")?tabInit-1:0,
    fromPage:fromPage,toPage:toPage,plan:turnPlan(fromPage,toPage),
    stageNeighbour:!jumpLeaf&&Math.abs(toPage-fromPage)===1,
    table:[]};
  for(var i=0;i<=160;i++)f.table.push(W*Math.cos(Math.PI*i/160));
  /* drag anchor: forward edge starts at x=W, back edge at x=0;
     applyDrag adds the finger's travel, clamped to the screen */
  f.startVirtual=dir>0?W:0;
  /* deliberately no renderTurn here: the stage's resting CSS
     transforms are already the exact first frame, so building
     the flip object changes nothing on screen */
  return f;
}
function virtualAt(f,s){
  var x=Math.max(0,Math.min(160,s*160)),i=Math.floor(x);
  if(i>=160)return f.table[160];
  return f.table[i]+(f.table[i+1]-f.table[i])*(x-i);
}
function solveS(f,target){
  var t=f.table;
  if(target>=t[0])return 0;
  if(target<=t[160])return 1;
  var lo=0,hi=160;
  while(hi-lo>1){
    var mid=(lo+hi)>>1;
    if(t[mid]>target)lo=mid;else hi=mid;
  }
  var span=t[lo]-t[hi];
  return (lo+(span>0?(t[lo]-target)/span:0))/160;
}
/* Both side tabs slide out and back on menu flips, never
   fading. This only detects the phase from the sheet's
   travel progress t (0 start -> 1 landed) and hands the
   motion to startTabAnim's own clock — deriving the tab
   position from the sheet curve made the return stall in
   the middle, so no position curve lives here any more:
   - inside the menu (printed pages 1 to 8): first half of
     the turn heads out, second half is the return phase;
   - crossing into the menu: return from the start;
   - crossing out of it, or between tab-less pages: out.
   Reversing a drag across the halfway point clears any
   queued return and heads back out, so a spring-back or
   mid-flight grab never jumps or sticks. This runs every
   frame, not only on a phase change, so a landing re-render
   or a lost edge can never leave a later page without the
   motion: startTabAnim no-ops while already heading the
   right way. */
function slideTabs(f,p){
  var t=f.dir>0?p:1-p; /* travel progress, 0 start -> 1 landed */
  var want;
  if(f.tabMode==="both")want=t>=0.5?1:0;
  else if(f.tabMode==="in")want=1;
  else want=0;
  if(tabOpenNow===null)tabOpenNow=f.tabOpen;
  f.tabOpen=tabOpenNow;
  f.tabWant=want;
  if(want===0){
    tabQueued=null;
    startTabAnim(0,190);
  }else if(tabAnim&&tabAnim.to===0&&tabOpenNow>0.03){
    tabQueued=1; /* finish going out first, then return */
  }else{
    tabQueued=null;
    startTabAnim(1,700);
  }
}
/* One phone-flip frame: transforms on the leaf, its shade,
   the cast shadow and both tabs. No class, layout or DOM
   writes, so the compositor moves layers it already
   rasterised at rest and nothing repaints. Every effect is
   parked out of sight at both flat ends and grows from the
   geometry itself:
   - shade: a gradient child of the leaf, parked off its
     left edge; it slides in from the hinge as the leaf
     lifts, its transparent tail arriving first;
   - cast shadow: a fixed band whose visible slice is the
     part the leaf does not cover, widening as the leaf
     lifts and sliding back under it at both landings;
   - tabs: inside the menu both slide out to their edges
     mid-turn and back in as the page lands; crossing into
     or out of the menu they slide in or out for good;
     outside it (cover, contents, Our Story, Visit Us) they
     stay parked off the side. */
function renderPhoneLeaf(f,s,dy){
  /* a whisper past flat for the settle bounce; never past
     edge-on, where the leaf's back would show mirrored */
  s=Math.max(-0.02,Math.min(0.5,s));
  f.s=s;f.dy=dy||0;
  var vis=Math.max(0,Math.min(0.5,s)); /* the visible half */
  var lift=Math.sin(2*Math.PI*vis);    /* 0 flat, 1 mid-turn, 0 edge-on */
  /* cubed envelope: zero slope at both flat ends, so the
     first drag frame (a pixel or two of travel) shades and
     shadows by almost nothing, and landings match rest */
  var env=lift*lift*lift;
  /* corner-led diagonal, subtle: the free corner traces the
     finger up/down, the hinge edge never moves */
  var dyC=Math.max(-f.H*0.4,Math.min(f.H*0.4,f.dy));
  var skew=Math.max(-1.4,Math.min(1.4,
    Math.atan2(dyC,f.pageW)*180/Math.PI*0.3))*env;
  f.leafEl.style.transform="skewY("+skew.toFixed(3)+"deg) "
    +"rotateY("+(-180*s).toFixed(3)+"deg)";
  if(f.shadeEl)f.shadeEl.style.transform=
    "translateX("+(-100+100*env).toFixed(3)+"%)";
  var edgeX=f.W*Math.cos(Math.PI*vis);
  if(f.castEl)f.castEl.style.transform="translate("
    +(edgeX-(1-env)*90).toFixed(1)+"px,"
    +(f.dy*0.2).toFixed(1)+"px)";
  /* vis is the visible half-turn: 0 flat on screen, 0.5
     edge-on at the hinge, so vis*2 is the sheet position
     slideTabs works in — the same 0..1 the computer sheet
     uses, whichever way the leaf is travelling. */
  slideTabs(f,vis*2);
}
/* One frame = transforms and opacities only. No layout reads, no
   background/gradient repaints, no CSS-variable updates. */
function setShade(f,idx,el,v){
  if(!el)return;
  /* near-zero threshold: a coarser one made strips update in
     visible steps at different moments, a faint strobing */
  if(Math.abs(f.lastShade[idx]-v)<0.0004)return;
  f.lastShade[idx]=v;
  el.style.opacity=v.toFixed(3);
}
function renderTurn(f,s,dy){
  if(f.phoneLeaf){renderPhoneLeaf(f,s,dy);return;}
  /* a whisper past flat is allowed for the springy settle bounce;
     the sheet stays bound at the seam either way */
  s=Math.max(-0.02,Math.min(1.02,s));
  f.s=s;f.dy=dy||0;
  var liftArc=bump01(Math.max(0,Math.min(1,s)));
  var proj=0,prevPhi=0,i;
  for(i=0;i<f.widths.length;i++){
    var phi=phiAt(f,f.profs[i],s);
    proj+=f.widths[i]*Math.cos(phi*Math.PI/180);
    /* a hair of translateZ per strip (paper thickness) keeps
       neighbouring strips from z-fighting in their 1px overlap */
    f.segs[i].style.transform="rotateY("+(-(phi-prevPhi)).toFixed(3)+"deg) translateZ(0.15px)";
    prevPhi=phi;
    /* Rolling light from one continuous shading law for both
       faces: darkening follows 1-|cos(phi)|, so it is zero flat,
       deepest edge-on, and — crucially — the SAME value on the
       front and back at phi=90, where a strip flips faces. The old
       separate front/back ramps disagreed there (0.44 vs 0.29), so
       every strip's shade jumped as it crossed, twelve little
       flickers per cover turn. Highlights are smooth bells where
       each face catches the light, zero at both flat ends. */
    var dark=0.38*(1-Math.abs(Math.cos(phi*Math.PI/180)));
    setShade(f,i*4,f.shadesFD[i],dark);
    setShade(f,i*4+1,f.shadesFL[i],
      0.11*liftArc*Math.exp(-Math.pow((phi-30)/26,2)));
    setShade(f,i*4+2,f.shadesBD[i],dark);
    setShade(f,i*4+3,f.shadesBL[i],
      0.10*liftArc*Math.exp(-Math.pow((phi-150)/26,2)));
  }
  var lift=Math.pow(Math.max(0,Math.sin(Math.PI*s)),1.5);
  /* Cast shadow: one symmetric band centred on the free edge,
     sliding with it across the whole spread. Its centre offset
     eases through zero at the seam instead of the band teleporting
     from one side of the edge to the other at full opacity — that
     teleport was the worst of the flicker. */
  var edgeX=f.seamX+proj;
  f.shadow.style.transform="translate("
    +(edgeX-75+26*Math.max(-1,Math.min(1,proj/f.pageW))).toFixed(1)+"px,"
    +(f.dy*0.25+10*lift).toFixed(1)+"px)";
  f.shadow.style.opacity=(0.85*lift).toFixed(3);
  /* diffuse seam-side shadow on both pages: fixed gradients,
     opacity from the lift only, zero at both flat ends */
  f.underRight.style.opacity=(0.38*lift).toFixed(3);
  f.underLeft.style.opacity=(0.38*lift).toFixed(3);
  /* valley shading centred on the seam, zero at both flat ends
     (it used to sit at 0.35 at rest, popping in on the first
     drag frame and out again on landing) */
  f.seamShadow.style.opacity=(0.6*liftArc).toFixed(3);
  /* seam line: full strength through a normal turn (matching the
     static spread at both ends), growing/shrinking with the cover */
  f.seamLine.style.opacity=(f.isCover?ss01(s):1).toFixed(3);
  /* cover turn: outer shadow crossfades cover -> spread, the left
     page's shadow arriving as the cover lands on it; exactly the
     static shadows at s=0 and s=1 */
  if(f.bookShadows){
    var cs=ss01(s);
    f.bookShadows.cover.style.opacity=(1-cs).toFixed(3);
    f.bookShadows.right.style.opacity=cs.toFixed(3);
    f.bookShadows.left.style.opacity=ss01((s-0.55)/0.45).toFixed(3);
  }
  /* welcome card: as the cover opens it slips left off the table
     and fades away under the sheet, 1:1 with the flip — drag,
     flick and spring-back all move it, and closing the cover
     runs the same path in reverse, sliding it back in. Clamped
     to the flat ends so the settle overshoot never pushes it
     past rest or below invisible; exactly the static card at
     s=0 and fully gone at s=1, so neither landing pops. The
     slide is on the wrapper, leaving the card's own resting
     tilt untouched. */
  if(f.welcome){
    var wk=ss01(s);
    f.welcome.style.opacity=(1-wk).toFixed(3);
    f.welcome.style.transform="translate3d("+(-16*wk).toFixed(2)+"%,0,0)";
  }
  /* Corner-led diagonal: the free corner traces the finger up or
     down while the seam edge stays put — skew pivots on the seam,
     so the connected edge, its top corner and its bottom corner
     never move. It fades out as the sheet crosses to the left, so
     the folded side never drops or sinks, and it is zero at both
     flat ends so every landing is exact. */
  var dyC=Math.max(-f.H*0.4,Math.min(f.H*0.4,f.dy));
  var env=liftArc*ss01(proj/(0.42*f.pageW));
  var skew=Math.max(-2.4,Math.min(2.4,
    Math.atan2(dyC,f.pageW)*180/Math.PI*0.38))*env;
  f.curl.style.transform=skew?"skewY("+skew.toFixed(3)+"deg)":"";
  /* both tabs slide with the sheet (see slideTabs), from
     the sheet's own position s — clamped so the settle
     overshoot past flat never pushes them past rest. */
  slideTabs(f,Math.max(0,Math.min(1,s)));
}
/* Release/auto motion in s (rotation) space, not edge-projection
   space: interpolating projection makes the sheet rotate violently
   near flat (projection barely moves there), which read as a snap
   into the fold. Hermite with the finger's own release speed as
   the starting slope and a gentle landing slope, clamped so it
   can never land early or lift back up — plus a small springy
   settle: the sheet overshoots flat by a whisper and relaxes
   back, like paper fluttering down onto the spread. */
var activeFlip=null,animRaf=0;
function animateTurn(f,toS,dur,arc,done,vS){
  if(reduced||dur<=0){renderTurn(f,toS,0);done();startTabTail(f.tabOpen);return;}
  var fromS=f.s,D=toS-fromS,fromDy=f.dy;
  if(Math.abs(D)<0.0005){renderTurn(f,toS,0);done();startTabTail(f.tabOpen);return;}
  var m0=(vS&&vS*D>0)?Math.max(0,Math.min(2.8,vS*dur/D)):0;
  var bounce=0.009*Math.min(1,Math.abs(D)*2.2);
  var t0=performance.now();
  activeFlip=f;
  function step(now){
    var k=Math.min(1,(now-t0)/dur);
    if(k>=1){
      animRaf=0;activeFlip=null;
      renderTurn(f,toS,0);done();startTabTail(f.tabOpen);return;
    }
    var k2=k*k,k3=k2*k;
    var e=(k3-2*k2+k)*m0+(-2*k3+3*k2);
    var settle=k>0.7?bounce*Math.sin(Math.PI*(k-0.7)/0.3):0;
    var dy=fromDy*(1-ss01(k))+(arc||0)*Math.pow(Math.sin(Math.PI*k),2);
    renderTurn(f,fromS+D*e+(D>0?settle:-settle),dy);
    animRaf=requestAnimationFrame(step);
  }
  animRaf=requestAnimationFrame(step);
}
function go(i,animate){
  i=Math.max(0,Math.min(PAGES.length-1,i));
  if(i===state.page||flipping){
    if(!flipping&&(state.drawer||state.orderOpen)){toggleDrawer(false);toggleOrder(false);}
    return;}
  state.drawer=false;state.orderOpen=false;state.pop=null;state.justAdded=null;
  if(!animate||reduced){cancelTabAnim();tabOpenNow=null;state.page=i;render();return;}
  var dir=i>state.page?1:-1;
  if(isPhone()){
    /* Phone: turn a resting stage layer (buildPhoneFlip).
       Drawers close with their own animation over the flip;
       the popup, if any, goes first. Neither is a drag, so
       this is the reader's tap doing exactly what it asked. */
    toggleDrawer(false);toggleOrder(false);
    var popEl=document.getElementById("pop");
    if(popEl)popEl.remove();
    flipping=true;
    var startPhone=function(jumpLeaf){
      var A={x:book.clientWidth,y:book.clientHeight*0.74};
      var f=buildPhoneFlip(dir,state.page,i,A,jumpLeaf);
      animateTurn(f,dir>0?0.5:0,
        f.isCover?560:(Math.abs(i-state.page)>1?600:500),
        -book.clientHeight*0.045,function(){
          var keep=jumpPreserve();
          state.page=i;flipping=false;render(keep);
        },0);
    };
    if(Math.abs(i-state.page)<=1){startPhone(null);return;}
    /* Contents jump: the target is not a stage neighbour, so
       mount just that one page where the flip needs it —
       forward underneath the live page (fully covered),
       back folded edge-on at the hinge (invisible) — and
       give its photo a decode plus painted frames before
       anything moves. The live page is never swapped, and
       landing reuses this painted node (jumpPreserve). */
    var holder=document.createElement("div");
    holder.innerHTML=pageElHTML(i,"right",
      dir>0?"peek phone-under jump-target":"phone-prev jump-target");
    var node=holder.firstChild;
    ensurePhoneShade(node);
    if(dir>0){
      node.style.zIndex="2"; /* above the neighbour under-page */
      book.insertBefore(node,phoneStage.live);
    }else{
      /* under the tabs, not inside a tab's clip lane: the
         lane is the dots button's parent (see tabsHTML) */
      book.insertBefore(node,
        phoneStage.dots?phoneStage.dots.parentElement:null);
    }
    var img=node.querySelector("img");
    var ready=Promise.all([warmPage(i),
      (img&&img.decode)?img.decode().catch(function(){}):Promise.resolve()]);
    var timedOut=new Promise(function(res){setTimeout(res,3000);});
    Promise.race([ready,timedOut]).then(function(){
      requestAnimationFrame(function(){
        requestAnimationFrame(function(){
          requestAnimationFrame(function(){
            startPhone(dir<0?node:null);
          });
        });
      });
    });
    return;
  }
  var plan=turnPlan(state.page,i);
  flipping=true;
  var start=function(){
    var W=book.clientWidth,H=book.clientHeight;
    var A={x:W,y:H*0.74};
    var f=buildCurl(plan,A,
      dir>0?pageScroll("right"):0,dir>0?0:pageScroll("left"),
      state.page,i);
    animateTurn(f,dir>0?1:0,
      f.isCover?620:(Math.abs(i-state.page)>1?640:540),-H*0.045,function(){
      var keep=jumpPreserve();
      state.page=i;flipping=false;render(keep);
    },0);
  };
  /* A neighbour turn's revealed page is already pre-painted as a
     peek behind the spread, so it starts at once. A contents jump
     to a non-neighbour page has no such peek: pre-mount the whole
     target spread as peeks under the current spread — the same
     v18 neighbour-peek approach, applied to the jump target —
     and give both photos a decode plus two painted frames before
     the sheet moves. buildCurl then promotes the revealed side
     to the under-page and keeps the sheet-side page mounted
     behind the spread through the turn; on landing, render()
     reuses those exact painted nodes instead of rebuilding fresh
     pages whose photos painted a beat after the flip settled.
     Only the two target pages are mounted, only for this jump. */
  if(Math.abs(i-state.page)<=1){start();return;}
  var holder=document.createElement("div");
  holder.innerHTML=pageElHTML(i-1,"left","peek jump-target")
    +pageElHTML(i,"right","peek jump-target");
  var nodes=[];
  while(holder.firstChild){
    nodes.push(holder.firstChild);
    book.insertBefore(holder.firstChild,book.firstChild);
  }
  /* Wait for the target spread's photos to be truly decoded —
     both the warmed bitmaps and the peek nodes' own images —
     even on a cold cache. The old 400ms cap gave up early on a
     cold first try and flipped before the photo was ready,
     which was exactly the first-try lag (the second try was
     warm, so it looked fixed). The generous cap below only
     guards against a hung network; it is not a head start. */
  var ready=Promise.all([warmPage(i-1),warmPage(i)].concat(nodes.map(function(node){
    var img=node.querySelector("img");
    return (img&&img.decode)?img.decode().catch(function(){}):Promise.resolve();
  })));
  var timedOut=new Promise(function(res){setTimeout(res,3000);});
  Promise.race([ready,timedOut]).then(function(){
    /* let the decoded photos actually paint in the mounted
       peeks for a couple of frames before the sheet moves */
    requestAnimationFrame(function(){
      requestAnimationFrame(function(){
        requestAnimationFrame(start);
      });
    });
  });
}
/* The jump target spread's painted nodes, for render() to reuse on
   landing. The contents page is never preserved: it has no photo
   to lag, and its "current page" highlight must be built fresh
   for the page being landed on. */
function jumpPreserve(){
  var out={};
  book.querySelectorAll(".page.jump-target").forEach(function(el){
    if(parseInt(el.getAttribute("data-page"),10)===CONTENTS_PAGE)return;
    out[el.getAttribute("data-side")]=el;
  });
  return out;
}

function pageScroll(side){
  var el=book.querySelector('.page:not(.peek)[data-side="'+side+'"] .inner');
  return el?el.scrollTop:0;
}
/* ---------- drag gesture: the free edge traces the finger across
   the whole spread. Pointer moves are coalesced to one update per display
   frame so a fast finger never queues stale frames behind itself
   (that backlog was part of the laggy, cut feeling). A turning sheet
   can be grabbed mid-animation, like real paper. ---------- */
book.addEventListener("pointerdown",function(e){
  if(state.pop!==null||drag)return;
  if(e.isPrimary===false)return;
  if(e.pointerType==="mouse"&&e.button!==0)return;
  if(state.drawer||state.orderOpen){
    var inDrawer=e.target.closest(".drawer")||e.target.closest(".order-drawer")
      ||e.target.closest("#dots")||e.target.closest("#basket");
    if(!inDrawer){toggleDrawer(false);toggleOrder(false);suppressClick=true;}
    return;
  }
  var rect=book.getBoundingClientRect();
  /* Computer: a grab means a turn may start within ~100ms, so
     make sure both neighbouring spreads' photos are decoded.
     Phone: touch-down does NO work at all — the stage layers
     and their photos were mounted and warmed at render, and
     any decode or DOM work in this handler is a chance for
     the screen to blink under the finger before it moves. */
  if(!isPhone()){
    warmPage(state.page-2);warmPage(state.page-1);warmPage(state.page);
    warmPage(state.page+1);warmPage(state.page+2);
  }
  drag={id:e.pointerId,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,
    gy:e.clientY-rect.top,dead:0,
    samples:[{x:e.clientX,t:performance.now()}],sSamples:[],
    active:false,dir:0,target:state.page,flip:null,raf:0,
    interrupt:!!(flipping&&activeFlip),
    scrollRight:pageScroll("right"),scrollLeft:pageScroll("left")};
});
book.addEventListener("pointermove",function(e){
  if(!drag||e.pointerId!==drag.id)return;
  if(flipping&&!drag.interrupt)return;
  var now=performance.now();
  drag.x=e.clientX;drag.y=e.clientY;
  drag.samples.push({x:e.clientX,t:now});
  while(drag.samples.length>2&&now-drag.samples[0].t>140)drag.samples.shift();
  var dx=e.clientX-drag.x0,dy=e.clientY-drag.y0;
  var justActivated=false;
  if(!drag.active){
    /* On a phone every page but Contents fits whole and cannot
       scroll (mobile.css), and touch-action:none there means
       the browser never steals the gesture — so a mostly-
       vertical start must not kill the drag either. It used to:
       a swipe right with a little vertical drift was cancelled
       outright and the page sat still, while a swipe left
       (thumb already moving across) survived — half the
       "backwards feels laggy" complaint. Contents keeps the
       cancel, because there vertical really is scrolling. */
    var phoneNoScroll=isPhone()&&state.page!==CONTENTS_PAGE;
    if(!phoneNoScroll&&Math.abs(dy)>16&&Math.abs(dy)>Math.abs(dx)*1.4){drag=null;return;}
    /* Nothing visual happens before this threshold: no tab
       reveal, no class, no layer. Phone activates at 6px with
       a forgiving diagonal, both directions alike. */
    if(Math.abs(dx)<(isPhone()?6:9)
      ||Math.abs(dx)<Math.abs(dy)*(isPhone()?0.55:0.85))return;
    suppressClick=true;
    try{book.setPointerCapture(e.pointerId);}catch(err){}
    if(drag.interrupt&&flipping&&activeFlip){
      /* grab the sheet out of its animation at its current position:
         re-anchor the finger mapping so there is no jump */
      if(animRaf)cancelAnimationFrame(animRaf);
      animRaf=0;flipping=false;
      var f=activeFlip;activeFlip=null;
      drag.flip=f;drag.dir=f.dir;drag.target=f.toPage;drag.dead=0;
      drag.x0=e.clientX-(virtualAt(f,f.s)-f.startVirtual);
      drag.y0=e.clientY-f.dy;
      drag.active=true;justActivated=true;
    }else{
      if(flipping){drag=null;return;}
      var dir=dx<0?1:-1,target=state.page+dir;
      if(target<0||target>=PAGES.length)return; /* may still reverse */
      drag.active=true;drag.dir=dir;drag.target=target;
      /* absorb the activation threshold: travel is measured
         from here, so the first frame moves the leaf by the
         finger's next pixel, not by the whole 6px threshold
         in one jump — that jump read as a blink even when
         every pixel of the leaf matched the resting page */
      drag.dead=dx;
      var W=book.clientWidth,H=book.clientHeight;
      var A={x:W,y:Math.max(20,Math.min(H-20,drag.gy))};
      drag.flip=isPhone()
        ?buildPhoneFlip(dir,state.page,target,A,null)
        :buildCurl(turnPlan(state.page,target),A,
          dir>0?drag.scrollRight:0,dir>0?0:drag.scrollLeft,
          state.page,target);
      justActivated=true;
    }
  }
  /* The activating move paints synchronously, in this same
     task, at (thanks to the absorbed threshold) a hair past
     rest; waiting for the next animation frame was a visible
     dead frame. Later moves coalesce to one update per frame. */
  if(justActivated){applyDrag();return;}
  if(!drag.raf){
    drag.raf=requestAnimationFrame(function(){
      if(!drag)return;
      drag.raf=0;
      applyDrag();
    });
  }
});
function applyDrag(){
  var f=drag.flip,dx=(drag.x-drag.x0)-(drag.dead||0),dy=drag.y-drag.y0;
  var target=f.startVirtual+dx;
  /* phone: the free edge tracks the finger 1:1 across the
     screen and stops at the hinge/right edge — identical
     clamp both directions, so back mirrors forward exactly */
  if(f.phoneLeaf)target=Math.max(0,Math.min(f.W,target));
  renderTurn(f,solveS(f,target),dy);
  var now=performance.now();
  drag.sSamples.push({s:f.s,t:now});
  while(drag.sSamples.length>2&&now-drag.sSamples[0].t>140)drag.sSamples.shift();
}
function endDrag(e,cancelled){
  if(!drag||e.pointerId!==drag.id)return;
  var d=drag;drag=null;
  if(d.raf)cancelAnimationFrame(d.raf);
  if(!d.active)return; /* a tap: nothing was ever changed */
  d.x=e.clientX;d.y=e.clientY;
  drag=d;applyDrag();drag=null;
  setTimeout(function(){suppressClick=false;},80);
  var now=performance.now(),ss=d.sSamples;
  while(ss.length>1&&now-ss[0].t>120)ss.shift();
  var vS=ss.length>1?(d.flip.s-ss[0].s)/Math.max(1,now-ss[0].t):0;
  var f=d.flip,p=d.dir>0?f.s:1-f.s;
  var vProg=d.dir>0?vS:-vS; /* progress per ms toward the target */
  if(f.phoneLeaf){
    /* progress = finger travel as a fraction of the screen,
       the same measure both directions: forward the edge has
       travelled W-edgeX, back it has travelled edgeX. Velocity
       converts from s-space by the same edge derivative. */
    var edgeC=Math.cos(Math.PI*Math.max(0,Math.min(0.5,f.s)));
    p=d.dir>0?1-edgeC:edgeC;
    vProg=(d.dir>0?vS:-vS)*Math.PI*Math.sin(Math.PI*Math.max(0,Math.min(0.5,f.s)));
  }
  /* a thumb slide is shorter than a mouse drag across a spread,
     so the phone leaf commits a little earlier */
  var need=f.phone?(f.isCover?0.20:0.17)
    :(f.isCover?0.30:(d.dir>0?0.22:0.24));
  var complete=!cancelled&&(p>need
    ||(p>0.05&&vProg>(f.phoneLeaf?0.0016:0.0011))
    ||p+vProg*160>need+0.12);
  flipping=true;
  /* phone leaf settles within its visible half: forward
     completes edge-on (next page revealed), back completes
     flat; an incomplete back folds back to edge-on and is gone */
  var toS=f.phoneLeaf
    ?(complete?(d.dir>0?0.5:0):(d.dir>0?0:0.5))
    :(complete?(d.dir>0?1:0):(d.dir>0?0:1));
  var distS=Math.abs(toS-f.s);
  var dur=200+560*distS;
  if(Math.abs(vS)>0.0004)
    dur=Math.min(dur,Math.max(190,1.45*distS/Math.abs(vS)));
  dur=Math.max(190,Math.min(680,dur*(f.isCover?1.12:1)));
  if(complete){
    animateTurn(f,toS,dur,-f.H*0.03,function(){
      /* if this turn was a contents jump grabbed mid-flight, its
         target spread is still mounted and painted: reuse it */
      var keep=jumpPreserve();
      state.page=d.target;state.drawer=false;state.orderOpen=false;state.pop=null;
      state.justAdded=null;flipping=false;render(keep);
    },vS);
  }else{
    var backPage=f.fromPage;
    animateTurn(f,toS,Math.min(dur,560),0,function(){
      flipping=false;
      /* Phone neighbour flip cancelled: the stage transforms
         are already back at rest and the live page was never
         swapped, so there is nothing to re-render — rebuilding
         here would blink at settle for no reason. A grabbed
         contents jump still re-renders to clear its target. */
      if(f.phoneLeaf&&f.stageNeighbour){state.page=backPage;return;}
      state.page=backPage;render();
      var ri=book.querySelector('.page:not(.peek)[data-side="right"] .inner');
      if(ri&&d.scrollRight)ri.scrollTop=d.scrollRight;
      var li=book.querySelector('.page:not(.peek)[data-side="left"] .inner');
      if(li&&d.scrollLeft)li.scrollTop=d.scrollLeft;
    },vS);
  }
}
book.addEventListener("pointerup",function(e){endDrag(e,false);});
book.addEventListener("pointercancel",function(e){endDrag(e,true);});
book.addEventListener("click",function(e){
  if(suppressClick){
    suppressClick=false;
    e.preventDefault();e.stopPropagation();
  }
},true);
book.addEventListener("dragstart",function(e){e.preventDefault();});
book.addEventListener("contextmenu",function(e){e.preventDefault();});
document.addEventListener("keydown",function(e){
  if(e.key==="Escape"){
    if(state.pop!==null){closePop();}
    else if(state.orderOpen){toggleOrder(false);}
    else if(state.drawer){toggleDrawer(false);}
  }
  else if(state.pop===null&&!state.drawer&&!state.orderOpen){
    if(e.key==="ArrowRight")go(state.page+1,true);
    if(e.key==="ArrowLeft")go(state.page-1,true);
  }
});
