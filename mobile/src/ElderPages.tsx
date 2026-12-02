import {Pressable, Text, View, useAppearance} from "./Appearance";
import React, {createContext, useContext, useEffect, useState} from "react";


export const ElderLayout = createContext(false);
export const ElderViewport = createContext(0);

export function ElderPages({children, label = "Página", jump, onPageChange}: {
  children: React.ReactNode; label?: string; jump?: {index:number}; onPageChange?:(index:number)=>void;
}) {
  const compact = useContext(ElderLayout);
  const [selected, setSelected] = useState(0);
  useEffect(() => { if (jump) setSelected(jump.index); }, [jump]);
  const pages = React.Children.toArray(children);
  const index = Math.min(selected, Math.max(0, pages.length - 1));
  useEffect(()=>onPageChange?.(index),[index,onPageChange]);
  if (!compact || pages.length < 2) return <>{children}</>;
  return <View style={{gap: 8}}>
    <View style={{gap: 8}}>{pages[index]}</View>
    <View style={{flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 4}}>
      <PageButton label="Anterior" disabled={index === 0} onPress={() => setSelected(index - 1)} />
      <Text accessibilityLiveRegion="polite" style={{color: "#35475F", fontSize: 15}}>{label} {index + 1} de {pages.length}</Text>
      <PageButton label="Próximo" disabled={index === pages.length - 1} onPress={() => setSelected(index + 1)} />
    </View>
  </View>;
}

function PageButton({label, disabled, onPress}: {label: string; disabled: boolean; onPress: () => void}) {
  return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={onPress}
    style={{minHeight: 44, justifyContent: "center", paddingHorizontal: 10, borderRadius: 10,
      backgroundColor: "#E8F1FD", opacity: disabled ? 0.42 : 1}}>
    <Text style={{fontSize: 16, fontWeight: "700", color: "#225BA5"}}>{label}</Text>
  </Pressable>;
}

export function ElderRecordList({children, label, estimatedRowHeight, reservedHeight}: {
  children: React.ReactNode;
  label: string;
  estimatedRowHeight: number;
  reservedHeight: number;
}) {
  const elder = useContext(ElderLayout);
  const room = useContext(ElderViewport);
  const {factor, targets} = useAppearance();
  const [anchor, setAnchor] = useState(0);
  if (!elder) return <>{children}</>;

  const records = React.Children.toArray(children);
  if (!records.length) return null;
  const gap = 8;
  const rowHeight = estimatedRowHeight * factor + (targets ? 16 : 0);
  const availableHeight = (room || 640) - reservedHeight;
  const recordsWithoutControls = Math.max(1, Math.floor((availableHeight + gap) / (rowHeight + gap)));
  const paginated = records.length > recordsWithoutControls;
  const perPage = paginated
    ? Math.max(1, Math.floor((availableHeight - 52 + gap) / (rowHeight + gap)))
    : records.length;
  const lastStart = Math.floor((records.length - 1) / perPage) * perPage;
  const start = Math.min(lastStart, Math.floor(anchor / perPage) * perPage);
  const end = Math.min(start + perPage, records.length);

  return <View style={{gap}}>
    {records.slice(start, end)}
    {paginated && <View style={{flexDirection:"row", flexWrap:"wrap", alignItems:"center", justifyContent:"space-between", gap:4}}>
      <PageButton label="Anterior" disabled={start === 0} onPress={() => setAnchor(start - perPage)} />
      <Text accessibilityLiveRegion="polite" style={{color:"#35475F", fontSize:15}}>
        {label} {end === start + 1 ? end : `${start + 1}–${end}`} de {records.length}
      </Text>
      <PageButton label="Próximo" disabled={end === records.length} onPress={() => setAnchor(end)} />
    </View>}
  </View>;
}

