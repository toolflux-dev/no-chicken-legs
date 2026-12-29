const LIM={kn:"Knees",lb:"Lower back",sh:"Shoulders",nk:"Neck",wr:"Wrists",ft:"Foot / heel"};
const FOCUS={chest:"Chest",back:"Back",shoulders:"Shoulders",arms:"Arms",legs:"Legs",glutes:"Glutes",core:"Core"};
/* X(name, muscle, joints it loads, cue, swaps, options)
   options: w first-time weight, stp weight step, db weight is per dumbbell, bw bodyweight, bwf share of bodyweight moved,
   u unit ("s" hold, "rd" round, "trip" carry), rest seconds, assist, time one-tap, min/met cardio, chk checklist */
const X=(n,m,st,cue,alts,o)=>Object.assign({n,m,st:st?st.split(" "):[],cue,alts:alts?alts.split(" "):[]},o||{});
const LIB={
  chestpress:X("Chest press machine","chest","","Handles at mid-chest, 2 s down","dbbench floorpress pushup inclinemachine",{w:20,stp:5,rest:90}),
  dbbench:X("Flat DB bench press","chest","sh wr","Control the lowering, 2 s","chestpress floorpress pushup",{w:7.5,db:1,rest:100}),
  floorpress:X("DB floor press","chest","","Elbows stop at the floor. Shoulder-friendly","chestpress dbbench",{w:7.5,db:1,rest:90}),
  pushup:X("Push-up","chest","wr","Body in one line. Hands on a bench to make it easier","chestpress floorpress",{bw:1,bwf:.64,rest:75}),
  incline:X("Incline DB press 30°","chest","sh wr","Upper chest. Bench at 30°, not higher","inclinemachine landmine",{w:7.5,db:1,rest:90}),
  inclinemachine:X("Incline chest press machine","chest","","Upper chest, joints fixed in a safe path","chestpress incline landmine",{w:15,stp:5,rest:90}),
  latpull:X("Lat pulldown, wide","back","","Elbows to back pockets","latneutral apullup",{w:25,stp:5,rest:100}),
  latneutral:X("Neutral-grip lat pulldown","back","","Palms facing. Easiest on shoulders","latpull apullup",{w:25,stp:5,rest:90}),
  apullup:X("Assisted pull-up","back","sh","Log the ASSIST weight. Lower is better","latneutral latpull",{assist:1,w:40,stp:5,rest:110}),
  cablerow:X("Seated cable row","back","lb","Squeeze shoulder blades 1 s","machinerow csrow onearmrow",{w:25,stp:5,rest:90}),
  csrow:X("Chest-supported DB row","back","","Chest on the bench. Zero low-back load","machinerow cablerow",{w:7.5,db:1,rest:90}),
  machinerow:X("Chest-supported row machine","back","","Pull to the lower ribs","csrow cablerow",{w:25,stp:5,rest:90}),
  onearmrow:X("One-arm DB row, hand on bench","back","","Flat back, no twisting. Pull to the hip","csrow machinerow",{w:10,rest:75}),
  dbpress:X("Seated DB shoulder press","shoulders","sh nk","Back flat on the bench","landmine machinepress",{w:5,db:1,rest:90}),
  landmine:X("Half-kneeling landmine press","shoulders","","Press up and forward. Squeeze the glute of the down knee","machinepress dbpress",{w:10,rest:75}),
  machinepress:X("Shoulder press machine","shoulders","sh","Stop when handles reach chin height","landmine dbpress",{w:10,stp:5,rest:90}),
  lateral:X("Lateral raise","shoulders","","Light, slow, no swinging","cablelat",{w:4,stp:1,db:1,rest:60}),
  cablelat:X("Cable lateral raise","shoulders","","Constant tension all the way up","lateral",{w:2.5,rest:60}),
  facepull:X("Face pull (rope)","back","","Pull to eye level, thumbs back. Posture fix","reardelt yraise",{w:10,rest:60}),
  reardelt:X("Rear-delt fly machine","shoulders","","Arms wide, squeeze 1 s","facepull yraise",{w:15,stp:5,rest:60}),
  yraise:X("Prone Y-raise on incline bench","back","","Tiny weights. Lower traps and rhomboids","facepull reardelt",{w:2,stp:1,db:1,rest:60}),
  curl:X("DB curl","arms","wr","Elbows pinned, no swinging","hammer cablecurl",{w:5,stp:1,db:1,rest:60}),
  inclinecurl:X("Incline DB curl","arms","wr","Lie back at 60°, let the arms hang, curl slow","hammer cablecurl",{w:4,stp:1,db:1,rest:60}),
  cablecurl:X("Cable curl","arms","","Squeeze at the top","hammer curl",{w:10,rest:60}),
  hammer:X("Hammer curl","arms","","Thumbs up. Easy on the wrists","cablecurl curl",{w:5,stp:1,db:1,rest:60}),
  pushdown:X("Triceps rope pushdown","arms","","Spread the rope at the bottom","ohtri",{w:10,rest:60}),
  ohtri:X("Overhead triceps extension","arms","sh nk","Elbows point forward","pushdown",{w:7.5,rest:60}),
  goblet:X("Goblet squat","legs","kn lb","Heels down, chest proud","boxsquat legpress",{w:10,rest:110}),
  boxsquat:X("Goblet squat to box","legs","","Bench at knee height. Sit back, stand up. Stop before any pain","goblet legpress",{w:10,rest:100}),
  legpress:X("Leg press, feet high","legs","kn","Hips glued to the pad. Stop before the tailbone curls","boxsquat glutebridge hacksquat",{w:50,stp:10,rest:100}),
  hacksquat:X("Hack squat machine","legs","kn","Back flat on the pad, slow down","legpress boxsquat",{w:20,stp:5,rest:110}),
  bulgarian:X("Bulgarian split squat","legs","kn ft","Back foot on the bench, front shin upright","splitsquat glutebridge",{w:5,db:1,rest:90}),
  stepup:X("DB step-up","legs","kn ft","Knee-high box. Push through the whole foot","splitsquat glutebridge",{w:5,db:1,rest:75}),
  rdl:X("DB Romanian deadlift","legs","lb","Hinge at the hips, feel the hamstrings","pullthrough legcurl",{w:10,db:1,rest:100}),
  backext:X("45° back extension","glutes","lb","Squeeze glutes to come up. Do not over-arch","pullthrough slbridge",{bw:1,bwf:.5,rest:75}),
  trapbar:X("Trap-bar deadlift, high handles","legs","lb","Only after your physio clears it. Light, back flat","pullthrough",{w:40,stp:5,rest:120}),
  pullthrough:X("Cable pull-through","glutes","","Hips back, then snap forward. Hinge with almost no spine load","hipthrust rdl",{w:20,stp:5,rest:90}),
  legcurl:X("Lying leg curl","legs","","3 s on the way down","seatedcurl",{w:20,stp:5,rest:75}),
  seatedcurl:X("Seated leg curl","legs","","Slow on the way back","legcurl",{w:20,stp:5,rest:75}),
  calf:X("Slow standing calf raise","legs","","3 s down, pause at the top. Good for the heel too","scalf ecalf",{w:20,stp:5,rom:.1,rest:60}),
  scalf:X("Seated calf raise","legs","","Slow, full stretch","calf",{w:15,stp:5,rom:.1,rest:60}),
  ecalf:X("Eccentric calf raise off a step","legs","","Up on both feet, down on one in 3 s. Heel rehab","scalf",{bw:1,bwf:1,rom:.1,rest:60}),
  tibialis:X("Tibialis raise, back to wall","legs","","Toes to shins, slow. For the court and the heel","scalf",{bw:1,bwf:.2,rom:.1,rest:45}),
  hipthrust:X("Hip thrust","glutes","","1 s squeeze at the top. Ribs down","glutebridge pullthrough",{w:30,stp:5,rest:110}),
  glutebridge:X("DB glute bridge","glutes","","Drive through the heels","hipthrust slbridge",{w:15,rest:75}),
  slbridge:X("Single-leg glute bridge","glutes","","Pause 1 s at the top, hips level","glutebridge",{bw:1,bwf:.4,rest:60}),
  lunge:X("Walking lunge","legs","kn ft","DBs in hand, long steps","splitsquat kickback",{w:5,db:1,rest:90}),
  splitsquat:X("Static split squat","legs","kn","Stay in place, torso tall. Stretches tight hips","kickback lunge",{w:5,db:1,rest:75}),
  kickback:X("Cable glute kickback","glutes","","Squeeze the glute, don't arch the back","slbridge splitsquat",{w:5,rest:60}),
  legext:X("Leg extension","legs","kn","Squeeze the quads at the top","tke",{w:20,stp:5,rest:75}),
  tke:X("Band terminal knee extension","legs","","Band behind the knee, lock out slowly","legext",{bw:1,bwf:.1,rest:45}),
  /* core */
  cablecrunch:X("Kneeling cable crunch","core","lb nk","Curl ribs to hips. Hips stay still, arms only hold the rope","deadbug pallofp",{w:15,rest:45}),
  revcrunch:X("Reverse crunch","core","lb","Roll the hips off the floor, lower for 3 s","deadbug curlup",{bw:1,bwf:.35,rest:45}),
  kneeraise:X("Hanging knee raise","core","lb sh wr","Curl the pelvis up, no swinging","revcrunch deadbug",{bw:1,bwf:.35,rest:50}),
  abwheel:X("Ab wheel from knees","core","lb sh wr","Ribs down, only as far as the back stays flat","plank deadbug",{bw:1,bwf:.4,rest:60}),
  deadbug:X("Dead bug","core","","Low back pressed into the floor, breathe out hard","birddog mcgill",{bw:1,bwf:.2,rest:35}),
  birddog:X("Bird dog, 5 s holds","core","","Reach long, hips level","deadbug mcgill",{bw:1,bwf:.2,rest:35}),
  curlup:X("McGill curl-up, 8 s holds","core","","One knee bent, hands under the low back, lift only the head and shoulders","deadbug birddog",{bw:1,bwf:.1,rest:35}),
  mcgill:X("McGill big 3 (curl-up, side plank, bird dog)","core","","Spine-safe core. All three = 1 round","deadbug pallofp",{bw:1,u:"rd",sec:90,rest:40}),
  plank:X("Plank","core","sh wr","Squeeze glutes, ribs down. Hard, not long","deadbug birddog",{bw:1,u:"s",rest:40}),
  sideplank:X("Side plank","core","sh","Straight line from ear to ankle. From the knees is fine","pallofp birddog",{bw:1,u:"s",rest:35}),
  pallofp:X("Pallof press","core","","Resist the twist. Slow out, slow in","sideplank deadbug",{w:7.5,rest:40}),
  suitcase:X("Suitcase carry 20 m","core","wr","One dumbbell, stay tall, don't lean. Both sides = 1 trip","pallofp sideplank",{w:12.5,u:"trip",sec:40,rest:45}),
  pallof:X("Pallof press + side plank","core","","Anti-twist. Resist the cable","mcgill deadbug",{bw:1,bwf:.2,rest:40}),
  wcore:X("Plank + hanging knee raise","core","sh lb wr","Plank 30 s, then 10 knee raises","mcgill pallofp",{bw:1,u:"rd",sec:60,rest:45}),
  /* cardio */
  wcardio:X("Incline walk","cardio","ft","Chatting pace","bike15",{time:1,r:"15 min",min:15,met:5.3}),
  bike15:X("Stationary bike","cardio","","Chatting pace, zero impact","wcardio",{time:1,r:"15 min",min:15,met:5.5}),
  bike20:X("Easy bike","cardio","","You can hold a conversation. Off the feet on purpose","",{time:1,r:"20 min",min:20,met:5}),
  intervals:X("Bike / rower intervals","cardio","","30 s hard, 90 s easy. Build from 6 to 10 rounds","",{time:1,rounds:1,r:"6–10 rounds",min:2,met:6.5}),
  farmer:X("Farmer's walk 30 m","core","wr","Heavy DBs, tall posture, brace","sled ropes",{w:15,db:1,u:"trip",sec:35,rest:60}),
  sled:X("Sled push 20 m","legs","kn","If the gym has one. Low and driving","ropes farmer",{w:20,stp:10,u:"trip",sec:30,rest:75}),
  ropes:X("Battle ropes 30 s","cardio","sh","Fast waves, knees soft","sled farmer",{bw:1,u:"rd",sec:30,rest:60}),
  finish:X("Incline walk","cardio","ft","Cool down. Chat about life","bike10",{time:1,r:"10 min",min:10,met:5.3}),
  bike10:X("Easy bike","cardio","","Cool down, zero impact","finish",{time:1,r:"10 min",min:10,met:4.5}),
  /* mobility: one-tap checklist */
  mbike:X("Easy bike","mob","","Just get warm","",{time:1,chk:1,r:"5 min",min:5,met:4}),
  couch:X("Couch stretch (back knee on wall)","mob","","Glute squeezed. This is the tight hip","",{time:1,chk:1,r:"2 × 45 s/side",min:3.5,met:2.3}),
  hip90:X("90/90 hip switches","mob","","Slow, chest tall","",{time:1,chk:1,r:"2 × 8",min:2.5,met:2.3}),
  foam:X("Foam roll the upper back","mob","","Between the shoulder blades, never the low back","",{time:1,chk:1,r:"2 min",min:2,met:2.3}),
  openbook:X("Open books","mob","","Knees stacked, rotate from the ribs","",{time:1,chk:1,r:"2 × 8/side",min:3,met:2.3}),
  catcow:X("Cat-cow, slow","mob","","Move one bone at a time","",{time:1,chk:1,r:"10",min:1.5,met:2.3}),
  glide:X("Physio's sciatic nerve glide","mob","","As your physio showed you. Never into tingling","",{time:1,chk:1,r:"as prescribed",min:2,met:2.3}),
  calfst:X("Wall calf stretch + towel scrunch","mob","","For the heel","",{time:1,chk:1,r:"2 × 30 s + 1 min",min:3,met:2.3})
};
/* Slots: k first choice, rot rotates every 3 weeks (first entry = weeks 1-3), no rot = main lift that stays. c = core finisher */
const Z=(k,s,r,o)=>Object.assign({k,s,r},o||{});
const STD={
  UA:{name:"Upper A",tag:"Lats or it didn't happen",ex:[Z("latpull",4,"8–12",{star:1}),Z("chestpress",3,"8–10",{rot:["chestpress","inclinemachine","dbbench"]}),Z("cablerow",3,"10–12",{rot:["cablerow","machinerow","onearmrow"]}),Z("dbpress",3,"8–10",{rot:["dbpress","landmine","machinepress"]}),Z("lateral",3,"12–15",{star:1,rot:["lateral","cablelat","lateral"]}),Z("facepull",2,"12–15",{rot:["facepull","reardelt","yraise"]}),Z("curl",2,"10–12",{rot:["curl","inclinecurl","cablecurl"]}),Z("pushdown",2,"10–12"),
    Z("cablecrunch",3,"10–15",{c:1,rot:["cablecrunch","revcrunch","kneeraise"]}),Z("sideplank",2,"20–40/side",{c:1,rot:["sideplank","pallofp","sideplank"]})]},
  LA:{name:"Lower A",tag:"Chicken legs are a choice",ex:[Z("goblet",4,"8–10",{star:1}),Z("rdl",3,"8–10",{rot:["rdl","backext","rdl"]}),Z("legpress",3,"10–12",{rot:["legpress","stepup","bulgarian"]}),Z("legcurl",3,"10–12",{rot:["legcurl","seatedcurl","legcurl"]}),Z("calf",3,"12–15",{rot:["calf","scalf","calf"]}),
    Z("deadbug",3,"8–12/side",{c:1,rot:["deadbug","abwheel","deadbug"]}),Z("suitcase",2,"trip",{c:1})]},
  W:{name:"Pump & Armour",tag:"Light day. Stop at the pump",ex:[Z("wcardio",1,"15 min"),Z("lateral",3,"12–15",{star:1,rot:["lateral","cablelat","lateral"]}),Z("reardelt",3,"12–15",{rot:["reardelt","facepull","reardelt"]}),Z("cablecurl",3,"10–12",{rot:["cablecurl","hammer","inclinecurl"]}),Z("pushdown",3,"10–12",{rot:["pushdown","ohtri","pushdown"]}),
    Z("kneeraise",3,"8–12",{c:1,rot:["kneeraise","cablecrunch","revcrunch"]}),Z("plank",3,"30–45",{c:1})]},
  UB:{name:"Upper B",tag:"The pull-up project",ex:[Z("apullup",4,"6–10",{star:1}),Z("dbbench",3,"8–10",{rot:["dbbench","chestpress","chestpress"]}),Z("csrow",3,"8–10",{rot:["csrow","onearmrow","csrow"]}),Z("incline",3,"8–10",{rot:["incline","incline","inclinemachine"]}),Z("cablelat",3,"12–15",{star:1,rot:["cablelat","lateral","cablelat"]}),Z("hammer",2,"10–12",{rot:["hammer","cablecurl","hammer"]}),Z("ohtri",2,"10–12",{rot:["ohtri","pushdown","ohtri"]}),
    Z("revcrunch",3,"10–15",{c:1,rot:["revcrunch","kneeraise","cablecrunch"]}),Z("pallofp",2,"10–12/side",{c:1,rot:["pallofp","sideplank","pallofp"]})]},
  LB:{name:"Lower B",tag:"Glute supremacy",ex:[Z("hipthrust",4,"8–10",{star:1}),Z("legpress",3,"8–10",{rot:["legpress","hacksquat","legpress"]}),Z("lunge",3,"8–10/leg",{rot:["lunge","splitsquat","stepup"]}),Z("legext",3,"10–12",{rot:["legext","seatedcurl","legext"]}),Z("scalf",3,"12–15",{rot:["scalf","calf","scalf"]}),
    Z("abwheel",3,"6–10",{c:1,rot:["abwheel","deadbug","abwheel"]}),Z("sideplank",2,"20–40/side",{c:1})]},
  SAT:{name:"Engine Room",tag:"Intervals + carries",ex:[Z("intervals",1,""),Z("farmer",4,"trip"),Z("sled",4,"trip",{rot:["sled","ropes","sled"]}),Z("finish",1,"10 min"),Z("plank",3,"30–45",{c:1})]},
  OFF:{name:"Rest day",tag:"Muscle grows today",ex:[]}
};
const REC={
  UA:{name:"Upper A",tag:"Fix the rhomboids",ex:[Z("csrow",4,"6–8",{star:1}),Z("dbbench",4,"6–8"),Z("latneutral",3,"8–10",{rot:["latneutral","latneutral","latpull"]}),Z("landmine",3,"8–10/side"),Z("facepull",3,"12–15",{star:1,rot:["facepull","facepull","reardelt"]}),
    Z("pallofp",3,"8–10/side",{c:1}),Z("deadbug",2,"8–12/side",{c:1})]},
  LA:{name:"Lower A",tag:"Glutes carry the back",ex:[Z("boxsquat",4,"6–8",{star:1}),Z("hipthrust",4,"6–8",{star:1}),Z("splitsquat",3,"6–8/leg"),Z("legcurl",3,"8–10"),Z("ecalf",3,"10–12"),
    Z("mcgill",2,"round",{c:1})]},
  W:{name:"Reset",tag:"35 min mobility + core. No heavy weights",ex:[Z("mbike",1,"5 min"),Z("couch",1,""),Z("hip90",1,""),Z("foam",1,""),Z("openbook",1,""),Z("catcow",1,""),Z("glide",1,""),Z("calfst",1,""),Z("mcgill",2,"round",{c:1}),Z("suitcase",4,"trip",{c:1})]},
  UB:{name:"Upper B",tag:"First strict pull-ups",ex:[Z("apullup",4,"5–8",{star:1}),Z("incline",3,"8–10"),Z("onearmrow",3,"8–10/side"),Z("cablelat",3,"12–15",{rot:["cablelat","cablelat","lateral"]}),Z("yraise",2,"10–12"),Z("hammer",2,"10–12"),Z("pushdown",2,"10–12"),
    Z("curlup",3,"5–6",{c:1}),Z("sideplank",2,"15–30/side",{c:1})]},
  LB:{name:"Lower B",tag:"Hinge without the pinch",ex:[Z("pullthrough",4,"8–10",{star:1}),Z("legpress",3,"8–10"),Z("slbridge",3,"8–10/side"),Z("seatedcurl",3,"10–12"),Z("scalf",2,"12–15"),Z("tibialis",2,"12–15"),
    Z("deadbug",3,"6–8/side",{c:1}),Z("sideplank",3,"15–30/side",{c:1})]},
  SAT:{name:"Easy Engine",tag:"Optional. Tired? Take it off",ex:[Z("bike20",1,"20 min"),Z("couch",1,""),Z("catcow",1,""),Z("suitcase",3,"trip",{c:1}),Z("birddog",2,"6–8/side",{c:1})]},
  OFF:STD.OFF
};
const DEF=["UA","LA","W","UB","LB","SAT","OFF"]; // Mon..Sun
const ABBR={UA:"UPR A",LA:"LWR A",W:"LIGHT",UB:"UPR B",LB:"LWR B",SAT:"ENGINE",OFF:"REST"};
const DN=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
/* Rehab items: the index is stored in logs, so only ever append */
const REHAB=["McGill curl-up 5 × 8 s","Side plank 3 × 10–30 s/side","Bird dog 3 × 6/side","Sciatic nerve glide 2 × 10/side (stop if it tingles more)","Chin tucks 2 × 10","Plantar stretch 3 × 30 s","Arch roll on frozen bottle 2 min","Eccentric calf raise 3 × 12","Band terminal knee extension 2 × 15","Wall sit, pain-free depth 3 × 20 s","Band external rotation 2 × 15/side","Wall slides 2 × 10","Wrist circles + prayer stretch 1 min","In bed: pull toes back 3 × 30 s, before standing","Knees-to-chest rock × 10","Cat-cow × 10","Half-kneeling hip flexor stretch 45 s/side","Wall angels × 10","Glute bridge × 15"];
const REHAB_FOR={lb:[0,1,2,3],nk:[4],ft:[5,6,7],kn:[8,9],sh:[10,11],wr:[12]};
const DAILY10=[13,14,15,16,17,18,2];
/* Foods: id, name, portion, kcal, protein g, category, diet (v veg, e egg, n non-veg). Typical home portions, rounded */
const FOODS=[
["roti","Roti / chapati","1 medium",110,3.5,"Meals","v"],["jolada","Jolada roti","1",140,4,"Meals","v"],["rice","Rice, cooked","1 cup",200,4,"Meals","v"],["dal","Dal","1 bowl",180,10,"Meals","v"],["rajma","Rajma / chole","1 bowl",230,12,"Meals","v"],["sabzi","Veg sabzi","1 bowl",130,3,"Meals","v"],["psabzi","Paneer sabzi","1 bowl",330,16,"Meals","v"],["sambar","Sambar","1 bowl",130,5,"Meals","v"],["egcurry","Egg curry","2 eggs",260,14,"Meals","e"],["chcurry","Chicken curry","1 bowl, 150 g",290,32,"Meals","n"],["mutton","Mutton curry","1 bowl",330,26,"Meals","n"],["biryani","Chicken biryani","1 plate",520,24,"Meals","n"],["vbiryani","Veg pulao / biryani","1 plate",400,9,"Meals","v"],["salad","Salad","1 plate",40,2,"Meals","v"],
["egg","Boiled egg","1",75,6,"Protein","e"],["white","Egg white","1",17,3.6,"Protein","e"],["omelette","Omelette / bhurji","2 eggs",200,13,"Protein","e"],["whey","Whey","1 scoop",120,24,"Protein","v"],["paneer","Paneer","100 g",290,18,"Protein","v"],["tofu","Tofu","100 g",120,13,"Protein","v"],["soya","Soya chunks","50 g dry",170,26,"Protein","v"],["chicken","Grilled chicken","100 g",165,30,"Protein","n"],["fish","Fish","100 g",150,22,"Protein","n"],["sprouts","Sprouts","1 bowl",110,8,"Protein","v"],["curd","Curd","1 bowl, 200 g",125,7,"Protein","v"],["greek","Greek yogurt","100 g",70,9,"Protein","v"],["milk","Milk","1 glass, 250 ml",155,8,"Protein","v"],
["aloop","Aloo paratha","1",290,6,"Breakfast","v"],["eggp","Egg paratha","1",290,11,"Breakfast","e"],["idli","Idli","1",60,2,"Breakfast","v"],["dosa","Plain dosa","1",170,4,"Breakfast","v"],["mdosa","Masala dosa","1",330,7,"Breakfast","v"],["poha","Poha","1 plate",250,5,"Breakfast","v"],["upma","Upma","1 plate",250,6,"Breakfast","v"],["bread","Bread","1 slice",75,2.5,"Breakfast","v"],["oats","Oats","40 g dry",150,5,"Breakfast","v"],["pb","Peanut butter","1 tbsp",95,4,"Breakfast","v"],
["banana","Banana","1",105,1,"Snacks","v"],["fruit","Apple / other fruit","1",80,1,"Snacks","v"],["peanut","Peanuts","1 handful, 30 g",170,7,"Snacks","v"],["almond","Almonds","10",70,2.5,"Snacks","v"],["chana","Roasted chana","30 g",110,6,"Snacks","v"],["dates","Dates","2",45,0,"Snacks","v"],["chai","Chai with sugar","1 cup",80,2,"Snacks","v"],["coffee","Milk coffee with sugar","1 cup",80,2,"Snacks","v"],["ghee","Ghee / butter / oil","1 tsp",45,0,"Snacks","v"],["biscuit","Biscuits","2",90,1.5,"Snacks","v"],
["samosa","Samosa","1",260,4,"Treats","v"],["vada","Vada","1",140,4,"Treats","v"],["icecream","Ice cream","1 scoop",140,2.5,"Treats","v"],["sweet","Indian sweet","1 piece",150,2,"Treats","v"],["cola","Cold drink","300 ml",130,0,"Treats","v"],["beer","Beer","330 ml",140,1,"Treats","v"],["peg","Whisky / rum","30 ml",65,0,"Treats","v"],["maggi","Maggi","1 pack",310,7,"Treats","v"],["pizza","Pizza","1 slice",270,11,"Treats","v"],["burger","Burger","1",400,15,"Treats","v"],["fries","Fries","1 medium",340,4,"Treats","v"]
].map(([id,n,por,k,p,c,d])=>({id,n,por,k,p,c,d}));
