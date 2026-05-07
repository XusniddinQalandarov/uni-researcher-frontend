// components/inbox/LinkAccountModal.tsx
"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { startLink, verifyLink, linkInstagram } from "@/lib/inboxApi";
import { toast } from "sonner";

type Step = "phone" | "code" | "done" | "already-linked";
type Platform = "telegram" | "instagram";

interface LinkAccountModalProps {
  workspaceId: string;
  isOpen: boolean;
  onClose: () => void;
}

export function LinkAccountModal({ workspaceId, isOpen, onClose }: LinkAccountModalProps) {
  const [step, setStep] = useState<Step>("phone");
  const [platform, setPlatform] = useState<Platform>("telegram");
  const [phone, setPhone] = useState("");
  const [instagramAccessToken, setInstagramAccessToken] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [needs2fa, setNeeds2fa] = useState(false);
  const [accountName, setAccountName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const resetState = () => {
    setStep("phone");
    setPhone("");
    setInstagramAccessToken("");
    setCode("");
    setPassword("");
    setNeeds2fa(false);
    setAccountName("");
    setError("");
    setIsLoading(false);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleSendCode = async () => {
    if (!phone.trim()) {
      setError("Phone number is required");
      return;
    }
    setIsLoading(true);
    setError("");
    try {
      await startLink(workspaceId, phone.trim());
      setStep("code");
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { detail?: string } } };
      const detail = axiosErr.response?.data?.detail || "Failed to send code. Check the phone number.";
      if (detail.toLowerCase().includes("service unavailable") || detail.toLowerCase().includes("connection refused")) {
        setError("Telegram bridge is unavailable. Ensure backend GRAMJS_SERVICE_URL points to a running GramJS service.");
      } else {
        setError(detail);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify = async () => {
    if (!code.trim()) {
      setError("Verification code is required");
      return;
    }
    if (needs2fa && !password.trim()) {
      setError("2FA password is required");
      return;
    }
    setIsLoading(true);
    setError("");
    try {
      const account = await verifyLink(workspaceId, phone, code.trim(), needs2fa ? password : undefined);
      setAccountName(account.account_name || phone);
      setStep("done");
      toast.success("Telegram account linked successfully!");
    } catch (err: unknown) {
      const axiosErr = err as { response?: { status?: number; data?: { detail?: string } } };
      const detail = axiosErr.response?.data?.detail || "";
      const detailLower = detail.toLowerCase();
      const shouldPrompt2fa =
        axiosErr.response?.status === 428 ||
        detailLower.includes("2fa") ||
        detailLower.includes("password is empty") ||
        detailLower.includes("session_password_needed");

      if (detailLower.includes("already linked") || detailLower.includes("already installed")) {
        setAccountName(detail.split("'")[1] || phone);
        setStep("already-linked");
      } else if (shouldPrompt2fa) {
        setNeeds2fa(true);
        setError("This account has 2FA enabled. Please enter your password below.");
      } else {
        setError(detail || "Invalid code. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) handleClose(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Link Social Account</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2 rounded-lg border p-1">
          <Button
            type="button"
            variant={platform === "telegram" ? "default" : "ghost"}
            onClick={() => { setPlatform("telegram"); setStep("phone"); setError(""); }}
            className="h-8"
          >
            Telegram
          </Button>
          <Button
            type="button"
            variant={platform === "instagram" ? "default" : "ghost"}
            onClick={() => { setPlatform("instagram"); setStep("phone"); setError(""); }}
            className="h-8"
          >
            Instagram
          </Button>
        </div>

        {step === "phone" && platform === "telegram" && (
          <div className="space-y-4">
            <p className="text-sm text-neutral-600">
              Enter your Telegram phone number with country code (e.g., +998901234567).
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                placeholder="+998901234567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendCode()}
              />
            </div>
            {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
            <Button onClick={handleSendCode} disabled={isLoading} className="w-full">
              {isLoading ? "Sending code..." : "Send Verification Code"}
            </Button>
          </div>
        )}

        {step === "phone" && platform === "instagram" && (
          <div className="space-y-4">
            <div className="rounded-md border bg-neutral-50 p-3 text-sm text-neutral-700">
              <p className="font-medium text-neutral-900">How to get an Instagram token</p>
              <p className="mt-2">1. Open Meta Graph API Explorer.</p>
              <p>2. Select your app and generate a User Access Token.</p>
              <p>3. Grant scopes: <span className="font-mono">instagram_basic</span> and <span className="font-mono">pages_show_list</span>.</p>
              <p>4. Copy the token and paste it below (starts with <span className="font-mono">IG...</span>).</p>
              <a
                href="https://developers.facebook.com/tools/explorer/"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-block text-blue-600 hover:underline"
              >
                Open Graph API Explorer
              </a>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="instagramToken">Instagram Access Token</Label>
              <Input
                id="instagramToken"
                placeholder="IGQVJ..."
                value={instagramAccessToken}
                onChange={(e) => setInstagramAccessToken(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    (async () => {
                      if (!instagramAccessToken.trim()) {
                        setError("Instagram access token is required");
                        return;
                      }
                      setIsLoading(true);
                      setError("");
                      try {
                        const account = await linkInstagram(workspaceId, instagramAccessToken.trim());
                        setAccountName(account.account_name || "Instagram account");
                        setStep("done");
                        toast.success("Instagram account linked successfully!");
                      } catch (err: unknown) {
                        const axiosErr = err as { response?: { data?: { detail?: string } } };
                        const detail = axiosErr.response?.data?.detail || "";
                        const detailLower = detail.toLowerCase();
                        if (detailLower.includes("already linked") || detailLower.includes("already installed")) {
                          setAccountName(detail.split("'")[1] || "Instagram account");
                          setStep("already-linked");
                        } else {
                          setError(detail || "Failed to link Instagram account");
                        }
                      } finally {
                        setIsLoading(false);
                      }
                    })();
                  }
                }}
              />
            </div>
            {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
            <Button
              onClick={async () => {
                if (!instagramAccessToken.trim()) {
                  setError("Instagram access token is required");
                  return;
                }
                setIsLoading(true);
                setError("");
                try {
                  const account = await linkInstagram(workspaceId, instagramAccessToken.trim());
                  setAccountName(account.account_name || "Instagram account");
                  setStep("done");
                  toast.success("Instagram account linked successfully!");
                } catch (err: unknown) {
                  const axiosErr = err as { response?: { data?: { detail?: string } } };
                  const detail = axiosErr.response?.data?.detail || "";
                  const detailLower = detail.toLowerCase();
                  if (detailLower.includes("already linked") || detailLower.includes("already installed")) {
                    setAccountName(detail.split("'")[1] || "Instagram account");
                    setStep("already-linked");
                  } else {
                    setError(detail || "Failed to link Instagram account");
                  }
                } finally {
                  setIsLoading(false);
                }
              }}
              disabled={isLoading}
              className="w-full"
            >
              {isLoading ? "Linking..." : "Link Instagram Account"}
            </Button>
          </div>
        )}

        {step === "code" && platform === "telegram" && (
          <div className="space-y-4">
            <p className="text-sm text-neutral-600">
              Enter the 5-digit code sent to <strong>{phone}</strong> via Telegram.
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="code">Verification Code</Label>
              <Input
                id="code"
                placeholder="12345"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                maxLength={5}
                onKeyDown={(e) => e.key === "Enter" && !needs2fa && handleVerify()}
              />
            </div>
            {needs2fa && (
              <div className="space-y-1.5">
                <Label htmlFor="password">2FA Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Your Telegram 2FA password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleVerify()}
                />
              </div>
            )}
            {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => { setStep("phone"); setError(""); }} className="flex-1">
                Back
              </Button>
              <Button onClick={handleVerify} disabled={isLoading} className="flex-1">
                {isLoading ? "Verifying..." : "Verify"}
              </Button>
            </div>
          </div>
        )}

        {step === "done" && (
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
              <span className="text-2xl">✓</span>
            </div>
            <div>
              <p className="font-medium text-neutral-900">{accountName}</p>
              <p className="text-sm text-neutral-500">Successfully linked to your workspace</p>
            </div>
            <Button onClick={handleClose} className="w-full">Done</Button>
          </div>
        )}

        {step === "already-linked" && (
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
              <span className="text-2xl">✓</span>
            </div>
            <div>
              <p className="font-medium text-neutral-900">{accountName}</p>
              <p className="text-sm text-neutral-500">This account is already linked</p>
            </div>
            <Button onClick={handleClose} className="w-full">Close</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
