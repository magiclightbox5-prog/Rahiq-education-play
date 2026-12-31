import { GENERATORS, ALL_COLORS, ALL_SHAPES, LETTERS, ANIMALS, COUNT_OBJECTS, SEQ_EMOJIS, NUMBERS_AR, levelConfig, pick, shuffle, randomInt, type QuizQuestion, type QuizOption, type GameId, type Level } from './play-games';
const SCIENCE = [
 ['أي أداة نستخدمها للنظر إلى الكواكب البعيدة؟','🔭','التلسكوب','🪥|فرشاة الأسنان','🧸|اللعبة','🪣|الدلو'],
 ['ما الذي تحتاجه النبتة للنمو؟','💧','الماء','🪨|الحجر','🧸|اللعبة','📱|الهاتف'],
 ['أي جزء من النبات يمتص الماء من التربة؟','🌱','الجذور','🌸|الزهرة','🍃|الورقة','🍎|الثمرة'],
 ['أي حيوان من الثدييات؟','🐬','الدلفين','🐟|السمكة','🐸|الضفدع','🦋|الفراشة'],
 ['أي حيوان يفقس من بيضة؟','🐣','الدجاجة','🐱|القطة','🐮|البقرة','🐶|الكلب'],
 ['أي حيوان له ست أرجل؟','🐝','النحلة','🐙|الأخطبوط','🕷️|العنكبوت','🐦|العصفور'],
 ['ما الذي يضيء الأرض نهاراً؟','☀️','الشمس','🌙|القمر','☁️|السحابة','🪨|الصخر'],
 ['أي حيوان يستطيع الطيران؟','🦅','الصقر','🐘|الفيل','🐢|السلحفاة','🐴|الحصان'],
 ['أي حيوان يعيش في البحر؟','🐙','الأخطبوط','🐪|الجمل','🐔|الدجاجة','🐇|الأرنب'],
 ['أي حيوان له صدفة؟','🐢','السلحفاة','🦁|الأسد','🐒|القرد','🐍|الأفعى'],
 ['أي حيوان يتغذى على أوراق الأشجار؟','🦒','الزرافة','🦈|القرش','🦅|الصقر','🐈|القطة'],
 ['ما حالة الماء في الثلج؟','🧊','صلبة','💧|سائلة','☁️|غازية','🔥|بلازما'],
 ['أي جزء من الجسم يساعدنا على السمع؟','👂','الأذن','👁️|العين','👃|الأنف','✋|اليد'],
 ['أي عضو يضخ الدم؟','🫀','القلب','🫁|الرئتان','🧠|الدماغ','🦷|الأسنان'],
 ['أي حيوان له عمود فقري؟','🐟','السمكة','🪼|قنديل البحر','🐌|الحلزون','🪱|الدودة'],
 ['أين نرى قوس المطر عادة؟','🌈','بعد المطر','🏜️|في الصحراء دوماً','🌋|داخل البركان','🌊|تحت البحر'],
 ['ما الأداة التي تكبّر الأجسام الصغيرة؟','🔬','المجهر','🎻|الكمان','🧩|الأحجية','🎈|البالون'],
 ['أي مصدر يمنحنا طاقة كهربائية من الشمس؟','🔋','اللوح الشمسي','🪵|الخشب','🧊|الثلج','🌧️|المطر'],
 ['أي كوكب نعيش عليه؟','🌍','الأرض','☄️|المذنب','🌕|القمر','🪐|زحل'],
 ['ما الغاز الذي نتنفسه؟','🫧','الأكسجين','🎈|الهيليوم','💨|بخار','🫙|الزيت'],
];
const DINO = [ ['أي ديناصور له ثلاثة قرون؟','تريسيراتوبس','ستيغوصور','تيرانوصور','براكيوصور'],['أي ديناصور اشتهر بعنقه الطويل؟','براكيوصور','تيرانوصور','تريسيراتوبس','فيلوسيرابتور'],['أي ديناصور له صفائح على ظهره؟','ستيغوصور','تيرانوصور','براكيوصور','تريسيراتوبس'],['ما الذي يدرسه علماء الأحافير؟','الأحافير','السحب','الكهرباء','الموسيقى'],['ما غذاء التريسيراتوبس؟','النباتات','اللحوم','الحجارة','الرمال'],['ما غذاء التيرانوصور؟','اللحوم','الأوراق','البذور','الأزهار'],['أين نعثر على كثير من الأحافير؟','الصخور الرسوبية','الغيوم','البحار فقط','النار'],['ما معنى الأحفورة؟','بقايا أو آثار كائن قديم','لعبة جديدة','نبات حي','قطعة بلاستيك'],['أي جزء يساعد على معرفة حجم الديناصور؟','العظام','السحب','أشعة الشمس','المطر'],['ماذا تضع كثير من الديناصورات للتكاثر؟','البيض','الأزهار','البذور','الأحجار'],['أي مهنة تستكشف هياكل الديناصورات؟','عالم أحافير','خباز','طيار','رسام'],['أي بيئة قديمة قد نعثر فيها على أثر ديناصور؟','وادي صخري','سحابة','محيط من نار','مكتبة'] ];
export const TUTA_PROPS:Record<GameId,string[]> = {colors:['🎨','🖌️','🖍️'],shapes:['📐','🔶','🧩'],dots:['✏️','📍','🪄'],letters:['📖','✏️','🔤'],'letter-word':['📚','📝','🔤'],numbers:['🔢','🧮','✏️'],counting:['🧮','🧺','🔢'],animals:['🔭','🌿','🐾'],'animal-sound':['🎧','🎤','🔊'],'dino-puzzle':['🦴','🦕','🔍'],memory:['🃏','🧩','🔍'],'memory-sequence':['🧠','🗂️','📋'],'whats-missing':['🔍','🧺','🕵️'], 'odd-one':['🔎','🧩','📋'],'speed-match':['⏱️','⚡','🎯'],'fast-count':['⏱️','🧮','🔢'],math:['🧮','📏','✏️'],sequence:['📏','🔢','🧮'],'shadow-match':['🔦','🌘','🔍'],'pattern-complete':['🧩','🧵','📐'],'size-compare':['📏','⚖️'],'opposites':['↔️','📚'],'picture-puzzle':['🧩','🖼️'],'spot-differences':['🔍','👀'],'daily-order':['🧼','📋']};
const opt=(label:string,emoji:string|undefined,correct:boolean):QuizOption=>({id:label,label,emoji,correct});
function question(prompt:string, displayEmoji:string|undefined, options:QuizOption[], displayText?:string):QuizQuestion {return {prompt,speakText:prompt,displayEmoji,displayText,options:shuffle(options)};}
export function variedQuestion(id:GameId,level:Level,index=0):QuizQuestion {
 const cfg=levelConfig(level); const n=cfg.opts-1;
 if(id==='colors'&&index%2===1){const pool=ALL_COLORS;const c=pick(pool,1)[0];const reliable:Record<string,string[]>={'أحمر':['🍎','🍓','🍅'],'أزرق':['🫐','💙','🔵'],'أخضر':['🥦','🥒','🍏'],'أصفر':['🍋','🍌','🌽'],'برتقالي':['🍊','🥕','🟠'],'بنفسجي':['🍇','🍆','🟣'],'وردي':['🩷','🎀'],'بني':['🟤','🪵'],'أسود':['⚫','🖤'],'أبيض':['⚪','🤍']};return {...question('ما لون هذا العنصر؟',pick(reliable[c.name],1)[0],[opt(c.name,undefined,true),...pick(pool.filter(x=>x!==c),n).map(x=>opt(x.name,undefined,false))]),answerMode:'text'};}
 if(id==='shapes'&&index%2===1){const pool=ALL_SHAPES;const c=pick(pool,1)[0];const safe:Record<string,string[]>={'دائرة':['⚽','🪙','🕒','🍪'],'مربع':['🟦','🟫','🟪'],'مثلث':['🔺','🔻','📐'],'مستطيل':['📱','🚪','📕'],'نجمة':['⭐','🌟'],'قلب':['❤️','💛','💚'],'معين':['🔶','🔷'],'بيضاوي':['🥚','🏉'],'خماسي':['⬟'],'سداسي':['⬢']};return {...question('ما الشكل الأقرب لهذا العنصر؟',pick(safe[c.name],1)[0],[opt(c.name,undefined,true),...pick(pool.filter(x=>x!==c),n).map(x=>opt(x.name,undefined,false))]),answerMode:'text'};}
 if(id==='animals'&&index%3===1&&cfg.opts<=4){const pool=level<=2?SCIENCE.filter((_,i)=>[0,3,5,6,7,8,11].includes(i)):SCIENCE;const [p,e,a,...wrong]=pick(pool,1)[0];return {...question(p,undefined,[opt(a,undefined,true),...pick(wrong,n).map(w=>opt(w.split('|')[1],undefined,false))]),answerMode:'text'};}
 if(id==='dino-puzzle'){const [p,a,...wrong]=DINO[index%DINO.length];return {...question(p,'🦴',[opt(a,undefined,true),...pick(wrong,n).map(w=>opt(w,undefined,false))]),answerMode:'text'};}
 if(id==='numbers'&&index%2===1){const q=GENERATORS.numbers(level);const target=Number(q.options.find(o=>o.correct)!.id);return {...q,prompt:'كم عنصراً في الصورة؟',speakText:'كم عنصراً في الصورة؟',displayEmoji:pick(COUNT_OBJECTS,1)[0].emoji.repeat(target), displayText: undefined};}
 if(id==='math'&&index%3===1&&level<=3){const a=randomInt(1,3),b=randomInt(1,3),ans=a+b;const e=pick(COUNT_OBJECTS,1)[0].emoji;return question('كم عنصراً يصبح لدينا بعد الجمع؟',undefined,[opt(String(ans),undefined,true),...pick([0,1,2,3,4,5,6,7,8].filter(x=>x!==ans),n).map(w=>opt(String(w),undefined,false))],`${e.repeat(a)} + ${e.repeat(b)} = ؟`);}
 if(id==='letters'&&index%2===1){const q=GENERATORS.letters(level);return {...q,displayText:undefined,options:q.options.map(o=>({...o,emoji:undefined}))};}
 const fallback:Partial<Record<GameId,GameId>>={dots:'shapes',memory:'odd-one','memory-sequence':'pattern-complete','whats-missing':'pattern-complete','speed-match':'shadow-match','fast-count':'counting'};
 return GENERATORS[id]?.(level)??GENERATORS[fallback[id]??'counting'](level);
}
export function questionSignature(q:QuizQuestion){return JSON.stringify([q.prompt,q.displayEmoji,q.displayText,q.options.find(o=>o.correct)?.id]);}
export function variedBatch(id:GameId,level:Level,total=10){
 const result:QuizQuestion[]=[],seen=new Set<string>(),answers=new Set<string>(),sets=new Set<string>();
 for(let i=0;i<total;i++){
  let best:QuizQuestion|undefined;
  for(let t=0;t<500;t++){
   const q=variedQuestion(id,level,i+t);
   const k=questionSignature(q),a=q.options.find(o=>o.correct)?.id??'',set=q.options.map(o=>o.id).sort().join('|');
   if(q.options.length!==levelConfig(level).opts || new Set(q.options.map(o=>o.id)).size!==q.options.length || seen.has(k)||sets.has(set))continue;
   best??=q;
   if(!answers.has(a)){best=q;break;}
  }
  if(!best)throw new Error('Insufficient distinct questions: '+id+' '+level);
  seen.add(questionSignature(best));answers.add(best.options.find(o=>o.correct)!.id);sets.add(best.options.map(o=>o.id).sort().join('|'));
  result.push({...best,sourceGameId:id});
 }
 return result;
}
export function heartPractice(level:Level){const ids:GameId[]=['colors','shapes','letters','letter-word','numbers','counting','animals','math','pattern-complete','odd-one','sequence','shadow-match','animal-sound','dino-puzzle'];return pick(ids,10).map((id,i)=>({...variedQuestion(id,level,i),sourceGameId:id}));}
export function freshRound<T>(make:()=>T,prev:T,signature:(x:T)=>string=JSON.stringify):T {let v=make();for(let i=0;i<40&&signature(v)===signature(prev);i++)v=make();return v;}

export function uniqueRounds<T>(make:()=>T,signature:(x:T)=>string,total=10):T[]{
 const out:T[]=[],seen=new Set<string>();
 for(let i=0;i<total;i++){let v=make();for(let k=0;k<1000&&seen.has(signature(v));k++)v=make();if(seen.has(signature(v)))throw new Error('Not enough unique boards');seen.add(signature(v));out.push(v);}
 return out;
}
