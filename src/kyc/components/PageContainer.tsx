import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { colors } from '../theme';

interface PageContainerProps {
  children: React.ReactNode;
  /** Omit top inset (useful under a native header). */
  noTop?: boolean;
  /** Apply the standard 20px content padding. */
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  /** Override safe-area edges entirely (e.g. [] for a full-bleed camera). */
  edges?: Edge[];
}

export const PageContainer: React.FC<PageContainerProps> = ({
  children,
  noTop = false,
  padded = true,
  style,
  contentStyle,
  edges,
}) => {
  const defaultEdges: Edge[] = noTop
    ? ['bottom', 'left', 'right']
    : ['top', 'bottom', 'left', 'right'];
  const resolvedEdges = edges ?? defaultEdges;

  return (
    <SafeAreaView style={[styles.container, style]} edges={resolvedEdges}>
      <View style={[styles.content, padded && styles.padded, contentStyle]}>{children}</View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    flex: 1,
  },
  padded: {
    padding: 20,
  },
});
