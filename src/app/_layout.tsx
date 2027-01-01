import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StyleSheet, useColorScheme, View } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { LoginScreen } from '@/components/login-screen';
import { BrandColors } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/context/auth-context';
import { PopupProvider } from '@/context/popup-context';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { user, isHydrating } = useAuth();

  return (
    <View style={styles.root}>
      {!isHydrating ? user ? <AppTabs /> : <LoginScreen /> : null}
      <AnimatedSplashOverlay isAppReady={!isHydrating} />
    </View>
  );
}

export default function TabLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <PopupProvider>
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </PopupProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BrandColors.white,
  },
});
