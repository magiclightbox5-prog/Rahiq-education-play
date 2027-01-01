import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect, Polygon, Line } from 'react-native-svg';
import type { RahiqWorldScene } from '@/shared/rahiq-visual-identity';

export function GameWorldBackdrop({scene}:{scene:RahiqWorldScene}) {
  const hologram=scene==='hologram';
  const sky=hologram?'#102C57':scene==='dino'?'#E8D7B8':scene==='professions'?'#DDF3FF':scene==='letters'?'#E9E3FF':scene==='color'?'#FFF0D9':'#DFF4E6';
  const hill=hologram?'#1A5C83':scene==='dino'?'#9C815B':scene==='professions'?'#A8D8E8':'#A8D48C';
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    <Svg width="100%" height="100%" viewBox="0 0 360 240" preserveAspectRatio="xMidYMid slice">
      <Rect x="0" y="0" width="360" height="240" fill={sky}/>
      <Circle cx="305" cy="35" r="22" fill={hologram?'#55DFFF':'#FFD66D'} opacity=".8"/>
      <Path d="M0 154 Q55 118 110 151 T220 145 T360 150 L360 240 L0 240Z" fill={hill} opacity=".52"/>
      <Path d="M0 190 Q70 160 140 188 T280 180 T360 190 L360 240 L0 240Z" fill={hologram?'#174A70':'#75B96A'} opacity=".48"/>
      {scene==='letters' ? <>
        <Rect x="28" y="62" width="116" height="78" rx="7" fill="#B77C4A" opacity=".75"/>
        <Rect x="35" y="72" width="102" height="7" rx="3" fill="#F6D49A"/>
        <Rect x="35" y="88" width="102" height="7" rx="3" fill="#F6D49A"/>
        <Rect x="35" y="104" width="102" height="7" rx="3" fill="#F6D49A"/>
        <Rect x="43" y="57" width="15" height="33" rx="3" fill="#E8798E"/><Rect x="62" y="53" width="15" height="37" rx="3" fill="#69B9D9"/><Rect x="82" y="60" width="15" height="30" rx="3" fill="#E6B842"/>
        <Circle cx="245" cy="82" r="30" fill="#FFFFFF" opacity=".75"/><Path d="M232 65 L260 82 L232 99Z" fill="#8B75C9"/>
      </> : null}
      {scene==='professions' ? <>
        <Rect x="38" y="62" width="106" height="93" rx="8" fill="#FFFFFF" opacity=".78"/>
        <Rect x="54" y="82" width="74" height="73" rx="4" fill="#B9E0EF"/>
        <Rect x="83" y="69" width="18" height="44" rx="3" fill="#E85E5E"/><Rect x="70" y="82" width="44" height="17" rx="3" fill="#E85E5E"/>
        <Rect x="220" y="78" width="92" height="77" rx="8" fill="#FFFFFF" opacity=".7"/>
        <Rect x="236" y="95" width="60" height="60" rx="5" fill="#C7E6F0"/>
      </> : null}
      {scene==='animals' ? <>
        <Path d="M28 168 L50 96 L72 168Z" fill="#478B50"/><Rect x="46" y="148" width="7" height="34" fill="#875B37"/>
        <Circle cx="285" cy="117" r="29" fill="#5D9E4E"/><Circle cx="265" cy="132" r="23" fill="#70B65A"/><Rect x="281" y="135" width="8" height="42" fill="#875B37"/>
        <Ellipse cx="174" cy="176" rx="50" ry="17" fill="#F6D58A" opacity=".65"/>
      </> : null}
      {scene==='dino' ? <>
        <Path d="M0 166 L76 73 L122 136 L174 55 L238 153 L288 92 L360 165Z" fill="#A87949" opacity=".75"/>
        <Path d="M143 83 L174 55 L198 91 L184 84 L174 93 L164 83Z" fill="#E56E43"/>
        <Path d="M20 185 Q40 143 60 185 M305 190 Q325 142 345 190" stroke="#477C43" strokeWidth="8" fill="none"/>
        <Circle cx="264" cy="61" r="14" fill="#F3B75D"/>
      </> : null}
      {scene==='color' ? <>
        <Path d="M35 144 A58 58 0 0 1 151 144" stroke="#E98BAE" strokeWidth="13" fill="none"/>
        <Path d="M48 144 A45 45 0 0 1 138 144" stroke="#F4C34C" strokeWidth="11" fill="none"/>
        <Path d="M61 144 A32 32 0 0 1 125 144" stroke="#5EB8D6" strokeWidth="10" fill="none"/>
        <Ellipse cx="270" cy="116" rx="42" ry="30" fill="#E6B64A" opacity=".7"/>
        <Circle cx="252" cy="109" r="7" fill="#D86B91"/><Circle cx="273" cy="101" r="7" fill="#5FA9D0"/><Circle cx="289" cy="116" r="7" fill="#70A75C"/>
      </> : null}
      {scene==='hologram' ? <>
        {Array.from({length:7},(_,i)=><Line key={i} x1={i*60} y1="0" x2={i*60} y2="240" stroke="#52DFFF" strokeWidth="1" opacity=".22"/>)}
        {Array.from({length:5},(_,i)=><Line key={'h'+i} x1="0" y1={i*50} x2="360" y2={i*50} stroke="#52DFFF" strokeWidth="1" opacity=".22"/>)}
        <Polygon points="180,42 224,67 224,117 180,142 136,117 136,67" fill="none" stroke="#6DEBFF" strokeWidth="4"/>
        <Polygon points="180,56 210,73 210,108 180,125 150,108 150,73" fill="#2BC5E8" opacity=".2"/>
      </> : null}
      {(scene==='garden'||scene==='learning') ? <>
        <Circle cx="50" cy="105" r="22" fill="#6DAF57"/><Circle cx="73" cy="92" r="24" fill="#80C46A"/><Rect x="59" y="112" width="7" height="47" fill="#8B6840"/>
        <Circle cx="308" cy="130" r="25" fill="#73B65C"/><Circle cx="286" cy="119" r="20" fill="#91CC75"/><Rect x="301" y="140" width="7" height="32" fill="#8B6840"/>
      </> : null}
      <Polygon points="18,24 29,24 35,34 29,44 18,44 12,34" fill="#F2BC3D" opacity=".62"/>
      <Polygon points="327,188 338,188 344,198 338,208 327,208 321,198" fill="#F2BC3D" opacity=".62"/>
      <Circle cx="95" cy="34" r="4" fill="#F2BC3D" opacity=".8"/><Circle cx="262" cy="30" r="3" fill="#F2BC3D" opacity=".8"/>
    </Svg>
  </View>;
}
