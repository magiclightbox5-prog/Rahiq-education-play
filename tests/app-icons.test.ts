import { expect, it } from "vitest";
import { ICON_PATHS, iconPath } from "../shared/icon-paths";
import { GAMES_META_LIST, LEVEL_ICONS, OUTFIT_STYLES, SHAPES } from "../shared/play-games";
import { ALL_METHODS } from "../shared/learning";
import { variedQuestion } from "../shared/varied-exercises";
it("ships local vector paths for game, navigation and curriculum icons", () => {
  const names = [
    ...GAMES_META_LIST.map(x=>x.icon),
    ...Object.values(LEVEL_ICONS),
    ...Object.values(OUTFIT_STYLES).map(x=>x.badgeIcon),
    ...SHAPES.map(x=>x.icon),
    ...ALL_METHODS.map(x=>x.icon),
    "lightbulb-on-outline","bookshelf","gamepad-variant-outline","bookmark-multiple-outline","volume-high",
  ];
  for(const name of names) expect(ICON_PATHS[name],name).toMatch(/^M/);
  expect(iconPath("bad-icon-name")).toBe(ICON_PATHS["help-circle-outline"]);
  expect(iconPath("constructor")).toBe(ICON_PATHS["help-circle-outline"]);
});
it("covers generated question icons across games and levels", () => {
  for(const game of GAMES_META_LIST) for(const level of [1,2,3,4,5] as const) for(let i=0;i<20;i++) {
    const q=variedQuestion(game.id,level,i);
    for(const option of q.options) if(option.icon) expect(ICON_PATHS[option.icon],option.icon).toMatch(/^M/);
  }
});
