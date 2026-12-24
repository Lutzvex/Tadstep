import { Eye, EyeOff } from 'lucide-react-native';
import { type ComponentRef, type ReactNode, useEffect, useRef, useState } from 'react';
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
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  requestSignupOtp,
  verifySignupOtpAndCreateAccount,
} from '@/services/auth';
import { type AuthUser, useCompanionStore } from '@/store/useCompanionStore';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';
import {
  triggerLightHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
} from '@/utils/haptics';

export type SignUpStage = 'details' | 'otp';

export interface SignUpFlowProps {
  onSuccess: (user: AuthUser) => void;
  variant?: 'screen' | 'modal';
  horizontalPadding?: number;
  headerContent?: ReactNode;
  footerSlot?: ReactNode;
  onStageChange?: (stage: SignUpStage) => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const RESEND_COOLDOWN_SECONDS = 60;

type ActiveField = 'email' | 'fullName' | 'password' | 'confirmPassword' | 'otp' | null;

export function SignUpFlow({
  onSuccess,
  variant = 'screen',
  horizontalPadding = layout.screenGutter,
  headerContent,
  footerSlot,
  onStageChange,
}: SignUpFlowProps) {
  const insets = useSafeAreaInsets();
  const setAuthUser = useCompanionStore((state) => state.setAuthUser);

  const [stage, setStage] = useState<SignUpStage>('details');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<ActiveField>(null);

  const [isBusy, setIsBusy] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [resendSecondsLeft, setResendSecondsLeft] = useState(0);

  const fullNameRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const confirmPasswordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const otpRef = useRef<ComponentRef<typeof TextInput>>(null);

  const isModal = variant === 'modal';
  const normalizedEmail = email.trim().toLowerCase();
  const trimmedName = fullName.trim().replace(/\s+/g, ' ');
  const passwordsMismatch =
    confirmPassword.length > 0 && confirmPassword !== password;

  useEffect(() => {
    if (resendSecondsLeft <= 0) return;
    const timer = setInterval(() => {
      setResendSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendSecondsLeft]);

  const updateStage = (nextStage: SignUpStage) => {
    setStage(nextStage);
    onStageChange?.(nextStage);
  };

  const handleSendCode = async () => {
    if (isBusy) return;
    Keyboard.dismiss();
    setNotice(null);

    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      triggerLightHaptic();
      setNotice('Please enter a valid email address.');
      return;
    }

    if (trimmedName.length < 2 || trimmedName.length > 60) {
      triggerLightHaptic();
      setNotice('Enter your full name or username (2 to 60 characters).');
      return;
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      triggerLightHaptic();
      setNotice('Choose a password with at least 8 characters.');
      return;
    }

    if (confirmPassword !== password) {
      triggerLightHaptic();
      setNotice('Passwords do not match. Please re-enter to confirm.');
      return;
    }

    setIsBusy(true);
    const result = await requestSignupOtp({
      email: normalizedEmail,
      fullName: trimmedName,
    });
    setIsBusy(false);

    if (result.ok) {
      triggerSuccessHaptic();
      setOtpCode('');
      setNotice(null);
      setResendSecondsLeft(RESEND_COOLDOWN_SECONDS);
      updateStage('otp');
      setTimeout(() => otpRef.current?.focus(), 180);
      return;
    }

    triggerLightHaptic();
    if (result.retryAfterSeconds && result.retryAfterSeconds > 0) {
      setResendSecondsLeft(result.retryAfterSeconds);
    }
    setNotice(result.message ?? 'Unable to reach Tadstep servers right now. Please try again.');
  };

  const handleVerifyCode = async () => {
    if (isBusy) return;
    Keyboard.dismiss();
    setNotice(null);

    const cleanedOtp = otpCode.replace(/\D/g, '').slice(0, 6);
    if (cleanedOtp.length !== 6) {
      triggerLightHaptic();
      setNotice('Enter the 6-digit verification code sent to your email.');
      return;
    }

    setIsBusy(true);
    const result = await verifySignupOtpAndCreateAccount({
      email: normalizedEmail,
      fullName: trimmedName,
      password,
      otpCode: cleanedOtp,
    });
    setIsBusy(false);

    if (result.ok && result.user) {
      triggerSuccessHaptic();
      setAuthUser(result.user);
      onSuccess(result.user);
      return;
    }

    triggerLightHaptic();
    setNotice(
      result.message ?? 'Invalid verification code. Please check and try again.'
    );
  };

  const handleResendCode = async () => {
    if (isBusy || isResending || resendSecondsLeft > 0) return;
    Keyboard.dismiss();
    setNotice(null);
    setIsResending(true);

    const result = await requestSignupOtp({
      email: normalizedEmail,
      fullName: trimmedName,
    });
    setIsResending(false);

    if (result.ok) {
      triggerSelectionHaptic();
      setOtpCode('');
      setResendSecondsLeft(RESEND_COOLDOWN_SECONDS);
      setNotice(`Sent a fresh 6-digit code to ${normalizedEmail}.`);
      return;
    }

    triggerLightHaptic();
    if (result.retryAfterSeconds && result.retryAfterSeconds > 0) {
      setResendSecondsLeft(result.retryAfterSeconds);
    }
    setNotice(result.message ?? 'Unable to send a new code right now. Please try again.');
  };

  const handleEditDetails = () => {
    if (isBusy || isResending) return;
    Keyboard.dismiss();
    triggerSelectionHaptic();
    setNotice(null);
    updateStage('details');
  };

  const primaryCtaLabel =
    stage === 'details' ? 'Send verification code' : 'Verify & create account';

  const formBody = (
    <View style={[styles.contentColumn, isModal ? styles.modalContentColumn : null]}>
      {headerContent}

      {stage === 'details' ? (
        <View style={[styles.formBlock, isModal ? styles.modalFormBlock : null]}>
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>Email Address</Text>
            <TextInput
              accessibilityLabel="Email Address"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (notice) setNotice(null);
              }}
              onFocus={() => setFocusedField('email')}
              onBlur={() => setFocusedField(null)}
              onSubmitEditing={() => fullNameRef.current?.focus()}
              placeholder="you@example.com"
              placeholderTextColor={colors.textCocoa}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              editable={!isBusy}
              style={[
                styles.input,
                isModal ? styles.modalInputSurface : null,
                focusedField === 'email' ? styles.inputFocused : null,
              ]}
            />
          </View>

          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>Full Name or Username</Text>
            <TextInput
              ref={fullNameRef}
              accessibilityLabel="Full Name or Username"
              value={fullName}
              onChangeText={(text) => {
                setFullName(text);
                if (notice) setNotice(null);
              }}
              onFocus={() => setFocusedField('fullName')}
              onBlur={() => setFocusedField(null)}
              onSubmitEditing={() => passwordRef.current?.focus()}
              placeholder="Your name"
              placeholderTextColor={colors.textCocoa}
              autoCapitalize="words"
              autoCorrect={false}
              autoComplete="name"
              textContentType="name"
              maxLength={60}
              returnKeyType="next"
              editable={!isBusy}
              style={[
                styles.input,
                isModal ? styles.modalInputSurface : null,
                focusedField === 'fullName' ? styles.inputFocused : null,
              ]}
            />
          </View>

          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>Password</Text>
            <View
              style={[
                styles.passwordShell,
                isModal ? styles.modalInputSurface : null,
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
                onSubmitEditing={() => confirmPasswordRef.current?.focus()}
                placeholder="At least 8 characters"
                placeholderTextColor={colors.textCocoa}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="next"
                editable={!isBusy}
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
            <Text
              style={[
                styles.helperText,
                password.length >= MIN_PASSWORD_LENGTH ? styles.helperTextValid : null,
              ]}
            >
              {password.length >= MIN_PASSWORD_LENGTH
                ? 'Password length looks good.'
                : 'Minimum 8 characters.'}
            </Text>
          </View>

          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>Confirm Password</Text>
            <View
              style={[
                styles.passwordShell,
                isModal ? styles.modalInputSurface : null,
                focusedField === 'confirmPassword' ? styles.inputFocused : null,
                passwordsMismatch ? styles.inputMismatch : null,
              ]}
            >
              <TextInput
                ref={confirmPasswordRef}
                accessibilityLabel="Confirm Password"
                value={confirmPassword}
                onChangeText={(text) => {
                  setConfirmPassword(text);
                  if (notice) setNotice(null);
                }}
                onFocus={() => setFocusedField('confirmPassword')}
                onBlur={() => setFocusedField(null)}
                onSubmitEditing={handleSendCode}
                placeholder="Re-enter your password"
                placeholderTextColor={colors.textCocoa}
                secureTextEntry={!showConfirmPassword}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="done"
                editable={!isBusy}
                style={styles.passwordInput}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                }
                hitSlop={layout.hitSlop}
                onPress={() => setShowConfirmPassword((prev) => !prev)}
                style={({ pressed }) => [
                  styles.eyeButton,
                  pressed ? styles.pressedOpacity : null,
                ]}
              >
                {showConfirmPassword ? (
                  <EyeOff size={18} color={colors.textCocoa} strokeWidth={1.75} />
                ) : (
                  <Eye size={18} color={colors.textCocoa} strokeWidth={1.75} />
                )}
              </Pressable>
            </View>
            {passwordsMismatch ? (
              <Text accessibilityLiveRegion="polite" style={styles.mismatchText}>
                Passwords do not match yet.
              </Text>
            ) : null}
          </View>
        </View>
      ) : (
        <View style={[styles.formBlock, isModal ? styles.modalFormBlock : null]}>
          <View style={styles.otpBannerCard}>
            <Text style={styles.otpPromptTitle}>
              Enter the 6-digit code sent to {normalizedEmail}
            </Text>
            <Text style={typography.caption}>
              Check your inbox or spam folder. The code expires in 10 minutes.
            </Text>
          </View>

          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>6-Digit Verification Code</Text>
            <TextInput
              ref={otpRef}
              accessibilityLabel="6-digit verification code"
              value={otpCode}
              onChangeText={(text) => {
                const digitsOnly = text.replace(/\D/g, '').slice(0, 6);
                setOtpCode(digitsOnly);
                if (notice) setNotice(null);
              }}
              onFocus={() => setFocusedField('otp')}
              onBlur={() => setFocusedField(null)}
              onSubmitEditing={handleVerifyCode}
              placeholder="000000"
              placeholderTextColor={colors.textCocoa}
              keyboardType="number-pad"
              maxLength={6}
              textContentType="oneTimeCode"
              autoComplete="one-time-code"
              returnKeyType="done"
              editable={!isBusy}
              style={[
                styles.otpInput,
                isModal ? styles.modalInputSurface : null,
                focusedField === 'otp' ? styles.inputFocused : null,
              ]}
            />
          </View>

          <View style={styles.otpSecondaryRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                resendSecondsLeft > 0
                  ? `Resend code available in ${resendSecondsLeft} seconds`
                  : 'Resend verification code'
              }
              accessibilityState={{ disabled: isBusy || isResending || resendSecondsLeft > 0 }}
              disabled={isBusy || isResending || resendSecondsLeft > 0}
              onPress={handleResendCode}
              style={({ pressed }) => [
                styles.otpActionLink,
                pressed ? styles.pressedOpacity : null,
              ]}
            >
              <Text
                style={[
                  styles.otpActionText,
                  resendSecondsLeft > 0 || isResending ? styles.otpActionTextMuted : null,
                ]}
                maxFontSizeMultiplier={1.25}
              >
                {isResending
                  ? 'Sending...'
                  : resendSecondsLeft > 0
                    ? `Resend code (${resendSecondsLeft}s)`
                    : 'Resend code'}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Edit account details"
              disabled={isBusy || isResending}
              onPress={handleEditDetails}
              style={({ pressed }) => [
                styles.otpActionLink,
                pressed ? styles.pressedOpacity : null,
              ]}
            >
              <Text style={styles.otpActionText} maxFontSizeMultiplier={1.25}>
                Edit details
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {notice ? (
        <View accessibilityLiveRegion="polite" style={styles.warmNoticeCard}>
          <Text style={styles.warmNoticeText}>{notice}</Text>
        </View>
      ) : null}

      {isModal ? (
        <View style={styles.modalActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={primaryCtaLabel}
            accessibilityState={{ busy: isBusy, disabled: isBusy }}
            disabled={isBusy}
            onPress={stage === 'details' ? handleSendCode : handleVerifyCode}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed ? styles.primaryButtonPressed : null,
              isBusy ? styles.buttonDisabled : null,
            ]}
          >
            {isBusy ? (
              <ActivityIndicator size="small" color={colors.textOnSage} />
            ) : (
              <Text style={typography.button} maxFontSizeMultiplier={1.3}>
                {primaryCtaLabel}
              </Text>
            )}
          </Pressable>
          {footerSlot}
        </View>
      ) : null}
    </View>
  );

  if (isModal) {
    return (
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        style={styles.modalScroll}
        contentContainerStyle={styles.modalScrollContent}
      >
        {formBody}
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.screenScrollContent,
          { paddingHorizontal: horizontalPadding },
        ]}
      >
        {formBody}
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            paddingHorizontal: horizontalPadding,
            paddingBottom: Math.max(insets.bottom, layout.thumbZoneBottomInset),
          },
        ]}
      >
        <View style={styles.footerInner}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={primaryCtaLabel}
            accessibilityState={{ busy: isBusy, disabled: isBusy }}
            disabled={isBusy}
            onPress={stage === 'details' ? handleSendCode : handleVerifyCode}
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
                {primaryCtaLabel}
              </Text>
            )}
          </Pressable>

          {footerSlot}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  screenScrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
  modalScroll: {
    maxHeight: 440,
  },
  modalScrollContent: {
    paddingBottom: spacing.xs,
  },
  contentColumn: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    gap: spacing.base,
  },
  modalContentColumn: {
    gap: spacing.md,
  },
  formBlock: {
    gap: spacing.md,
  },
  modalFormBlock: {
    gap: spacing.sm + 2,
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
    minHeight: 52,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1.5,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm + 2,
    color: colors.textEspresso,
  },
  modalInputSurface: {
    backgroundColor: colors.canvas,
    minHeight: 48,
  },
  passwordShell: {
    minHeight: 52,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1.5,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    paddingLeft: spacing.base,
    paddingRight: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
  },
  passwordInput: {
    ...typography.body,
    flex: 1,
    paddingVertical: spacing.sm + 2,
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
    borderColor: colors.sageCta,
  },
  inputMismatch: {
    borderColor: colors.errorClay,
  },
  helperText: {
    ...typography.caption,
    color: colors.textCocoa,
  },
  helperTextValid: {
    color: colors.sageCta,
  },
  mismatchText: {
    ...typography.caption,
    color: colors.errorClay,
  },
  otpBannerCard: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.base,
    gap: spacing.xs,
  },
  otpPromptTitle: {
    ...typography.cardTitle,
    fontSize: 16,
    lineHeight: 22,
    color: colors.textEspresso,
  },
  otpInput: {
    ...typography.screenTitle,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: 10,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    minHeight: 60,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1.5,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.base,
    color: colors.textEspresso,
  },
  otpSecondaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  otpActionLink: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  otpActionText: {
    ...typography.button,
    fontSize: 14,
    color: colors.sageCta,
  },
  otpActionTextMuted: {
    color: colors.textCocoa,
  },
  warmNoticeCard: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.base,
  },
  warmNoticeText: {
    ...typography.caption,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textEspresso,
  },
  modalActions: {
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  footer: {
    paddingTop: spacing.md,
    backgroundColor: colors.canvas,
    borderTopColor: colors.borderLinen,
    borderTopWidth: 1,
    alignItems: 'center',
  },
  footerInner: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    gap: spacing.sm,
  },
  primaryButton: {
    minHeight: 52,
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
  pressedOpacity: {
    opacity: 0.78,
  },
});
