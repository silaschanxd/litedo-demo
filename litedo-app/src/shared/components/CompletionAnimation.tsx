import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withDelay,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { Colors } from '@/shared/constants/colors';

interface CompletionAnimationProps {
  isCompleting: boolean;
  onComplete: () => void;
  size?: number;
}

const ANIMATION_DURATION = 300;

/**
 * Animated checkbox that plays a completion animation:
 * 1. Circle scales up + fills with color
 * 2. Checkmark fades in
 * 3. After completion, calls onComplete
 */
export default function CompletionAnimation({
  isCompleting,
  onComplete,
  size = 22,
}: CompletionAnimationProps) {
  const scale = useSharedValue(1);
  const checkOpacity = useSharedValue(0);
  const circleColor = useSharedValue(0); // 0 = border, 1 = success

  useEffect(() => {
    if (isCompleting) {
      // Animate: scale up, fill color, show checkmark
      scale.value = withSequence(
        withTiming(1.2, { duration: 100, easing: Easing.out(Easing.ease) }),
        withTiming(1, { duration: 100, easing: Easing.inOut(Easing.ease) }),
      );
      circleColor.value = withTiming(1, {
        duration: ANIMATION_DURATION,
        easing: Easing.out(Easing.ease),
      });
      checkOpacity.value = withDelay(
        100,
        withTiming(1, { duration: 200, easing: Easing.out(Easing.ease) }, () => {
          runOnJS(onComplete)();
        }),
      );
    } else {
      // Reset
      scale.value = withTiming(1, { duration: 150 });
      checkOpacity.value = withTiming(0, { duration: 150 });
      circleColor.value = withTiming(0, { duration: 150 });
    }
  }, [isCompleting]);

  const circleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    borderColor: circleColor.value === 1 ? Colors.success : Colors.border,
    backgroundColor: circleColor.value === 1 ? Colors.success : 'transparent',
  }));

  const checkStyle = useAnimatedStyle(() => ({
    opacity: checkOpacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.checkbox,
        { width: size, height: size, borderRadius: size / 2 },
        circleStyle,
      ]}
    >
      <Animated.View style={checkStyle}>
        <Feather name="check" size={size * 0.6} color={Colors.textInverse} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  checkbox: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
