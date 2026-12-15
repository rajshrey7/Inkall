import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tabs } from 'expo-router/js-tabs';
import { House, CalendarDays, Layers, SquarePlus, ChartNoAxesColumn } from 'lucide-react-native';
import { f, useSkin } from '../../src/ui/kit';

const pages = [
  { name: 'index', title: 'Today', Icon: House },
  { name: 'decks', title: 'Decks', Icon: Layers },
  { name: 'create', title: 'Create', Icon: SquarePlus },
  { name: 'plan', title: 'Plan', Icon: CalendarDays },
  { name: 'progress', title: 'Progress', Icon: ChartNoAxesColumn },
];
export default function Layout() {
  const { c } = useSkin();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: c.pine,
        tabBarInactiveTintColor: c.muted,
        tabBarActiveBackgroundColor: c.lavender,
        tabBarLabelStyle: { fontFamily: f.bold, fontSize: 10 },
        tabBarStyle: {
          position: 'absolute',
          bottom: bottom + 8,
          marginHorizontal: 12,
          height: 68,
          paddingHorizontal: 5,
          paddingVertical: 6,
          paddingBottom: 6,
          backgroundColor: c.white,
          borderWidth: 1,
          borderColor: c.line,
          borderTopColor: c.line,
          borderRadius: 28,
          elevation: 5,
        },
        tabBarItemStyle: { paddingTop: 3, borderRadius: 22 },
      }}
    >
      {pages.map(({ name, title, Icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color, focused }) => (
              <Icon size={22} color={color} strokeWidth={focused ? 2.5 : 1.7} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
