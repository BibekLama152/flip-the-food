/* ============================================================
   Flip the Food — pages.js  (drawer 2 of 5 scripts)

   Pure HTML builders: each function takes data (menu-data.js)
   and returns an HTML string. Nothing here touches the live
   page or listens for taps — book.js puts the HTML on screen,
   app.js wires the buttons (via the data-* attributes these
   builders write), controls.js decides what taps do.

   Sections: small helpers · contents rows · welcome card ·
   tabs & badges · Cold/Hot choice · one page of
   the book · the order note & its copy/clear buttons ·
   popup diagram & ingredients label.
   ============================================================ */
"use strict";

/* ---------- small helpers ----------
   money/printed format numbers for the page; esc makes text
   safe to drop into HTML; the three SVGs are the basket,
   leaf and flame icons, drawn inline so no icon font loads. */
function money(n){return "$"+n.toFixed(2);}
function printed(i){return i<2?"":String(i-1);}
function orderCount(){var c=0;for(var k in state.order)c+=state.order[k];return c;}
function esc(s){return s.replace(/&/g,"&amp;").replace(/</g,"&lt;");}
function basketSVG(){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 10a6 6 0 0 1 12 0"/><path d="M3 10h18l-1.6 9.2a2 2 0 0 1-2 1.8H6.6a2 2 0 0 1-2-1.8L3 10Z"/><path d="M8.5 14.5v3M12 14.5v3M15.5 14.5v3"/></svg>'}
function leafSVG(){return '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20 4C10 4 4 10 4 20c10 0 16-6 16-16ZM6 18C8 12 12 8 18 6c-4 6-8 10-12 12Z"/></svg>'}
function flameSVG(){return '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c1 4-4 6-4 10a4.5 4.5 0 0 0 9 0c0-2-1-3.5-2-5-.3 1.2-1 2-2 2.5C13.6 7 13 4.4 12 2Z"/></svg>'}

/* ---------- contents rows ----------
   The dotted-leader lines of the contents page and drawer.
   data-go / data-order attributes are how app.js knows what
   a tap means; the builders only write HTML, never listen. */
function tocRows(){
  var h='<p class="toc-sec">Lunch</p>';
  for(var i=0;i<3;i++)h+=tocRow(i);
  h+='<p class="toc-sec">Drinks</p>';
  for(var j=3;j<8;j++)h+=tocRow(j);
  h+='<p class="toc-sec">More</p>';
  h+=plainRow("Our Story",10)+plainRow("Visit Us",11)
    +'<button class="toc-row" data-order="1"><span class="nm">Order List</span>'
    +'<span class="dots-leader"></span><span class="pg" aria-hidden="true">›</span></button>'
    /* last line of the contents: back to the closed cover and
       its welcome card. The cover carries no printed page
       number, so its circle holds a back arrow instead, the
       mirror of Order List's forward one. data-go="0" rides
       the same jump as every other row — go() turns the whole
       chunk back and lands on the cover. */
    +'<button class="toc-row" data-go="0"><span class="nm">Cover page</span>'
    +'<span class="dots-leader"></span><span class="pg" aria-hidden="true">‹</span></button>';
  return h;
}
function tocRow(i){var m=MENU[i],pg=i+2;
  return '<button class="toc-row'+(state.page===pg?" current":"")+'" data-go="'+pg+'"><span class="nm">'+m.name+'</span>'
    +(m.np?'<span class="np">'+m.np+'</span>':"")
    +'<span class="dots-leader"></span><span class="pr">'+money(m.price)+'</span><span class="pg">'+printed(pg)+'</span></button>';
}
function plainRow(name,pg){
  return '<button class="toc-row'+(state.page===pg?" current":"")+'" data-go="'+pg+'"><span class="nm">'+name+'</span>'
    +'<span class="dots-leader"></span><span class="pg">'+printed(pg)+'</span></button>';
}
/* The welcome card on the table left of the closed cover: a
   short, polite hello and only the essentials, before the first
   flip. The ⋮ and basket tabs it names appear only on the
   menu pages, so it says "inside" rather than
   pointing at tabs that aren't there yet. */
function welcomeInnerHTML(){
  return '<p class="welcome-kicker">Flip the Food</p>'
    +'<p class="welcome-title">Welcome in <span class="np">स्वागत छ</span></p>'
    +'<p class="welcome-intro">Come in. '
    +'Our menu flips like a book:</p>'
    +'<ol class="welcome-steps">'
    +'<li><span class="n" aria-hidden="true">1</span><span><b>Flip</b> — '
    +'slide left; slide right to go back.</span></li>'
    +'<li><span class="n" aria-hidden="true">2</span><span><b>Contents</b> — '
    +'inside, tap <b>⋮</b> to jump to a dish.</span></li>'
    +'<li><span class="n" aria-hidden="true">3</span><span><b>Ingredients</b> — '
    +'tap any photo to see inside.</span></li>'
    +'<li><span class="n" aria-hidden="true">4</span><span><b>Order</b> — '
    +'<b>Add to order</b>; the basket keeps your list.</span></li>'
    +'</ol>'
    +'<p class="welcome-enjoy">Take your time. The steamer is on.</p>'
    +'<p class="welcome-begin">← Slide the cover to begin</p>';
}
function welcomeHTML(){
  return '<section class="welcome" aria-label="Welcome — how to browse the menu">'
    +'<div class="welcome-card">'+welcomeInnerHTML()+'</div></section>';
}
/* the ⋮ (contents) and basket (order) tabs on the page edges,
   with the order count badge on the basket. Each tab sits in
   its own clip lane at the book's edge (see .tab-clip in
   desktop.css): sliding a tab outward hides it at the edge
   instead of leaving it sitting on the table, on computer
   and phone alike. */
function tabsHTML(){
  var c=orderCount();
  return '<span class="tab-clip dots-clip"><button class="tab dots" id="dots" aria-label="'+(state.drawer?"Close contents":"Open contents")+'" aria-expanded="'+state.drawer+'">⋮</button></span>'
    +'<span class="tab-clip basket-clip"><button class="tab basket" id="basket" aria-label="'+(state.orderOpen?"Close order list":"Order list, "+c+" item"+(c===1?"":"s"))+'" aria-expanded="'+state.orderOpen+'">'+basketSVG()
    +(c?'<span class="badge'+(state.justAdded?" badge-pop":"")+'">'+c+'</span>':"")+'</button></span>';
}
function badgesHTML(m){
  return '<div class="badges">'+m.badges.map(function(b){
    var icon=b[1]==="leaf"?leafSVG():b[1]==="hot"?flameSVG():"";
    return '<span class="badge-chip'+(b[1]?" "+b[1]:"")+'">'+icon+esc(b[0])+'</span>';
  }).join("")+'</div>';
}
/* the Cold/Hot choice in effect for a dish (the first option
   until the visitor picks) — one helper, so the fallback
   rule lives in exactly one place */
function chosen(m){return state.choice[m.id]||m.choice[0];}
function variantKey(m){
  if(!m.choice)return m.id;
  var c=chosen(m);
  return m.id+"-"+c.toLowerCase();
}
/* the photo for the current Cold/Hot choice (Water's two images) */
function choiceSrc(m){
  if(!m.imgs)return m.img;
  return m.imgs[chosen(m)]||m.img;
}
function choiceAlt(m){
  if(!m.alts)return m.alt;
  return m.alts[chosen(m)]||m.alt;
}
function qtyOf(m){return state.order[variantKey(m)]||0}
function dishQty(m){
  if(!m.choice)return state.order[m.id]||0;
  var c=0;m.choice.forEach(function(v){c+=state.order[m.id+"-"+v.toLowerCase()]||0;});
  return c;
}
/* the live (right) page's button carries the count itself, so the
   same dish seen again after a flip can never look like a new one */
function addLabel(m){
  var q=qtyOf(m);
  return q?"In order ("+q+") · +":"Add to order";
}
function addAria(m){
  var q=qtyOf(m);
  return q?"Add another "+m.name+" to order, "+q+" already in order"
          :"Add "+m.name+" to order";
}

/* One page of the spread. side is "right" (current page / closed
   cover) or "left" (previous page resting where it landed; page 0
   on the left is the inside of the cover). Controls carry data
   attributes so both pages of the spread work. */
function pageHTML(i,side){
  var p=PAGES[i],body="",innerCls="";
  if(p==="cover"&&side==="left"){
    return '<div class="inner inside"><div class="inside-frame">'
      +'<p class="inside-kicker">Flip the Food</p>'
      +'<p class="inside-title">म:म</p>'
      +'<p class="inside-sub">a momo book you can eat from</p>'
      +'</div></div>';
  }
  if(p==="cover"){
    body='<div class="cover-photo"><img src="../assets/images/cover-hero.jpg" fetchpriority="high" loading="eager" decoding="sync" alt="Glossy pleated momo around a bowl of red achar on a dark wooden table, peppers behind">'
      +'<p class="cover-credit">Toronto, Canada</p>'
      +'<div class="cover-title"><p class="cover-kicker">म:म · Momo, page by page</p><h1>Flip <span>the Food</span></h1>'
      +'<p class="cover-sub">a momo book you can eat from</p></div></div>';
    /* phone cover is the picture and title only — no welcome
       instructions stacked under it. The welcome card is a
       computer-only table piece (see welcomeHTML above); on a
       phone the cover breathes, and one slide opens Contents. */
    return '<div class="inner cover">'+body+'</div>';
  }
  if(p==="contents"){
    /* contents-page marks the one page allowed to scroll on a
       phone (every dish/chapter page fits whole — mobile.css) */
    innerCls=" contents-page";
    body='<p class="eyebrow">Flip the Food</p><h2>Contents</h2><div class="rule"></div>'+tocRows()
      +'<p class="toc-note">Three plates of momo, five drinks. Tap a line to jump, or flip through in order.</p>';
  }
  else if(typeof p==="number"){
    /* Turned-page rule: the right page is live (full colour,
       breathing photo, Add button with its count); the left page
       is the page just turned — quiet, no Add button, no live
       toggle, just a small line with its page number and order
       count. Keying off side alone carries this through peeks,
       turning-sheet clones and preserved jump targets untouched:
       a sheet's front is always the live right page, its back
       always the turned left page, so flipping back makes the
       dish live again on the right. Contents/Story/Visit keep
       their nature — only menu and drink pages turn quiet. */
    var m=MENU[p],q=qtyOf(m),turned=side==="left";
    innerCls=" item-"+m.id+(turned?" turned":"");
    var artTag=turned
      ?'<div class="art">'
      :'<button class="art" data-art="'+p+'" aria-label="See what is inside the '+m.name+'">';
    /* Water carries both photos in the frame; the chosen one sits
       zoomed in on top, the other waits decoded underneath */
    var artImg=m.imgs
      ?'<span class="duo">'+m.choice.map(function(c){
          var sel=chosen(m)===c;
          return '<img data-duo="'+c+'" class="'+(sel?"on":"")+'" src="'+m.imgs[c]+'"'
            +' alt="'+(sel?esc(m.alts[c]):"")+'"'+(sel?"":' aria-hidden="true"')
            +' loading="eager" decoding="sync">';
        }).join("")+'</span>'
      :'<img src="'+m.img+'" alt="'+esc(m.alt)+'" loading="eager" decoding="sync">';
    /* no steam overlay on Water: the hot photo steams on its own */
    var steamHTML=(!turned&&m.steam)
      ?'<span class="steam" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></span>'
      :"";
    body='<p class="eyebrow">'+m.section+'</p>'
      +'<h2>'+m.name+(m.np?' <span class="np">'+m.np+'</span>':"")+'</h2><div class="rule"></div>'
      +artTag
      +artImg
      +steamHTML
      +(turned?'</div>':'</button>')
      +badgesHTML(m)
      +'<p class="summary">'+m.summary+'</p>'
      +'<p class="meta"><b>'+m.portion+'</b> · approx. '+m.cal+' cal'
      +'</p>'
      +(m.choice?(turned
        ?'<div class="choice quiet-choice" aria-hidden="true">'
          +m.choice.map(function(c){var sel=chosen(m)===c;
            return '<span data-quiet-choice="'+c+'"'+(sel?' class="chosen"':"")+'>'+c+'</span>'}).join("")+'</div>'
        :'<div class="choice" role="group" aria-label="How would you like your water?">'
          +m.choice.map(function(c){var sel=chosen(m)===c;
            return '<button data-choice="'+c+'" data-item="'+p+'" aria-pressed="'+sel+'">'+c+'</button>'}).join("")+'</div>')
        :"")
      +(turned
        ?'<div class="buy-row turned-row"><div class="price"><small>Concept price (CAD)</small>'+money(m.price)+'</div>'
          +'<div class="turned-note">Page '+printed(i)
          +(dishQty(m)?' · In order ('+dishQty(m)+')':"")
          +'<span class="flip-back">flip back to order</span></div></div>'
          +'<div class="in-order"></div>'
        :'<div class="buy-row"><div class="price"><small>Concept price (CAD)</small>'+money(m.price)+'</div>'
          +'<button class="add'+(q?" has-qty":"")+'" data-add="'+p+'" aria-label="'+addAria(m)+'">'+addLabel(m)+'</button></div>'
          +'<div class="in-order"></div>');
  }
  else if(p==="story"){
    innerCls=" story-page";
    body='<p class="eyebrow">Chapter · Our Story</p><h2>Our Story</h2><div class="rule"></div><div class="prose">'
       +'<p>Momo came to Nepal from Tibet and stayed. In Kathmandu it is street food and home food at once — pleated by hand, steamed in stacked bamboo baskets, and eaten with achar, the sesame-tomato sauce that does half the work.</p>'
      +'<p>This menu keeps it to three plates: chicken, buff and veg. The idea behind the site is simple — a menu you flip through like a book, built by Bibek Lama in Toronto.</p></div>'
      +'<div class="story-photo"><img src="../assets/images/story-ad.jpg" loading="eager" decoding="sync" alt="Momo in stacked bamboo steamers beside a small bowl of orange achar"></div>';
  }
  else if(p==="visit"){
    body='<p class="eyebrow">Chapter · Visit Us</p><h2>Visit Us</h2><div class="rule"></div><div class="prose">'
       +'<p>There is no dining room yet. Flip the Food is a concept — this book is the whole shop for now.</p>'
      +'<p>If a real location opens, its address and hours will go on this page. Until then, flip back and pick a plate.</p></div>'
      +'<div class="footer-note"><b>Flip the Food</b> is a concept restaurant and a portfolio website by <b>Bibek Lama</b> (Toronto). '
      +'Prices are made-up Toronto pricing in CAD and calories are rough estimates. The order list is a demo — nothing is sent, and no payment is taken.</div>';
  }
  return '<div class="inner'+innerCls+'">'+body+'</div>'
    +(printed(i)?'<div class="pageno" aria-hidden="true">'+printed(i)+'</div>':"");
}
/* ---------- the order note ----------
   orderEntries flattens state.order into rows (Water splits
   into cold/hot rows); orderNoteHTML writes the server's-note
   list with quantities, HST and total. */
function orderEntries(){
  var out=[];
  MENU.forEach(function(m){
    if(m.choice){m.choice.forEach(function(c){
      var k=m.id+"-"+c.toLowerCase();
      if(state.order[k])out.push({key:k,name:m.name+" ("+c.toLowerCase()+")",price:m.price,qty:state.order[k]});
    });}
    else if(state.order[m.id])out.push({key:m.id,name:m.name,price:m.price,qty:state.order[m.id]});
  });
  return out;
}
function orderNoteHTML(){
  var rows=orderEntries(),sub=0,h='<div class="note"><div class="note-title">Your order</div>';
  if(!rows.length){
    h+='<div class="note-empty">Nothing here yet.<br>Flip back and choose a plate.</div></div>';
    return h;
  }
  rows.forEach(function(r){sub+=r.price*r.qty;
    h+='<div class="note-row"><span class="nm">'+esc(r.name)+'</span>'
      +'<span class="qty"><button data-dec="'+r.key+'" aria-label="One less '+esc(r.name)+'">−</button>'
      +'<span class="n">'+r.qty+'</span>'
      +'<button data-inc="'+r.key+'" aria-label="One more '+esc(r.name)+'">+</button></span>'
      +'<span class="amt">'+money(r.price*r.qty)+'</span>'
      +'<button class="remove" data-remove="'+r.key+'" aria-label="Remove '+esc(r.name)+' from order">✕</button></div>';
  });
  var tax=sub*0.13;
  h+='<div class="note-totals">'
    +'<div class="note-row"><span class="nm">Subtotal</span><span class="amt">'+money(sub)+'</span></div>'
    +'<div class="note-row"><span class="nm">HST (13%)</span><span class="amt">'+money(tax)+'</span></div>'
    +'<div class="note-row grand"><span class="nm">Total</span><span class="amt">'+money(sub+tax)+'</span></div></div></div>';
  return h;
}
/* Copy / Clear, under the note in the order drawer. Hidden
   while the list is empty — there is nothing to copy or clear
   yet, and an empty drawer stays quiet. data-copy-order /
   data-clear-order are wired in app.js; what they do lives
   in controls.js (copyOrder / clearOrder). */
function orderActionsHTML(){
  if(!orderEntries().length)return "";
  return '<div class="order-actions">'
    +'<button class="copy-order" data-copy-order="1">Copy order</button>'
    +'<button class="clear-order" data-clear-order="1">Clear</button></div>';
}
/* Anatomy-style diagram: the half-cut photo sits in the middle 56% of a
   100x74 figure; callout x/y are % within that photo, side picks the label
   column. Labels are spread down their column so they never overlap, and
   each gets a thin leader line ending in a dot on the exact part. */
function diagramHTML(m){
  /* drinks get no anatomy labeling: just the photo, larger and centred,
     with badges, ingredients and price below. Momos keep their labels. */
  if(m.section==="Drinks"){
    /* Water's popup photo keeps the page photo's data-duo crop
       (desktop.css), so the morph clone hands off without the
       picture shifting inside its frame */
    /* 72% of the narrower card (was 62% of the old wide one),
       so the photo itself keeps its size while the card shrinks */
    return '<figure class="diagram-wrap"><div class="diagram" style="aspect-ratio:100/74;overflow:hidden;border-radius:12px">'
      +'<img class="diagram-img"'+(m.imgs?' data-duo="'+chosen(m)+'"':"")+' src="'+(m.imgs?choiceSrc(m):m.half)+'" alt="'+esc(m.imgs?choiceAlt(m):m.halfAlt)+'" decoding="async" style="left:14%;width:72%;object-fit:cover">'
      +'</div></figure>';
  }
  /* figure geometry: 100 wide x 74 tall; the photo column runs
     x=22..78, leaving a label column on each side. The photo
     takes a bigger share of the narrower card (56%, was 48%)
     so it keeps its old size while the card shrinks. */
  var H=74,imgX=22,imgW=56;
  var dispW=imgW,dispH=H;
  var items=m.callouts.map(function(c){
    return {label:c[0],tx:imgX+c[1]/100*dispW,ty:c[2]/100*dispH,side:c[3],ly:0};
  });
  ["left","right"].forEach(function(side){
    var list=items.filter(function(it){return it.side===side;})
      .sort(function(a,b){return a.ty-b.ty;});
    var y=8;
    list.forEach(function(it){it.ly=Math.max(y,Math.min(H-8,it.ty));y=it.ly+15;});
    for(var i=list.length-1;i>=0;i--){
      var maxY=(H-8)-(list.length-1-i)*15;
      if(list[i].ly>maxY)list[i].ly=maxY;
    }
  });
  var lines="",labels="";
  items.forEach(function(it,idx){
    var sx=it.side==="left"?imgX-1.6:imgX+imgW+1.6;
    var stub=it.side==="left"?imgX-3.6:imgX+imgW+3.6;
    lines+='<polyline points="'+stub.toFixed(1)+','+it.ly.toFixed(1)+' '
      +sx.toFixed(1)+','+it.ly.toFixed(1)+' '
      +it.tx.toFixed(1)+','+it.ty.toFixed(1)+'"/>'
      +'<circle cx="'+it.tx.toFixed(1)+'" cy="'+it.ty.toFixed(1)+'" r="0.95"/>';
    labels+='<span class="diag-label '+it.side+'" style="top:'
      +(it.ly/H*100).toFixed(1)+'%;width:20%;--d:'
      +(0.42+idx*0.09).toFixed(2)+'s">'+esc(it.label)+'</span>';
  });
  return '<figure class="diagram-wrap"><div class="diagram" style="aspect-ratio:100/'+H+'">'
    +'<img class="diagram-img" src="'+m.half+'" alt="'+esc(m.halfAlt)+'" decoding="async" style="left:'
    +imgX+'%;width:'+imgW+'%;object-fit:cover">'
    +'<svg class="leader" viewBox="0 0 100 '+H+'" preserveAspectRatio="none" aria-hidden="true">'
    +lines+'</svg>'+labels+'</div></figure>';
}
function foodLabelHTML(m){
  /* Momo and Achar are separate paragraphs, a blank line apart */
  var parts=m.label.split("<b>Achar:</b>");
  var ing=parts.length>1
    ? '<p class="fl-ing">'+parts[0].trim()+'</p>'
      +'<p class="fl-ing"><b>Achar:</b>'+parts[1]+'</p>'
    : '<p class="fl-ing">'+m.label+'</p>';
  return '<div class="food-label" aria-label="Ingredients and allergy information">'
    +'<div class="fl-head"><span class="fl-title">Ingredients</span>'
    +'<span class="fl-portion">'+m.portion+'<br>approx. '+m.cal+' cal</span></div>'
    +ing
    +'<p class="fl-contains"><b>Contains:</b> '+m.contains+'</p>'
    +'<div class="fl-foot"><span>'+m.serve+'</span><span>Flip the Food · Toronto</span></div></div>';
}
/* the detail popup card, in two parts: .pop-head (eyebrow,
   title, photo) stays fixed at the top of the card, and
   .pop-scroll (badges, ingredients label, Cold/Hot toggle
   for Water, price and Add button) scrolls underneath it.
   The close button sits on the card itself, so it never
   scrolls away either. */
function popHTML(){
  var m=MENU[state.pop],q=qtyOf(m);
  return '<div class="pop open" id="pop"><div class="popcard" role="dialog" aria-modal="true" aria-label="'+m.name+' details">'
    +'<button class="pop-x" id="popx" aria-label="Close details">✕</button>'
    +'<div class="pop-head">'
    +'<p class="eyebrow">'+m.section+' · What\'s inside</p>'
    +'<h2>'+m.name+(m.np?' <span class="np">'+m.np+'</span>':"")+'</h2>'
    +diagramHTML(m)
    +'</div>'
    +'<div class="pop-scroll">'
    +badgesHTML(m)
    +foodLabelHTML(m)
    +(m.choice?'<div class="choice" role="group" aria-label="How would you like your water?">'
      +m.choice.map(function(c){var sel=chosen(m)===c;
        return '<button data-choice="'+c+'" data-item="'+state.pop+'" aria-pressed="'+sel+'">'+c+'</button>'}).join("")+'</div>':"")
    +'<div class="pop-buy"><div class="price"><small>Concept price (CAD)</small>'+money(m.price)+'</div>'
    +'<button class="add'+(q?" has-qty":"")+'" id="popadd" aria-label="'+addAria(m)+'">'+addLabel(m)+'</button></div>'
    +'</div>'
    +'</div></div>';
}
