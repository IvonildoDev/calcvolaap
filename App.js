import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar, View, StyleSheet } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import CalculatorScreen from './screens/CalculatorScreen';
import ReportScreen from './screens/ReportScreen';
import WellsScreen from './screens/WellsScreen';
import AboutScreen from './screens/AboutScreen';
import RegisterWellScreen from './screens/RegisterWellScreen';
import { initDatabase, seedWellsData } from './services/database';
import { WELLS_SEED } from './data/wellsSeed';
import { AppAlertHost } from './components/AppAlert';
import { COLORS } from './theme/theme';

const Tab = createBottomTabNavigator();

// Ícone preenchido quando a aba está ativa, contorno quando inativa
const TAB_ICONS = {
  Calculator: ['calculator', 'calculator-outline'],
  Report: ['time', 'time-outline'],
  Wells: ['water', 'water-outline'],
  RegisterWell: ['add-circle', 'add-circle-outline'],
  About: ['information-circle', 'information-circle-outline'],
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}

function AppContent() {
  const insets = useSafeAreaInsets();

  useEffect(() => {
    initDatabase()
      .then(() => seedWellsData(WELLS_SEED))
      .catch(error => {
      console.error('Erro ao inicializar banco de dados:', error);
    });
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background, paddingTop: insets.top }}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={COLORS.background}
        translucent={false}
      />
      <NavigationContainer>
        <Tab.Navigator
          initialRouteName="Calculator"
          screenOptions={({ route }) => ({
            headerShown: false,
            tabBarIcon: ({ focused, color }) => {
              const [filled, outline] = TAB_ICONS[route.name];
              return (
                <View style={[styles.pill, focused && styles.pillActive]}>
                  <Ionicons name={focused ? filled : outline} size={24} color={color} />
                </View>
              );
            },
            tabBarActiveTintColor: COLORS.navy,
            tabBarInactiveTintColor: COLORS.textSecondary,
            tabBarLabelStyle: styles.label,
            tabBarStyle: [
              styles.tabBar,
              { height: 64 + insets.bottom, paddingBottom: 8 + insets.bottom },
            ],
            tabBarItemStyle: styles.tabItem,
          })}
        >
          <Tab.Screen name="Calculator" component={CalculatorScreen} options={{ title: 'Calcular' }} />
          <Tab.Screen name="Report" component={ReportScreen} options={{ title: 'Histórico' }} />
          <Tab.Screen name="Wells" component={WellsScreen} options={{ title: 'Poços' }} />
          <Tab.Screen
            name="RegisterWell"
            component={RegisterWellScreen}
            options={{ title: 'Cadastrar Poço', tabBarLabel: 'Cadastrar' }}
          />
          <Tab.Screen name="About" component={AboutScreen} options={{ title: 'Sobre' }} />
        </Tab.Navigator>
      </NavigationContainer>
      <AppAlertHost />
    </View>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    paddingTop: 6,
    backgroundColor: COLORS.surface,
    borderTopColor: '#E4E9F2',
  },
  tabItem: { gap: 2 },
  label: { fontSize: 11, fontWeight: '600' },
  pill: {
    width: 56,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillActive: { backgroundColor: '#DCE9FB' },
});
