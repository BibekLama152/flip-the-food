/* ============================================================
   Flip the Food — menu-data.js  (drawer 1 of 5 scripts)

   The menu itself, the book's page order, and the shared
   state every other script reads. To change a dish, price,
   photo or description, edit MENU below — pages.js builds
   every page from this data, so nothing else needs touching.

   The five scripts are classic scripts sharing one global
   scope, loaded in order by index.html:
     1 menu-data.js  data + state (this file)
     2 pages.js      HTML builders (what each page looks like)
     3 book.js       render + page-flip engine + drag gesture
     4 controls.js   order, drawers, popup behaviour
     5 app.js        wires the buttons, first render
   Order matters: a file may use anything defined in the
   files above it. Keep it that way and it stays simple.
   ============================================================ */
"use strict";

/* Menu data — one place to edit. Prices are concept CAD pricing. */
var MENU=[
 {id:"chicken",section:"Lunch",name:"Chicken Momo",np:"कुखुरा म:म",price:12.99,cal:420,portion:"8 pieces",
  img:"../assets/images/chicken-ad.jpg",half:"../assets/images/half-chicken-ad.jpg",steam:true,
  alt:"Glossy steamed chicken momo up close beside a bowl of red sesame-tomato achar",
  halfAlt:"Chicken momo cut in half on a plate, showing the juicy chicken filling, achar behind",
  badges:[["Steamed","leaf"],["8 pieces",""],["Medium achar","hot"]],
  summary:"Chicken, onion, ginger and coriander folded into a wheat wrapper, steamed until glossy. Sesame-tomato achar on the side — spoon it over, don't dip shyly.",
  label:"<b>Momo:</b> wheat flour, chicken, onion, cabbage, ginger, garlic, coriander, green chilli, soy sauce (soy, wheat), vegetable oil, salt, spices (cumin, coriander seed, black pepper, turmeric). <b>Achar:</b> tomato, sesame seeds, dried red chilli, lemon juice, salt.",
  contains:"Wheat (gluten), soy, sesame.",serve:"Serve steaming hot",
  callouts:[["Soft wheat wrapper",17,58,"left"],["Chicken, ginger & onion",41,67,"left"]]},
 {id:"buff",section:"Lunch",name:"Buff Momo",np:"भैंसीको मासु म:म",price:13.99,cal:480,portion:"8 pieces",
  img:"../assets/images/buff-ad.jpg",half:"../assets/images/half-buff-ad.jpg",steam:true,
  alt:"Steamed buff momo ringed around red achar on a dark wooden table, chopsticks beside",
  halfAlt:"A buff momo held in chopsticks over a bamboo steamer, cut open to show the buffalo filling",
  badges:[["Steamed","leaf"],["8 pieces",""],["Medium achar","hot"]],
  summary:"Buffalo (buff) with onion, cumin and black pepper. Darker meat, deeper flavour than the chicken — the plate to order when you're properly hungry.",
  label:"<b>Momo:</b> wheat flour, buffalo, onion, cabbage, ginger, garlic, coriander, soy sauce (soy, wheat), vegetable oil, salt, spices (cumin, black pepper, coriander seed). <b>Achar:</b> tomato, sesame seeds, dried red chilli, lemon juice, salt.",
  contains:"Wheat (gluten), soy, sesame.",serve:"Serve steaming hot",
  callouts:[["Wheat wrapper",40,55,"left"],
   ["Buff, cumin & pepper",57,48,"right"]]},
 {id:"veg",section:"Lunch",name:"Veg Momo",np:"तरकारी म:म",price:11.99,cal:360,portion:"8 pieces",
  img:"../assets/images/veg-ad.jpg",half:"../assets/images/half-veg-ad.jpg",steam:true,
  alt:"Pleated vegetable momo ringed around sesame achar on a deep teal plate",
  halfAlt:"A vegetable momo cut in half, showing colourful cabbage, carrot and mushroom filling",
  badges:[["Vegetarian","leaf"],["Steamed","leaf"],["8 pieces",""],["Medium achar","hot"]],
  summary:"Cabbage, carrot, mushroom and tofu with ginger and turmeric. Same pleats, same steamer, same achar as the meat plates.",
  label:"<b>Momo:</b> wheat flour, cabbage, carrot, mushroom, tofu (soy), onion, ginger, garlic, coriander, soy sauce (soy, wheat), vegetable oil, salt, spices (cumin, black pepper, turmeric). <b>Achar:</b> tomato, sesame seeds, dried red chilli, lemon juice, salt.",
  contains:"Wheat (gluten), soy, sesame.",serve:"Serve steaming hot",
  callouts:[["Soft wheat wrapper",33,57,"left"],["Hand-folded pleats",50,40,"left"],
   ["Cabbage, carrot & tofu",45,67,"right"]]},
 {id:"coke",section:"Drinks",name:"Coke",np:"",price:2.49,cal:140,portion:"355 ml can",
  img:"../assets/images/coke-full.jpg",half:"../assets/images/coke-full.jpg",
  alt:"A can of Coca-Cola covered in condensation, standing in crushed ice",
  halfAlt:"A can of Coca-Cola covered in condensation, standing in crushed ice",
  badges:[["Served chilled","ice"],["355 ml",""]],
  summary:"A 355 ml can, fridge-cold. Sweet and fizzy against the chilli heat of the achar.",
  label:"Carbonated water, sugar, caramel colour, phosphoric acid, natural flavours, caffeine.",
  contains:"No common allergens. Contains caffeine.",serve:"Serve chilled",
  callouts:[["Pull-tab top",40,36,"left"],
   ["Ice-cold droplets",64,58,"right"],["355 ml can",66,84,"right"]]},
 {id:"diet-coke",section:"Drinks",name:"Diet Coke",np:"",price:2.49,cal:0,portion:"355 ml can",
  img:"../assets/images/diet-coke-ad.jpg",half:"../assets/images/diet-coke-ad.jpg",
  alt:"A silver Diet Coke can covered in condensation, lying in crushed ice",
  halfAlt:"A silver Diet Coke can covered in condensation, lying in crushed ice",
  badges:[["Zero sugar",""],["Served chilled","ice"],["355 ml",""]],
  summary:"The same cold can, without the sugar. For anyone who wants the fizz and not the sweetness.",
  label:"Carbonated water, caramel colour, aspartame, phosphoric acid, natural flavours, caffeine.",
  contains:"Aspartame (a source of phenylalanine), caffeine.",serve:"Serve chilled",
  callouts:[["Chilled droplets",47,66,"left"],["355 ml can",37,84,"left"],
   ["Zero sugar",60,45,"right"]]},
 {id:"fanta",section:"Drinks",name:"Fanta",np:"",price:2.49,cal:160,portion:"355 ml can",
  img:"../assets/images/fanta-ad.jpg",half:"../assets/images/fanta-ad.jpg",
  alt:"A Fanta orange can splashing into ice against a bright orange background",
  halfAlt:"A Fanta orange can splashing into ice against a bright orange background",
  badges:[["Orange",""],["Served chilled","ice"],["355 ml",""]],
  summary:"Orange soda, served cold. The sweetest thing on the menu — good after a spicy mouthful.",
  label:"Carbonated water, sugar, citric acid, natural orange flavour, colour.",
  contains:"No common allergens. Caffeine-free.",serve:"Serve chilled",
  callouts:[["Ice-cold droplets",44,24,"left"],
   ["Orange fizz",53,52,"right"],["355 ml can",53,92,"right"]]},
 {id:"sprite",section:"Drinks",name:"Sprite",np:"",price:2.49,cal:140,portion:"355 ml can",
  img:"../assets/images/sprite-ad.jpg",half:"../assets/images/sprite-ad.jpg",
  alt:"A Sprite can buried in ice, lemon-lime fizz, bright and cold",
  halfAlt:"A Sprite can buried in ice, lemon-lime fizz, bright and cold",
  badges:[["Lemon-lime",""],["Served chilled","ice"],["355 ml",""]],
  summary:"Lemon-lime soda, cold from the fridge. Lighter than Coke; goes well with the veg plate.",
  label:"Carbonated water, sugar, citric acid, natural lemon and lime flavours.",
  contains:"No common allergens. Caffeine-free.",serve:"Serve chilled",
  callouts:[["Frosty, served chilled",34,34,"left"],["Lemon-lime",44,58,"left"],
   ["355 ml can",62,82,"right"]]},
 {id:"water",section:"Drinks",name:"Water",np:"पानी",price:1.49,cal:0,portion:"Hot or cold",
  img:"../assets/images/water-cold.jpg",half:"../assets/images/water-cold.jpg",choice:["Cold","Hot"],
  imgs:{Cold:"../assets/images/water-cold.jpg",Hot:"../assets/images/water-hot-ad.jpg"},
  alts:{Cold:"A glass of cold water heaped with ice on a dark table",
        Hot:"A steaming glass mug of hot water against a dark background"},
  alt:"A glass of cold water heaped with ice on a dark table",
  halfAlt:"A glass of cold water heaped with ice on a dark table",
  badges:[["Hot or cold","ice"],["Still",""]],
  summary:"Cold with ice, or hot in a cup — in Nepal, hot water often comes with momo. Pick below; the photo changes with you.",
  label:"Water. Cold with ice, or hot in a cup — your choice.",
  contains:"No allergens.",serve:"Hot or cold",
  callouts:[["Cold water",31,64,"left"],
   ["Ice cubes",74,38,"right"],["Or served hot",84,72,"right"]]}
];

/* The book's page order: cover, contents, the eight menu
   items (numbers index into MENU above), story, visit.
   state is everything that changes while browsing: current
   page, the order list, which drawer/popup is open, and
   the Cold/Hot choice per dish. Nothing is saved — closing
   the tab forgets the order, like a paper note would. */
var PAGES=["cover","contents",0,1,2,3,4,5,6,7,"story","visit"];
var CONTENTS_PAGE=1;
var state={page:0,order:{},drawer:false,orderOpen:false,pop:null,choice:{},justAdded:null};
var book=document.getElementById("book"), live=document.getElementById("live");
var reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/* Phone layout: one full-width leaf hinged at the left edge
   instead of the two-page spread (see the phone CSS). The same
   pages, order, popup and drawers; only the geometry changes.
   Crossing the breakpoint re-renders in the other layout. */
var phoneMQ=window.matchMedia("(max-width:640px)");
function isPhone(){return phoneMQ.matches;}
if(phoneMQ.addEventListener)phoneMQ.addEventListener("change",function(){
  if(!flipping&&!drag)render();
});
