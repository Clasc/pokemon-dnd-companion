"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useToast } from "@/components/shared/Toast";
import { useAuth } from "./AuthContext";
import { LoginScreen } from "./LoginScreen";
import { LoadingScreen } from "./LoadingScreen";
import { SetupScreen } from "./SetupScreen";
import { ImportLocalSaveSheet } from "./ImportLocalSaveSheet";

function CloudSyncToastWatcher() {
  const { externalUpdateCount } = useAuth();
  const { showToast } = useToast();
  const prevRef = useRef(externalUpdateCount);

  useEffect(() => {
    if (externalUpdateCount > prevRef.current) {
      showToast("Synced changes from another device", { variant: "info" });
    }
    prevRef.current = externalUpdateCount;
  }, [externalUpdateCount, showToast]);

  return null;
}

export function AuthGate({ children }: { children: ReactNode }) {
  const { status, user, syncStatus } = useAuth();

  if (status === "unconfigured") return <SetupScreen />;
  if (status === "loading") return <LoadingScreen />;
  if (status !== "signed-in" || !user) return <LoginScreen />;
  if (syncStatus === "loading") return <LoadingScreen label="Loading your cloud save…" />;

  return (
    <>
      <CloudSyncToastWatcher />
      <ImportLocalSaveSheet />
      {children}
    </>
  );
}
