import { useState } from "react";
import { Text, View } from "@tarojs/components";
import {
  DrawablyAlert,
  DrawablyArrow,
  DrawablyBadge,
  DrawablyButton,
  DrawablyCard,
  DrawablyCheckbox,
  DrawablyChip,
  DrawablyCircle,
  DrawablyDivider,
  DrawablyHighlight,
  DrawablyInput,
  DrawablyKbd,
  DrawablyList,
  DrawablyPager,
  DrawablyQuote,
  DrawablyRadio,
  DrawablySelect,
  DrawablySteps,
  DrawablyTabs,
  DrawablyTextarea,
  DrawablyToggle,
  DrawablyTooltip,
  DrawablyUnderline,
  DrawablyProvider,
} from "drawably-taro";

export default function Index() {
  const [saving, setSaving] = useState(false);
  const [checked, setChecked] = useState(true);
  const [radio, setRadio] = useState("pen");
  const [toggle, setToggle] = useState(true);
  const [chip, setChip] = useState(true);
  const [tab, setTab] = useState(0);
  const [page, setPage] = useState(1);
  const [ink, setInk] = useState(0);

  const save = () => {
    setSaving(true);
    setTimeout(() => setSaving(false), 1200);
  };

  return (
    <View className="page">
      <View className="section">
        <Text className="h">text decoration</Text>
        <View className="muted">
          <DrawablyUnderline>Hand-drawn</DrawablyUnderline> UI, a{" "}
          <DrawablyHighlight>fresh sketch</DrawablyHighlight> on every mount.{" "}
          <DrawablyCircle>zero deps</DrawablyCircle>.
        </View>
      </View>

      <View className="section">
        <Text className="h">buttons</Text>
        <View className="row">
          <DrawablyButton>Outline</DrawablyButton>
          <DrawablyButton variant="solid">Solid</DrawablyButton>
          <DrawablyButton variant="scribble">Scribble</DrawablyButton>
          <DrawablyButton tone="neutral">Neutral</DrawablyButton>
          <DrawablyButton tone="danger">Delete</DrawablyButton>
        </View>
        <View className="row" style={{ marginTop: "12px" }}>
          <DrawablyButton state={saving ? "loading" : "idle"} onClick={save}>
            {saving ? "Saving" : "Save"}
          </DrawablyButton>
          <DrawablyButton state="error">Error</DrawablyButton>
          <DrawablyButton state="success">Success</DrawablyButton>
          <DrawablyButton disabled>Disabled</DrawablyButton>
        </View>
      </View>

      <View className="section">
        <Text className="h">controls</Text>
        <View className="row">
          <DrawablyCheckbox
            checked={checked}
            onChange={setChecked}
            label="Include the pen font"
          />
          <Text className="muted">Checkbox</Text>
          <DrawablyRadio checked={radio === "pen"} onChange={() => setRadio("pen")} label="Pen" />
          <Text className="muted">Pen</Text>
          <DrawablyRadio
            checked={radio === "pencil"}
            onChange={() => setRadio("pencil")}
            label="Pencil"
          />
          <Text className="muted">Pencil</Text>
          <DrawablyToggle checked={toggle} onChange={setToggle} label="Boil" />
        </View>
      </View>

      <View className="section stack">
        <Text className="h">fields</Text>
        <DrawablyInput placeholder="your name" value="" />
        <DrawablyTextarea placeholder="what are you drawing?" value="" />
        <DrawablySelect
          options={["Pen", "Pencil", "Marker"]}
          value={ink}
          onChange={(index) => setInk(index)}
        />
      </View>

      <View className="section">
        <Text className="h">surface</Text>
        <DrawablyDivider />
        <DrawablyCard>
          <View className="cardBody">
            <View className="row">
              <Text style={{ fontWeight: 600 }}>A card</Text>
              <DrawablyBadge>new</DrawablyBadge>
              <DrawablyBadge variant="scribble">beta</DrawablyBadge>
            </View>
            <Text className="muted">
              Every mount draws a new sketch from seeded randomness.
            </Text>
            <DrawablyList marker="check">
              <Text>real Taro components</Text>
              <Text>canvas chrome</Text>
              <Text>one seed per piece</Text>
            </DrawablyList>
          </View>
        </DrawablyCard>
      </View>

      <View className="section">
        <Text className="h">composites</Text>
        <View className="row">
          <DrawablyChip checked={chip} onChange={setChip}>
            pen
          </DrawablyChip>
          <DrawablyKbd>⌘K</DrawablyKbd>
          <DrawablyAlert tag="new">Import from Attio lands Friday</DrawablyAlert>
        </View>
        <DrawablyTabs
          items={["record", "label", "ship"]}
          active={tab}
          onChange={setTab}
        />
        <DrawablySteps>
          <Text>record</Text>
          <Text>label</Text>
          <Text>ship</Text>
        </DrawablySteps>
        <DrawablyQuote footer="Dieter Rams">
          <Text>less, but better</Text>
        </DrawablyQuote>
        <DrawablyPager active={page} onChange={setPage}>
          <Text>‹</Text>
          <Text>1</Text>
          <Text>2</Text>
          <Text>›</Text>
        </DrawablyPager>
      </View>

      <View className="section">
        <Text className="h">annotations</Text>
        <View className="tooltipWrap">
          <DrawablyTooltip to="annot-target">undo</DrawablyTooltip>
          <View style={{ marginTop: "56px" }}>
            <DrawablyButton id="annot-target">Undo</DrawablyButton>
          </View>
        </View>
        <View className="arrowWrap">
          <View id="arrow-from" className="arrowEnd arrowFrom">
            <DrawablyBadge>start</DrawablyBadge>
          </View>
          <View id="arrow-to" className="arrowEnd arrowTo">
            <DrawablyBadge>finish</DrawablyBadge>
          </View>
          <DrawablyArrow from="arrow-from" to="arrow-to" />
        </View>
      </View>

      <View className="section">
        <Text className="h">no boil</Text>
        <View className="row">
          <DrawablyButton boil={0}>Static</DrawablyButton>
          <DrawablyButton boil={0} seed={7} variant="solid">
            Seed 7
          </DrawablyButton>
          <DrawablyProvider theme={{ stroke: "#188a42", fill: "#188a42", mono: "Geist Mono, monospace" }}>
            <DrawablyButton>Green theme</DrawablyButton>
          </DrawablyProvider>
        </View>
      </View>
    </View>
  );
}
