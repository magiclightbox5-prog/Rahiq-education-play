const positive=[
 ['أحسنت يا بطل!','Well done, champion!'],['رائع! إجابة ذكية!','Brilliant answer!'],['أنت نجم ساطع!','You are a shining star!'],['هيا نحتفل بهذا الإنجاز!','Let’s celebrate your achievement!'],['عمل مذهل، استمر!','Amazing work, keep going!'],['ممتاز، لقد نجحت!','Excellent, you got it!'],['يا للروعة، أنت تتقدم!','Wonderful, you’re making progress!'],['فخورون بك!','We are proud of you!'],['نجمة تستحقها!','You earned that star!'],['إجابة رائعة، إلى الأمام!','Great answer, onward!'],
];
const negative=[
 ['لا بأس، حاول مرة أخرى!','That’s okay, try again!'],['خذ نفساً وفكّر بهدوء.','Take a breath and think calmly.'],['كل محاولة تعلمنا شيئاً.','Every try teaches us something.'],['قريب جداً، استمر!','So close, keep going!'],['أنا معك، يمكنك النجاح!','I’m with you — you can do it!'],['لنجرّب طريقة أخرى.','Let’s try another way.'],['لا تستسلم، أنت تتعلّم!','Don’t give up, you are learning!'],['تمعّن في الخيارات.','Look at the choices carefully.'],
];
export function feedbackPhrase(ok:boolean,index:number,en:boolean){const pool=ok?positive:negative;return pool[Math.abs(index)%pool.length][en?1:0];}
