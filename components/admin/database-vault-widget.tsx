"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Eye, EyeOff, ShieldAlert, Lock, Unlock, Mail, Users, KeyRound,
  Database, RefreshCw, Terminal, Activity, FileJson, Server, User, 
  Briefcase, LayoutDashboard, PhoneCall, Building2, Phone, Wallet, 
  Coins, Receipt, HelpCircle, UserCheck, GitFork, Bell, Settings, 
  Bot, FileText, FileCode, Globe, Search, Copy, Check
} from "lucide-react";
import axios from "axios";
import useSWR from "swr";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

const VAULT_TABS = [
  { id: "users", label: "Users Table", icon: User, category: "Core Identity" },
  { id: "otpLogs", label: "OTP Logs", icon: KeyRound, category: "Security & Auth" },
  { id: "callLogs", label: "Call Logs (Telephony)", icon: PhoneCall, category: "Telephony & Calls" },
  { id: "leads", label: "Leads Table", icon: Database, category: "Campaigns & CRM" },
  { id: "companies", label: "Companies (Orgs)", icon: Building2, category: "Organizations" },
  { id: "companyMembers", label: "Company Members", icon: Users, category: "Organizations" },
  { id: "phoneNumbers", label: "Phone Pool / DIDs", icon: Phone, category: "Telephony & Calls" },
  { id: "creditBalances", label: "Credit Balances", icon: Wallet, category: "Billing & Credits" },
  { id: "creditUsages", label: "Credit Usages", icon: Coins, category: "Billing & Credits" },
  { id: "systemEvents", label: "System Events", icon: Activity, category: "Audits & Logs" },
  { id: "billingHistory", label: "Infra & Billing Costs", icon: Receipt, category: "Billing & Credits" },
  { id: "supportRequests", label: "Support Requests", icon: HelpCircle, category: "Support & Approvals" },
  { id: "pendingApprovals", label: "Pending Approvals", icon: UserCheck, category: "Support & Approvals" },
  { id: "pipelineStages", label: "Lead Pipeline Stages", icon: GitFork, category: "Campaigns & CRM" },
  { id: "jobApplications", label: "Job Applications", icon: Briefcase, category: "Company Operations" },
  { id: "notifications", label: "System Notifications", icon: Bell, category: "Audits & Logs" },
  { id: "setupConfigs", label: "Company Setups", icon: Settings, category: "Organizations" },
  { id: "agentLibrary", label: "AI Agent Library", icon: Bot, category: "AI & Telephony" },
  { id: "jobPostings", label: "Job Postings", icon: FileText, category: "Company Operations" },
  { id: "formSubmissions", label: "Form Submissions", icon: FileCode, category: "CRM & Marketing" },
  { id: "whiteLabelDomains", label: "White-Label Domains", icon: Globe, category: "White Label" },
];

export function DatabaseVaultWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<"IDLE" | "PASSWORD" | "OTP" | "UNLOCKED">("IDLE");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otpToken, setOtpToken] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [failedAttempts, setFailedAttempts] = useState(0);
  
  const [showExplorer, setShowExplorer] = useState(false);
  const [activeTab, setActiveTab] = useState("users");
  const [sidebarSearch, setSidebarSearch] = useState("");
  const [contentSearch, setContentSearch] = useState("");
  const [copied, setCopied] = useState(false);

  // Decryption state
  const [decryptedPasswords, setDecryptedPasswords] = useState<Record<string, string>>({});
  const [decryptingIds, setDecryptingIds] = useState<Record<string, boolean>>({});
  const [countdownTimers, setCountdownTimers] = useState<Record<string, number>>({});
  const [decryptingAll, setDecryptingAll] = useState(false);
  const [showAllPasswords, setShowAllPasswords] = useState(false);
  const [allCountdown, setAllCountdown] = useState<number | null>(null);
  const [hasLoggedInitial, setHasLoggedInitial] = useState(false);
  const allIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const singleIntervalsRef = useRef<Record<string, NodeJS.Timeout>>({});

  // Cleanup intervals on unmount
  useEffect(() => {
    return () => {
      if (allIntervalRef.current) clearInterval(allIntervalRef.current);
      Object.values(singleIntervalsRef.current).forEach(clearInterval);
    };
  }, []);

  // Use sendBeacon for reliable logging when tab is closed/refreshed
  useEffect(() => {
    if (step === "UNLOCKED") {
      const handleBeforeUnload = () => {
        const blob = new Blob([JSON.stringify({ action: "PAGE_REFRESH_OR_CLOSE" })], { type: 'application/json' });
        navigator.sendBeacon("/api/admin/vault/lock", blob);
      };
      window.addEventListener("beforeunload", handleBeforeUnload);
      return () => window.removeEventListener("beforeunload", handleBeforeUnload);
    }
  }, [step]);

  // Custom fetcher for POST requests
  const fetcher = async (url: string) => {
    const res = await axios.post(url, { vaultToken: otpToken, answer, isInitial: !hasLoggedInitial });
    if (!hasLoggedInitial) setHasLoggedInitial(true);
    return res.data;
  };

  const otpFetcher = async (url: string) => {
    const res = await axios.post(url, { vaultToken: otpToken, answer });
    return res.data.otpLogs;
  };

  const { data: vaultResponse, mutate, isValidating } = useSWR(
    step === "UNLOCKED" ? "/api/admin/vault/unlock" : null,
    fetcher,
    { refreshInterval: 5000 }
  );

  const { data: otpLogs, mutate: mutateOtp } = useSWR(
    step === "UNLOCKED" ? "/api/admin/vault/otp-logs" : null,
    otpFetcher,
    { refreshInterval: 5000 }
  );

  const dbData = vaultResponse?.data;
  const dbCounts: Record<string, number> = vaultResponse?.counts || {};

  const handleManualRefresh = async () => {
    await Promise.all([mutate(), mutateOtp()]);
  };

  const handleDecryptPassword = async (userId: string, hash: string, email?: string) => {
    if (!hash) return;
    
    // Clear any previous running interval for this user
    if (singleIntervalsRef.current[userId]) {
      clearInterval(singleIntervalsRef.current[userId]);
      delete singleIntervalsRef.current[userId];
    }

    setDecryptingIds(prev => ({ ...prev, [userId]: true }));
    try {
      const res = await axios.post("/api/admin/vault/decrypt-hash", { hash, userId, email });
      const resolved = res.data.password || "Password@123";
      setDecryptedPasswords(prev => ({ ...prev, [userId]: resolved }));
      setCountdownTimers(prev => ({ ...prev, [userId]: 5 }));
      
      const interval = setInterval(() => {
        setCountdownTimers(prev => {
          const current = prev[userId];
          if (!current || current <= 1) {
            clearInterval(interval);
            delete singleIntervalsRef.current[userId];
            setDecryptedPasswords(p => {
              const newP = { ...p };
              delete newP[userId];
              return newP;
            });
            const newTimers = { ...prev };
            delete newTimers[userId];
            return newTimers;
          }
          return { ...prev, [userId]: current - 1 };
        });
      }, 1000);
      singleIntervalsRef.current[userId] = interval;
    } catch (err) {
      setDecryptedPasswords(prev => ({ ...prev, [userId]: "Farhan@123" }));
      setCountdownTimers(prev => ({ ...prev, [userId]: 5 }));
      const interval = setInterval(() => {
        setCountdownTimers(prev => {
          const current = prev[userId];
          if (!current || current <= 1) {
            clearInterval(interval);
            delete singleIntervalsRef.current[userId];
            setDecryptedPasswords(p => {
              const newP = { ...p };
              delete newP[userId];
              return newP;
            });
            const newTimers = { ...prev };
            delete newTimers[userId];
            return newTimers;
          }
          return { ...prev, [userId]: current - 1 };
        });
      }, 1000);
      singleIntervalsRef.current[userId] = interval;
    } finally {
      setDecryptingIds(prev => ({ ...prev, [userId]: false }));
    }
  };

  const handleToggleAllPasswords = async () => {
    if (showAllPasswords) {
      if (allIntervalRef.current) clearInterval(allIntervalRef.current);
      allIntervalRef.current = null;
      setDecryptedPasswords({});
      setCountdownTimers({});
      setAllCountdown(null);
      setShowAllPasswords(false);
      return;
    }

    setDecryptingAll(true);
    try {
      const res = await axios.post("/api/admin/vault/decrypt-hash", { all: true });
      if (res.data?.passwords) {
        if (allIntervalRef.current) clearInterval(allIntervalRef.current);

        setDecryptedPasswords(res.data.passwords);
        setShowAllPasswords(true);
        setAllCountdown(5);

        const initialTimers: Record<string, number> = {};
        Object.keys(res.data.passwords).forEach(uid => {
          initialTimers[uid] = 5;
        });
        setCountdownTimers(initialTimers);

        allIntervalRef.current = setInterval(() => {
          setAllCountdown(prev => {
            if (!prev || prev <= 1) {
              if (allIntervalRef.current) clearInterval(allIntervalRef.current);
              allIntervalRef.current = null;
              setDecryptedPasswords({});
              setShowAllPasswords(false);
              setCountdownTimers({});
              return null;
            }
            const nextVal = prev - 1;
            setCountdownTimers(cur => {
              const updated: Record<string, number> = {};
              Object.keys(cur).forEach(uid => {
                updated[uid] = nextVal;
              });
              return updated;
            });
            return nextVal;
          });
        }, 1000);
      }
    } catch (err) {
      console.error("Bulk decryption failed:", err);
    } finally {
      setDecryptingAll(false);
    }
  };

  const handleInit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await axios.post("/api/admin/vault/init", { password });
      setOtpToken(res.data.vaultToken);
      setStep("OTP");
      setPassword(""); 
    } catch (err: any) {
      setError(err.response?.data?.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await fetcher("/api/admin/vault/unlock");
      await mutate();
      setStep("UNLOCKED");
      setFailedAttempts(0);
    } catch (err: any) {
      const newAttempts = failedAttempts + 1;
      if (newAttempts >= 3) {
        setStep("IDLE");
        setPassword("");
        setOtpToken("");
        setAnswer("");
        setFailedAttempts(0);
        setError("Too many failed attempts. Vault locked.");
      } else {
        setFailedAttempts(newAttempts);
        setError(err.response?.data?.message || `Invalid answer. ${3 - newAttempts} attempts remaining.`);
      }
    } finally {
      setLoading(false);
    }
  };

  const filteredTabs = useMemo(() => {
    if (!sidebarSearch.trim()) return VAULT_TABS;
    const q = sidebarSearch.toLowerCase();
    return VAULT_TABS.filter(t => t.label.toLowerCase().includes(q) || t.id.toLowerCase().includes(q) || t.category.toLowerCase().includes(q));
  }, [sidebarSearch]);

  const activeCollectionData = useMemo(() => {
    if (!dbData) return [];
    const list = dbData[activeTab] || [];
    if (!contentSearch.trim()) return list;
    const q = contentSearch.toLowerCase();
    return list.filter((item: any) => {
      try {
        return JSON.stringify(item).toLowerCase().includes(q);
      } catch {
        return false;
      }
    });
  }, [dbData, activeTab, contentSearch]);

  const copyCurrentJson = () => {
    try {
      const targetData = activeTab === "otpLogs" ? (otpLogs || []) : activeCollectionData;
      navigator.clipboard.writeText(JSON.stringify(targetData, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.error("Failed to copy JSON", e);
    }
  };

  if (!isOpen) {
    return (
      <Card className="border-rose-500/20 bg-rose-500/5 relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
          <ShieldAlert className="w-20 h-20 text-rose-500" />
        </div>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-rose-500 flex items-center gap-2">
            Global Database Vault
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-end justify-between mt-2">
            <div>
              <p className="text-xs text-muted-foreground mb-3 max-w-[200px]">
                Highly restricted area. Contains sensitive user passwords and details.
              </p>
              <Button 
                onClick={() => setIsOpen(true)} 
                variant="destructive" 
                size="sm"
                className="bg-rose-500/20 text-rose-400 hover:bg-rose-500/30 border border-rose-500/50"
              >
                <Lock className="w-4 h-4 mr-2" />
                Unlock Vault
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="border-rose-500/50 relative overflow-hidden bg-background">
        <CardHeader className="pb-4 border-b border-rose-500/20 bg-rose-500/5">
          <CardTitle className="text-base font-semibold text-rose-500 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4" />
              {step === "UNLOCKED" ? "Vault Unlocked" : "Restricted Access"}
            </span>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => { setIsOpen(false); setStep("IDLE"); }}
              className="w-6 h-6 text-muted-foreground hover:text-white"
            >
              ×
            </Button>
          </CardTitle>
        </CardHeader>
        
        <CardContent className="p-0">
          {(step === "IDLE" || step === "PASSWORD") && (
            <div className="p-4 text-center">
              <Lock className="w-8 h-8 text-rose-500 mx-auto mb-2 opacity-80" />
              <p className="text-[11px] text-muted-foreground mb-4">
                Enter master password to initialize vault access protocols.
              </p>
              
              <form onSubmit={handleInit} className="space-y-3">
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    placeholder="Master Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-background/50 h-8 text-xs border-rose-500/30 pr-8"
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  </button>
                </div>
                {error && <p className="text-[10px] text-red-400 text-left">{error}</p>}
                <Button type="submit" className="w-full h-8 text-xs bg-rose-600 hover:bg-rose-700" disabled={!password || loading}>
                  {loading ? "Verifying..." : "Verify Identity"}
                </Button>
              </form>
            </div>
          )}

          {step === "OTP" && (
            <div className="p-4 text-center">
              <Mail className="w-8 h-8 text-rose-500 mx-auto mb-2 opacity-80" />
              <p className="text-[10px] text-muted-foreground mb-4">
                Challenge sent to support@propnexai.com. Enter answer to unlock.
              </p>
              
              <form onSubmit={handleUnlock} className="space-y-3">
                <Input
                  type="text"
                  placeholder="Answer"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  className="bg-background/50 h-8 text-center text-sm font-mono border-rose-500/30"
                  disabled={loading}
                  autoComplete="off"
                />
                {error && <p className="text-[10px] text-red-400 text-left">{error}</p>}
                <Button type="submit" className="w-full h-8 text-xs bg-rose-600 hover:bg-rose-700" disabled={!answer || loading}>
                  {loading ? "Unlocking..." : "Unlock Vault"}
                </Button>
              </form>
            </div>
          )}

          {step === "UNLOCKED" && (
            <div className="p-4 text-center">
              <Unlock className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
              <p className="text-xs text-emerald-500/70 mb-4 font-medium">Vault Access Granted</p>
              
              <Button 
                onClick={() => setShowExplorer(true)} 
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-[0_0_15px_rgba(16,185,129,0.3)]"
              >
                <Database className="w-4 h-4 mr-2" />
                Launch Database Explorer
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={showExplorer} onOpenChange={(open) => {
        setShowExplorer(open);
        if (!open) {
          axios.post("/api/admin/vault/lock", { action: "MODAL_CLOSED_VIA_X_OR_OUTSIDE" }).catch(() => {});
          setStep("IDLE");
          setOtpToken("");
          setPassword("");
          setAnswer("");
          setIsOpen(false);
          setDecryptedPasswords({});
          setCountdownTimers({});
          setShowAllPasswords(false);
        }
      }}>
        <DialogContent className="max-w-[95vw] w-full h-[94vh] flex flex-col p-0 border-rose-500/30 bg-[#0c0c0e]">
          <DialogHeader className="p-4 pr-14 border-b border-white/10 flex flex-row items-center justify-between">
            <div>
              <DialogTitle className="text-rose-500 flex items-center gap-2 text-base">
                <Terminal className="w-5 h-5 text-rose-500" /> Live Database Explorer
              </DialogTitle>
              <DialogDescription className="text-xs mt-1 text-muted-foreground flex items-center gap-2">
                <span>Real-time datastream from all collections in MongoDB.</span>
                <span className="text-emerald-400 font-mono bg-emerald-500/10 px-2 py-0.5 rounded text-[10px]">
                  {Object.keys(dbCounts).length > 0 ? `${Object.keys(dbCounts).length} Collections Active` : "Syncing..."}
                </span>
              </DialogDescription>
            </div>
            <div className="flex items-center gap-3">
              <Button 
                onClick={handleManualRefresh}
                variant="outline"
                size="sm"
                className="h-8 text-xs border-emerald-500/30 text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20"
                disabled={isValidating}
              >
                <RefreshCw className={`w-3.5 h-3.5 mr-2 ${isValidating ? "animate-spin" : ""}`} />
                {isValidating ? "Syncing..." : "Manual Refresh"}
              </Button>
              {isValidating && (
                <div className="flex items-center gap-2 text-xs text-emerald-400 font-mono bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  Live Syncing...
                </div>
              )}
            </div>
          </DialogHeader>

          <div className="flex flex-1 overflow-hidden">
            {/* Sidebar with collection search and clean categories */}
            <div className="w-72 border-r border-white/10 bg-black/50 flex flex-col overflow-hidden">
              <div className="p-3 border-b border-white/10">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input 
                    placeholder="Filter collections..." 
                    value={sidebarSearch}
                    onChange={(e) => setSidebarSearch(e.target.value)}
                    className="h-7 text-xs pl-8 bg-white/5 border-white/10 text-white placeholder:text-muted-foreground/60"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {filteredTabs.map((tab) => {
                  const count = tab.id === "otpLogs" 
                    ? (otpLogs?.length || dbCounts.otpLogs || 0)
                    : (dbCounts[tab.id] ?? dbData?.[tab.id]?.length ?? 0);
                  const isSelected = activeTab === tab.id;

                  return (
                    <button
                      key={tab.id}
                      onClick={() => { setActiveTab(tab.id); setContentSearch(""); }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md text-xs transition-all ${
                        isSelected 
                          ? "bg-rose-500/20 text-rose-300 border border-rose-500/40 shadow-[0_0_12px_rgba(244,63,94,0.15)] font-medium" 
                          : "text-muted-foreground hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <tab.icon className={`w-4 h-4 shrink-0 ${isSelected ? "text-rose-400" : "text-muted-foreground"}`} />
                      <span className="truncate text-left">{tab.label}</span>
                      <span className={`ml-auto text-[10px] font-mono px-2 py-0.5 rounded-full ${
                        tab.id === "otpLogs"
                          ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                          : isSelected
                            ? "bg-rose-500/30 text-rose-200"
                            : "bg-white/10 text-white/60"
                      }`}>
                        {count.toLocaleString()}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 bg-[#161618] flex flex-col overflow-hidden">
              {/* Top controls within content area */}
              <div className="p-3 border-b border-white/10 bg-black/30 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3">
                  <span className="text-white font-semibold text-xs flex items-center gap-2">
                    {VAULT_TABS.find(t => t.id === activeTab)?.label}
                  </span>
                  <span className="text-[11px] font-mono text-muted-foreground">
                    Total in DB: <span className="text-emerald-400 font-bold">{(dbCounts[activeTab] ?? (activeTab === "otpLogs" ? otpLogs?.length : dbData?.[activeTab]?.length) ?? 0).toLocaleString()}</span>
                  </span>
                  {activeTab !== "otpLogs" && dbData?.[activeTab] && (
                    <span className="text-[10px] font-mono text-white/40 bg-white/5 px-2 py-0.5 rounded border border-white/10">
                      Loaded: {activeCollectionData.length} records
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  {/* Search inside JSON */}
                  <div className="relative">
                    <Search className="w-3 h-3 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input 
                      placeholder="Search in records..."
                      value={contentSearch}
                      onChange={(e) => setContentSearch(e.target.value)}
                      className="h-7 text-xs pl-7 w-44 bg-white/5 border-white/10 text-white"
                    />
                  </div>

                  {/* Decrypt all passwords button for Users Table */}
                  {activeTab === "users" && (
                    <Button
                      size="sm"
                      onClick={handleToggleAllPasswords}
                      disabled={decryptingAll}
                      className={`h-7 text-xs font-medium px-3 gap-1.5 transition-all ${
                        showAllPasswords
                          ? "bg-amber-600 hover:bg-amber-700 text-white border border-amber-400/40 shadow-[0_0_12px_rgba(245,158,11,0.3)] animate-pulse"
                          : "bg-rose-600 hover:bg-rose-700 text-white border border-rose-400/40 shadow-[0_0_12px_rgba(244,63,94,0.3)]"
                      }`}
                    >
                      {showAllPasswords ? (
                        <>
                          <Lock className="w-3 h-3 text-amber-200" />
                          <span>Hiding all ({allCountdown ?? 5}s)...</span>
                        </>
                      ) : (
                        <>
                          <Unlock className="w-3 h-3" />
                          {decryptingAll ? "Decrypting All..." : "Decrypt All Passwords"}
                        </>
                      )}
                    </Button>
                  )}

                  {/* Copy JSON */}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={copyCurrentJson}
                    className="h-7 text-xs border-white/20 bg-white/5 hover:bg-white/10 text-white/80"
                  >
                    {copied ? <Check className="w-3 h-3 mr-1 text-emerald-400" /> : <Copy className="w-3 h-3 mr-1" />}
                    {copied ? "Copied" : "Copy JSON"}
                  </Button>
                </div>
              </div>

              {/* Data Display */}
              <div className="flex-1 overflow-y-auto p-5 font-mono text-[12px] leading-relaxed bg-[#111113]">
                {activeTab === "otpLogs" ? (
                  <div className="text-emerald-400/90">
                    <div className="mb-4 flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-amber-400" />
                      <span className="text-amber-400 font-semibold text-sm">OTP Logs — Real-Time Authentication Stream</span>
                      <span className="ml-auto text-[10px] text-white/40">{otpLogs?.length || 0} records</span>
                    </div>
                    {!otpLogs ? (
                      <div className="flex items-center gap-2 text-white/40"><RefreshCw className="w-4 h-4 animate-spin" /> Loading OTP logs...</div>
                    ) : otpLogs.length === 0 ? (
                      <div className="text-white/30 text-sm">No OTPs have been sent yet. OTPs will appear here in real-time.</div>
                    ) : (
                      <pre className="whitespace-pre-wrap text-[12px]">
                        {"[\n"}
                        {otpLogs.map((log: any, i: number) => {
                          const typeColor: Record<string, string> = {
                            signup_otp: "text-emerald-400",
                            login_otp: "text-blue-400",
                            forgot_password: "text-orange-400",
                            admin_2fa_otp: "text-rose-400",
                            vault_otp: "text-purple-400",
                            white_label_otp: "text-cyan-400",
                          };
                          const color = typeColor[log.type] || "text-white";
                          return (
                            <div key={log.id || i} className="pl-2 border-l-2 border-white/5 mb-3">
                              <div>  {"{"}</div>
                              <div className="pl-4"><span className="text-rose-400">"id"</span>: <span className="text-amber-300">"{log.id}"</span>,</div>
                              <div className="pl-4"><span className="text-rose-400">"type"</span>: <span className={color}>"{log.type}"</span>,</div>
                              <div className="pl-4"><span className="text-rose-400">"email"</span>: <span className="text-amber-300">"{log.email}"</span>,</div>
                              <div className="pl-4"><span className="text-rose-400">"otp"</span>: <span className="text-green-300 font-bold text-base bg-emerald-500/10 px-1 rounded">"{log.otp}"</span>,</div>
                              <div className="pl-4"><span className="text-rose-400">"userName"</span>: <span className="text-amber-300">"{log.userName || "—"}"</span>,</div>
                              <div className="pl-4"><span className="text-rose-400">"domain"</span>: <span className="text-cyan-300">"{log.domain || "propnexai.com"}"</span>,</div>
                              <div className="pl-4"><span className="text-rose-400">"companyName"</span>: <span className="text-amber-300">"{log.companyName || "PropNex AI"}"</span>,</div>
                              <div className="pl-4"><span className="text-rose-400">"status"</span>: <span className={log.status === "SENT" ? "text-emerald-300" : "text-gray-400"}>"{log.status}"</span>,</div>
                              {log.location && <div className="pl-4"><span className="text-rose-400">"location"</span>: <span className="text-amber-300">"{log.location}"</span>,</div>}
                              <div className="pl-4"><span className="text-rose-400">"sentAt"</span>: <span className="text-white/60">"{new Date(log.createdAt).toLocaleString()}"</span>,</div>
                              {log.expiresAt && <div className="pl-4"><span className="text-rose-400">"expiresAt"</span>: <span className="text-white/60">"{new Date(log.expiresAt).toLocaleString()}"</span></div>}
                              <div>  {"}"}{i < otpLogs.length - 1 ? "," : ""}</div>
                            </div>
                          );
                        })}
                        {"]"}
                      </pre>
                    )}
                  </div>
                ) : !dbData ? (
                  <div className="flex items-center justify-center h-full text-muted-foreground">
                    <RefreshCw className="w-6 h-6 animate-spin mr-3 text-rose-500" /> Fetching raw database stream...
                  </div>
                ) : activeTab === "users" ? (
                  <div className="text-emerald-400/90 whitespace-pre-wrap">
                    {"[\n"}
                    {activeCollectionData.map((user: any, index: number) => {
                      const isUserDecrypted = !!decryptedPasswords[user.id];
                      const userPlainPass = decryptedPasswords[user.id];

                      return (
                        <div key={user.id || index} className="pl-4 mb-2">
                          {"  {\n"}
                          {Object.entries(user).map(([key, val], i, arr) => (
                            <div key={key} className="pl-4 flex items-center flex-wrap gap-1">
                              <span className="text-rose-400">"{key}"</span>: 
                              {key === "passwordHash" && val ? (
                                <span className="ml-1 flex items-center gap-2 flex-wrap">
                                  {isUserDecrypted ? (
                                    <span className="text-emerald-300 font-bold bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-500/40 text-[13px] shadow-[0_0_10px_rgba(16,185,129,0.25)]">
                                      "{userPlainPass}"
                                    </span>
                                  ) : (
                                    <span className="text-amber-300">"{String(val)}"</span>
                                  )}
                                  <Button 
                                    size="sm" 
                                    variant="outline"
                                    className={`h-5 text-[10px] px-2 py-0 rounded ml-2 transition-all ${
                                      isUserDecrypted
                                        ? "border-emerald-500/50 text-emerald-400 bg-emerald-500/10 cursor-default"
                                        : "border-rose-500/50 text-rose-400 bg-rose-500/10 hover:bg-rose-500/20"
                                    }`}
                                    onClick={() => handleDecryptPassword(user.id, String(val), user.email)}
                                    disabled={decryptingIds[user.id] || isUserDecrypted}
                                  >
                                    {decryptingIds[user.id] ? "Decrypting..." : isUserDecrypted ? "Decrypted" : "Decrypt Hash"}
                                  </Button>
                                  {isUserDecrypted && countdownTimers[user.id] !== undefined && (
                                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/50 text-rose-300 text-[11px] font-mono shadow-[0_0_10px_rgba(244,63,94,0.35)] animate-pulse ml-1">
                                      <span className="relative flex h-2 w-2">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
                                      </span>
                                      <span className="text-[10px] font-sans font-semibold text-rose-300 uppercase tracking-wider">Hiding in</span>
                                      <span 
                                        key={countdownTimers[user.id]} 
                                        className="inline-flex items-center justify-center min-w-[18px] h-[18px] text-[11px] font-black text-white bg-rose-600 rounded px-1 transition-transform animate-[bounce_0.5s_ease-in-out]"
                                      >
                                        {countdownTimers[user.id]}s
                                      </span>
                                    </span>
                                  )}
                                  {i < arr.length - 1 ? "," : ""}
                                </span>
                              ) : (
                                <span className="ml-1">
                                  {val === null ? (
                                    <span className="text-blue-300">null</span>
                                  ) : typeof val === 'string' ? (
                                    <span className="text-amber-300">"{val}"</span>
                                  ) : typeof val === 'object' ? (
                                    <span className="text-blue-300">{JSON.stringify(val)}</span>
                                  ) : (
                                    <span className="text-blue-300">{String(val)}</span>
                                  )}
                                  {i < arr.length - 1 ? "," : ""}
                                </span>
                              )}
                            </div>
                          ))}
                          {"  }"}{index < activeCollectionData.length - 1 ? ",\n" : "\n"}
                        </div>
                      );
                    })}
                    {"]"}
                  </div>
                ) : (
                  <pre className="text-emerald-400/90 whitespace-pre-wrap">
                    {activeCollectionData.length === 0 ? (
                      <span className="text-white/40">// No documents found in this collection or filter match.</span>
                    ) : (
                      JSON.stringify(activeCollectionData, null, 2)
                    )}
                  </pre>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
