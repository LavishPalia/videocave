import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";

import RegisterInput from "./RegisterInput";
import { useRegisterMutation } from "@/slices/usersApiSlice";
import { Check, Eye, EyeOff, Loader2, X } from "lucide-react";
import { toast } from "react-toastify";
import { useState } from "react";
import EmailVerificationModal from "./EmailVerificationModal";

export const registerFormSchema = z
  .object({
    fullName: z
      .string()
      .min(3, "Full name must be at least 3 characters long")
      .max(50, "Full name must be at most 50 characters long")
      .regex(
        /^[a-zA-Z\s]+$/,
        "Full name must contain only alphabetical characters and spaces"
      ),

    email: z.string().email("Please enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters long")
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
      .regex(/[a-z]/, "Password must contain at least one lowercase letter")
      .regex(/\d/, "Password must contain at least one digit")
      .regex(
        /[!@#$%^&*(),.?":{}|<>]/,
        "Password must contain at least one special character"
      ),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords must match",
    path: ["confirmPassword"],
  });

const passwordRules = [
  { label: "8+ characters", test: (v: string) => v.length >= 8 },
  { label: "Uppercase", test: (v: string) => /[A-Z]/.test(v) },
  { label: "Lowercase", test: (v: string) => /[a-z]/.test(v) },
  { label: "Number", test: (v: string) => /\d/.test(v) },
  {
    label: "Symbol",
    test: (v: string) => /[!@#$%^&*(),.?":{}|<>]/.test(v),
  },
];

const RegisterForm = () => {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] =
    useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");

  const [register, { isLoading }] = useRegisterMutation();

  const form = useForm<z.infer<typeof registerFormSchema>>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      email: "",
      password: "",
      fullName: "",
      confirmPassword: "",
    },
  });

  const passwordValue = form.watch("password") || "";
  const passedCount = passwordRules.filter((r) => r.test(passwordValue)).length;

  const strengthColor =
    passedCount <= 2
      ? "bg-red-500"
      : passedCount <= 4
      ? "bg-amber-500"
      : "bg-emerald-500";

  const onSubmit = async (userData: z.infer<typeof registerFormSchema>) => {
    try {
      await register(userData).unwrap();

      toast.success(
        "User registered. Please check your email for verification."
      );

      setRegisteredEmail(userData.email);
      setIsModalOpen(true);
    } catch (err: any) {
      console.error("error registering user", err);
      toast.error(`${err?.data?.error || "Failed to create account"}`);
    }
  };

  return (
    <div className="space-y-6">
        <div className="space-y-1.5">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Create your account
          </h2>
          <p className="text-sm text-muted-foreground">
            Get started with VideoCave in under a minute.
          </p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <RegisterInput
              type="text"
              name="fullName"
              label="Full Name"
              placeholder="John Doe"
              control={form.control}
            />

            <RegisterInput
              type="email"
              name="email"
              label="Email"
              placeholder="you@example.com"
              control={form.control}
            />

            <div className="space-y-2">
              <RegisterInput
                type={isPasswordVisible ? "text" : "password"}
                name="password"
                label="Password"
                placeholder="Create a strong password"
                control={form.control}
                trailingIcon={
                  <button
                    type="button"
                    onClick={() => setIsPasswordVisible((prev) => !prev)}
                    aria-label={
                      isPasswordVisible ? "Hide password" : "Show password"
                    }
                    className="p-1.5 rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40"
                  >
                    {isPasswordVisible ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                }
              />

              {/* Live password strength meter & compact checklist */}
              {passwordValue.length > 0 && (
                <div className="p-3 space-y-2.5 border rounded-lg border-border bg-muted/40">
                  <div className="flex gap-1">
                    {passwordRules.map((rule, idx) => (
                      <span
                        key={rule.label}
                        className={`h-1 flex-1 rounded-full transition-colors ${
                          idx < passedCount ? strengthColor : "bg-border"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 sm:grid-cols-3">
                    {passwordRules.map((rule) => {
                      const passed = rule.test(passwordValue);
                      return (
                        <div
                          key={rule.label}
                          className={`flex items-center gap-1.5 text-xs ${
                            passed
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-muted-foreground"
                          }`}
                        >
                          {passed ? <Check size={12} /> : <X size={12} />}
                          <span>{rule.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <RegisterInput
              type={isConfirmPasswordVisible ? "text" : "password"}
              name="confirmPassword"
              label="Confirm Password"
              placeholder="Re-enter your password"
              control={form.control}
              trailingIcon={
                <button
                  type="button"
                  onClick={() => setIsConfirmPasswordVisible((prev) => !prev)}
                  aria-label={
                    isConfirmPasswordVisible ? "Hide password" : "Show password"
                  }
                  className="p-1.5 rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40"
                >
                  {isConfirmPasswordVisible ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              }
            />

            <Button
              type="submit"
              className="w-full h-11 mt-2 font-semibold text-white rounded-lg bg-sky-500 hover:bg-sky-600 focus-visible:ring-2 focus-visible:ring-sky-500/50 transition-colors"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 size={18} className="mr-2 animate-spin" />
                  Creating account...
                </>
              ) : (
                "Create account"
              )}
            </Button>
          </form>
        </Form>

        <EmailVerificationModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          email={registeredEmail}
        />
      </div>
  );
};

export default RegisterForm;
