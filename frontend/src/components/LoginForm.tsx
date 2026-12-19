import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import LoginInput from "./LoginInput";
import { useLoginMutation } from "@/slices/usersApiSlice";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { clearLogoutMessage, setUserCredentials } from "@/slices/authSlice";
import { apiSlice } from "@/slices/apiSlice";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { toast } from "react-toastify";
import { useEffect, useState } from "react";

export const loginFormSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

const LoginForm = () => {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const [login, { isLoading }] = useLoginMutation();

  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoggedIn, user, logoutMessage } = useAppSelector(
    (state) => state.auth
  );

  const rawRedirect = new URLSearchParams(location.search).get("redirect");
  const safeRedirect =
    rawRedirect && rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")
      ? rawRedirect
      : "/";

  useEffect(() => {
    if (logoutMessage) {
      toast.info(logoutMessage, {
        autoClose: 4000,
      });

      dispatch(clearLogoutMessage());
    }
  }, [logoutMessage, dispatch]);

  useEffect(() => {
    if (!isLoggedIn) return;
    if (!user?.isEmailVerified) {
      navigate("/verify-email");
    } else if (user?.userName.startsWith("user_")) {
      navigate("/update-profile");
    } else {
      navigate(safeRedirect);
    }
  }, [isLoggedIn, user, navigate, safeRedirect]);

  const form = useForm<z.infer<typeof loginFormSchema>>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function onSubmit(userData: z.infer<typeof loginFormSchema>) {
    try {
      const response = await login({ ...userData }).unwrap();

      dispatch(apiSlice.util.resetApiState());
      dispatch(setUserCredentials(response.data));

      toast.success("Logged in successfully");
    } catch (err: any) {
      console.error(err);
      toast.error(`${err?.data?.error || "Failed to log in"}`);
    }
  }

  return (
    <div className="space-y-6">
        <div className="space-y-1.5">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Welcome back
          </h2>
          <p className="text-sm text-muted-foreground">
            Enter your credentials to access your VideoCave account.
          </p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <LoginInput
              type="email"
              name="email"
              label="Email"
              placeholder="you@example.com"
              control={form.control}
            />
            <LoginInput
              type={isPasswordVisible ? "text" : "password"}
              name="password"
              label="Password"
              placeholder="Enter your password"
              control={form.control}
              labelAction={
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-sky-500 hover:text-sky-400 hover:underline underline-offset-4"
                >
                  Forgot password?
                </Link>
              }
              trailingIcon={
                <button
                  type="button"
                  onClick={() => setIsPasswordVisible((prev) => !prev)}
                  aria-label={
                    isPasswordVisible ? "Hide password" : "Show password"
                  }
                  className="p-1.5 rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40"
                >
                  {isPasswordVisible ? <EyeOff size={18} /> : <Eye size={18} />}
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
                  Signing in...
                </>
              ) : (
                "Sign in"
              )}
            </Button>
          </form>
        </Form>
      </div>
  );
};

export default LoginForm;
