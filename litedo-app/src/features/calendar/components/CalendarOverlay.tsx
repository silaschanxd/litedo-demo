import React, {
  forwardRef,
  useImperativeHandle,
  useCallback,
  useMemo,
  useState,
} from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import {
  Gesture,
  GestureDetector,
} from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
} from 'react-native-reanimated';

const SCREEN_WIDTH = Dimensions.get('window').width;
const SIDEBAR_WIDTH = SCREEN_WIDTH * 0.7;
const ANIMATION_DURATION = 320;
const VELOCITY_THRESHOLD = 300;
const DISPLACEMENT_THRESHOLD = 0.5;

const TIMING_CONFIG = {
  duration: ANIMATION_DURATION,
  easing: Easing.bezier(0.25, 0.1, 0.25, 1.0),
};

export interface CalendarOverlayRef {
  open: () => void;
  close: () => void;
  isOpen: () => boolean;
}

interface CalendarOverlayProps {
  /** Main page content (rendered in the left sidebar when calendar is open). */
  mainContent: React.ReactNode;
  /** Calendar content (slides in from the right). */
  calendarContent: React.ReactNode;
  /** Called when the overlay opens or closes. */
  onOpenChange?: (isOpen: boolean) => void;
}

const CalendarOverlay = forwardRef<CalendarOverlayRef, CalendarOverlayProps>(
  ({ mainContent, calendarContent, onOpenChange }, ref) => {
    const progress = useSharedValue(0); // 0 = closed, 1 = open
    const [open, setOpen] = useState(false);

    const notifyOpenChange = useCallback(
      (isOpen: boolean) => {
        setOpen(isOpen);
        onOpenChange?.(isOpen);
      },
      [onOpenChange],
    );

    const animateTo = useCallback(
      (to: number) => {
        'worklet';
        progress.value = withTiming(to, TIMING_CONFIG, () => {
          runOnJS(notifyOpenChange)(to === 1);
        });
      },
      [progress, notifyOpenChange],
    );

    // Imperative API
    useImperativeHandle(ref, () => ({
      open: () => animateTo(1),
      close: () => animateTo(0),
      isOpen: () => open,
    }));

    // Pan gesture
    const panGesture = useMemo(() => {
      return Gesture.Pan()
        .activeOffsetX([-10, 10])
        .onUpdate((event) => {
          // When closed: track left swipe (negative translation)
          // When open: track right swipe (positive translation)
          if (progress.value < 0.5) {
            // Closed state — swiping left opens
            const delta = Math.max(0, -event.translationX / SCREEN_WIDTH);
            progress.value = Math.min(1, delta);
          } else {
            // Open state — swiping right closes
            const delta = Math.max(0, event.translationX / SCREEN_WIDTH);
            progress.value = Math.max(0, 1 - delta);
          }
        })
        .onEnd((event) => {
          const velocity = event.velocityX;
          const displacement = Math.abs(event.translationX) / SCREEN_WIDTH;

          if (progress.value < 0.5) {
            // Was closed
            if (
              velocity < -VELOCITY_THRESHOLD ||
              displacement > DISPLACEMENT_THRESHOLD
            ) {
              animateTo(1);
            } else {
              animateTo(0);
            }
          } else {
            // Was open
            if (
              velocity > VELOCITY_THRESHOLD ||
              displacement > DISPLACEMENT_THRESHOLD
            ) {
              animateTo(0);
            } else {
              animateTo(1);
            }
          }
        });
    }, [progress, animateTo]);

    // Animated styles
    const mainStyle = useAnimatedStyle(() => {
      const scale = 1 - progress.value * 0.15; // 1.0 → 0.85
      const translateX = -progress.value * SIDEBAR_WIDTH * 0.3; // shift left
      return {
        transform: [{ scale }, { translateX }],
        borderRadius: progress.value * 12,
        overflow: 'hidden',
      };
    });

    const calendarStyle = useAnimatedStyle(() => {
      return {
        transform: [
          { translateX: (1 - progress.value) * SCREEN_WIDTH },
        ],
      };
    });

    const backdropStyle = useAnimatedStyle(() => {
      return {
        opacity: progress.value * 0.3,
      };
    });

    return (
      <GestureDetector gesture={panGesture}>
        <View style={styles.root}>
          {/* Main page (left sidebar when open) */}
          <Animated.View style={[styles.mainPanel, mainStyle]}>
            {mainContent}
          </Animated.View>

          {/* Backdrop */}
          <Animated.View
            style={[styles.backdrop, backdropStyle]}
            pointerEvents={open ? 'auto' : 'none'}
          />

          {/* Calendar (right panel) */}
          <Animated.View style={[styles.calendarPanel, calendarStyle]}>
            {calendarContent}
          </Animated.View>
        </View>
      </GestureDetector>
    );
  },
);

CalendarOverlay.displayName = 'CalendarOverlay';
export default CalendarOverlay;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: 'hidden',
  },
  mainPanel: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000',
  },
  calendarPanel: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#ffffff',
  },
});
