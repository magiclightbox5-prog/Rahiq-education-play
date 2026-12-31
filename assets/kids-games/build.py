from pathlib import Path
import json, re, base64
p=Path(__file__).parent
s=(p/'app.js').read_text()
d=dict(line.split('\t',1) for line in (p/'translate.tsv').read_text().splitlines() if '\t' in line)
# Translate only UI strings, preserving the underlying original game data and comparison keys.
runtime=r'''
  var cfg = window.__rahiqKidsConfig;
  var en = cfg.language === "en";
  var dictionary = DICTIONARY;
  var keys = Object.keys(dictionary).sort(function(a,b){return b.length-a.length;});
  var escaped = keys.map(function(k){return k.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");});
  var rx = new RegExp("(?<![\\u0621-\\u064a])(?:"+escaped.join("|")+")(?![\\u0621-\\u064a])","g");
  function tx(t){return en ? String(t).replace(rx,function(x){return dictionary[x];}).replace(/؟/g,"?").replace(/،/g,",") : String(t);}
  function translateNode(node) {
    if (!en) return;
    if (node.nodeType===3) {var v=tx(node.nodeValue);if(v!==node.nodeValue)node.nodeValue=v;return;}
    if(node.nodeType!==1 || ["SCRIPT","STYLE"].indexOf(node.tagName)>=0)return;
    ["aria-label","title","alt","placeholder"].forEach(function(a){if(node.hasAttribute(a)){var v=tx(node.getAttribute(a));if(v!==node.getAttribute(a))node.setAttribute(a,v);}});
    Array.prototype.forEach.call(node.childNodes,translateNode);
  }
  var count=0,wrong=0,hearts=cfg.hearts,ended=false,started=Date.now(),deadline=0;
  var budget=cfg.budget, target=cfg.target||10, timer;
  function emit(type){var data=JSON.stringify({type:type,runId:cfg.runId,game:cfg.id,score:count,wrong:wrong,elapsed:Math.round((Date.now()-started)/1000),budget:budget,hero:currentJobHero});if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(data);else window.parent.postMessage(data,window.parent.location.origin);}
  function refresh(){starCountEl.textContent=count+"/"+target;document.getElementById("rhHearts").textContent="♥ "+hearts+"/5";document.getElementById("rhTime").textContent="⏱ "+Math.max(0,Math.ceil((deadline-Date.now())/1000))+(en?"s":" ث");}
  function finish(){if(ended)return;ended=true;clearInterval(timer);stopSpeech();screenEl.style.pointerEvents="none";emit("finish");}
  function mistake(){if(ended)return;wrong++;if(!cfg.protected)hearts=Math.max(0,hearts-1);emit("wrong");deadline=Date.now()+budget*1000;refresh();if(!hearts)finish();}
  function correct(){if(ended)return;count++;deadline=Date.now()+budget*1000;refresh();emit("correct");if(count>=target)finish();}
  function initChallenge(){
    document.documentElement.lang=en?"en":"ar";document.documentElement.dir=en?"ltr":"rtl";document.title=en?"Rahiq games":"ألعاب رحيق";
    document.body.classList.add("rh-embedded");if(cfg.unified)document.body.classList.add("rh-unified");
    starsEl.setAttribute("aria-label",en?"Correct answers":"الإجابات الصحيحة");
    var hud=document.createElement("div");hud.className="rh-hud";hud.innerHTML='<span id="rhHearts"></span><span id="rhTime"></span><span>'+(en?"Level ":"المستوى ")+cfg.level+'</span>';document.body.insertBefore(hud,screenEl);
    if(en){translateNode(document.body);new MutationObserver(function(records){records.forEach(function(r){if(r.type==="childList")Array.prototype.forEach.call(r.addedNodes,translateNode);else translateNode(r.target);});}).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["aria-label","title","alt","placeholder"]});}
    deadline=Date.now()+budget*1000;refresh();
    var hiddenAt=0;document.addEventListener("visibilitychange",function(){if(document.hidden)hiddenAt=Date.now();else if(hiddenAt){var delta=Date.now()-hiddenAt;deadline+=delta;started+=delta;hiddenAt=0;}});timer=setInterval(function(){if(ended||document.hidden||jobWaiting)return;if(Date.now()>=deadline){mistake();if(cfg.id==="jobs")jobVisualReaction(false);}refresh();},250);
    if(hearts<=0)finish();
  }
'''.replace('DICTIONARY',json.dumps(d,ensure_ascii=False))
artdir=p/'profession-art'
art={'roles':json.loads((artdir/'roles.json').read_text()),'images':{}}
for asset in artdir.glob('*.webp'):
    art['images'][asset.stem]='data:image/webp;base64,'+base64.b64encode(asset.read_bytes()).decode()
(p/'profession-art-data.js').write_text('export const professionArtJSON = '+json.dumps(json.dumps(art,ensure_ascii=False),ensure_ascii=False)+';\n')
(p/'profession-art-data.d.ts').write_text('export const professionArtJSON: string;\n')
runtime += '\n  var JOB_ART = __RAHIQ_JOB_ART__;\n'
s=s.replace('  var HOME_TITLE',runtime+'\n  var HOME_TITLE',1)
s=s.replace('round + " من " + ROUNDS','(count+1) + " من " + target')
s=s.replace('Number(localStorage.getItem("kids_stars") || 0)','0')
s=s.replace('var progress = loadProgress();','var progress = {professions:{},best:{}};')
s=s.replace('function saveProgress() {','function saveProgress() {\n    return;')
s=re.sub(r'  function notifyWebhook\(type, data\) \{.*?\n  \}', '  function notifyWebhook() {}',s,flags=re.S)
s=s.replace('function addStar() {','function addStar() {\n    correct(); return;')
s=s.replace('function tone(freq, dur, type) {','function tone(freq, dur, type) {\n    if(!cfg.sfxEnabled)return;')
s=s.replace('function speakArabic(text) {','function speakArabic(text) {\n    if(!cfg.voiceEnabled)return;')
s=s.replace('function soundBad() {','function soundBad() {\n    mistake();')
s=s.replace('function paintStars() {\n    starCountEl.textContent = String(state.stars);','function paintStars() {\n    starCountEl.textContent = count+"/"+target;')
s=s.replace('new SpeechSynthesisUtterance(text)','new SpeechSynthesisUtterance(tx(text))').replace('utter.lang = "ar-SA"','utter.lang = en ? "en-US" : "ar-SA"').replace('var voice = pickArabicVoice();','var voice = en ? null : pickArabicVoice();')
s=s.replace('var MEMORY_EMOJIS = ["🦁", "🐘", "🍎", "🚗", "⭐", "🌸"];','var MEMORY_EMOJIS = ["🦁", "🐘", "🍎", "🚗", "⭐", "🌸", "🐠"].slice(0,2+cfg.level);')
s=s.replace('  function startLetters() {','  if(en){LETTER_ITEMS=LETTER_ITEMS.map(function(x){var w=tx(x.word);return {emoji:x.emoji,word:w,letter:w[0].toUpperCase()};});ALL_LETTERS="ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");}\n  function startLetters() {')
s=s.replace('var level = "medium";','var level = cfg.level===1?"easy":cfg.level<=3?"medium":"hero";')
s=s.replace('      later(tick, 1000);\n    }','      // Shared challenge timer is authoritative.\n    }')
s=s.replace('var base = shuffle(SCENE_EMOJIS).slice(0, 9);','var gridSize=cfg.level<=2?3:4; var base = shuffle(SCENE_EMOJIS).slice(0, gridSize*gridSize);')
s=s.replace('shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 3)','shuffle(Array.from({length:base.length},function(_,i){return i;})).slice(0,Math.min(4,cfg.level+1))')
s=s.replace('var panelB = document.getElementById("panelB");','var panelB = document.getElementById("panelB"); panelB.style.gridTemplateColumns="repeat("+gridSize+",1fr)"; document.getElementById("panelA").style.gridTemplateColumns="repeat("+gridSize+",1fr)";')
s=s.replace('btn.classList.add("found");','btn.classList.add("found"); btn.disabled=true;')
s=s.replace('var steps = scene.steps;','var steps = scene.steps.slice(0,Math.min(scene.steps.length,cfg.level+2));')
s=s.replace('var types = ["abab", "aabb", "abc", "aab"];','var types = ["abab", "aabb", "abc", "aab"].slice(0,Math.min(4,cfg.level+1));')
s=s.replace('var order = shuffle([0, 1, 2, 3]);','var dim=cfg.level>=3?3:2;\n    var order=shuffle(Array.from({length:dim*dim},function(_,i){return i;}));')
s=s.replace('if (isSolved) order = [1, 0, 3, 2];','if(isSolved){var t=order[0];order[0]=order[1];order[1]=t;}')
s=s.replace('var tiles = [];','var tiles = []; grid.style.gridTemplateColumns="repeat("+dim+",1fr)";',1)
s=s.replace('var col = piece % 2;','var col = piece % dim;').replace('Math.floor(piece / 2)','Math.floor(piece / dim)').replace('btn.style.backgroundSize = "200% 200%";','btn.style.backgroundSize = (dim*100)+"% "+(dim*100)+"%";').replace('col * 100 + "% " + row * 100','col * 100/(dim-1) + "% " + row * 100/(dim-1)')
s=s.replace('        addStar();\n        addStar();\n        addStar();','        addStar();')
s=s.replace('if (bonus) addStar();','')
s=s.replace('shuffle(pool).slice(0, 2)','shuffle(pool).slice(0, 1+cfg.level)')
s=s.replace('round + 1; k++','round + Math.ceil(cfg.level/2); k++')
s=s.replace('if (placed[i] && focusKey(placed[i]) === focusKey(selected)) {','if(placed[i])return;\n          if (placed[i] && focusKey(placed[i]) === focusKey(selected)) {')
s=s.replace('for (var k = 0; k < 5; k++) addStar();','// Individual regions earn credit.')
s=s.replace('st.colored[i] = true;','st.colored[i] = true; addStar();')
s=s.replace('function winScreen(gameTitle, message, earned, replayFn, replayLabel) {','''function winScreen(gameTitle, message, earned, replayFn, replayLabel) {
    if(ended)return;
    clearTimers(); stopSpeech();
    if(activeGame==="jobs"){startProfessions();return;}
    replayFn();return;''')
s=s.replace('  paintStars();\n  renderHome();','  activeGame=cfg.id;\n  initChallenge();\n  var game=GAMES.find(function(g){return g.id===cfg.id;});\n  if(game){game.start();}')
css=(p/'styles.css').read_text()+'''
.rh-embedded #backBtn,.rh-embedded #fzResetBtn,.rh-embedded #dnLevels,.rh-embedded #dnAgain,.rh-embedded #dnHintBtn,.rh-embedded #dnTime,.rh-embedded #cbnClear,.rh-embedded #cbnReplay{display:none!important}
.rh-embedded .fz-dot{pointer-events:none}.rh-embedded .rh-hud{display:flex;justify-content:space-around;gap:8px;background:#176b56;color:white;font-weight:800;padding:9px;border-radius:12px;margin:8px;position:sticky;top:0;z-index:15}
.rh-embedded{min-width:0}.rh-embedded .topbar{position:relative}.rh-embedded #screen{padding-bottom:24px}
.rh-unified .topbar{padding:6px 12px;gap:6px}.rh-unified .topbar h1{font-size:1rem}.rh-unified .stars{padding:3px 8px;font-size:1rem;border-width:2px}
.rh-unified .rh-hud{padding:6px;margin:4px 6px;font-size:0.9rem}
.rh-unified main{padding:12px 10px 20px}.rh-unified .hint{margin-bottom:10px;font-size:1rem}
.rh-unified .color-box,.rh-unified .shape-box,.rh-unified .letter-word,.rh-unified .count-items{padding:10px}
.rh-unified .color-swatch{width:min(35vw,120px);border-radius:18px}.rh-unified .shape-box svg{width:min(36vw,130px)}
.rh-unified .letter-emoji{font-size:3rem}.rh-unified .letter-text{font-size:1.35rem}
.rh-unified .count-emoji{font-size:1.7rem}.rh-unified .options{margin-top:14px;gap:8px}.rh-unified .opt{min-height:48px;min-width:64px;font-size:1.45rem;padding:8px 12px;border-radius:12px}
.rh-unified .opt.word-opt,.rh-unified .opt.shape-opt{font-size:1.1rem}

'''
html=(p/'index.html').read_text().replace('<link rel="stylesheet" href="styles.css" />','<style>'+css+'</style>').replace('<script src="app.js"></script>','<script>window.__rahiqKidsConfig=__RAHIQ_CONFIG__;</script><script>'+s.replace('</script','<\\/script')+'</script>')
(p/'game.js').write_text('export const kidsGameHTML = '+json.dumps(html,ensure_ascii=False)+';\n')
(p/'game.d.ts').write_text('export const kidsGameHTML: string;\n')
