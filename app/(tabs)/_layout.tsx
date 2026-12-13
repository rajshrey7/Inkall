import { Tabs } from 'expo-router/js-tabs';
import {
  House,
  CalendarDays,
  Layers,
  SquarePlus,
  ChartNoAxesColumn,
} from 'lucide-react-native';
import { c, f } from '../../src/ui/kit';

const pages = [
  { name: 'index', title: 'Today', Icon: House },
  { name: 'decks', title: 'Decks', Icon: Layers },
  { name: 'create', title: 'Create', Icon: SquarePlus },
  { name: 'plan', title: 'Plan', Icon: CalendarDays },
  { name: 'progress', title: 'Progress', Icon: ChartNoAxesColumn },
];
export default function Layout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: c.pine,
        tabBarInactiveTintColor: '#697C72',
        tabBarLabelStyle: { fontFamily: f.bold, fontSize: 12 },
        tabBarStyle: { backgroundColor: c.white, borderTopColor: c.line },
        tabBarItemStyle: { paddingTop: 2 },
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
