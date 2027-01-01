import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";

import { BackHeader } from "@/components/app-header";
import { AppText } from "@/components/ui/text";
import { Badge, Button, Card, Divider } from "@/components/ui/primitives";
import { Screen, SectionHeader } from "@/components/ui/screen";
import { palette } from "@/lib/design/tokens";
import { REHAB_PROTOCOLS } from "@/lib/data/rehab";
import { useAppStore } from "@/lib/store/useAppStore";

export default function RehabIndexScreen() {
  const router = useRouter();
  const rehab = useAppStore((state) => state.rehab);
  const active = rehab ? REHAB_PROTOCOLS.find((protocol) => protocol.id === rehab.protocolId) : null;

  return (
    <Screen glow>
      <BackHeader title="Rehab" />

      <View style={{ gap: 6 }}>
        <AppText variant="label" color={palette.ember}>
          Return to training
        </AppText>
        <AppText variant="h1">Rehab protocols</AppText>
        <AppText variant="body" style={{ fontSize: 13.5 }}>
          Phased loading for the injuries that most often interrupt training. Every phase has entry criteria, a pain rule and a clear red flag list.
        </AppText>
      </View>

      {active ? (
        <Card accent style={{ gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <MaterialCommunityIcons name="progress-check" size={16} color={palette.ember} />
            <AppText variant="label" color={palette.ember}>
              In progress
            </AppText>
          </View>
          <AppText variant="h3">{active.name}</AppText>
          <AppText variant="caption">
            Phase {rehab!.phaseIndex + 1} of {active.phases.length} · {active.frequency} · started {new Date(rehab!.startedAt).toLocaleDateString("en-GB")}
          </AppText>
          <Button label="Continue protocol" onPress={() => router.push(`/rehab/${active.id}`)} />
        </Card>
      ) : null}

      <SectionHeader title="Available" eyebrow={`${REHAB_PROTOCOLS.length} protocols`} />
      <View style={{ gap: 10 }}>
        {REHAB_PROTOCOLS.map((protocol) => (
          <Card key={protocol.id} style={{ gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={styles.iconWrap}>
                <MaterialCommunityIcons name="human-handsup" size={18} color={palette.ember} />
              </View>
              <View style={{ flex: 1, gap: 1 }}>
                <AppText variant="bodyStrong" style={{ fontSize: 14 }}>
                  {protocol.name}
                </AppText>
                <AppText variant="caption">
                  {protocol.area} · {protocol.typicalWeeks} · {protocol.phases.length} phases
                </AppText>
              </View>
              {rehab?.protocolId === protocol.id ? <Badge label="active" color={palette.mint} bg="rgba(111,227,193,0.12)" /> : null}
            </View>
            <AppText variant="caption" style={{ lineHeight: 16 }}>
              {protocol.summary}
            </AppText>
            <Divider />
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <AppText variant="caption" style={{ fontSize: 10.5 }}>
                {protocol.frequency}
              </AppText>
              <AppText variant="label" color={palette.ember} onPress={() => router.push(`/rehab/${protocol.id}`)}>
                View protocol
              </AppText>
            </View>
          </Card>
        ))}
      </View>

      <Card style={{ gap: 8, borderColor: "rgba(255,77,77,0.3)" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <MaterialCommunityIcons name="alert-outline" size={16} color={palette.red} />
          <AppText variant="bodyStrong" style={{ fontSize: 13 }}>
            This is not medical care
          </AppText>
        </View>
        <AppText variant="caption" style={{ lineHeight: 16 }}>
          These protocols are training templates built from common return-to-training progressions. They do not diagnose anything. See a physiotherapist or doctor for
          persistent pain, numbness, weakness, or an acute injury, and stop any exercise that sharply increases symptoms.
        </AppText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,90,31,0.10)",
    borderWidth: 1,
    borderColor: "rgba(255,90,31,0.25)",
  },
});
