import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, PanResponder, View } from "react-native";

import { useReducedMotion } from "../animation/useReducedMotion";
import { supportsGestureEnhancement } from "./fallbacks";

interface PlatformSwipeTabsProps {
  activeIndex: number;
  onIndexChange: (index: number) => void;
  children: React.ReactNode;
  pageWidth?: number;
  pageStyle?: any;
  containerStyle?: any;
  refreshControl?: React.ReactElement;
  getPageProps?: (index: number) => React.ComponentProps<typeof View> & { nativeID: string };
}

const DEFAULT_PAGE_WIDTH = 400;
const SWIPE_THRESHOLD_RATIO = 0.2;

const renderContent = (
  childNode: React.ReactNode,
  index: number,
  refreshControl?: React.ReactElement,
) => {
  if (index === 0 && refreshControl && React.isValidElement(childNode)) {
    return React.cloneElement(
      childNode as React.ReactElement<{ refreshControl?: React.ReactElement }>,
      {
        refreshControl,
      },
    );
  }

  return childNode;
};

export const PlatformSwipeTabs: React.FC<PlatformSwipeTabsProps> = ({
  activeIndex,
  onIndexChange,
  children,
  pageWidth = DEFAULT_PAGE_WIDTH,
  pageStyle,
  containerStyle,
  refreshControl,
  getPageProps,
}) => {
  const pages = useMemo(() => React.Children.toArray(children), [children]);
  const [translateX] = useState(() => new Animated.Value(-activeIndex * pageWidth));
  const currentIndexRef = useRef(activeIndex);
  const startXRef = useRef(-activeIndex * pageWidth);
  const canSwipe = supportsGestureEnhancement("tabSwipe");
  const reduceMotion = useReducedMotion();

  const settlePage = React.useCallback((index: number) => {
    const toValue = -index * pageWidth;
    if (reduceMotion) {
      translateX.setValue(toValue);
      return;
    }
    Animated.spring(translateX, {
      toValue,
      useNativeDriver: true,
      friction: 10,
      tension: 80,
    }).start();
  }, [pageWidth, reduceMotion, translateX]);

  useEffect(() => {
    currentIndexRef.current = activeIndex;
    if (canSwipe) settlePage(activeIndex);
  }, [activeIndex, canSwipe, settlePage]);

  const panResponder = useMemo(() => {
    if (!canSwipe || pages.length <= 1) {
      return null;
    }

    // eslint-disable-next-line react-hooks/refs -- PanResponder registers callbacks here; refs are read only when a gesture fires.
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return (
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.25 &&
          Math.abs(gestureState.dx) > 12
        );
      },
      onPanResponderGrant: () => {
        startXRef.current = -currentIndexRef.current * pageWidth;
      },
      onPanResponderMove: (_, gestureState) => {
        const minTranslate = -(pages.length - 1) * pageWidth;
        const nextValue = Math.max(
          minTranslate,
          Math.min(0, startXRef.current + gestureState.dx),
        );
        translateX.setValue(nextValue);
      },
      onPanResponderRelease: (_, gestureState) => {
        const threshold = pageWidth * SWIPE_THRESHOLD_RATIO;
        let nextIndex = currentIndexRef.current;

        if (gestureState.dx <= -threshold) {
          nextIndex = Math.min(currentIndexRef.current + 1, pages.length - 1);
        } else if (gestureState.dx >= threshold) {
          nextIndex = Math.max(currentIndexRef.current - 1, 0);
        }

        if (nextIndex === currentIndexRef.current) {
          settlePage(currentIndexRef.current);
          return;
        }

        currentIndexRef.current = nextIndex;
        onIndexChange(nextIndex);
      },
    });
  }, [canSwipe, onIndexChange, pageWidth, pages.length, settlePage, translateX]);

  if (!canSwipe) {
    if (!getPageProps) {
      return (
        <View style={containerStyle}>
          <View style={[pageStyle, { width: pageWidth }]}>
            {renderContent(pages[activeIndex] ?? null, activeIndex, refreshControl)}
          </View>
        </View>
      );
    }

    return (
      <View style={containerStyle}>
        {pages.map((page, index) => {
          const props = getPageProps(index);
          const selected = index === activeIndex;
          return (
            <View
              key={props.nativeID}
              {...props}
              style={selected ? [pageStyle, { width: pageWidth }] : { display: "none" }}
            >
              {selected ? renderContent(page, index, refreshControl) : null}
            </View>
          );
        })}
      </View>
    );
  }

  return (
    <View style={containerStyle} {...(panResponder?.panHandlers ?? {})}>
      <Animated.View
        style={{
          flexDirection: "row",
          width: pageWidth * pages.length,
          transform: [{ translateX }],
          flex: 1,
        }}
      >
        {pages.map((page, index) => (
          <View
            key={
              React.isValidElement(page) && page.key != null
                ? String(page.key)
                : "tab-page"
            }
            {...getPageProps?.(index)}
            style={[pageStyle, { width: pageWidth }]}
          >
            {renderContent(page, index, refreshControl)}
          </View>
        ))}
      </Animated.View>
    </View>
  );
};
