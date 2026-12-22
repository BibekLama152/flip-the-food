/* ============================================================
   Flip the Food — controls.js  (drawer 4 of 5 scripts)

   What taps DO: adding to the order (with its toast),
   copying or clearing the whole order, the Cold/Hot toggle
   synced in place, the contents and order drawers, and the
   detail popup with its zoom-into-the-plate entrance. The
   HTML for all of these is built in pages.js; the buttons
   are wired in app.js.
   ============================================================ */
"use strict";

/* ---------- controls ---------- */
var toastTimer=0;
function showToast(text){
  var t=document.getElementById("toast");
  if(!t)return;
  t.innerHTML='<span class="tick" aria-hidden="true">✓</span>'+esc(text);
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer=setTimeout(function(){t.classList.remove("show");},2300);
}
/* Add button: count the dish, announce it, re-render so every
   count on the spread agrees, and toast the confirmation */
function addToOrder(m){
  if(flipping&&isPhone())return; /* page is mid-turn */
  var k=variantKey(m);
  state.order[k]=(state.order[k]||0)+1;
  state.justAdded=m.id;
  var label=m.choice?m.name+" ("+chosen(m).toLowerCase()+")":m.name;
  live.textContent=label+" added to your order list. "+orderCount()+" item(s) total.";
  render();
  showToast(label+" — "+money(m.price)+" added");
  setTimeout(function(){
    if(state.justAdded!==m.id)return;
    state.justAdded=null;
    /* settle the badge pop in place — a full re-render here used to
       rebuild the page (and its scroll position) a second after
       landing; the button already carries its In order (n) count */
    var badge=book.querySelector(".badge");if(badge)badge.classList.remove("badge-pop");
  },1400);
}
/* ---------- copy / clear the whole order ----------
   Copy writes the note out as plain text — the same lines,
   HST and total the drawer shows, plus the concept note, so
   a pasted order never reads like a real bill. Clear empties
   the list in place; the drawer stays open on the empty note. */
function orderSummaryText(){
  var rows=orderEntries(),sub=0,lines=["Flip the Food — order",""];
  rows.forEach(function(r){
    sub+=r.price*r.qty;
    lines.push(r.qty+" × "+r.name+" — "+money(r.price*r.qty));
  });
  var tax=sub*0.13;
  lines.push("","Subtotal: "+money(sub),
    "HST (13%): "+money(tax),
    "Total (CAD): "+money(sub+tax),"",
    "Concept menu — nothing is sent or paid.");
  return lines.join("\n");
}
/* Clipboard, two ways: the modern async API where it exists
   (secure contexts), and the old select-and-copy textarea
   everywhere else — an in-app webview may offer neither
   reliably, so a failure says so instead of faking success. */
function copyTextFallback(text){
  var ta=document.createElement("textarea");
  ta.value=text;
  ta.setAttribute("readonly","");
  ta.style.position="fixed";ta.style.opacity="0";
  document.body.appendChild(ta);
  ta.select();ta.setSelectionRange(0,text.length);
  var ok=false;
  try{ok=document.execCommand("copy");}catch(err){ok=false;}
  ta.remove();
  return ok;
}
function copyOrder(){
  if(!orderEntries().length)return;
  var text=orderSummaryText();
  function done(ok){
    if(ok){
      live.textContent="Order copied to clipboard.";
      showToast("Order copied — paste it anywhere");
    }else{
      live.textContent="Copy did not work on this device.";
      showToast("Copy didn't work here — screenshot the note");
    }
  }
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(
      function(){done(true);},
      function(){done(copyTextFallback(text));});
  }else done(copyTextFallback(text));
}
function clearOrder(){
  if(!orderEntries().length)return;
  state.order={};state.justAdded=null;
  live.textContent="Order list cleared.";
  render();
  showToast("Order cleared");
}
/* Cold/Hot, updated in place: the two photos crossfade and zoom
   where they sit. A full render() here would rebuild the spread
   and its photos mid-tap — the old Water lag — and the fresh
   nodes would start at their final state, so no transition
   could ever run. Everything the choice touches is synced here:
   toggle buttons, the turned page's quiet toggle, both photos,
   the Add button's count, and the popup photo. */
function applyChoice(item,idx,value){
  if(flipping&&isPhone())return;
  if(chosen(item)===value)return;
  state.choice[item.id]=value;
  book.querySelectorAll("[data-choice]").forEach(function(el){
    if(parseInt(el.getAttribute("data-item"),10)===idx)
      el.setAttribute("aria-pressed",el.getAttribute("data-choice")===value);
  });
  book.querySelectorAll("[data-quiet-choice]").forEach(function(el){
    el.classList.toggle("chosen",el.getAttribute("data-quiet-choice")===value);
  });
  book.querySelectorAll("[data-duo]").forEach(function(img){
    var on=img.getAttribute("data-duo")===value;
    img.classList.toggle("on",on);
    img.alt=on?item.alts[value]:"";
    if(on)img.removeAttribute("aria-hidden");else img.setAttribute("aria-hidden","true");
  });
  book.querySelectorAll('[data-add="'+idx+'"]').forEach(function(el){
    el.textContent=addLabel(item);
    el.setAttribute("aria-label",addAria(item));
    el.classList.toggle("has-qty",qtyOf(item)>0);
  });
  if(state.pop===idx){
    var popadd=document.getElementById("popadd");
    if(popadd){
      popadd.textContent=addLabel(item);
      popadd.setAttribute("aria-label",addAria(item));
      popadd.classList.toggle("has-qty",qtyOf(item)>0);
    }
    var diag=book.querySelector(".pop .diagram-img");
    if(diag&&item.imgs){
      diag.src=choiceSrc(item);diag.alt=choiceAlt(item);
      diag.setAttribute("data-duo",value);
      diag.classList.remove("swap-zoom");void diag.offsetWidth;
      diag.classList.add("swap-zoom");
    }
  }
  live.textContent=item.name+" — "+value.toLowerCase()+" selected.";
}
/* ---------- drawers ----------
   Contents (⋮, left) and order list (basket, right) grow out
   of their tabs in place — no re-render, so the page under
   them never shifts. Opening one closes the other. */
function syncDrawers(){
  var scrim=document.getElementById("scrim");
  if(scrim)scrim.classList.toggle("open",state.drawer||state.orderOpen);
  book.classList.toggle("order-open",state.orderOpen);
  book.classList.toggle("contents-open",state.drawer);
}
function toggleDrawer(open){
  if(flipping&&isPhone())return;
  state.drawer=open;
  /* opening Contents means a jump may be a tap away: make sure
     every photo is warming before he picks a target */
  if(open)warmAll();
  if(open&&state.orderOpen)toggleOrder(false);
  var drawer=document.getElementById("drawer"),dots=document.getElementById("dots");
  if(drawer){drawer.classList.toggle("open",open);drawer.setAttribute("aria-hidden",!open);}
  if(dots){dots.setAttribute("aria-expanded",open);dots.setAttribute("aria-label",open?"Close contents":"Open contents");}
  syncDrawers();
}
function toggleOrder(open){
  if(flipping&&isPhone())return;
  state.orderOpen=open;
  if(open&&state.drawer)toggleDrawer(false);
  var od=document.getElementById("orderDrawer"),basket=document.getElementById("basket");
  if(od){od.classList.toggle("open",open);od.setAttribute("aria-hidden",!open);}
  if(basket){
    var c=orderCount();
    basket.setAttribute("aria-expanded",open);
    basket.setAttribute("aria-label",open?"Close order list":"Order list, "+c+" item"+(c===1?"":"s"));
  }
  syncDrawers();
}
/* ---------- detail popup ----------
   Tap the plate -> zoom into it: one clone of the photo travels
   from the page frame to the popup frame, crossfading plate ->
   half-cut momos on the way, so it feels like opening one momo
   from that same plate. Close runs the exact same trip in
   reverse, back into the page frame. Exactness is the whole
   point, so every end state is measured, never assumed:
   - the clone's rect, border width and corner radius animate
     from the source frame's measured values to the target
     frame's, so its outer box and its photo box (inside the
     border) match both frames pixel for pixel;
   - both clone photos crop object-fit:cover with the same
     data-duo object-position as the page and popup photos
     (Water), and Water's page zoom (scale 1.12) animates down
     to the popup's 1 and back up on close;
   - the page photo's vignette rides along as .m-shade, fading
     out into the popup (which has none) and back in at home;
   - the page photo itself hides while its clone travels, so
     there is only ever one copy of the picture on screen;
   - the clone stays fully opaque until it lands, then is
     removed in the same frame the identical photo beneath it
     is revealed — no fade-out, no jump, no off-size landing.
   The popup card only fades in (desktop.css): it used to scale
   up while the clone measured its target, which is what sent
   the photo landing small and shifted. */
var popMorph=null,popClosing=false;
function rectInBook(el){
  var br=book.getBoundingClientRect(),r=el.getBoundingClientRect();
  return {l:r.left-br.left,t:r.top-br.top,w:r.width,h:r.height};
}
function frameOf(el){
  var cs=getComputedStyle(el);
  return {bw:cs.borderTopWidth,br:cs.borderTopLeftRadius};
}
function artPhoto(artEl){
  return artEl?(artEl.querySelector("img.on")||artEl.querySelector("img")):null;
}
/* the page photo's resting zoom: 1.12 for Water's chosen duo
   photo, 1 for everything else (read live, so a tap mid
   Cold/Hot transition still starts from what is on screen) */
function photoScale(img){
  if(!img)return 1;
  var m=getComputedStyle(img).transform.match(/matrix\(([^)]+)\)/);
  var s=m?parseFloat(m[1].split(",")[0]):1;
  return isFinite(s)&&s>0?s:1;
}
function hideArtPhoto(artEl,snap){
  var hidden=[];
  if(!artEl)return hidden;
  artEl.querySelectorAll("img,.steam").forEach(function(el){
    /* snap: a Cold/Hot crossfade still running on the page would
       leave the landing frame blended; settle it instantly under
       the scrim so the clone lands on the final photo */
    if(snap)el.style.transition="none";
    el.style.visibility="hidden";
    hidden.push(el);
  });
  return hidden;
}
function showArtPhoto(hidden){
  (hidden||[]).forEach(function(el){el.style.visibility="";});
}
function startMorph(o){
  var clone=document.createElement("div");
  clone.className="morph";
  clone.setAttribute("aria-hidden","true");
  var duo=o.duo?' data-duo="'+o.duo+'"':"";
  /* drinks (Water included) show the same photo inside and out:
     one image, no crossfade — only the frame travels */
  var same=o.plateSrc===o.halfSrc;
  clone.innerHTML='<img class="m-plate"'+duo+' src="'+o.plateSrc+'" alt="">'
    +(same?"":'<img class="m-half"'+duo+' src="'+o.halfSrc+'" alt="">')
    +'<span class="m-shade"></span>';
  clone.style.left=o.from.l+"px";clone.style.top=o.from.t+"px";
  clone.style.width=o.from.w+"px";clone.style.height=o.from.h+"px";
  clone.style.borderWidth=o.fromFrame.bw;
  clone.style.borderRadius=o.fromFrame.br;
  book.appendChild(clone);
  var ease="cubic-bezier(.22,1,.36,1)";
  var travel=clone.animate([
    {left:o.from.l+"px",top:o.from.t+"px",width:o.from.w+"px",height:o.from.h+"px",
     borderWidth:o.fromFrame.bw,borderRadius:o.fromFrame.br},
    {left:o.to.l+"px",top:o.to.t+"px",width:o.to.w+"px",height:o.to.h+"px",
     borderWidth:o.toFrame.bw,borderRadius:o.toFrame.br}
  ],{duration:o.dur,easing:ease,fill:"forwards"});
  clone.querySelector(".m-plate").animate([
    {transform:"scale("+o.fromScale+")"},
    {transform:"scale("+o.toScale+")"}
  ],{duration:o.dur,easing:ease,fill:"forwards"});
  var half=clone.querySelector(".m-half");
  if(half)half.animate(o.closing
    ?[{opacity:1,offset:0},{opacity:1,offset:.48},{opacity:0,offset:1}]
    :[{opacity:0,offset:0},{opacity:0,offset:.52},{opacity:1,offset:1}],
    {duration:o.dur,easing:"ease",fill:"forwards"});
  clone.querySelector(".m-shade").animate([
    {opacity:o.shadeFrom},{opacity:o.shadeTo}
  ],{duration:o.dur,easing:"ease",fill:"forwards"});
  popMorph={clone:clone,hidden:o.hidden||[],closing:!!o.closing,finish:o.onDone};
  travel.onfinish=function(){
    if(popMorph&&popMorph.clone===clone)popMorph=null;
    clone.remove();
    if(o.onDone)o.onDone();
  };
}
/* a resize mid-flight moves both frames; the measured trip no
   longer lands true, so cancel it and settle where it was
   headed (popup open with its photo in place, or closed) */
window.addEventListener("resize",function(){
  if(!popMorph)return;
  var pm=popMorph;popMorph=null;
  pm.clone.remove();
  showArtPhoto(pm.hidden);
  if(pm.closing&&pm.finish)pm.finish();
});
function openPop(idx,artEl){
  if(flipping&&isPhone())return;
  if(popClosing)return;
  var m=MENU[idx],from=null,fromFrame=null,fromScale=1;
  if(artEl&&!reduced){
    from=rectInBook(artEl);
    fromFrame=frameOf(artEl);
    fromScale=photoScale(artPhoto(artEl));
  }
  state.pop=idx;render();
  var pop=document.getElementById("pop");
  if(pop)pop.classList.add("enter");
  var x=document.getElementById("popx");if(x)x.focus({preventScroll:true});
  if(!from||!pop)return;
  var target=pop.querySelector(".diagram-img");
  if(!target)return;
  var hidden=hideArtPhoto(book.querySelector('[data-art="'+idx+'"]'),false);
  startMorph({
    from:from,to:rectInBook(target),
    fromFrame:fromFrame,toFrame:frameOf(target),
    plateSrc:choiceSrc(m),halfSrc:m.imgs?choiceSrc(m):m.half,
    duo:m.imgs?chosen(m):null,
    fromScale:fromScale,toScale:1,
    shadeFrom:1,shadeTo:0,dur:640,closing:false,hidden:hidden,
    onDone:function(){showArtPhoto(hidden);}
  });
}
function closePop(){
  var pop=document.getElementById("pop");
  if(!pop||state.pop===null||popClosing)return;
  var idx=state.pop,m=MENU[idx];
  if(reduced){state.pop=null;render();return;}
  /* closing mid-entrance: drop the opening clone and put the
     page photo back before measuring the trip home */
  if(popMorph&&!popMorph.closing){
    popMorph.clone.remove();
    showArtPhoto(popMorph.hidden);
    popMorph=null;
  }
  var diag=pop.querySelector(".diagram-img");
  var card=pop.querySelector(".popcard");
  var art=book.querySelector('[data-art="'+idx+'"]');
  /* the photo is fixed in the card's head, so it is always in
     view to travel home from, however far the info below it
     was scrolled; the check only guards a missing page photo,
     where there is nothing true to travel to — fade away */
  var dr=diag?diag.getBoundingClientRect():null;
  var cr=card?card.getBoundingClientRect():null;
  var visible=dr&&cr&&art&&dr.bottom>cr.top+8&&dr.top<cr.bottom-8;
  popClosing=true;
  function finishClose(){
    popClosing=false;
    state.pop=null;render();
    var a=book.querySelector('[data-art="'+idx+'"]');
    if(a)a.focus({preventScroll:true});
  }
  if(!visible){
    pop.classList.add("leaving");
    setTimeout(finishClose,175);
    return;
  }
  var from=rectInBook(diag),fromFrame=frameOf(diag);
  var to=rectInBook(art),toFrame=frameOf(art);
  var hidden=hideArtPhoto(art,true);
  pop.classList.add("leaving");
  startMorph({
    from:from,to:to,
    fromFrame:fromFrame,toFrame:toFrame,
    plateSrc:choiceSrc(m),halfSrc:m.imgs?choiceSrc(m):m.half,
    duo:m.imgs?chosen(m):null,
    fromScale:1,toScale:photoScale(artPhoto(art)),
    shadeFrom:0,shadeTo:1,dur:560,closing:true,hidden:hidden,
    onDone:finishClose
  });
}
