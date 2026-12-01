// ---- Static game data: tiers, benchmarks, quests, XP tables ----
const HURL_TIERS = ['Rookie','Junior','Intermediate','Senior Club','County Dev','Inter-County','All-Star'];
const ENG_TIERS  = ['Student','Apprentice','Technician','Engineer','Senior Engineer','Principal Engineer','Chief Engineer'];
const BANDS = [[40,49],[50,59],[60,69],[70,77],[78,84],[85,91],[92,99]];

const CATS = [
  {id:'knw', name:'Knowledge',   short:'KNW', part:'Head',  eng:true},
  {id:'hlt', name:'Health',      short:'HLT', part:'Heart'},
  {id:'str', name:'Strength',    short:'STR', part:'Abs'},
  {id:'skl', name:'Skills',      short:'SKL', part:'Hands'},
  {id:'ath', name:'Athleticism', short:'ATH', part:'Legs'},
];
const CAT = Object.fromEntries(CATS.map(c=>[c.id,c]));

// input: lift (weight x reps, ratio to bodyweight), reps, num, time (mm:ss -> seconds), derived
// mode: best (best in last 365 days) | latest | avg7 (average of entries in the 7 days up to the latest)
const STATS = [
  {id:'bench', cat:'str', name:'Bench press',   input:'lift', unit:'× BW', thr:[0.75,1.0,1.1,1.25,1.4,1.6], mode:'best', how:'Log any working set: weight × reps. The app estimates your 1RM and divides by your current bodyweight.'},
  {id:'squat', cat:'str', name:'Squat',         input:'lift', unit:'× BW', thr:[1.0,1.25,1.5,1.75,2.0,2.25], mode:'best', how:'Weight × reps. 1RM is estimated, so no need to max out mid-season.'},
  {id:'tbdl',  cat:'str', name:'Trap bar deadlift', input:'lift', unit:'× BW', thr:[1.25,1.5,1.75,2.0,2.25,2.5], mode:'best', how:'Weight × reps on the trap bar.'},
  {id:'chins', cat:'str', name:'Chin-ups',      input:'reps', unit:'reps', thr:[3,6,10,13,16,20], mode:'best', how:'Max strict reps, full hang to chin over bar.'},

  {id:'speed', cat:'ath', name:'Top speed',     input:'num', unit:'m/s', step:0.01, thr:[7.0,7.5,8.0,8.5,9.0,9.5], mode:'best', how:'Max velocity from GPS/Whoop/timing gates.'},
  {id:'tt',    cat:'ath', name:'1.2km time trial', input:'time', unit:'', thr:[330,300,280,260,245,230], lower:true, mode:'best', how:'Flat-out 1.2km. Enter as m:ss.'},
  {id:'broad', cat:'ath', name:'Broad jump',    input:'num', unit:'m', step:0.01, thr:[2.0,2.2,2.4,2.6,2.75,2.9], mode:'best', how:'Two-foot standing jump, measured to the heel. Best of 3.'},

  {id:'wall',  cat:'skl', name:'Striking speed', input:'reps', unit:'strikes/60s', thr:[40,50,60,70,80,90], mode:'best', how:'Strikes off a wall in 60 seconds.'},
  {id:'dist',  cat:'skl', name:'Striking distance', input:'num', unit:'m', step:1, thr:[40,50,60,70,80,90], mode:'best', how:'Longest strike from the hand, off the pitch markings.'},
  {id:'pick',  cat:'skl', name:'Pick-ups',      input:'reps', unit:'/20', thr:[10,12,14,16,18,20], mode:'best', how:'Clean pick-ups at full pace, out of 20.'},
  {id:'gaunt', cat:'skl', name:'Accuracy gauntlet', input:'gauntlet', unit:'/18', thr:[4,7,10,12,14,16], mode:'best', how:'L, C, R on the 21 (1pt), 45 (2pts) and 65 (3pts). Max 18.'},
  {id:'catch', cat:'skl', name:'Catching',      input:'derived', unit:'%', thr:[40,50,60,70,80,90], mode:'derived', how:'Catch % over your last 5 games (min 3 attempts per game). Logged in Post-Match Reports.'},

  {id:'bf',    cat:'hlt', name:'Body fat',      input:'num', unit:'%', step:0.1, thr:[22,18,15,13,11,9], lower:true, mode:'avg7', how:'Hume Pod reading. Rated on the average of the 7 days up to your latest entry.'},
  {id:'vo2',   cat:'hlt', name:'VO2 max',       input:'num', unit:'ml/kg/min', step:0.1, thr:[40,45,50,55,60,65], mode:'latest', how:'From Whoop or a test. Log about monthly.'},
  {id:'rhr',   cat:'hlt', name:'Resting HR',    input:'num', unit:'bpm', step:1, thr:[70,64,58,53,48,44], lower:true, mode:'latest', how:'From Whoop. Log about monthly.'},
];
const STAT = Object.fromEntries(STATS.map(s=>[s.id,s]));

const QUESTS = {
  circ: {name:'Circuit building', steps:['LED on a breadboard','555 timer circuit','Soldered kit','Own PCB designed and built','Multi-node system (ESP32 smart room)','Finished product: custom PCBs, enclosures, deployed']},
  logic:{name:'Logic gate building', steps:['Basic gates and truth tables','Half adder','Full adder','4-bit adder','Simple ALU','CPU from gates or on an FPGA']},
  anal: {name:'Circuit analysis', steps:['Ohm, KVL, KCL','Thévenin / Norton','AC and phasors','Transients (RC/RL/RLC)','Laplace','Design and verify a filter or control system']},
  test: {name:'Circuit testing', steps:['Multimeter','Oscilloscope','Find a planted fault','Logic analyser and protocols','Write a full test plan','Automated test rig']},
  prog: {name:'Programming', steps:['Basics','First working project','Data structures','Embedded C on hardware','Full multi-part system','Large project (RTOS / multi-language)']},
  maths:{name:'Maths topics', steps:['Algebra and trig','Calculus','Complex numbers and linear algebra','Differential equations','Laplace and Fourier','Probability, statistics and numerical methods']},
};
const KNW_SUBS = [
  {id:'circ', name:'Circuit building'},
  {id:'logic',name:'Logic gate building'},
  {id:'anal', name:'Circuit analysis'},
  {id:'test', name:'Circuit testing'},
  {id:'prog', name:'Programming'},
  {id:'maths',name:'Mathematics'},
];

const GRADES = ['A1','A2','B1','B2','B3','C1','C2','C3','D1','D2','F'];
const GRADE_XP = {A1:2500,A2:1500,B1:1000,B2:600,B3:600,C1:300,C2:300,C3:300,D1:100,D2:100,F:0};
const GRADE_TIER = {A1:6,A2:5,B1:4,B2:3,B3:3,C1:2,C2:2,C3:2,D1:1,D2:1,F:0};

const HONOURS = [
  {id:'club',   label:'Club championship win', xp:1000},
  {id:'cfinal', label:'County final win',      xp:2500},
  {id:'callup', label:'County panel call-up',  xp:5000},
  {id:'sem',    label:'Semester with no fails', xp:500},
];

const BADGES = [
  {id:'seventies', label:'Back in the 70s',    xp:1000, desc:'Bodyweight under 80kg'},
  {id:'fifteen',   label:'15kg down',          xp:1000, desc:'15kg below your starting weight'},
  {id:'af30',      label:'30 days alcohol-free', xp:300, desc:'30 day streak'},
  {id:'af60',      label:'60 days alcohol-free', xp:500, desc:'60 day streak'},
  {id:'af90',      label:'90 days alcohol-free', xp:1000, desc:'90 day streak'},
  {id:'abs',       label:'First visible abs',  xp:500,  desc:'Claim it when you see them'},
];

// Outfield positions (no goalkeeper). line = for same-line experience credit
const POSITIONS = [
  {n:2,name:'Right corner-back',key:'cb', line:'fb'},{n:3,name:'Full-back',key:'fbk',line:'fb'},{n:4,name:'Left corner-back',key:'cb',line:'fb'},
  {n:5,name:'Right wing-back',key:'wb',line:'hb'},{n:6,name:'Centre-back',key:'ctb',line:'hb'},{n:7,name:'Left wing-back',key:'wb',line:'hb'},
  {n:8,name:'Midfield',key:'mid',line:'mf'},{n:9,name:'Midfield',key:'mid',line:'mf'},
  {n:10,name:'Right wing-forward',key:'hf',line:'hf'},{n:11,name:'Centre-forward',key:'hf',line:'hf'},{n:12,name:'Left wing-forward',key:'hf',line:'hf'},
  {n:13,name:'Right corner-forward',key:'ff',line:'ff'},{n:14,name:'Full-forward',key:'ff',line:'ff'},{n:15,name:'Left corner-forward',key:'ff',line:'ff'},
];
// components: str, ath, skl (category ratings), speed (top speed), catch, iq
const POS_FORMULA = {
  cb:  {ath:.5, str:.5},
  fbk: {str:.4, ath:.3, skl:.15, catch:.15},
  wb:  {ath:1/3, skl:1/3, catch:1/3},
  ctb: {str:.25, skl:.25, iq:.25, catch:.25},
  mid: {skl:.25, ath:.25, str:.25, catch:.25},
  hf:  {speed:1/3, skl:1/3, catch:1/3},
  ff:  {str:1/3, speed:1/3, skl:1/3},
};
const COMP_NAME = {str:'Strength',ath:'Athleticism',skl:'Skills',speed:'Top speed',catch:'Catching',iq:'Hurling IQ'};
const EXP_BONUS = [[35,5],[20,4],[10,3],[5,2],[1,1]];

const IQ_PLAYS = [1,2,3,4,5,6];
const IQ_DEC = [5,6,7,8,9,10];

const MAX_LEVEL = 50;
const XP_FOR_LEVEL = L => 150*(L-1)*(L-1);
