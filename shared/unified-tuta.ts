import type { GameId } from './play-games';
export const EMBEDDED_MODES = {
 colors:['colors'],shapes:['shapes'],'letter-word':['letters'],counting:['count'],memory:['memory'],'memory-sequence':['sounds'],'shadow-match':['shadow'],math:['addition'],'pattern-complete':['patterns','focus'],
 'size-compare':['bigsmall'],opposites:['opposites'],'picture-puzzle':['puzzle'],'spot-differences':['differences'],'daily-order':['order'],
} as const satisfies Partial<Record<GameId,readonly string[]>>;
export const EMBEDDED_ONLY = ['size-compare','opposites','picture-puzzle','spot-differences','daily-order'] as const;
export const EMBEDDED_ONLY_SET = new Set<GameId>(EMBEDDED_ONLY);
export type EmbeddedMode = (typeof EMBEDDED_MODES)[keyof typeof EMBEDDED_MODES][number];
export const MODE_LABELS:Record<EmbeddedMode,readonly [string,string]> = {
 colors:['تسمية اللون','Name the color'],shapes:['تسمية الشكل','Name the shape'],letters:['الحرف الأول للصورة','First letter from a picture'],count:['عدّ العناصر','Count objects'],memory:['اقلب البطاقات','Flip and match cards'],sounds:['تسلسل الأصوات','Sound sequence'],shadow:['اختيار الصورة من الظل','Identify the shadow'],addition:['جمع مجموعتين','Add two groups'],patterns:['تسلسل الأشكال','Shape sequences'],focus:['قطار التركيز','Focus train'],bigsmall:['أكبر وأصغر','Bigger and smaller'],opposites:['الأضداد','Opposites'],puzzle:['تركيب الصورة','Picture assembly'],differences:['اكتشف الفروق','Spot differences'],order:['رتّب خطوات الحياة','Order daily activities'],
};
export function modesFor(id:GameId):readonly EmbeddedMode[]{return (EMBEDDED_MODES as Partial<Record<GameId,readonly EmbeddedMode[]>>)[id]??[];}
