import { describe, expect, it } from 'vitest';
import { ALL_GAME_IDS, LEVELS, getTutaOutfitForGame, OUTFIT_STYLES } from '../shared/play-games';
import { variedQuestion } from '../shared/varied-exercises';
import { englishQuestion } from '../shared/english-games';

describe('English games and Tuta wardrobe', () => {
  it('uses English prompts and labels in every game and difficulty', () => {
    for (const id of ALL_GAME_IDS) for (const level of LEVELS) for(let i=0;i<20;i++) {
      const q=englishQuestion({...variedQuestion(id,level,i),sourceGameId:id},level);
      for(const text of [q.prompt,q.speakText,q.displayText,...q.options.map(o=>o.label)]) expect(text??'').not.toMatch(/[\u0600-\u06ff]/);
      expect(q.options.filter(o=>o.correct)).toHaveLength(1);
    }
  });
  it('assigns a unique wardrobe to each game', () => {
    const outfits=ALL_GAME_IDS.map(getTutaOutfitForGame);
    expect(new Set(outfits).size).toBe(ALL_GAME_IDS.length);
    expect(new Set(outfits.map(o=>OUTFIT_STYLES[o].ring)).size).toBe(ALL_GAME_IDS.length);
  });
});
