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
import { startLink, verifyLink } from "@/lib/inboxApi";
import { toast } from "sonner";

type Step = "phone" | "code" | "done";

interface LinkAccountModalProps {
  workspaceId: string;
  isOpen: boolean;
  onClose: () => void;
}

export function LinkAccountModal({ workspaceId, isOpen, onClose }: LinkAccountModalProps) {
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [needs2fa, setNeeds2fa] = useState(false);
  const [accountName, setAccountName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const resetState = () => {
    setStep("phone");
    setPhone("");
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
      setError(axiosErr.response?.data?.detail || "Failed to send code. Check the phone number.");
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
      if (axiosErr.response?.status === 428) {
        setNeeds2fa(true);
        setError("This account has 2FA enabled. Please enter your password below.");
      } else {
        setError(axiosErr.response?.data?.detail || "Invalid code. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) handleClose(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Link Telegram Account</DialogTitle>
        </DialogHeader>

        {step === "phone" && (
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

        {step === "code" && (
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
      </DialogContent>
    </Dialog>
  );
}
