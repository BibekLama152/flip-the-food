/* ============================================================
   Flip the Food — app.js  (drawer 5 of 5 scripts)

   The wiring drawer, loaded last: bind() attaches a listener
   to every control render() just built, and the final
   render() call at the bottom paints the closed cover.
   If a button ever does nothing, look here first; if it does
   the wrong thing, look in controls.js.
   ============================================================ */
"use strict";

/* Wire every control on the freshly rendered spread: tabs,
   contents rows, Add buttons, photos, Cold/Hot, popup and
   the order note's quantity buttons. render() calls this
   after each rebuild, because new HTML needs new listeners
   (the old nodes, and their listeners, are gone). */
function bind(){
  var dots=document.getElementById("dots"),basket=document.getElementById("basket");
  if(dots)dots.addEventListener("click",function(){toggleDrawer(!state.drawer);});
  if(basket)basket.addEventListener("click",function(){toggleOrder(!state.orderOpen);});
  book.querySelectorAll("[data-order]").forEach(function(el){
    el.addEventListener("click",function(){toggleDrawer(false);toggleOrder(true);});
  });
  book.querySelectorAll("[data-go]").forEach(function(el){
    /* finger down on a contents row: start warming that spread
       before the tap even completes */
    el.addEventListener("pointerdown",function(){
      var pg=parseInt(el.getAttribute("data-go"),10);
      warmPage(pg-1);warmPage(pg);
    });
    el.addEventListener("click",function(){go(parseInt(el.getAttribute("data-go"),10),true);});
  });
  book.querySelectorAll("[data-add]").forEach(function(el){
    el.addEventListener("click",function(){
      addToOrder(MENU[parseInt(el.getAttribute("data-add"),10)]);});
  });
  book.querySelectorAll("[data-art]").forEach(function(el){
    /* finger down: decode the inside photo before the tap lands,
       so the morph's crossfade never waits on a cold bitmap */
    el.addEventListener("pointerdown",function(){
      var m=MENU[parseInt(el.getAttribute("data-art"),10)];
      warm(choiceSrc(m));warm(m.imgs?choiceSrc(m):m.half);
    });
    el.addEventListener("click",function(){
      openPop(parseInt(el.getAttribute("data-art"),10),el);});
  });
  book.querySelectorAll("[data-choice]").forEach(function(el){
    el.addEventListener("click",function(){
      var idx=parseInt(el.getAttribute("data-item"),10),item=MENU[idx];
      applyChoice(item,idx,el.getAttribute("data-choice"));
    });
  });
  var pop=document.getElementById("pop"),popx=document.getElementById("popx"),popadd=document.getElementById("popadd");
  if(popx)popx.addEventListener("click",function(){closePop();});
  if(pop)pop.addEventListener("click",function(e){if(e.target===pop)closePop();});
  if(popadd)popadd.addEventListener("click",function(){addToOrder(MENU[state.pop]);});
  book.querySelectorAll("[data-inc]").forEach(function(el){
    el.addEventListener("click",function(){var k=el.getAttribute("data-inc");state.order[k]++;render();});
  });
  book.querySelectorAll("[data-dec]").forEach(function(el){
    el.addEventListener("click",function(){var k=el.getAttribute("data-dec");
      state.order[k]--;if(state.order[k]<=0)delete state.order[k];render();});
  });
  book.querySelectorAll("[data-remove]").forEach(function(el){
    el.addEventListener("click",function(){delete state.order[el.getAttribute("data-remove")];render();});
  });
  /* Copy / Clear under the order note (only built when the
     list has something in it — see orderActionsHTML) */
  book.querySelectorAll("[data-copy-order]").forEach(function(el){
    el.addEventListener("click",function(){copyOrder();});
  });
  book.querySelectorAll("[data-clear-order]").forEach(function(el){
    el.addEventListener("click",function(){clearOrder();});
  });
}
/* First paint: the closed cover (and welcome card beside it
   on computer, below it on phone). Everything above only
   defined things; this line starts the book. */
render();
