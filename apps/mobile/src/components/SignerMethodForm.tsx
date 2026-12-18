import React from "react";
import { View } from "react-native";
import { type FieldValue, type MethodValues } from "_services/signers";
import {
  ListItem,
  ListItemContent,
  ListItemTitle,
  ListItemTrailing,
  Switch,
  TextInput,
} from "@ledgerhq/lumen-ui-rnative";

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
        <ListItem key={key}>
          <ListItemContent>
            <ListItemTitle>{key}</ListItemTitle>
          </ListItemContent>
          <ListItemTrailing>
            <Switch
              testID={`input-switch_${key}`}
              checked={value}
              onCheckedChange={checked => onChange(key, checked)}
            />
          </ListItemTrailing>
        </ListItem>
      ) : (
        <TextInput
          key={key}
          testID={`input-text_${key}`}
          label={key}
          value={String(value)}
          keyboardType={typeof value === "number" ? "numeric" : "default"}
          autoCapitalize="none"
          autoCorrect={false}
          onChangeText={text =>
            onChange(key, typeof value === "number" ? parseNumber(text) : text)
          }
        />
      ),
    )}
  </View>
);
