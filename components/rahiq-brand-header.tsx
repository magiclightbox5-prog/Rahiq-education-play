import {Image, Pressable, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {usePathname, useRouter} from 'expo-router';
import {useLanguage} from '@/lib/language';
import {uiText} from '@/shared/ui-translations';
import {rahiqSlogan,useRahiqEntry} from './rahiq-entry-gate';

export function RahiqBrandHeader(){
  const {isEnglish}=useLanguage();
  const pathname=usePathname();
  const {player,switchPlayer}=useRahiqEntry();
  const router=useRouter();
  const goHome=()=>{
    if(pathname==='/')return;
    if(['/family-games','/assembly-games','/light-coloring','/rahiq-letters'].includes(pathname))router.dismissTo('/(tabs)');
    else router.navigate('/(tabs)');
  };
  return <SafeAreaView edges={['top','left','right']} style={s.safe}>
    <Pressable accessibilityRole="button"
      accessibilityLabel={isEnglish?'Rahiq logo — Home':'شعار رحيق — الصفحة الرئيسية'}
      accessibilityHint={isEnglish?'Return to the home page':'العودة إلى الصفحة الرئيسية'}
      onPress={goHome}
      style={({pressed})=>[s.brand,{opacity:pressed?.72:1}]}>
      <Image source={require('@/assets/images/rahiq-logo.webp')} resizeMode="contain" style={s.logo} accessible={false}/>
      <View style={s.copy}>
        <Text style={s.title}>{uiText(isEnglish,'The Lightbox')}</Text>
        {pathname==='/'&&<Text style={s.subtitle}>{rahiqSlogan(isEnglish)}</Text>}
      </View>
    </Pressable>
    {pathname==='/'&&<Pressable accessibilityRole="button" accessibilityLabel={isEnglish?'Switch player':'تبديل اللاعب'} onPress={switchPlayer} style={s.player}><Text numberOfLines={1} style={s.playerName}>{player??(isEnglish?'Guest':'زائر')}</Text><Text style={s.playerAction}>{isEnglish?'Switch player':'تبديل اللاعب'}</Text></Pressable>}
  </SafeAreaView>;
}
const s=StyleSheet.create({
  safe:{backgroundColor:'#FFF9ED',borderBottomWidth:1,borderBottomColor:'#E9DCC2',paddingHorizontal:16,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},
  brand:{flexDirection:'row',alignItems:'center',alignSelf:'flex-start',gap:10,paddingVertical:5,minHeight:58,flex:1},
  logo:{width:56,height:56,borderRadius:16,backgroundColor:'#FFF0C2',borderWidth:1,borderColor:'#E9D08C'},
  copy:{flexShrink:1},
  title:{color:'#263A31',fontSize:19,fontWeight:'900',textAlign:'auto'},
  player:{maxWidth:100,alignItems:'center',paddingVertical:6,paddingHorizontal:8,borderRadius:14,backgroundColor:'#FFF0C2',borderWidth:1,borderColor:'#E9D08C'},
  playerName:{color:'#21372F',fontWeight:'800',fontSize:13,maxWidth:84},
  playerAction:{color:'#8C5B12',fontSize:11,fontWeight:'700',marginTop:3},
  subtitle:{color:'#768078',fontSize:12,fontWeight:'700',marginTop:2,textAlign:'auto'},
});
