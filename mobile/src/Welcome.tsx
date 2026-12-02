import {Pressable, Text, View} from "./Appearance";
import React from "react";
import { Platform, StyleSheet} from "react-native";
import { AppIcon, BrandHeader } from "./Visual";
import { colors, styles as shared } from "./ui";

export function Welcome({wide,onDemo,onLogin,onRegister}:{
  wide:boolean;
  onDemo:(role:"elder"|"caregiver")=>void;
  onLogin:()=>void;
  onRegister:()=>void;
}) {
  const privacy = <View style={styles.privacy}>
    <AppIcon name="link" size={22} color={colors.green}/>
    <Text style={[shared.muted,{flex:1}]}>Você escolhe quem pode acompanhar seus cuidados.</Text>
  </View>;
  return (
    <View style={[styles.welcome,wide&&styles.welcomeWide]}>
      <View style={styles.header}>
        <View style={styles.brand}><BrandHeader compact/></View>
        <View style={styles.accountActions}>
          <Pressable accessibilityRole="button" accessibilityLabel="Já tenho conta · Entrar"
            style={({pressed,hovered}: {pressed:boolean;hovered?:boolean})=>[styles.accountButton,(pressed||hovered)&&styles.accountHover]}
            onPress={onLogin}><Text style={styles.loginText}>Entrar</Text></Pressable>
          <Pressable accessibilityRole="button"
            style={({pressed,hovered}: {pressed:boolean;hovered?:boolean})=>[styles.accountButton,styles.registerButton,(pressed||hovered)&&styles.registerHover]}
            onPress={onRegister}><Text style={styles.registerText}>Criar conta</Text></Pressable>
        </View>
      </View>
      <View style={[styles.hero,wide&&styles.heroWide]}>
        <View style={styles.copy}>
          <Text accessibilityRole="header" aria-level={1} style={[styles.headline,wide&&styles.headlineWide]}>
            Sua rotina de cuidados
          </Text>
          <Text style={styles.lead}>
            Organize seus remédios e consultas e avise seus cuidadores quando precisar de ajuda.
          </Text>
          {wide&&privacy}
        </View>
        <View style={[styles.demo,wide&&styles.demoWide]}>
          <Text accessibilityRole="header" style={styles.demoTitle}>Experimente a demonstração</Text>
          <Text style={shared.muted}>Abra o app com dados de exemplo.</Text>
          <View style={styles.actions}>
            <DemoButton label="Pessoa idosa" detail="Confirme um remédio ou peça ajuda." icon="elder" onPress={()=>onDemo("elder")} />
            <DemoButton label="Cuidador" detail="Veja a rotina e acompanhe um alerta." icon="shield" onPress={()=>onDemo("caregiver")} />
          </View>
        </View>
      </View>
      {!wide&&privacy}
    </View>
  );
}

function DemoButton({label,detail,icon,onPress}:{label:string;detail:string;icon:string;onPress:()=>void}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({pressed,hovered}: {pressed:boolean;hovered?:boolean})=>[styles.demoButton,(pressed||hovered)&&styles.demoHover]}>
    <AppIcon name={icon} size={24} color={colors.green}/>
    <View style={styles.demoButtonCopy}>
      <Text style={styles.demoButtonText}>{label}</Text>
      <Text style={shared.muted}>{detail}</Text>
    </View>
    <AppIcon name="chevron" size={18} color={colors.green}/>
  </Pressable>;
}

const styles=StyleSheet.create({
  welcome:{gap:20},
  welcomeWide:{gap:36},
  header:{flexDirection:"row",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:8,
    paddingBottom:10,borderBottomWidth:1,borderColor:"#D8E2DA"},
  brand:{flexShrink:1,minWidth:0},
  accountActions:{flexDirection:"row",gap:4,flexShrink:0},
  accountButton:{minHeight:44,justifyContent:"center",paddingHorizontal:10,borderRadius:12},
  accountHover:{backgroundColor:"#DDECEE"},
  loginText:{fontSize:15,fontWeight:"700",color:colors.dark},
  registerButton:{borderWidth:1,borderColor:"#C8DAD7",backgroundColor:"#FFF"},
  registerHover:{backgroundColor:"#E7F4EF"},
  registerText:{fontSize:15,fontWeight:"700",color:colors.green},
  hero:{gap:24},
  heroWide:{flexDirection:"row",alignItems:"center",gap:44,paddingVertical:20},
  copy:{flex:1,minWidth:0,gap:14},
  headline:{fontSize:38,lineHeight:43,fontWeight:"700",letterSpacing:-1.2,color:"#17382F",
    fontFamily:Platform.OS==="web"?"Georgia, serif":"serif"},
  headlineWide:{fontSize:55,lineHeight:61,letterSpacing:-2,maxWidth:440},
  lead:{fontSize:18,lineHeight:27,color:"#35475F",maxWidth:500},
  privacy:{flexDirection:"row",alignItems:"center",gap:8,maxWidth:470},
  demo:{gap:9,padding:16,backgroundColor:"#EBF1E9",borderWidth:1,borderColor:"#D4E0D5",borderRadius:16},
  demoWide:{flex:0.84,minWidth:0,padding:24},
  demoTitle:{fontSize:23,lineHeight:30,color:colors.dark,fontWeight:"700"},
  actions:{gap:8,marginTop:6},
  demoButton:{flexDirection:"row",alignItems:"center",gap:10,minHeight:64,padding:11,
    borderRadius:10,backgroundColor:"#FFF",borderWidth:1,borderColor:"#D0DDD4"},
  demoHover:{backgroundColor:"#F5F9F4",borderColor:"#669584"},
  demoButtonCopy:{flex:1,minWidth:0,gap:2},
  demoButtonText:{fontSize:18,fontWeight:"700",color:colors.dark},
});
