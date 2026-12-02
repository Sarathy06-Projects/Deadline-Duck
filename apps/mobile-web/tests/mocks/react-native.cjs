const React = require('react');

function createHostComponent(name) {
  const Comp = React.forwardRef(function HostComponent({ children, ...props }, ref) {
    return React.createElement(name, { ...props, ref }, children);
  });
  Comp.displayName = name;
  return Comp;
}

const View = createHostComponent('View');
const Text = createHostComponent('Text');
const TextInput = createHostComponent('TextInput');
const ActivityIndicator = createHostComponent('ActivityIndicator');
const ScrollView = createHostComponent('RCTScrollView');
const KeyboardAvoidingView = createHostComponent('View');

function Pressable({ children, style, disabled, onPress, ...rest }) {
  const resolvedStyle = typeof style === 'function' ? style({ pressed: false }) : style;
  const resolvedChildren = typeof children === 'function' ? children({ pressed: false }) : children;
  return React.createElement(
    'View',
    {
      accessible: rest.accessible ?? true,
      ...rest,
      style: resolvedStyle,
      onStartShouldSetResponder: () => !disabled,
      onPress: disabled ? undefined : onPress,
      accessibilityState: {
        ...(typeof rest.accessibilityState === 'object' && rest.accessibilityState !== null
          ? rest.accessibilityState
          : {}),
        ...(disabled ? { disabled: true } : {}),
      },
    },
    resolvedChildren,
  );
}

function FlatList({ data, renderItem, ItemSeparatorComponent }) {
  return React.createElement(
    'View',
    null,
    data?.map((item, index) =>
      React.createElement(
        React.Fragment,
        { key: index },
        renderItem({ item, index }),
        ItemSeparatorComponent && index < data.length - 1
          ? React.createElement(ItemSeparatorComponent)
          : null,
      ),
    ),
  );
}

function Modal({ visible, children, ...rest }) {
  if (!visible) return null;
  return React.createElement('Modal', rest, children);
}

const StyleSheet = {
  create: (styles) => styles,
  absoluteFill: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  flatten: (style) => {
    if (Array.isArray(style)) {
      return Object.assign({}, ...style.filter(Boolean));
    }
    return style ?? {};
  },
};

const Platform = {
  OS: 'web',
  select: (spec) => spec.web ?? spec.default,
};

function useColorScheme() {
  return 'light';
}

function useWindowDimensions() {
  return { width: 1280, height: 800, scale: 1, fontScale: 1 };
}

const BackHandler = {
  addEventListener: () => ({
    remove: () => undefined,
  }),
};

module.exports = {
  View,
  Text,
  TextInput,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Pressable,
  FlatList,
  Modal,
  StyleSheet,
  Platform,
  useColorScheme,
  useWindowDimensions,
  BackHandler,
};
