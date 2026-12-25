import { router } from 'expo-router';
import { ChevronLeft, Eye, EyeOff } from 'lucide-react-native';
import { type ComponentRef, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { MascotStage } from '@/components/MascotStage';
import { TadstepLogo } from '@/components/TadstepLogo';
import { signInWithEmail } from '@/services/auth';
import { useCompanionStore } from '@/store/useCompanionStore';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';
import {
  triggerLightHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
} from '@/utils/haptics';

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export default function LoginScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const mascotId = useCompanionStore((state) => state.mascotId);
  const setAuthUser = useCompanionStore((state) => state.setAuthUser);
  const completeOnboarding = useCompanionStore((state) => state.completeOnboarding);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<'email' | 'password' | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const horizontalPadding =
    width >= layout.tabletBreakpoint ? layout.tabletGutter : layout.screenGutter;

  const handleBack = () => {
    triggerSelectionHaptic();
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(onboarding)');
  };

  const handleGoGetStarted = () => {
    triggerSelectionHaptic();
    router.replace('/(onboarding)/companion');
  };

  const handleLogin = async () => {
    if (isBusy) return;
    Keyboard.dismiss();
    setNotice(null);

    if (!isValidEmail(email)) {
      triggerLightHaptic();
      setNotice('Enter a valid email address to log in.');
      return;
    }

    if (password.length < 6) {
      triggerLightHaptic();
      setNotice('Enter your password (at least 6 characters).');
      return;
    }

    setIsBusy(true);
    const result = await signInWithEmail(email, password);
    setIsBusy(false);

    if (result.ok && result.user) {
      triggerSuccessHaptic();
      setAuthUser(result.user);
      completeOnboarding();
      return;
    }

    triggerLightHaptic();
    setNotice(result.message ?? 'Unable to reach Tadstep servers right now. Please try again.');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
        <View style={styles.topBarInner}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to Welcome"
            hitSlop={layout.hitSlop}
            onPress={handleBack}
            style={({ pressed }) => [
              styles.backButton,
              pressed ? styles.pressedOpacity : null,
            ]}
          >
            <ChevronLeft size={20} color={colors.textEspresso} strokeWidth={1.85} />
            <Text style={styles.backText} maxFontSizeMultiplier={1.25}>
              Back
            </Text>
          </Pressable>

          <View style={styles.brandGroup}>
            <TadstepLogo size={26} />
            <Text style={styles.brandWordmark}>Tadstep</Text>
          </View>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: horizontalPadding,
              paddingBottom: Math.max(48, insets.bottom + 32),
            },
          ]}
        >
          <View style={styles.contentColumn}>
            <View style={styles.heroBlock}>
              <MascotStage mascotId={mascotId} mood="idle" size="sm" />
              <Text style={[typography.screenTitle, styles.centeredText]}>
                Welcome back
              </Text>
              <Text style={styles.subtitle}>
                Log in to restore your desk buddy and saved focus plan.
              </Text>
            </View>

            <View style={styles.authCard}>
              <View style={styles.formBlock}>
                <View style={styles.fieldBlock}>
                  <Text style={styles.fieldLabel}>Email</Text>
                  <TextInput
                    accessibilityLabel="Email address"
                    value={email}
                    onChangeText={(text) => {
                      setEmail(text);
                      if (notice) setNotice(null);
                    }}
                    onFocus={() => setFocusedField('email')}
                    onBlur={() => setFocusedField(null)}
                    onSubmitEditing={() => passwordRef.current?.focus()}
                    placeholder="you@example.com"
                    placeholderTextColor={colors.textCocoa}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    textContentType="emailAddress"
                    returnKeyType="next"
                    style={[
                      styles.input,
                      focusedField === 'email' ? styles.inputFocused : null,
                    ]}
                  />
                </View>

                <View style={styles.fieldBlock}>
                  <Text style={styles.fieldLabel}>Password</Text>
                  <View
                    style={[
                      styles.passwordShell,
                      focusedField === 'password' ? styles.inputFocused : null,
                    ]}
                  >
                    <TextInput
                      ref={passwordRef}
                      accessibilityLabel="Password"
                      value={password}
                      onChangeText={(text) => {
                        setPassword(text);
                        if (notice) setNotice(null);
                      }}
                      onFocus={() => setFocusedField('password')}
                      onBlur={() => setFocusedField(null)}
                      onSubmitEditing={handleLogin}
                      placeholder="Your password"
                      placeholderTextColor={colors.textCocoa}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="password"
                      textContentType="password"
                      returnKeyType="done"
                      style={styles.passwordInput}
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                      hitSlop={layout.hitSlop}
                      onPress={() => setShowPassword((prev) => !prev)}
                      style={({ pressed }) => [
                        styles.eyeButton,
                        pressed ? styles.pressedOpacity : null,
                      ]}
                    >
                      {showPassword ? (
                        <EyeOff size={18} color={colors.textCocoa} strokeWidth={1.75} />
                      ) : (
                        <Eye size={18} color={colors.textCocoa} strokeWidth={1.75} />
                      )}
                    </Pressable>
                  </View>
                </View>

                {notice ? (
                  <View accessibilityLiveRegion="polite" style={styles.warmNoticeCard}>
                    <Text style={styles.warmNoticeText}>{notice}</Text>
                  </View>
                ) : null}
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Log in"
                accessibilityState={{ busy: isBusy, disabled: isBusy }}
                disabled={isBusy}
                onPress={handleLogin}
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed ? styles.primaryButtonPressed : null,
                  isBusy ? styles.buttonDisabled : null,
                ]}
              >
                {isBusy ? (
                  <ActivityIndicator size="small" color={colors.textOnSage} />
                ) : (
                  <Text style={typography.button} maxFontSizeMultiplier={1.35}>
                    Log in
                  </Text>
                )}
              </Pressable>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="New here? Get started"
              disabled={isBusy}
              onPress={handleGoGetStarted}
              style={({ pressed }) => [
                styles.secondaryLink,
                pressed ? styles.pressedOpacity : null,
              ]}
            >
              <Text style={styles.secondaryLinkText} maxFontSizeMultiplier={1.3}>
                New here? Get started
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  flex: {
    flex: 1,
  },
  topBar: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
    alignItems: 'center',
  },
  topBarInner: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  brandWordmark: {
    ...typography.screenTitle,
    fontSize: 19,
    lineHeight: 24,
  },
  backButton: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textEspresso,
  },
  pressedOpacity: {
    opacity: 0.8,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: spacing.xs,
    paddingBottom: 48,
  },
  contentColumn: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    gap: spacing.lg,
  },
  heroBlock: {
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  centeredText: {
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textCocoa,
    textAlign: 'center',
  },
  authCard: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.composer,
    borderCurve: 'continuous',
    padding: spacing.gutter,
    gap: spacing.lg,
    boxShadow: shadows.elevated,
  },
  formBlock: {
    gap: spacing.base,
  },
  fieldBlock: {
    gap: spacing.xs + 2,
  },
  fieldLabel: {
    ...typography.caption,
    color: colors.textEspresso,
  },
  input: {
    ...typography.body,
    minHeight: 54,
    backgroundColor: colors.canvas,
    borderColor: colors.borderLinen,
    borderWidth: 1.5,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    color: colors.textEspresso,
  },
  passwordShell: {
    minHeight: 54,
    backgroundColor: colors.canvas,
    borderColor: colors.borderLinen,
    borderWidth: 1.5,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    paddingLeft: spacing.base,
    paddingRight: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
  },
  passwordInput: {
    ...typography.body,
    flex: 1,
    paddingVertical: spacing.md,
    color: colors.textEspresso,
  },
  eyeButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputFocused: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.sageCta,
  },
  warmNoticeCard: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    padding: spacing.base,
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  warmNoticeText: {
    ...typography.caption,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textEspresso,
  },
  primaryButton: {
    minHeight: 54,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  primaryButtonPressed: {
    backgroundColor: colors.sageCtaPressed,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  secondaryLink: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.base,
  },
  secondaryLinkText: {
    ...typography.button,
    fontSize: 15,
    color: colors.sageCta,
  },
});
