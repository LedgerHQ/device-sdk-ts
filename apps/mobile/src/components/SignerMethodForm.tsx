import React from "react";
import { Switch, View } from "react-native";
import { type FieldValue, type MethodValues } from "_services/signers";
import { LegendInput, Text } from "@ledgerhq/native-ui";

const parseNumber = (text: string) => {
  const value = Number(text);
  return Number.isNaN(value) ? 0 : value;
};

/**
 * One field per value, with the desktop sample's testIDs: a switch for a
 * boolean, a text input for a string or a number.
 */
export const SignerMethodForm: React.FC<{
  values: MethodValues;
  onChange: (key: string, value: FieldValue) => void;
}> = ({ values, onChange }) => (
  <View style={{ rowGap: 8 }}>
    {Object.entries(values).map(([key, value]) =>
      typeof value === "boolean" ? (
        <View
          key={key}
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}>
          <Text>{key}</Text>
          <Switch
            testID={`input-switch_${key}`}
            value={value}
            onValueChange={checked => onChange(key, checked)}
          />
        </View>
      ) : (
        <LegendInput
          key={key}
          testID={`input-text_${key}`}
          legend={key}
          value={String(value)}
          keyboardType={typeof value === "number" ? "numeric" : "default"}
          autoCapitalize="none"
          autoCorrect={false}
          onChange={text =>
            onChange(key, typeof value === "number" ? parseNumber(text) : text)
          }
        />
      ),
    )}
  </View>
);
