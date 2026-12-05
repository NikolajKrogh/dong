import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Platform } from 'react-native';
import { ShellActionButton } from '../../../components/ui/ShellActionButton';

jest.mock('expo-router', () => ({ Link: Object.assign(({ children, href }: any) => require('react').cloneElement(children, { href }), { resolveHref: (href: string) => href }) }));

jest.mock('tamagui', () => {
  const React = require('react');
  return {
    XStack: 'button-frame', Text: 'button-label',
    styled: (component: string) => (props: Record<string, unknown>) => React.createElement(component, props),
  };
});

it('maps accessibility props to ARIA on web and preserves native props on Android', () => {
  const original = Platform.OS;
  try {
    for (const platform of ['web', 'android'] as const) {
      Platform.OS = platform;
      let tree!: TestRenderer.ReactTestRenderer;
      act(() => { tree = TestRenderer.create(<ShellActionButton label="Menu" onPress={jest.fn()} accessibilityLabel="Friends menu" accessibilityState={{ expanded: true, selected: false }} />); });
      const props = tree.root.findByType('button-frame' as React.ElementType).props;
      if (platform === 'web') {
        expect(props['aria-label']).toBe('Friends menu');
        expect(props['aria-expanded']).toBe(true);
        expect(props['aria-selected']).toBe(false);
        expect(props).not.toHaveProperty('accessibilityLabel');
        expect(props).not.toHaveProperty('accessibilityState');
      } else {
        expect(props.accessibilityLabel).toBe('Friends menu');
        expect(props.accessibilityState).toEqual({ expanded: true, selected: false });
        expect(props).not.toHaveProperty('aria-label');
      }
      act(() => tree.unmount());
    }
  } finally { Platform.OS = original; }
});


it('uses real web commands and destinations and cannot activate disabled actions', () => {
  const original = Platform.OS;
  Platform.OS = 'web';
  try {
    const onPress = jest.fn();
    let tree!: TestRenderer.ReactTestRenderer;
    act(() => { tree = TestRenderer.create(<ShellActionButton label="Save" onPress={onPress} testID="save" />); });
    const command = tree.root.findByType('button-frame' as React.ElementType);
    expect(command.props.render.type).toBe('button');
    expect(command.props.type).toBe('button');
    expect(command.props.testID).toBe('save');
    expect(command.props.role).toBe('button');
    act(() => command.props.onPress());
    expect(onPress).toHaveBeenCalledTimes(1);
    act(() => tree.update(<ShellActionButton label="Friends" onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: true }} />));
    expect(tree.root.findByType('button-frame' as React.ElementType).props).toMatchObject({ role: 'tab', 'aria-selected': true });
    act(() => tree.update(<ShellActionButton href="/history" label="History" />));
    const link = tree.root.findByType('button-frame' as React.ElementType);
    expect(link.props).toMatchObject({ href: '/history', role: 'link' });
    expect(link.props.render.type).toBe('a');
    expect(link.props.render.props.href).toBe('/history');
    act(() => tree.update(<ShellActionButton href="/history" icon={<React.Fragment />} accessibilityLabel="History" accessibilityState={{ disabled: true }} />));
    const disabledLink = tree.root.findByType('button-frame' as React.ElementType);
    expect(disabledLink.props).toMatchObject({ role: 'link', disabled: true, 'aria-disabled': true, 'aria-label': 'History' });
    expect(disabledLink.props.onPress).toBeUndefined();
    expect(disabledLink.props.href).toBeUndefined();
    expect(disabledLink.props.render.type).toBe('a');
    expect(disabledLink.props.render.props.href).toBeUndefined();
    act(() => tree.update(<ShellActionButton label="Save" disabled onPress={onPress} />));
    const disabledCommand = tree.root.findByType('button-frame' as React.ElementType);
    expect(disabledCommand.props.onPress).toBeUndefined();
    expect(disabledCommand.props.render.props.disabled).toBe(true);
    act(() => tree.unmount());
  } finally { Platform.OS = original; }
});
