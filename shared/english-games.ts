import { LETTERS, levelConfig, pick, shuffle, type QuizQuestion, type Level } from './play-games';
const base: Record<string,string> = {
  'ما لون هذا العنصر؟':'What color is this item?', 'ما الشكل الأقرب لهذا العنصر؟':'Which shape is most like this item?', 'كم عنصراً في الصورة؟':'How many items are in the picture?', 'كم عنصراً يصبح لدينا بعد الجمع؟':'How many items do we have after adding?',
  'أي أداة نستخدمها للنظر إلى الكواكب البعيدة؟':'Which tool helps us see distant planets?', 'ما الذي تحتاجه النبتة للنمو؟':'What does a plant need to grow?', 'أي جزء من النبات يمتص الماء من التربة؟':'Which part of a plant absorbs water from the soil?', 'أي حيوان من الثدييات؟':'Which animal is a mammal?', 'أي حيوان يفقس من بيضة؟':'Which animal hatches from an egg?', 'أي حيوان له ست أرجل؟':'Which animal has six legs?', 'ما الذي يضيء الأرض نهاراً؟':'What lights the Earth during the day?', 'أي حيوان يستطيع الطيران؟':'Which animal can fly?', 'أي حيوان يعيش في البحر؟':'Which animal lives in the sea?', 'أي حيوان له صدفة؟':'Which animal has a shell?', 'أي حيوان يتغذى على أوراق الأشجار؟':'Which animal eats tree leaves?', 'ما حالة الماء في الثلج؟':'What state is water in when it is ice?', 'أي جزء من الجسم يساعدنا على السمع؟':'Which body part helps us hear?', 'أي عضو يضخ الدم؟':'Which organ pumps blood?', 'أي حيوان له عمود فقري؟':'Which animal has a backbone?', 'أين نرى قوس المطر عادة؟':'Where do we usually see a rainbow?', 'ما الأداة التي تكبّر الأجسام الصغيرة؟':'Which tool magnifies tiny objects?', 'أي كوكب نعيش عليه؟':'Which planet do we live on?', 'ما الغاز الذي نتنفسه؟':'Which gas do we breathe?', 'اضغط النقطة رقم 1':'Tap dot number 1', 'انتهى الوقت! أسرع قليلًا ⚡':'Time is up! A little faster ⚡', 'أزحنا لك خياراً غير صحيح ✨':'We removed one incorrect choice ✨', 'أضفنا 5 ثوانٍ إضافية ⏱️':'Added 5 extra seconds ⏱️', 'رائع يا بطل!':'Fantastic job!', 'التلسكوب':'telescope', 'الجذور':'roots', 'الدلفين':'dolphin', 'الدجاجة':'chicken', 'النحلة':'bee', 'الشمس':'sun', 'الصقر':'falcon', 'الأخطبوط':'octopus', 'السلحفاة':'turtle', 'الزرافة':'giraffe', 'صلبة':'solid', 'الأذن':'ear', 'القلب':'heart', 'السمكة':'fish', 'بعد المطر':'after the rain', 'المجهر':'microscope', 'الأرض':'Earth', 'الأكسجين':'oxygen', 'أحمر':'Red', 'أزرق':'Blue', 'أصفر':'Yellow', 'أخضر':'Green', 'دائرة':'Circle', 'مربع':'Square', 'مثلث':'Triangle', 'مستطيل':'Rectangle', 'نجمة':'Star', 'قلب':'Heart', 'برتقالي':'Orange', 'بنفسجي':'Purple', 'وردي':'Pink', 'بني':'Brown'
};
const pairs = `
بومة|Owl
خروف|Sheep
إوزة|Goose
ديك رومي|Turkey
نعق|Hoot
قرقرة|Gobble
جوف الشجرة|Tree hollow
القوارض|Rodents
الحظيرة|Barn
ضفة النهر|Riverbank
النباتات المائية|Aquatic plants
الفناء|Yard
الحبوب والحشرات|Grains and insects

القلب الأزرق|Blue heart
القلب الماسي|Diamond heart
القلب الأرجواني|Purple heart
صورة التمرين الناقص|Incomplete exercise image
النموذج المكتمل|Completed model
قطع التركيب|Assembly pieces
اختبار المستوى! حلّ 6 من 10 على الأقل لتفتح المستوى التالي 👑|Level test! Get at least 6 out of 10 correct to unlock the next level. 👑

متدرّب صغير|Little Learner

التعلم النقطي|Dot-based Learning
التعلم الضوئي (اللوني)|Light and Color Learning
التعلم الميليمتري|Grid-based Learning
التعلم التجريدي|Abstract Learning
التعلم التركيبي|Constructive Learning
التعلم التحليلي|Analytical Learning
التعلم التحفيزي|Motivational Learning
التعلم الذهني|Mental Learning
التعلم التراكمي|Cumulative Learning
التعلم الاستكشافي|Exploratory Learning
التعلم الفراغي|Spatial Learning
التعلم الديناميكي (الحركي)|Movement-based Learning
التعلم الفني|Art-based Learning
التعلم القصصي|Story-based Learning
مسار الهولوغرام|Hologram Path
مسار خيال الظل|Shadow Play Path
مشاهدة ثم تطبيق|Watch then Apply
إعادة التركيب بالظل|Reassemble with Shadows
توتة البطلة|Tuta the Champion
توتة المرشدة|Tuta the Guide
توتة الرسّامة|Tuta the Painter
توتة المتعلّمة|Tuta the Learner
توتة المستكشفة|Tuta the Explorer
توتة المحقّقة|Tuta the Detective
توتة السريعة|Tuta the Racer
توتة العبقرية|Tuta the Scientist

أحمر|Red
أزرق|Blue
أصفر|Yellow
أخضر|Green
برتقالي|Orange
بنفسجي|Purple
وردي|Pink
بني|Brown
دائرة|Circle
مربع|Square
مثلث|Triangle
مستطيل|Rectangle
نجمة|Star
قلب|Heart
معين|Diamond
بيضاوي|Oval
شبه منحرف|Trapezoid
خماسي|Pentagon
سداسي|Hexagon
سهم|Arrow
مثلث قائم|Right triangle
بيت|House
أسد|Lion
أرنب|Rabbit
قطة|Cat
كلب|Dog
حصان|Horse
بقرة|Cow
دجاجة|Chicken
سمكة|Fish
فيل|Elephant
قرد|Monkey
ضفدع|Frog
عصفور|Bird
نحلة|Bee
فراشة|Butterfly
نمر|Tiger
ذئب|Wolf
بطة|Duck
ماعز|Goat
حمار|Donkey
ببغاء|Parrot
زئير|Roar
نقر|Clicking
مواء|Meow
هوهو|Bark
صهيل|Neigh
خوار|Moo
نقنقة|Cluck
أصوات تحت الماء|Underwater sounds
بوق|Trumpet
صراخ|Chatter
نقيق|Croak
زقزقة|Chirp
طنين|Buzz
رفرفة الأجنحة|Fluttering wings
زمجرة|Growl
عواء|Howl
بطبطة|Quack
ثغاء|Bleat
نهيق|Bray
صياح|Squawk
السافانا|Savanna
الجحر|Burrow
البيت|Home
الإسطبل|Stable
المزرعة|Farm
الماء|Water
الغابة|Forest
الشجرة|Tree
البحيرة|Lake
العش على الشجرة|Nest in a tree
الخلية|Hive
الحديقة|Garden
القفص|Cage
اللحم|Meat
الجزر|Carrots
اللحوم|Meat
اللحوم والطعام|Meat and other food
الشعير والعشب|Barley and grass
العشب|Grass
الحبوب|Grains
العوالق|Plankton
الأوراق والفواكه|Leaves and fruit
الموز|Bananas
الحشرات|Insects
البذور|Seeds
رحيق الزهور|Flower nectar
الحبوب والنباتات|Grains and plants
القش والعشب|Hay and grass
البذور والفواكه|Seeds and fruit
تفاحة|Apple
زهرة|Flower
فرخ|Chick
موزة|Banana
سيارة|Car
بالونة|Balloon
خنفساء|Beetle
كمثرى|Pear
جزرة|Carrot
طائرة ورقية|Kite
سلحفاة|Turtle
كوكب|Planet
حبة كرز|Cherry
طائرة|Plane
شجرة|Tree
ديناصور|Dinosaur
تفاح|Apples
موز|Bananas
عنب|Grapes
فراولة|Strawberry
صقر|Falcon
قمر|Moon
شمس|Sun
سحابة|Cloud
بروكلي|Broccoli
خيار|Cucumber
باذنجان|Eggplant
كتب|Books
دراجة|Bicycle
حافلة|Bus
قطار|Train
غيتار|Guitar
طبل|Drum
كمان|Violin
ليمون|Lemon
أخطبوط|Octopus
سلطعون|Crab
دلفين|Dolphin
جمل|Camel
حذاء|Shoe
معطف|Coat
قفاز|Glove
قبعة|Hat
مطرقة|Hammer
منشار|Saw
مفتاح ربط|Wrench
مفك|Screwdriver
قلم|Pencil
كتاب|Book
حقيبة|Bag
بيتزا|Pizza
صفر|Zero
واحد|One
اثنان|Two
ثلاثة|Three
أربعة|Four
خمسة|Five
ستة|Six
سبعة|Seven
ثمانية|Eight
تسعة|Nine
عشرة|Ten
فرشاة الأسنان|Toothbrush
اللعبة|Toy
الدلو|Bucket
الحجر|Stone
الهاتف|Phone
الزهرة|Flower
الورقة|Leaf
الثمرة|Fruit
الضفدع|Frog
الفراشة|Butterfly
القطة|Cat
البقرة|Cow
الكلب|Dog
العنكبوت|Spider
العصفور|Bird
القمر|Moon
السحابة|Cloud
الصخر|Rock
الفيل|Elephant
الحصان|Horse
الجمل|Camel
الأرنب|Rabbit
الأسد|Lion
القرد|Monkey
الأفعى|Snake
القرش|Shark
سائلة|Liquid
غازية|Gas
بلازما|Plasma
العين|Eye
الأنف|Nose
اليد|Hand
الرئتان|Lungs
الدماغ|Brain
الأسنان|Teeth
قنديل البحر|Jellyfish
الحلزون|Snail
الدودة|Worm
في الصحراء دوماً|Always in the desert
داخل البركان|Inside a volcano
تحت البحر|Under the sea
الكمان|Violin
الأحجية|Puzzle
البالون|Balloon
اللوح الشمسي|Solar panel
الخشب|Wood
الثلج|Ice
المطر|Rain
المذنب|Comet
زحل|Saturn
الهيليوم|Helium
بخار|Vapor
الزيت|Oil
أي مصدر يمنحنا طاقة كهربائية من الشمس؟|Which device produces electricity from sunlight?
أي ديناصور له ثلاثة قرون؟|Which dinosaur has three horns?
أي ديناصور اشتهر بعنقه الطويل؟|Which dinosaur is known for its long neck?
أي ديناصور له صفائح على ظهره؟|Which dinosaur has plates on its back?
ما الذي يدرسه علماء الأحافير؟|What do paleontologists study?
ما غذاء التريسيراتوبس؟|What did Triceratops eat?
ما غذاء التيرانوصور؟|What did Tyrannosaurus eat?
أين نعثر على كثير من الأحافير؟|Where are many fossils found?
ما معنى الأحفورة؟|What is a fossil?
أي جزء يساعد على معرفة حجم الديناصور؟|Which part helps us learn a dinosaur's size?
ماذا تضع كثير من الديناصورات للتكاثر؟|What did many dinosaurs lay to reproduce?
أي مهنة تستكشف هياكل الديناصورات؟|Who studies dinosaur skeletons?
أي بيئة قديمة قد نعثر فيها على أثر ديناصور؟|Where might we find a dinosaur trace?
تريسيراتوبس|Triceratops
ستيغوصور|Stegosaurus
تيرانوصور|Tyrannosaurus
براكيوصور|Brachiosaurus
فيلوسيرابتور|Velociraptor
الأحافير|Fossils
السحب|Clouds
الكهرباء|Electricity
الموسيقى|Music
النباتات|Plants
الحجارة|Rocks
الرمال|Sand
الأوراق|Leaves
الأزهار|Flowers
الصخور الرسوبية|Sedimentary rocks
الغيوم|Clouds
البحار فقط|Only in seas
النار|Fire
بقايا أو آثار كائن قديم|Remains or traces of an ancient organism
لعبة جديدة|New toy
نبات حي|Living plant
قطعة بلاستيك|Piece of plastic
العظام|Bones
أشعة الشمس|Sunlight
البيض|Eggs
الأحجار|Stones
عالم أحافير|Paleontologist
خباز|Baker
طيار|Pilot
رسام|Painter
وادي صخري|Rocky valley
محيط من نار|Ocean of fire
مكتبة|Library
ما اسم هذا اللون؟|What color is this?
ما اسم هذا الشكل؟|What shape is this?
ما اسم هذا الحيوان؟|What animal is this?
ما الشيء المختلف؟|Which one is different?
ما الرقم التالي في الترتيب؟|What number comes next?
ما الشكل التالي لإكمال النمط؟|Which shape completes the pattern?
أحسنت يا بطل!|Well done!
رائع جدًا!|Wonderful!
عمل عظيم!|Great work!
أنت نجم!|You're a star!
برافو عليك!|Bravo!
ممتاز يا ذكي!|Excellent work!
سرعة خارقة! ⚡|Super speed! ⚡
برق ما شاء الله! 🚀|Lightning fast! 🚀
إجابة سريعة وذكية! 🌟|Quick and clever! 🌟
رائع وسريع يا بطل! 🏆|Great speed! 🏆
حاول مرة أخرى، أنت تستطيع!|Try again. You can do it!
قريب جدًا! جرّب مجددًا|So close! Try again.
لا بأس، ركّز أكثر!|That's okay. Keep focusing!
ذهبية|Gold
فضية|Silver
برونزية|Bronze
المبتدئ|Beginner
الماهر|Skilled
المتوسط|Intermediate
البارع|Advanced
الأكثر صعوبة|Expert
القلب الأزرق|Blue Heart
القلب الماسي|Diamond Heart
القلب الأرجواني|Purple Heart
الروضة|Kindergarten
روضة|Kindergarten
تمهيدي|Preschool
العلوم|Science
الرياضيات|Mathematics
اللغة العربية|Arabic Language
الدراسات الاجتماعية|Social Studies
اللغة الإنجليزية|English Language
أخرى|Other
الألوان والأشكال|Colors and Shapes
الحروف والأرقام|Letters and Numbers
الحيوانات والطبيعة|Animals and Nature
الذاكرة والتركيز|Memory and Focus
سرعة البديهة|Quick Thinking
الرياضيات والمنطق|Math and Logic
اختبار المستوى|Level Test
انتهى الوقت! أسرع بوصل النقاط ⚡|Time's up! Connect the dots a little faster. ⚡
رسمتَ كل الأشكال بسرعة!|You drew all the shapes quickly!
طابِق الزوجين بسرعة!|Match the pairs quickly!
انتهى الوقت! أسرع في المطابقة ⚡|Time's up! Match a little faster. ⚡
ذاكرة سريعة وخارقة!|Amazing memory!
ليستا متطابقتين — حاول مجدداً|They don't match. Try again.
ذاكرة تسلسلية خارقة!|Excellent sequence memory!
شاهد الترتيب...|Watch the order…
أعد الترتيب بسرعة!|Repeat the order quickly!
ملاحظة دقيقة ورائعة!|Wonderful observation!
احفظ الأشياء سريعًا...|Remember the objects…
ما الشيء الذي اختفى؟|What is missing?
سرعة برق ما شاء الله!|Lightning speed!
عدّ سريع ودقيق!|Quick and accurate counting!
انظر بسرعة وعدّ...|Look quickly and count…
كم شيئًا رأيت؟|How many objects did you see?
Level test! حلّ 6 من 10 على الأقل لتفتح المستوى التالي 👑|Level test! Get at least 6 out of 10 correct to unlock the next level. 👑
انتهى الوقت! أسرع في الاختبار ⚡|Time's up! Try a little faster. ⚡
إجابة غير صحيحة — واصل!|Not quite right. Keep going!
لنكتشف الديناصورات! اختر التركيب أو عشرة تمارين عن عالمها.|Let's discover dinosaurs! Choose the puzzle or ten dinosaur questions.
درع رفيق المغامرة|Adventure Buddy Shield
رفيق توتة|Tuta's Buddy
درع فريق النجوم|Star Team Shield
قائد الفريق|Team Leader
درع خلية الأبطال|Heroes' Hive Shield
سفير التعاون|Teamwork Ambassador
البدايات المضيئة|Bright Beginnings
مستكشف النجوم|Star Explorer
بطل التعلّم|Learning Hero
حارس المعرفة|Knowledge Guardian
أسطورة التحدّي|Challenge Legend
رحّالة المجرة|Galaxy Traveler
فارس الحكمة|Knight of Wisdom
حامي الكنز|Treasure Guardian
قائد الكواكب|Planet Leader
ملك النجوم|King of Stars
الأحد|Sunday
الاثنين|Monday
الثلاثاء|Tuesday
الأربعاء|Wednesday
الخميس|Thursday
الجمعة|Friday
السبت|Saturday
`;
const dict: Record<string,string> = {"أي حيوان يصدر هذا الصوت؟":"Which animal makes this sound?","أسود":"Black","أبيض":"White","أحد عشر":"Eleven","اثنا عشر":"Twelve","ثلاثة عشر":"Thirteen","أربعة عشر":"Fourteen","خمسة عشر":"Fifteen","ستة عشر":"Sixteen","سبعة عشر":"Seventeen","ثمانية عشر":"Eighteen","تسعة عشر":"Nineteen","عشرون":"Twenty","ما الشكل الأقرب لهذا العنصر؟":"Which shape is closest to this object?","ما لون هذا العنصر؟":"What color is this object?","كم عنصراً في الصورة؟":"How many objects are in the picture?",...base, ...Object.fromEntries(pairs.trim().split('\n').map(row=>row.split('|')))};
export function englishText(input:string):string {
  if (!input) return input;
  if (dict[input]) return dict[input];
  if (input.includes(" — رتبة ")) return input.replace("درع المجرة","Galaxy Shield").replace("قائد المجرة","Galaxy Leader").replace(" — رتبة "," — Rank ");
  let m: RegExpMatchArray|null;
  if ((m=input.match(/^أين الرقم (.+)؟$/))) return `Find the number ${englishText(m[1]).toLowerCase()}.`;
  if ((m=input.match(/^كم (.+) ترى؟$/))) return `How many objects can you see?`;
  if ((m=input.match(/^أين يعيش (?:الـ)?(.+)؟$/))) return `Where does the ${englishText(m[1]).toLowerCase()} live?`;
  if ((m=input.match(/^ماذا يأكل (?:الـ)?(.+)؟$/))) return `What does the ${englishText(m[1]).toLowerCase()} eat?`;
  if ((m=input.match(/^من يصدر صوت:? (.+)؟$/))) return `Which animal makes this sound: ${englishText(m[1]).toLowerCase()}?`;
  if ((m=input.match(/^أي ظل ينتمي إلى ["“]?(.+?)["”]?؟$/))) return `Which shadow belongs to the ${englishText(m[1]).toLowerCase()}?`;
  if ((m=input.match(/^ما ناتج (.+)؟$/))) return `What is ${m[1].replace('زائد','plus').replace('ناقص','minus')}?`;
  if ((m=input.match(/^ابحث عن النقطة (\d+) — حاول مجدداً$/))) return `Find dot ${m[1]} and try again.`;
  if ((m=input.match(/^رائع! ظهر (.+)$/))) return `Great! You made a ${englishText(m[1]).toLowerCase()}!`;
  if ((m=input.match(/^اعثر على (.+) بسرعة!$/))) return `Find ${m[1]} quickly!`;
  if ((m=input.match(/^درع (.+)$/))) return `Shield: ${englishText(m[1])}`;
  if ((m=input.match(/^الصف (الأول|الثاني|الثالث|الرابع|الخامس|السادس|السابع|الثامن)$/))) return `Grade ${['الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع','الثامن'].indexOf(m[1])+1}`;
  return input.replace(/[٠-٩]/g,n=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(n))).replace(/؟/g,'?').replace(/←/g,'→');
}
const alphabet = [ ['A','Apple','🍎'],['B','Ball','⚽'],['C','Cat','🐱'],['D','Dog','🐶'],['E','Elephant','🐘'],['F','Fish','🐟'],['G','Grapes','🍇'],['H','Hat','🧢'],['I','Ice','🧊'],['J','Juice','🧃'],['K','Kite','🪁'],['L','Lion','🦁'],['M','Moon','🌙'],['N','Nest','🪺'],['O','Orange','🍊'],['P','Plane','✈️'],['Q','Queen','👸'],['R','Rabbit','🐰'],['S','Sun','☀️'],['T','Tree','🌳'],['U','Umbrella','☂️'],['V','Violin','🎻'],['W','Whale','🐋'],['X','Xylophone','🎼'],['Y','Yarn','🧶'],['Z','Zebra','🦓'] ];
export function englishQuestion(q:QuizQuestion,level:Level):QuizQuestion {
  const gid=q.sourceGameId;
  if(gid==='letters'||gid==='letter-word'||/^ما الحرف الذي يبدأ به|^أي كلمة تبدأ بحرف/.test(q.prompt)){
    const letters=gid==='letters'||q.prompt.startsWith('ما الحرف');
    const correct=q.options.find(o=>o.correct);
    const index=LETTERS.findIndex(l=>letters?l.letter===correct?.id:l.word===correct?.id);
    const pool=alphabet.slice(0,level===5?26:levelConfig(level).letterPool);
    const t=pool[Math.max(0,index)%pool.length];
    const target=t;
    const options=shuffle([target,...pick(pool.filter(x=>x!==target),q.options.length-1)]).map(x=>({id:letters?x[0]:x[1],label:letters?x[0]:x[1],correct:x===target}));
    const prompt=letters?`Which letter does ${target[1]} start with?`:`Which word starts with ${target[0]}?`;
    return {...q,prompt,speakText:prompt,displayText:letters?(q.displayText?target[1]:undefined):target[0],displayEmoji:letters?target[2]:undefined,options};
  }
  return {...q,prompt:englishText(q.prompt),speakText:englishText(q.speakText),displayText:q.displayText?englishText(q.displayText):undefined,options:q.options.map(o=>({...o,label:englishText(o.label)}))};
}
