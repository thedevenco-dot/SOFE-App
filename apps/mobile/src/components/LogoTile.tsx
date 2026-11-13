import React from 'react';
import { Image, StyleSheet, View, ViewStyle } from 'react-native';
import shieldCrestSource from '../../assets/brand/png-transparent/sofe-shield-crest.png';

export interface LogoTileProps {
  size?: number;
  style?: ViewStyle;
}

/**
 * Official SOFE Shield Crest compact branding component.
 */
export function LogoTile({ size = 28, style }: LogoTileProps) {
  return (
    <View
      style={[
        styles.tile,
        {
          width: size,
          height: size,
        },
        style,
      ]}
      accessibilityRole="image"
      accessibilityLabel="SOFE Shield Logo"
    >
      <Image
        source={shieldCrestSource}
        style={{ width: size, height: size }}
        resizeMode="contain"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
