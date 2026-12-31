import type {FamilyHeroId} from './family-heroes';
// The same protagonist performs every action in a story. These assignments
// match the character art, regardless of the player's selected guide.
export const SOCIAL_STORY_HEROES:Record<string,FamilyHeroId>={
 morning:'father','morning-care':'sister',teeth:'father',hands:'mother',
 schoolbag:'sister',winter:'brother',slide:'little',plant:'father',juice:'mother',toys:'little',
};
export function socialStoryHero(id:string):FamilyHeroId {
 return SOCIAL_STORY_HEROES[id]??'brother';
}
