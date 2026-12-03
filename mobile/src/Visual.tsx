import {View, Text, Pressable} from "./Appearance";
import React from 'react';
import {Image,Platform} from 'react-native';
import {colors,styles as s} from './ui';
import {appearanceColor,useAppearance} from './Appearance';

const paths:Record<string,string>={
 home:'M3 10 12 3l9 7M5 9v12h5v-7h4v7h5V9',
 chat:'M21 11a8 8 0 0 1-8 8H7l-5 3 2-6a8 8 0 1 1 17-5Z',
 microphone:'M12 2a3 3 0 0 0-3 3v7a3 3 0 1 0 6 0V5a3 3 0 0 0-3-3ZM5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-4 0h8',
 send:'m22 2-7 20-4-9-9-4 20-7ZM11 13 22 2',
 speaker:'M3 9h4l5-4v14l-5-4H3Zm12 0a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12',
 stop:'M6 6h12v12H6z',
 accessibility:'M12 4h.01M4 8l8 2 8-2m-8 2v4m0 0-4 7m4-7 4 7M12 3a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z',
 history:'M8 4H5v17h14V4h-3M9 2h6v5H9zm0 9h6m-6 4h6m-6 3h4',
 search:'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm5 12 6 6',
 clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l3 2',
 help:'M12 8v5m0 4h.01M10.3 3.8 2.4 18a2 2 0 0 0 1.8 3h15.6a2 2 0 0 0 1.8-3L13.7 3.8a2 2 0 0 0-3.4 0Z',
 person:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a8 8 0 0 1 16 0v2',
 pills:'m8 4-5 5a6 6 0 0 0 8 8l5-5a6 6 0 0 0-8-8Zm-3 3 8 8',
 calendar:'M4 5h16v16H4ZM4 10h16M8 2v6m8-6v6M8 14h2m4 0h2m-8 3h2',
 contacts:'M6 3h14v18H6zM3 7h3m-3 5h3m-3 5h3m4 0v-1a3 3 0 0 1 6 0v1m-1-8a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
 document:'M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6',
 switchUser:'M3 7h15m-4-4 4 4-4 4M21 17H6m4-4-4 4 4 4',
 link:'m9 15 6-6M7 14l-2 2a4 4 0 0 0 6 6l4-4a4 4 0 0 0 0-6M17 10l2-2a4 4 0 0 0-6-6L9 6a4 4 0 0 0 0 6',
 check:'m5 12 4 4L19 6',
 chevron:'m9 5 7 7-7 7',
 shield:'M12 2 3 6v6c0 5 9 10 9 10s9-5 9-10V6ZM8 12l3 3 5-6',
 bell:'M18 8a6 6 0 0 0-12 0c0 7-3 8-3 9h18c0-1-3-2-3-9m-8 12a2 2 0 0 0 4 0',
 grid:'M3 3h7v7H3Zm11 0h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z',
 heart:'M20.8 4.8a5.5 5.5 0 0 0-7.8 0L12 5.9l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l8.9 8.9 8.8-8.9a5.5 5.5 0 0 0 0-7.8Z',
 pain:'M20.8 4.8a5.5 5.5 0 0 0-7.8 0L12 5.9l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l8.9 8.9 8.8-8.9a5.5 5.5 0 0 0 0-7.8ZM3 12h5l2-3 2 6 2-3h7',
 menu:'M4 6h16M4 12h16M4 18h16',
 sidebar:'M3 4h18v16H3ZM9 4v16',
 logout:'M10 4H4v16h6m3-8h8m-4-4 4 4-4 4',
 close:'M6 6l12 12M18 6 6 18',
 down:'m5 9 7 7 7-7',
 up:'m5 15 7-7 7 7',
};
export function AppIcon({name,size=26,color=colors.blue}:{name:string;size?:number;color?:string}){
 const a=useAppearance();
 color=appearanceColor(color,"icon",a) as string;
 if(name==='elder'||(name==='pain'&&Platform.OS!=="web")) return <Image accessible={false}
   source={name==='elder'?require('../assets/prototype/elder.png'):require('../assets/brand/icone-dor.png')}
   style={{width:size,height:size,tintColor:color,flexShrink:0}} resizeMode="contain"/>;
 if(Platform.OS==='web')return React.createElement('svg',{width:size,height:size,viewBox:'0 0 24 24',fill:'none',stroke:color,strokeWidth:a.contrast?2.5:1.9,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true,style:{flexShrink:0}},React.createElement('path',{d:paths[name]||paths.person}));
 const fallback:Record<string,string> = {
   home:'⌂',chat:'💬',check:'✓',help:'!',chevron:'›',menu:'☰',sidebar:'☰',close:'×',
   down:'⌄',up:'⌃',microphone:'🎙',send:'➤',speaker:'◖))',stop:'■',accessibility:'A+',
   history:'📋',search:'⌕',clock:'◷',pills:'💊',calendar:'📅',contacts:'📇',link:'🔗',
   person:'👤',bell:'🔔',logout:'⇥',document:'📄',shield:'🛡',switchUser:'⇄',heart:'♥',grid:'▦',
 };
 return <Text accessible={false} importantForAccessibility="no" style={{fontSize:size,color}}>{fallback[name]??'+'}</Text>;
}
export function BrandMark({size=48}:{size?:number}){
 return <View style={{width:size,height:size,borderRadius:Math.round(size/3),overflow:'hidden',backgroundColor:'#FFF',borderWidth:1,borderColor:'#E3EAF2'}}>
  <Image source={require('../assets/brand/logo-mark.png')} accessibilityLabel="Logo Cuidali: cuidado entre gerações" style={{width:'100%',height:'100%'}} resizeMode="contain"/>
 </View>;
}
export function BrandHeader({onProfile,name,large=false,compact=false,dark=false}:{onProfile?:()=>void;name?:string;large?:boolean;compact?:boolean;dark?:boolean}){
 return <View style={{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:large?14:8,marginBottom:large?8:0}}>
  <BrandMark size={large?72:compact?38:48}/>
  <View style={{flex:1,minWidth:0}}><Text numberOfLines={1} style={{fontSize:large?32:compact?20:24,fontWeight:'800',color:dark?'#FFF':colors.dark,letterSpacing:-.8}}>Cuidali</Text>{!compact&&<Text style={{fontSize:15,color:'#4D6079',lineHeight:22}}>Cuidar é estar por perto.</Text>}</View>
  {onProfile&&<Pressable accessibilityRole="button" accessibilityLabel="Abrir meus dados" onPress={onProfile} style={{width:48,height:48,borderRadius:24,backgroundColor:'#DFEAF6',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#C5D8ED'}}><Text style={{fontSize:20,fontWeight:'700',color:colors.blue}}>{(name||'C').slice(0,1).toUpperCase()}</Text></Pressable>}
 </View>;
}
export function AuthBrandPanel(){
  return (
    <View style={{width:'43%',minHeight:530,backgroundColor:'#123449',borderRadius:28,
      padding:32,justifyContent:'center',gap:24,overflow:'hidden'}}>
      <View pointerEvents="none" style={{position:'absolute',top:-70,right:-155,
        width:500,height:500,borderRadius:250,borderWidth:70,borderColor:'#FFFFFF0C'}}/>
      <View style={{width:92,height:92,backgroundColor:'#FFF',borderRadius:25,overflow:'hidden'}}>
        <Image source={require('../assets/brand/logo-mark.png')} accessibilityLabel="Logo Cuidali: cuidado entre gerações"
          style={{width:'100%',height:'100%'}} resizeMode="contain"/>
      </View>
      <View style={{gap:8}}>
        <Text style={{color:'#ACD5FF',fontSize:22,fontWeight:'800'}}>Cuidali</Text>
        <Text style={{color:'#FFF',fontSize:42,lineHeight:48,fontWeight:'800',letterSpacing:-1.2}}>
          Cuidar é estar por perto.
        </Text>
        <Text style={{color:'#D6E8FA',fontSize:18,lineHeight:27}}>
          Organize medicamentos e consultas e compartilhe a rotina com pessoas de confiança.
        </Text>
      </View>
    </View>
  );
}
export function DayHero({name,date,elderName,wide,onElder}:{
  name:string;
  date:string;
  elderName?:string;
  wide:boolean;
  onElder?:()=>void;
}){
  return (
    <View style={{borderLeftWidth:3,borderColor:colors.green,paddingLeft:12,paddingVertical:5,gap:10}}>
      <View style={{gap:2}}>
          <Text style={s.muted}>
            {date.charAt(0).toUpperCase()+date.slice(1)}
          </Text>
          <Text accessibilityRole="header" style={[s.title,{fontSize:wide?40:32,lineHeight:wide?48:39}]}>
            Olá, {name}
          </Text>
      </View>
      {elderName && <Pressable accessibilityRole="button" accessibilityLabel={`Pessoa acompanhada: ${elderName}. Ver vínculos`}
          onPress={onElder} style={({pressed})=>({flexDirection:"row",gap:10,alignItems:"center",
            alignSelf:wide?"flex-start":"stretch",paddingVertical:6,paddingHorizontal:10,
            minHeight:52,backgroundColor:pressed?"#E1ECE5":"#E9F0EB",borderRadius:8})}>
          <AppIcon name="elder" color={colors.green} size={23}/>
          <View style={{flex:1,minWidth:0}}>
            <Text style={s.muted}>Pessoa acompanhada</Text>
            <Text style={s.label}>{elderName}</Text>
          </View>
          <AppIcon name="chevron" color={colors.green} size={18}/>
        </Pressable>}
    </View>
  );
}
export function MenuTile({label,subtitle,icon,onPress,warm=false,actionLabel}:{label:string;subtitle:string;icon:string;onPress:()=>void;warm?:boolean;actionLabel?:string}){
 return <Pressable accessibilityRole="button" accessibilityLabel={actionLabel||label} onPress={onPress} style={({pressed,hovered}:{pressed:boolean;hovered?:boolean})=>({flexGrow:1,flexBasis:144,minWidth:0,minHeight:126,padding:16,borderRadius:18,borderWidth:1,borderColor:warm?'#E9D8B6':'#D8E4F0',backgroundColor:pressed||hovered?(warm?'#FFF0D1':'#E5EEF8'):warm?'#FFF9ED':'#FFF',gap:10})}>
  <View style={{width:48,height:48,borderRadius:16,backgroundColor:warm?'#F4E4C4':'#EAF1F9',alignItems:'center',justifyContent:'center'}}><AppIcon name={icon} color={warm?'#815C24':colors.blue}/></View>
  <View style={{gap:4}}><Text style={{fontSize:18,lineHeight:25,fontWeight:'700',color:colors.dark}}>{label}</Text><Text style={s.muted}>{subtitle}</Text></View>
 </Pressable>;
}
export function MenuRow({label,subtitle,icon,onPress,busy=false}:{label:string;subtitle:string;icon:string;onPress:()=>void;busy?:boolean}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{busy,disabled:busy}}
   disabled={busy} onPress={onPress} style={({pressed,hovered}:{pressed:boolean;hovered?:boolean})=>({flexDirection:'row',alignItems:'center',gap:12,padding:16,minHeight:78,backgroundColor:pressed||hovered?'#EAF1F9':'#FFF',borderRadius:18,borderWidth:1,borderColor:'#DCE5F1'})}>
  <View style={{width:46,height:46,borderRadius:15,backgroundColor:'#EAF1F9',alignItems:'center',justifyContent:'center'}}><AppIcon name={icon}/></View>
  <View style={{flex:1,gap:4}}><Text style={{fontSize:20,fontWeight:'700',color:colors.dark}}>{label}</Text><Text style={{fontSize:16,lineHeight:22,color:'#53677D'}}>{subtitle}</Text></View><AppIcon name="chevron" size={21}/>
 </Pressable>;
}
