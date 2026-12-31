import AsyncStorage from '@react-native-async-storage/async-storage';
import {createContext,useContext,useEffect,useMemo,useState,type ReactNode} from 'react';
import {Animated,Image,KeyboardAvoidingView,Platform,Pressable,ScrollView,StyleSheet,Text,TextInput,View,useWindowDimensions} from 'react-native';
import QRCode from 'qrcode';
import Svg, {Defs, Image as SvgImage, Mask, Rect} from 'react-native-svg';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useLanguage} from '@/lib/language';

const PROFILE_KEY='rahiq.local-player.v1';
const LOGO=require('@/assets/images/rahiq-logo.webp');
const EntryContext=createContext<{player:string|null; switchPlayer:()=>void}>({player:null,switchPlayer:()=>{}});
export const useRahiqEntry=()=>useContext(EntryContext);
export const rahiqSlogan=(en:boolean)=>en?'Watch – Discover – Play and Learn':'شاهد - اكتشف - العب وتعلم';

export function RahiqEntryGate({children}:{children:ReactNode}){
  const {isEnglish:en,toggleLanguage}=useLanguage();
  const {width,height}=useWindowDimensions();
  const [stage,setStage]=useState<'welcome'|'login'|'app'>('welcome');
  const [nickname,setNickname]=useState('');
  const [player,setPlayer]=useState<string|null>(null);
  const [error,setError]=useState(false);
  const [errorStorage,setErrorStorage]=useState(false);
  const t=(ar:string,eng:string)=>en?eng:ar;
  const open=stage==='app';
  const [loading,setLoading]=useState(false);
  const [qrData,setQrData]=useState<string|null>(null);
  const [logoPhase,setLogoPhase]=useState(0);
  const logoShimmer=useState(()=>new Animated.Value(0.76))[0];
  useEffect(()=>{let live=true; void AsyncStorage.getItem(PROFILE_KEY).then(saved=>{if(live&&saved)setNickname(n=>n||saved.slice(0,24));}).catch(()=>{});return()=>{live=false;};},[]);
  useEffect(()=>{if(Platform.OS!=='web'||typeof window==='undefined')return;let live=true;const url=window.location.href;void QRCode.toDataURL(url,{width:220,margin:2,errorCorrectionLevel:'M'}).then(data=>{if(live)setQrData(data);}).catch(()=>{});return()=>{live=false;};},[]);
  useEffect(()=>{if(stage!=='welcome')return;const shimmer=Animated.loop(Animated.sequence([Animated.timing(logoShimmer,{toValue:1,duration:900,useNativeDriver:false}),Animated.timing(logoShimmer,{toValue:0.68,duration:900,useNativeDriver:false})]));shimmer.start();const timer=setInterval(()=>setLogoPhase(phase=>(phase+1)%3),2400);return()=>{shimmer.stop();clearInterval(timer);logoShimmer.setValue(0.76);setLogoPhase(0);};},[stage,logoShimmer]);
  const switchPlayer=()=>{setError(false);setErrorStorage(false);setStage('login');};
  const enter=async(guest=false)=>{
    const name=nickname.trim();
    if(!guest&&name.length<2){setError(true);return;}
    setLoading(true);
    try{
      if(!guest)await AsyncStorage.setItem(PROFILE_KEY,name.slice(0,24));
      else await AsyncStorage.removeItem(PROFILE_KEY);
      setPlayer(guest?null:name.slice(0,24));
      setStage('app');
    }catch{
      setErrorStorage(true);
    }finally{setLoading(false);}
  };
  const logoSize=Math.max(180,Math.min(320,width-64,height*.40));
  const logoMaskUri=useMemo(()=>{
    const asset=LOGO as unknown;
    if(typeof asset==='string')return asset;
    if(asset&&typeof asset==='object'&&'uri'in asset){
      const uri=(asset as {uri?:unknown}).uri;
      if(typeof uri==='string')return uri;
    }
    const resolveAssetSource=(Image as unknown as {resolveAssetSource?: (source:unknown)=>{uri?:string}|null}).resolveAssetSource;
    return typeof resolveAssetSource==='function'?resolveAssetSource(asset)?.uri??'':'';
  },[]);
  return <EntryContext.Provider value={{player,switchPlayer}}>
    <View style={s.root}>
      <View style={s.root} pointerEvents={open?'auto':'none'} accessibilityElementsHidden={!open} importantForAccessibility={open?'auto':'no-hide-descendants'} aria-hidden={!open}>{children}</View>
      {!open&&<SafeAreaView edges={['top','bottom','left','right']} style={[s.overlay,{direction:en?'ltr':'rtl'}]} accessibilityViewIsModal>
        <KeyboardAvoidingView style={s.root} behavior={Platform.OS==='ios'?'padding':undefined}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
            <View style={s.toolbar}>
              <Pressable accessibilityRole="button" accessibilityLabel={t('التبديل إلى الإنجليزية','Switch to Arabic')} onPress={toggleLanguage} style={s.language}><Text style={s.languageText}>{en?'العربية':'English'}</Text></Pressable>
            </View>
            {stage==='welcome'?<View style={s.welcome}>
              <Pressable accessibilityRole="button" accessibilityLabel={t('شعار رحيق — اضغط للدخول','Rahiq logo — tap to enter')} accessibilityHint={t('يفتح صفحة تسجيل الدخول','Opens the sign-in screen')} onPress={()=>setStage('login')} style={({pressed})=>[s.logoButton,{opacity:pressed?.82:1,transform:[{scale:pressed?.97:1}]}]}>
                <View style={{width:logoSize,height:logoSize,borderRadius:30,overflow:'hidden',alignItems:'center',justifyContent:'center'}}>
                  <Image source={LOGO} resizeMode="contain" style={{width:logoSize,height:logoSize,borderRadius:30}} accessible={false}/>
                  <Animated.View pointerEvents="none" style={[s.logoAura,{opacity:logoShimmer}]}>
                    <Svg width={logoSize} height={logoSize} viewBox={`0 0 ${logoSize} ${logoSize}`}>
                      <Defs>
                        <Mask id="rahiq-logo-alpha-mask" x="0" y="0" width={logoSize} height={logoSize}>
                          <SvgImage href={logoMaskUri} x="0" y="0" width={logoSize} height={logoSize} preserveAspectRatio="xMidYMid meet" />
                        </Mask>
                      </Defs>
                      <Rect x="0" y="0" width={logoSize} height={logoSize} fill={['#FFE08A','#52E7FF','#101827'][logoPhase]} mask="url(#rahiq-logo-alpha-mask)" />
                    </Svg>
                  </Animated.View>
                </View>
              </Pressable>
              <Text accessibilityLiveRegion="polite" style={s.phaseLabel}>{[t('وهج الضوء','Light glow'),t('توهّج الهولوغرام','Hologram shimmer'),t('خيال الظل','Shadow play')][logoPhase]}</Text>
              <Text style={s.appTitle}>{t('الصندوق الضوئي','The Lightbox')}</Text>
              <Text style={s.slogan}>{rahiqSlogan(en)}</Text>
              <Pressable accessibilityRole="button" onPress={()=>setStage('login')} style={s.primary}><Text style={s.primaryText}>{t('اضغط على الشعار لنبدأ!','Tap the logo to begin!')}</Text></Pressable>
              {qrData&&<View style={s.qrCard}><Image source={{uri:qrData}} resizeMode="contain" style={s.qrImage} accessibilityLabel={t('رمز QR لفتح التطبيق على الجوال','QR code to open the app on your phone')}/><Text style={s.qrText}>{t('امسح الرمز بكاميرا الجوال لفتح التطبيق','Scan with your phone camera to open the app')}</Text></View>}
            </View>:<View style={s.loginCard}>
              <Image source={LOGO} resizeMode="contain" style={s.smallLogo} accessible={false}/>
              <Text accessibilityRole="header" style={s.loginTitle}>{t('تسجيل الدخول','Sign in')}</Text>
              <Text style={s.description}>{t('اختر اسم لاعب مستعاراً وابدأ رحلتك مع رحيق.','Choose a player nickname to start your Rahiq adventure.')}</Text>
              <View style={s.field}>
                <Text style={s.label}>{t('اسم اللاعب المستعار','Player nickname')}</Text>
                <TextInput value={nickname} onChangeText={v=>{setNickname(v);setError(false);setErrorStorage(false);}} maxLength={24} autoCapitalize="none" autoCorrect={false} returnKeyType="go" onSubmitEditing={()=>void enter()} placeholder={t('مثال: بطل النجوم','e.g. Star Hero')} accessibilityLabel={t('اسم اللاعب المستعار','Player nickname')} placeholderTextColor="#7C8780" style={[s.input,{textAlign:en?'left':'right'},error&&{borderColor:'#B91C1C'}]}/>
                {error&&<Text accessibilityLiveRegion="polite" style={s.error}>{t('اختر حرفين على الأقل.','Choose at least two characters.')}</Text>}
              </View>
              <Pressable accessibilityRole="button" disabled={loading} onPress={()=>void enter()} style={[s.primary,loading&&{opacity:.6}]}><Text style={s.primaryText}>{t('دخول إلى رحيق','Enter Rahiq')}</Text></Pressable>
              <Pressable accessibilityRole="button" disabled={loading} onPress={()=>void enter(true)} style={s.secondary}><Text style={s.secondaryText}>{t('الدخول كزائر','Continue as guest')}</Text></Pressable>
              {errorStorage&&<Text accessibilityLiveRegion="polite" style={s.error}>{t('تعذّر حفظ الملف المحلي. جرّب مرة أخرى.','Could not save the local profile. Please try again.')}</Text>}
              <Text style={s.note}>{t('الدخول محلي على هذا الجهاز؛ لا تستخدم اسمك الحقيقي أو بريدك. التقدم الحالي محفوظ على الجهاز ومشترك بين اللاعبين.','Local sign-in on this device. Do not use your real name or email. Existing progress is shared on this device.')}</Text>
              <Pressable accessibilityRole="button" onPress={()=>setStage('welcome')} style={s.back}><Text style={s.backText}>{t('العودة إلى شاشة البداية','Back to welcome')}</Text></Pressable>
            </View>}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>}
    </View>
  </EntryContext.Provider>;
}
const s=StyleSheet.create({
 root:{flex:1},
 overlay:{position:'absolute',top:0,right:0,bottom:0,left:0,backgroundColor:'#F8F6F0',zIndex:100},
 content:{flexGrow:1,width:'100%',maxWidth:480,alignSelf:'center',paddingHorizontal:24,paddingVertical:18},
 toolbar:{flexDirection:'row',justifyContent:'flex-end',alignItems:'center'},
 language:{paddingHorizontal:14,paddingVertical:10,borderRadius:14,borderColor:'#D8E2DA',borderWidth:1,backgroundColor:'#fff'},
 languageText:{fontSize:14,fontWeight:'800',color:'#176B56'},
 welcome:{flex:1,alignItems:'center',justifyContent:'center',gap:17,paddingTop:24,paddingBottom:54},
 logoAura:{position:'absolute',top:0,right:0,bottom:0,left:0,borderRadius:30},
 phaseLabel:{color:'#176B56',fontSize:13,fontWeight:'900',textAlign:'center',letterSpacing:0.3},
 qrCard:{alignItems:'center',gap:8,marginTop:5,padding:10,backgroundColor:'#FFFFFF',borderRadius:18,borderWidth:1,borderColor:'#E7E2D7'},
 qrImage:{width:110,height:110},
 qrText:{color:'#536861',fontSize:12,fontWeight:'700',textAlign:'center',maxWidth:240},
 logoButton:{backgroundColor:'#F5F5F5',borderRadius:34,padding:8,borderWidth:1,borderColor:'#D8C18A',shadowColor:'#6B552A',shadowOpacity:.13,shadowRadius:18,shadowOffset:{width:0,height:8},elevation:4},
 appTitle:{color:'#21372F',fontSize:35,fontWeight:'900',textAlign:'center'},
 slogan:{fontSize:20,fontWeight:'800',color:'#8A611F',textAlign:'center',lineHeight:30},
 primary:{backgroundColor:'#176B56',borderRadius:18,paddingVertical:16,paddingHorizontal:24,minHeight:54,alignSelf:'stretch',alignItems:'center',justifyContent:'center'},
 primaryText:{color:'#fff',fontSize:18,fontWeight:'900',textAlign:'center'},
 loginCard:{flex:1,justifyContent:'center',alignItems:'center',gap:16,paddingTop:18,paddingBottom:30},
 smallLogo:{width:104,height:104,borderRadius:18,backgroundColor:'#F5F5F5'},
 loginTitle:{color:'#21372F',fontSize:30,fontWeight:'900',textAlign:'center'},
 description:{color:'#536861',fontSize:16,lineHeight:24,textAlign:'center'},
 field:{width:'100%',gap:8},
 label:{fontSize:15,fontWeight:'800',color:'#21372F',textAlign:'auto'},
 input:{width:'100%',borderWidth:1,borderColor:'#D1DCD2',borderRadius:16,padding:15,minHeight:54,fontSize:18,color:'#183C38',backgroundColor:'#fff'},
 secondary:{borderWidth:1.5,borderColor:'#176B56',borderRadius:18,padding:15,alignSelf:'stretch',alignItems:'center',minHeight:54},
 secondaryText:{color:'#176B56',fontSize:16,fontWeight:'800'},
 note:{color:'#637A70',fontSize:13,lineHeight:21,textAlign:'center'},
 error:{color:'#B91C1C',fontSize:14,textAlign:'auto'},
 back:{padding:12},
 backText:{color:'#176B56',fontSize:14,fontWeight:'800',textAlign:'center'},
});
