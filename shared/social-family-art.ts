import atlases from './social-family-atlases.json';
export type StoryArt={source:number;width:number;height:number;crops:number[][]};
export const SOCIAL_FAMILY_ART:Record<string,StoryArt>={
 'juice':{source:require('../assets/social-family/juice.webp'),...atlases['juice']},
 'morning':{source:require('../assets/social-family/morning.webp'),...atlases['morning']},
 'schoolbag':{source:require('../assets/social-family/schoolbag.webp'),...atlases['schoolbag']},
 'toys':{source:require('../assets/social-family/toys.webp'),...atlases['toys']},
 'teeth':{source:require('../assets/social-family/teeth.webp'),...atlases['teeth']},
 'slide':{source:require('../assets/social-family/slide.webp'),...atlases['slide']},
 'plant':{source:require('../assets/social-family/plant.webp'),...atlases['plant']},
 'hands':{source:require('../assets/social-family/hands.webp'),...atlases['hands']},
 'winter':{source:require('../assets/social-family/winter.webp'),...atlases['winter']},
 'morning-care':{source:require('../assets/social-family/morning-care.webp'),...atlases['morning-care']},
};
