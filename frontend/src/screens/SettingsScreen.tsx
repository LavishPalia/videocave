import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Camera,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Settings,
  User as UserIcon,
} from "lucide-react";
import { toast } from "react-toastify";

import PageHeader from "@/components/PageHeader";
import Sidebar from "@/components/Sidebar";
import AuthGateEmptyState from "@/components/AuthGateEmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import {
  useChangePasswordMutation,
  useGetCurrentUserQuery,
  useUpdateAccountDetailsMutation,
  useUpdateUserAvatarMutation,
  useUpdateUserCoverImageMutation,
} from "@/slices/usersApiSlice";
import { updateUserPostEmailVerification } from "@/slices/authSlice";
import ChannelCover from "@/assets/channel_cover.png";

const SettingsScreen = () => {
  const dispatch = useAppDispatch();
  const { user, isLoggedIn } = useAppSelector((state) => state.auth);

  const { data: currentUserData, refetch: refetchCurrentUser } =
    useGetCurrentUserQuery(null, {
      skip: !isLoggedIn,
    });

  const activeUser = currentUserData?.data || user;

  // Profile form state
  const [fullName, setFullName] = useState(activeUser?.fullName || "");
  const [email, setEmail] = useState(activeUser?.email || "");

  // Media upload state
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  // Password form state
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState({
    old: false,
    new: false,
    confirm: false,
  });

  const [updateAccountDetails, { isLoading: isUpdatingAccount }] =
    useUpdateAccountDetailsMutation();
  const [updateUserAvatar, { isLoading: isUpdatingAvatar }] =
    useUpdateUserAvatarMutation();
  const [updateUserCoverImage, { isLoading: isUpdatingCover }] =
    useUpdateUserCoverImageMutation();
  const [changePassword, { isLoading: isChangingPassword }] =
    useChangePasswordMutation();

  useEffect(() => {
    if (activeUser) {
      setFullName(activeUser.fullName || "");
      setEmail(activeUser.email || "");
    }
  }, [activeUser?.fullName, activeUser?.email]);

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  useEffect(() => {
    return () => {
      if (coverPreview) URL.revokeObjectURL(coverPreview);
    };
  }, [coverPreview]);

  if (!isLoggedIn) {
    return (
      <div className="flex flex-col max-h-screen">
        <PageHeader />
        <div className="grid grid-cols-1 sm:grid-cols-[auto,1fr] flex-grow overflow-auto">
          <Sidebar />
          <AuthGateEmptyState
            icon={<Settings size={88} strokeWidth={1.25} />}
            title="Manage your account"
            description="Sign in to update your profile, channel banner, and password."
          />
        </div>
      </div>
    );
  }

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (coverPreview) URL.revokeObjectURL(coverPreview);
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const handleUploadAvatar = async () => {
    if (!avatarFile) return;
    try {
      const response = await updateUserAvatar(avatarFile).unwrap();
      if (response?.data) {
        dispatch(updateUserPostEmailVerification(response.data));
      }
      setAvatarFile(null);
      setAvatarPreview(null);
      refetchCurrentUser();
      toast.success("Avatar updated successfully");
    } catch (err: any) {
      toast.error(err?.data?.error || "Failed to update avatar");
    }
  };

  const handleUploadCover = async () => {
    if (!coverFile) return;
    try {
      const response = await updateUserCoverImage(coverFile).unwrap();
      if (response?.data) {
        dispatch(updateUserPostEmailVerification(response.data));
      }
      setCoverFile(null);
      setCoverPreview(null);
      refetchCurrentUser();
      toast.success("Cover image updated successfully");
    } catch (err: any) {
      toast.error(err?.data?.error || "Failed to update cover image");
    }
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 3 || trimmedName.length > 50) {
      toast.error("Full name must be between 3 and 50 characters");
      return;
    }

    try {
      const response = await updateAccountDetails({
        fullName: trimmedName,
        email: trimmedEmail,
      }).unwrap();
      if (response?.data) {
        dispatch(updateUserPostEmailVerification(response.data));
      }
      refetchCurrentUser();
      toast.success("Account details updated");
    } catch (err: any) {
      toast.error(err?.data?.error || "Failed to update account details");
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oldPassword || !newPassword || !confirmNewPassword) {
      toast.error("Please fill in all password fields");
      return;
    }
    if (newPassword.length < 8) {
      toast.error("New password must be at least 8 characters");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast.error("New passwords do not match");
      return;
    }

    try {
      await changePassword({
        oldPassword,
        newPassword,
        confirmNewPassword,
      }).unwrap();
      setOldPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      toast.success("Password changed successfully");
    } catch (err: any) {
      toast.error(err?.data?.error || "Failed to change password");
    }
  };

  const hasAccountChanges =
    fullName.trim() !== (activeUser?.fullName || "") ||
    email.trim() !== (activeUser?.email || "");

  return (
    <div className="flex flex-col max-h-screen">
      <PageHeader />
      <div className="grid grid-cols-1 sm:grid-cols-[auto,1fr] flex-grow overflow-auto">
        <Sidebar />
        <main className="px-4 py-6 overflow-x-hidden md:px-8">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Page Heading */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Settings
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Manage your channel branding, account details, and security.
                </p>
              </div>
              {activeUser?.userName && (
                <Link
                  to={`/user/${activeUser.userName}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium border rounded-full border-border hover:bg-muted transition-colors"
                >
                  <span>View channel</span>
                  <ExternalLink size={14} />
                </Link>
              )}
            </div>

            {/* Section 1: Channel Branding (Cover + Avatar) */}
            <section className="overflow-hidden border rounded-2xl border-border bg-card">
              <div className="relative h-40 sm:h-48 bg-muted group">
                <img
                  src={coverPreview || activeUser?.coverImage || ChannelCover}
                  alt="Channel cover"
                  className="object-cover object-center w-full h-full"
                />
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleCoverChange}
                  className="hidden"
                />
                <div className="absolute flex items-center gap-2 top-3 right-3">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => coverInputRef.current?.click()}
                    className="gap-1.5 rounded-full bg-black/65 text-white hover:bg-black/80 border-0"
                  >
                    <Camera size={14} />
                    <span>Change banner</span>
                  </Button>
                  {coverFile && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleUploadCover}
                      disabled={isUpdatingCover}
                      className="text-white rounded-full bg-sky-500 hover:bg-sky-600"
                    >
                      {isUpdatingCover ? (
                        <Loader2 size={14} className="mr-1.5 animate-spin" />
                      ) : null}
                      Save banner
                    </Button>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:p-6">
                <div className="relative -mt-14 sm:-mt-16 w-fit">
                  <img
                    src={avatarPreview || activeUser?.avatar}
                    alt={activeUser?.fullName}
                    className="object-cover object-center border-4 rounded-full size-24 sm:size-28 border-card bg-muted"
                  />
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    aria-label="Change avatar"
                    className="absolute bottom-0 right-0 flex items-center justify-center p-2 text-white border-2 rounded-full shadow bg-sky-500 border-card hover:bg-sky-600 transition-colors"
                  >
                    <Camera size={14} />
                  </button>
                </div>

                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-semibold truncate">
                    {activeUser?.fullName}
                  </h2>
                  <p className="text-sm text-muted-foreground truncate">
                    @{activeUser?.userName}
                  </p>
                </div>

                {avatarFile && (
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setAvatarFile(null);
                        setAvatarPreview(null);
                      }}
                      disabled={isUpdatingAvatar}
                      className="rounded-full"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleUploadAvatar}
                      disabled={isUpdatingAvatar}
                      className="text-white rounded-full bg-sky-500 hover:bg-sky-600"
                    >
                      {isUpdatingAvatar ? (
                        <Loader2 size={14} className="mr-1.5 animate-spin" />
                      ) : null}
                      Save avatar
                    </Button>
                  </div>
                )}
              </div>
            </section>

            {/* Section 2: Account Details */}
            <section className="p-5 border rounded-2xl border-border bg-card sm:p-6">
              <div className="flex items-center gap-2 mb-5">
                <UserIcon size={18} className="text-sky-500" />
                <h2 className="text-lg font-semibold">Account Details</h2>
              </div>

              <form onSubmit={handleSaveAccount} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input
                      id="fullName"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="h-10 rounded-lg"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="h-10 rounded-lg"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="username">Username</Label>
                  <Input
                    id="username"
                    value={`@${activeUser?.userName || ""}`}
                    disabled
                    className="h-10 rounded-lg sm:max-w-xs bg-muted/60 text-muted-foreground"
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    disabled={isUpdatingAccount || !hasAccountChanges}
                    className="px-5 text-white rounded-full bg-sky-500 hover:bg-sky-600"
                  >
                    {isUpdatingAccount ? (
                      <>
                        <Loader2 size={16} className="mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      "Save changes"
                    )}
                  </Button>
                </div>
              </form>
            </section>

            {/* Section 3: Security / Change Password */}
            <section className="p-5 border rounded-2xl border-border bg-card sm:p-6">
              <div className="flex items-center gap-2 mb-5">
                <Lock size={18} className="text-sky-500" />
                <h2 className="text-lg font-semibold">Change Password</h2>
              </div>

              <form onSubmit={handleChangePassword} className="space-y-4">
                <div className="space-y-1.5 sm:max-w-md">
                  <Label htmlFor="oldPassword">Current Password</Label>
                  <div className="relative">
                    <Input
                      id="oldPassword"
                      type={showPasswords.old ? "text" : "password"}
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                      placeholder="Enter current password"
                      className="h-10 pr-10 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowPasswords((p) => ({ ...p, old: !p.old }))
                      }
                      aria-label="Toggle current password visibility"
                      className="absolute inset-y-0 flex items-center right-3 text-muted-foreground hover:text-foreground"
                    >
                      {showPasswords.old ? (
                        <EyeOff size={16} />
                      ) : (
                        <Eye size={16} />
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="newPassword">New Password</Label>
                    <div className="relative">
                      <Input
                        id="newPassword"
                        type={showPasswords.new ? "text" : "password"}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="At least 8 characters"
                        className="h-10 pr-10 rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowPasswords((p) => ({ ...p, new: !p.new }))
                        }
                        aria-label="Toggle new password visibility"
                        className="absolute inset-y-0 flex items-center right-3 text-muted-foreground hover:text-foreground"
                      >
                        {showPasswords.new ? (
                          <EyeOff size={16} />
                        ) : (
                          <Eye size={16} />
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="confirmNewPassword">
                      Confirm New Password
                    </Label>
                    <div className="relative">
                      <Input
                        id="confirmNewPassword"
                        type={showPasswords.confirm ? "text" : "password"}
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        placeholder="Re-enter new password"
                        className="h-10 pr-10 rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowPasswords((p) => ({
                            ...p,
                            confirm: !p.confirm,
                          }))
                        }
                        aria-label="Toggle confirm password visibility"
                        className="absolute inset-y-0 flex items-center right-3 text-muted-foreground hover:text-foreground"
                      >
                        {showPasswords.confirm ? (
                          <EyeOff size={16} />
                        ) : (
                          <Eye size={16} />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    disabled={
                      isChangingPassword ||
                      !oldPassword ||
                      !newPassword ||
                      !confirmNewPassword
                    }
                    className="px-5 text-white rounded-full bg-sky-500 hover:bg-sky-600"
                  >
                    {isChangingPassword ? (
                      <>
                        <Loader2 size={16} className="mr-2 animate-spin" />
                        Updating...
                      </>
                    ) : (
                      "Update password"
                    )}
                  </Button>
                </div>
              </form>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
};

export default SettingsScreen;
