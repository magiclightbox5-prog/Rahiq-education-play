import {describe,it,expect} from 'vitest';
import {advanceAngle,contourEdges,FULL_TURN,TURN_SECONDS,GLYPH_DEPTH,project} from '../hologram-letters/src/hologram-model';
describe('extruded letter hologram',()=>{
 it('rotates through all four quadrants and returns to the front in one full turn',()=>{
  for(let i=0;i<4;i++)expect(advanceAngle(0,TURN_SECONDS*i/4)).toBeCloseTo(i*FULL_TURN/4);
  expect(advanceAngle(0,TURN_SECONDS)).toBeCloseTo(0);
 });
 it('shows the full physical extrusion at the side view instead of disappearing',()=>{
  const near=project(0,0,GLYPH_DEPTH/2,Math.PI/2,0),far=project(0,0,-GLYPH_DEPTH/2,Math.PI/2,0);
  expect(near.x-far.x).toBeCloseTo(GLYPH_DEPTH);
  expect(project(87,15,0,Math.PI,0).x).toBeCloseTo(-87);
 });
 it('generates walls on both outside edges and interior holes plus disconnected dots',()=>{
  const mask=new Uint8Array([255,255,255,0,0,255,0,255,0,0,255,255,255,0,255]);
  const edges=contourEdges(mask,5,3);
  expect(edges.some(e=>e.x1===1&&e.y1===1&&e.y2===2&&e.nx===1)).toBe(true);
  expect(edges.some(e=>e.x1===4&&e.y1===2&&e.y2===3&&e.nx===-1)).toBe(true);
  expect(edges.some(e=>e.x1===5&&e.y1===2&&e.y2===3&&e.nx===1)).toBe(true);
 });
});
