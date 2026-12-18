"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Briefcase, Eye, EyeOff, Heart, Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

// --------------------------------
// Types and Enums
// --------------------------------

enum AuthView {
  ROLE_SELECT = "role-select",
  SIGN_IN = "sign-in",
  SIGN_UP = "sign-up",
  FORGOT_PASSWORD = "forgot-password",
  RESET_SUCCESS = "reset-success",
}

interface AuthState {
  view: AuthView;
}

interface FormState {
  isLoading: boolean;
  error: string | null;
  showPassword: boolean;
}

// --------------------------------
// Schemas
// --------------------------------

const signInSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

const signUpSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  terms: z.boolean().refine((v) => v === true, "You must agree to the terms"),
});

const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email address"),
});

type SignInFormValues = z.infer<typeof signInSchema>;
type SignUpFormValues = z.infer<typeof signUpSchema>;
type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

// --------------------------------
// Props
// --------------------------------

interface AuthProps extends React.ComponentProps<"div"> {
  /** Called on successful sign-in; return a route to navigate to. */
  onSignIn?: (data: SignInFormValues) => Promise<string | void> | string | void;
  /** Called on successful sign-up; return a route to navigate to. */
  onSignUp?: (data: SignUpFormValues) => Promise<string | void> | string | void;
  /** Called when the exit transition starts (e.g. to part the clouds). */
  onExitStart?: () => void;
  /** Optional content rendered below the card (e.g. dev shortcuts). */
  footer?: React.ReactNode | ((go: (route: string) => void) => React.ReactNode);
  /** Initial view — use AuthView.ROLE_SELECT for the signup role picker. */
  defaultView?: AuthView;
  /** Called when a role is chosen on the role-select view; return a route to navigate. */
  onSelectRole?: (role: string) => Promise<string | void> | string | void;
  /** Route for the sign-in "Create an account" link (e.g. the signup chooser). */
  signUpHref?: string;
  /** When this changes, the view resets to defaultView without remounting the card. */
  resetKey?: string;
}

// --------------------------------
// Main Auth Component
// --------------------------------

function Auth({ className, onSignIn, onSignUp, onExitStart, footer, defaultView, onSelectRole, signUpHref, resetKey, ...props }: AuthProps) {
  const router = useRouter();
  const [state, setState] = React.useState<AuthState>({ view: defaultView ?? AuthView.SIGN_IN });
  const [exitMode, setExitMode] = React.useState<"exit" | null>(null);
  const exiting = exitMode !== null;

  const setView = React.useCallback((view: AuthView) => {
    setState((prev) => ({ ...prev, view }));
  }, []);

  // Reset the view when the route changes — keeps the card mounted (no re-animation).
  React.useEffect(() => {
    setState({ view: defaultView ?? AuthView.SIGN_IN });
    setExitMode(null);
  }, [resetKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Exit transition + navigate: start the card exit and navigate right away.
  // Next keeps this page mounted until the workspace is ready, so the card
  // animates out during the load and the dashboard swaps in seamlessly.
  const go = React.useCallback((route: string) => {
    if (exitMode) return;
    onExitStart?.();
    setExitMode("exit");
    router.push(route);
  }, [exitMode, onExitStart, router]);

  return (
    <div
      data-slot="auth"
      className={cn("mx-auto w-full max-w-md", className)}
      {...props}
    >
      <div
        className={cn(
          "mc-auth-card-in relative overflow-hidden rounded-2xl border border-white/70 bg-card/80 shadow-[0_24px_60px_-15px_rgba(35, 38, 59,0.18)] backdrop-blur-xl transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
          exitMode === "exit" && "pointer-events-none",
        )}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-secondary/5 transition-opacity duration-300" />
        <div className="relative z-10">
          <AnimatePresence mode="popLayout">
            {state.view === AuthView.ROLE_SELECT && (
              <AuthRoleSelect
                key="role-select"
                exiting={exiting}
                onSignIn={() => setView(AuthView.SIGN_IN)}
                onSelectRole={onSelectRole}
                onAuthenticated={go}
              />
            )}
            {state.view === AuthView.SIGN_IN && (
              <AuthSignIn
                key="sign-in"
                exiting={exiting}
                onForgotPassword={() => setView(AuthView.FORGOT_PASSWORD)}
                onSignUp={() => (signUpHref ? go(signUpHref) : onSelectRole ? setView(AuthView.ROLE_SELECT) : setView(AuthView.SIGN_UP))}
                onSignIn={onSignIn}
                onAuthenticated={go}
              />
            )}
            {state.view === AuthView.SIGN_UP && (
              <AuthSignUp
                key="sign-up"
                exiting={exiting}
                onSignIn={() => setView(AuthView.SIGN_IN)}
                onSignUp={onSignUp}
                onAuthenticated={go}
              />
            )}
            {state.view === AuthView.FORGOT_PASSWORD && (
              <AuthForgotPassword
                key="forgot-password"
                onSignIn={() => setView(AuthView.SIGN_IN)}
                onSuccess={() => setView(AuthView.RESET_SUCCESS)}
              />
            )}
            {state.view === AuthView.RESET_SUCCESS && (
              <AuthResetSuccess
                key="reset-success"
                onSignIn={() => setView(AuthView.SIGN_IN)}
              />
            )}
          </AnimatePresence>
        </div>
      </div>
      {typeof footer === "function" ? footer(go) : footer}
    </div>
  );
}

// --------------------------------
// Shared Components
// --------------------------------

interface AuthFormProps {
  onSubmit: (e?: React.BaseSyntheticEvent) => Promise<void>;
  children: React.ReactNode;
  className?: string;
}

function AuthForm({ onSubmit, children, className }: AuthFormProps) {
  return (
    <form
      onSubmit={onSubmit}
      data-slot="auth-form"
      className={cn("space-y-6", className)}
    >
      {children}
    </form>
  );
}

interface AuthErrorProps {
  message: string | null;
}

function AuthError({ message }: AuthErrorProps) {
  if (!message) return null;
  return (
    <div
      data-slot="auth-error"
      className="mb-6 animate-in rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive"
    >
      {message}
    </div>
  );
}

interface AuthSocialButtonsProps {
  isLoading: boolean;
}

function AuthSocialButtons({ isLoading }: AuthSocialButtonsProps) {
  return (
    <div data-slot="auth-social-buttons" className="w-full mt-6">
      <Button
        variant="outline"
        className="w-full h-12 bg-background/50 border-border/50"
        disabled={isLoading}
      >
        <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
          <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            fill="#4285F4"
          />
          <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#2f53ad"
          />
          <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            fill="#f50b51"
          />
          <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            fill="#EA4335"
          />
          <path d="M1 1h22v22H1z" fill="none" />
        </svg>
        Google
      </Button>
    </div>
  );
}

interface AuthSeparatorProps {
  text?: string;
}

function AuthSeparator({ text = "Or continue with" }: AuthSeparatorProps) {
  return (
    <div data-slot="auth-separator" className="relative mt-6">
      <div className="absolute inset-0 flex items-center">
        <Separator />
      </div>
      <div className="relative flex justify-center text-xs uppercase">
        <span className="bg-card px-2 text-muted-foreground">{text}</span>
      </div>
    </div>
  );
}

// --------------------------------
// Role Select Component
// --------------------------------

const ROLE_OPTIONS = [
  {
    role: "mother",
    title: "Mother / caregiver",
    description: "A private care space for pregnancy and postpartum.",
    detail: "Personal care timeline · baby notes · trusted guidance",
    icon: Heart,
  },
  {
    role: "service-provider",
    title: "Service provider",
    description: "Doctors, clinics, and maternal & infant care services.",
    detail: "Credential or business review required before publishing",
    icon: Briefcase,
  },
] as const;

interface AuthRoleSelectProps {
  onSignIn: () => void;
  onSelectRole?: AuthProps["onSelectRole"];
  onAuthenticated: (route: string) => void;
  exiting: boolean;
}

function AuthRoleSelect({ onSignIn, onSelectRole, onAuthenticated, exiting }: AuthRoleSelectProps) {
  const [pending, setPending] = React.useState<string | null>(null);

  const handleSelect = async (role: string) => {
    if (pending || exiting) return;
    setPending(role);
    try {
      const route = await onSelectRole?.(role);
      if (typeof route === "string" && route.length > 0) {
        onAuthenticated(route);
        return;
      }
      onSignIn();
    } finally {
      setPending(null);
    }
  };

  return (
    <motion.div
      data-slot="auth-role-select"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className="p-8"
    >
      <div className="mb-8 text-center">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-primary/70 uppercase">MomCare</p>
        <h1 className="mt-1 text-3xl font-semibold text-foreground">Choose your account</h1>
        <p className="mt-2 text-sm text-muted-foreground">Pick the space that fits your care journey</p>
      </div>

      <div className="space-y-3">
        {ROLE_OPTIONS.map((option) => {
          const Icon = option.icon;
          return (
            <button
              key={option.role}
              type="button"
              disabled={pending !== null || exiting}
              onClick={() => handleSelect(option.role)}
              className="group flex w-full items-center gap-4 rounded-xl border border-border/60 bg-background/60 p-4 text-left transition hover:border-primary/40 hover:bg-accent/60 disabled:opacity-60"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <b className="block text-sm font-semibold text-foreground">{option.title}</b>
                <small className="block text-xs text-muted-foreground">{option.description}</small>
                <i className="mt-0.5 block text-[11px] text-muted-foreground/80 not-italic">{option.detail}</i>
              </span>
              {pending === option.role && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" />}
            </button>
          );
        })}
      </div>

      <p className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
        <span aria-hidden="true">🛡</span>
        Administrator accounts are created internally and can’t be registered here.
      </p>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Button
          variant="link"
          className="h-auto p-0 text-sm"
          onClick={onSignIn}
          disabled={pending !== null || exiting}
        >
          Sign in
        </Button>
      </p>
    </motion.div>
  );
}

// --------------------------------
// Sign In Component
// --------------------------------

interface AuthSignInProps {
  onForgotPassword: () => void;
  onSignUp: () => void;
  onSignIn?: AuthProps["onSignIn"];
  onAuthenticated: (route: string) => void;
  exiting: boolean;
}

function AuthSignIn({ onForgotPassword, onSignUp, onSignIn, onAuthenticated, exiting }: AuthSignInProps) {
  const [formState, setFormState] = React.useState<FormState>({
    isLoading: false,
    error: null,
    showPassword: false,
  });

  const { register, handleSubmit, formState: { errors } } = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (data: SignInFormValues) => {
    setFormState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      if (onSignIn) {
        const route = await onSignIn(data);
        if (typeof route === "string" && route.length > 0) {
          onAuthenticated(route);
          return;
        }
        setFormState((prev) => ({ ...prev, error: "Sign-in didn’t return a destination." }));
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 1500)); // Simulate API call
      setFormState((prev) => ({ ...prev, error: "Invalid email or password" }));
    } catch (e) {
      setFormState((prev) => ({ ...prev, error: e instanceof Error ? e.message : "An unexpected error occurred" }));
    } finally {
      setFormState((prev) => ({ ...prev, isLoading: false }));
    }
  };

  return (
    <motion.div
      data-slot="auth-sign-in"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className="p-8"
    >
      <div className="mb-8 text-center">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-primary/70 uppercase">MomCare</p>
        <h1 className="mt-1 text-3xl font-semibold text-foreground">Welcome back</h1>
        <p className="mt-2 text-sm text-muted-foreground">Sign in to your private care space</p>
      </div>

      <AuthError message={formState.error} />

      <AuthForm onSubmit={handleSubmit(onSubmit)}>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            disabled={formState.isLoading || exiting}
            className={cn(errors.email && "border-destructive")}
            {...register("email")}
          />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Button
              type="button"
              variant="link"
              className="h-auto p-0 text-xs"
              onClick={onForgotPassword}
              disabled={formState.isLoading || exiting}
            >
              Forgot password?
            </Button>
          </div>
          <div className="relative">
            <Input
              id="password"
              type={formState.showPassword ? "text" : "password"}
              placeholder="Enter your password"
              disabled={formState.isLoading || exiting}
              className={cn(errors.password && "border-destructive", "pr-10")}
              {...register("password")}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-0 top-0 h-full"
              onClick={() =>
                setFormState((prev) => ({ ...prev, showPassword: !prev.showPassword }))
              }
              disabled={formState.isLoading || exiting}
            >
              {formState.showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
          </div>
          {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
        </div>

        <Button type="submit" className="w-full" disabled={formState.isLoading || exiting}>
          {formState.isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Signing in...
            </>
          ) : (
            "Sign in to MomCare"
          )}
        </Button>
      </AuthForm>

      <AuthSeparator />
      <AuthSocialButtons isLoading={formState.isLoading || exiting} />

      <p className="mt-8 text-center text-sm text-muted-foreground">
        New to MomCare?{" "}
        <Button
          variant="link"
          className="h-auto p-0 text-sm"
          onClick={onSignUp}
          disabled={formState.isLoading || exiting}
        >
          Create an account
        </Button>
      </p>
    </motion.div>
  );
}

// --------------------------------
// Sign Up Component
// --------------------------------

interface AuthSignUpProps {
  onSignIn: () => void;
  onSignUp?: AuthProps["onSignUp"];
  onAuthenticated: (route: string) => void;
  exiting: boolean;
}

function AuthSignUp({ onSignIn, onSignUp, onAuthenticated, exiting }: AuthSignUpProps) {
  const [formState, setFormState] = React.useState<FormState>({
    isLoading: false,
    error: null,
    showPassword: false,
  });

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: "", email: "", password: "", terms: false },
  });

  const terms = watch("terms");

  const onSubmit = async (data: SignUpFormValues) => {
    setFormState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      if (onSignUp) {
        const route = await onSignUp(data);
        if (typeof route === "string" && route.length > 0) {
          onAuthenticated(route);
          return;
        }
        setFormState((prev) => ({ ...prev, error: "Sign-up didn’t return a destination." }));
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 1500)); // Simulate API call
      setFormState((prev) => ({ ...prev, error: "Email already registered" }));
    } catch (e) {
      setFormState((prev) => ({ ...prev, error: e instanceof Error ? e.message : "An unexpected error occurred" }));
    } finally {
      setFormState((prev) => ({ ...prev, isLoading: false }));
    }
  };

  return (
    <motion.div
      data-slot="auth-sign-up"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className="p-8"
    >
      <div className="mb-8 text-center">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-primary/70 uppercase">MomCare</p>
        <h1 className="mt-1 text-3xl font-semibold text-foreground">Create account</h1>
        <p className="mt-2 text-sm text-muted-foreground">Join your private care space</p>
      </div>

      <AuthError message={formState.error} />

      <AuthForm onSubmit={handleSubmit(onSubmit)}>
        <div className="space-y-2">
          <Label htmlFor="name">Full name</Label>
          <Input
            id="name"
            type="text"
            placeholder="Your full name"
            disabled={formState.isLoading || exiting}
            className={cn(errors.name && "border-destructive")}
            {...register("name")}
          />
          {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            disabled={formState.isLoading || exiting}
            className={cn(errors.email && "border-destructive")}
            {...register("email")}
          />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              id="password"
              type={formState.showPassword ? "text" : "password"}
              placeholder="At least 8 characters"
              disabled={formState.isLoading || exiting}
              className={cn(errors.password && "border-destructive", "pr-10")}
              {...register("password")}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-0 top-0 h-full"
              onClick={() =>
                setFormState((prev) => ({ ...prev, showPassword: !prev.showPassword }))
              }
              disabled={formState.isLoading || exiting}
            >
              {formState.showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
          </div>
          {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
        </div>

        <div className="flex items-start space-x-2">
          <Checkbox
            id="terms"
            checked={terms}
            onCheckedChange={(checked) => setValue("terms", checked === true)}
            disabled={formState.isLoading || exiting}
            className="mt-0.5"
          />
          <div className="space-y-1">
            <Label htmlFor="terms" className="text-sm">
              I agree to the terms
            </Label>
            <p className="text-xs text-muted-foreground">
              By creating an account, you agree to MomCare’s terms of use and privacy policy.
            </p>
          </div>
        </div>
        {errors.terms && <p className="text-xs text-destructive">{errors.terms.message}</p>}

        <Button type="submit" className="w-full" disabled={formState.isLoading || exiting}>
          {formState.isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Creating account...
            </>
          ) : (
            "Create account"
          )}
        </Button>
      </AuthForm>

      <AuthSeparator />
      <AuthSocialButtons isLoading={formState.isLoading || exiting} />

      <p className="mt-8 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Button
          variant="link"
          className="h-auto p-0 text-sm"
          onClick={onSignIn}
          disabled={formState.isLoading || exiting}
        >
          Sign in
        </Button>
      </p>
    </motion.div>
  );
}

// --------------------------------
// Forgot Password Component
// --------------------------------

interface AuthForgotPasswordProps {
  onSignIn: () => void;
  onSuccess: () => void;
}

function AuthForgotPassword({ onSignIn, onSuccess }: AuthForgotPasswordProps) {
  const [formState, setFormState] = React.useState<FormState>({
    isLoading: false,
    error: null,
    showPassword: false,
  });

  const { register, handleSubmit, formState: { errors } } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (data: ForgotPasswordFormValues) => {
    setFormState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      await new Promise((resolve) => setTimeout(resolve, 1500)); // Simulate API call
      onSuccess();
    } catch {
      setFormState((prev) => ({ ...prev, error: "An unexpected error occurred" }));
    } finally {
      setFormState((prev) => ({ ...prev, isLoading: false }));
    }
  };

  return (
    <motion.div
      data-slot="auth-forgot-password"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className="relative p-8"
    >
      <Button
        variant="ghost"
        size="icon"
        className="absolute left-4 top-4"
        onClick={onSignIn}
        disabled={formState.isLoading}
      >
        <ArrowLeft className="h-4 w-4" />
        <span className="sr-only">Back</span>
      </Button>

      <div className="mb-8 text-center">
        <h1 className="text-3xl font-semibold text-foreground">Reset password</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Enter your email to receive a reset link
        </p>
      </div>

      <AuthError message={formState.error} />

      <AuthForm onSubmit={handleSubmit(onSubmit)}>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            disabled={formState.isLoading}
            className={cn(errors.email && "border-destructive")}
            {...register("email")}
          />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>

        <Button type="submit" className="w-full" disabled={formState.isLoading}>
          {formState.isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Sending...
            </>
          ) : (
            "Send reset link"
          )}
        </Button>
      </AuthForm>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        Remember your password?{" "}
        <Button
          variant="link"
          className="h-auto p-0 text-sm"
          onClick={onSignIn}
          disabled={formState.isLoading}
        >
          Sign in
        </Button>
      </p>
    </motion.div>
  );
}

// --------------------------------
// Reset Success Component
// --------------------------------

interface AuthResetSuccessProps {
  onSignIn: () => void;
}

function AuthResetSuccess({ onSignIn }: AuthResetSuccessProps) {
  return (
    <motion.div
      data-slot="auth-reset-success"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className="flex flex-col items-center p-8 text-center"
    >
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
        <MailCheck className="h-8 w-8 text-primary" />
      </div>

      <h1 className="text-2xl font-semibold text-foreground">Check your email</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        We sent a password reset link to your email.
      </p>

      <Button
        variant="outline"
        className="mt-6 w-full max-w-xs"
        onClick={onSignIn}
      >
        Back to sign in
      </Button>

      <p className="mt-6 text-xs text-muted-foreground">
        No email? Check spam or{" "}
        <Button variant="link" className="h-auto p-0 text-xs">
          try another email
        </Button>
      </p>
    </motion.div>
  );
}

// --------------------------------
// Exports
// --------------------------------

export {
  Auth,
  AuthView,
  AuthSignIn,
  AuthSignUp,
  AuthForgotPassword,
  AuthResetSuccess,
  AuthForm,
  AuthError,
  AuthSocialButtons,
  AuthSeparator,
};
