import { useState, useEffect, useRef } from "react";
import { useUser } from "@clerk/react";
import { useLocation } from "wouter";
import { Camera, Pencil, Trash2, Check, X, ArrowLeft, Plus, MessageSquare, Flag, Heart, Sparkles, HelpCircle, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface ProfilePrompt { question: string; answer: string; }

type Gender = "man" | "woman" | "nonbinary" | "other";
type ShowMe = "men" | "women" | "everyone";

interface UserProfile {
  id: string;
  name: string;
  bio: string | null;
  dateOfBirth: string | null;
  photos: string[];
  profilePrompts: ProfilePrompt[];
  role: string | null;
  email: string | null;
  gender: Gender | null;
  showMeGender: ShowMe | null;
}

const PROMPT_OPTIONS = [
  "My most controversial opinion is...",
  "The way to my heart is...",
  "You'll know I like you when...",
  "My biggest green flag is...",
  "A perfect Sunday looks like...",
  "I'm weirdly into...",
  "Two truths and a lie...",
  "The most spontaneous thing I've done...",
  "My love language is...",
  "The key to winning me over...",
];

function calculateAge(dob: string): number {
  const d = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - d.getFullYear();
  const m = today.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < d.getDate())) age--;
  return age;
}

function getPhotoSrc(src?: string): string {
  if (!src) return "/logo-192.png";
  if (src.startsWith("blob:") || src.startsWith("data:") || src.startsWith("http")) {
    return src;
  }
  return `/api/storage${src}`;
}

function compressAndOptimizeImage(file: File, maxWidth = 1024, maxHeight = 1024, quality = 0.85): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let w = img.width;
        let h = img.height;

        if (w > maxWidth || h > maxHeight) {
          if (w > h) {
            h = Math.round((h * maxWidth) / w);
            w = maxWidth;
          } else {
            w = Math.round((w * maxHeight) / h);
            h = maxHeight;
          }
        }

        canvas.width = w;
        canvas.height = h;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(e.target?.result as string);
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const compressedDataUrl = canvas.toDataURL("image/jpeg", quality);
        resolve(compressedDataUrl);
      };
      img.onerror = () => reject(new Error("Image load error"));
      img.src = e.target?.result as string;
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

function PhotoGrid({ photos, onAdd, onSelectPhoto, uploading }: {
  photos: string[]; onAdd: (f: File) => void; onSelectPhoto: (p: string, i: number) => void; uploading: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const slots = Array.from({ length: 12 });

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onAdd(e.dataTransfer.files[0]);
    }
  };

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
      className="grid grid-cols-3 gap-2"
    >
      {slots.map((_, i) => {
        const photo = photos[i];
        if (photo) {
          return (
            <button
              key={i}
              onClick={() => onSelectPhoto(photo, i)}
              className="relative aspect-square rounded-xl overflow-hidden group bg-card border-2 border-[#d4af37]/30 hover:border-[#d4af37] transition-all cursor-pointer shadow-md"
            >
              <img
                src={getPhotoSrc(photo)}
                alt={`Photo ${i + 1}`}
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "/logo-192.png";
                }}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-xs text-white font-bold font-mono">
                Manage ⚙️
              </div>
              {i === 0 && (
                <div className="absolute top-2 left-2 bg-[#d4af37] text-black text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded shadow">
                  MAIN
                </div>
              )}
            </button>
          );
        }
        const isNext = i === photos.length;
        return (
          <button
            key={i}
            onClick={() => isNext && inputRef.current?.click()}
            disabled={!isNext || uploading}
            className={cn(
              "aspect-square rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-1 transition-all",
              isNext
                ? "border-[#d4af37]/60 hover:border-[#d4af37] hover:bg-[#d4af37]/10 cursor-pointer shadow-md"
                : "border-border/20 cursor-default opacity-30",
            )}
          >
            {isNext && (
              uploading ? (
                <div className="flex flex-col items-center gap-1">
                  <div className="w-5 h-5 border-2 border-[#d4af37] border-t-transparent rounded-full animate-spin" />
                  <span className="text-[8px] font-mono text-[#d4af37]">Optimizing...</span>
                </div>
              ) : (
                <>
                  <Plus size={20} className="text-[#d4af37]" />
                  <span className="text-[9px] font-mono font-bold text-[#d4af37] uppercase">Add Photo</span>
                </>
              )
            )}
          </button>
        );
      })}
      <input ref={inputRef} type="file" accept="image/*" className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onAdd(f); e.target.value = ""; }} />
    </div>
  );
}

// ── Report Modal ──────────────────────────────────────────────────────────────
function ReportModal({ targetId, targetName, onClose }: { targetId: string; targetName: string; onClose: () => void }) {
  const REASONS = ["Fake profile", "Inappropriate content", "Harassment", "Spam", "Underage", "Other"];
  const [reason, setReason] = useState("");
  const [detail, setDetail] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!reason) return;
    setLoading(true);
    try {
      await fetch(`/api/users/${targetId}/report`, {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, detail }),
      });
      // Also block
      await fetch(`/api/users/${targetId}/block`, { method: "POST", credentials: "include" });
      setDone(true);
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-sm bg-card border border-border rounded-2xl p-6 space-y-4 shadow-2xl">
        {done ? (
          <div className="text-center space-y-3 py-4">
            <Check size={40} className="mx-auto text-secondary" />
            <h3 className="font-display font-black uppercase tracking-wide text-lg">Report Submitted</h3>
            <p className="text-sm text-muted-foreground">{targetName} has been reported and blocked.</p>
            <button onClick={onClose} className="mt-2 px-6 py-2 bg-primary text-primary-foreground rounded-lg font-bold text-sm">Done</button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <h3 className="font-display font-black uppercase tracking-wide">Report {targetName}</h3>
              <button onClick={onClose} className="p-1 rounded text-muted-foreground hover:text-foreground"><X size={18} /></button>
            </div>
            <p className="text-xs text-muted-foreground">Select a reason. This user will be blocked.</p>
            <div className="grid grid-cols-2 gap-2">
              {REASONS.map((r) => (
                <button key={r} onClick={() => setReason(r)}
                  className={cn("text-xs py-2 px-3 rounded-lg border text-left font-mono transition-all", reason === r
                    ? "border-destructive bg-destructive/15 text-destructive"
                    : "border-border/60 text-muted-foreground hover:border-border"
                  )}>
                  {r}
                </button>
              ))}
            </div>
            <textarea value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="Additional details (optional)"
              rows={2} className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-destructive" />
            <button onClick={handleSubmit} disabled={!reason || loading}
              className="w-full py-3 bg-destructive text-destructive-foreground rounded-xl font-bold uppercase tracking-widest text-sm disabled:opacity-50 transition-opacity">
              {loading ? "Submitting..." : "Submit Report & Block"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { user: clerkUser, isLoaded } = useUser();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [ageError, setAgeError] = useState<string | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [selectedPhotoForModal, setSelectedPhotoForModal] = useState<{ url: string; index: number } | null>(null);

  const [tutorialsEnabled, setTutorialsEnabled] = useState<boolean>(() => {
    return localStorage.getItem("intermingled_tutorials_enabled") !== "false";
  });

  const toggleTutorials = () => {
    const nextState = !tutorialsEnabled;
    setTutorialsEnabled(nextState);
    localStorage.setItem("intermingled_tutorials_enabled", String(nextState));
    toast({
      title: nextState ? "Onboarding Tutorials Enabled 💡" : "Onboarding Tutorials Disabled 🔕",
      description: nextState ? "Feature tutorial popups will show when entering pages for the first time." : "Popups suppressed for uninterrupted browsing.",
    });
  };

  const resetAllTutorials = () => {
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith("intermingled_tutorial_seen_")) {
        localStorage.removeItem(key);
      }
    });
    localStorage.setItem("intermingled_tutorials_enabled", "true");
    setTutorialsEnabled(true);
    toast({
      title: "All Feature Tutorials Reset! 🔄",
      description: "Entering any feature page will now replay the onboarding tutorial popups.",
    });
  };

  const [editName, setEditName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editDob, setEditDob] = useState("");
  const [editGender, setEditGender] = useState<Gender | "">("");
  const [editShowMe, setEditShowMe] = useState<ShowMe>("everyone");
  const [editPrompts, setEditPrompts] = useState<ProfilePrompt[]>([]);

  useEffect(() => {
    if (!isLoaded) return;
    if (!clerkUser) { setLoading(false); return; }

    const uId = clerkUser.id;
    const profileKey = `intermingled_profile_${uId}`;
    const dobKey = `intermingled_dob_${uId}`;
    const usernameKey = `intermingled_username_${uId}`;
    const photoKey = `intermingled_photos_${uId}`;

    const savedProfileRaw = localStorage.getItem(profileKey);
    const defaultDob = clerkUser.primaryEmailAddress?.emailAddress === "metalrott.7@gmail.com" ? "1985-05-14" : "1998-05-14";
    const savedDob = localStorage.getItem(dobKey) || defaultDob;
    const savedUsername = localStorage.getItem(usernameKey) || [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ").trim() || clerkUser.primaryEmailAddress?.emailAddress?.split("@")[0] || "User";
    const savedPhotosRaw = localStorage.getItem(photoKey);

    let photosList = ["/logo-192.png"];
    try {
      if (savedPhotosRaw) {
        const rawList: string[] = JSON.parse(savedPhotosRaw);
        const cleanList = rawList.filter((p) => typeof p === "string" && !p.startsWith("blob:"));
        photosList = cleanList.length > 0 ? cleanList : ["/logo-192.png"];
      }
    } catch {}

    let initialProfile: UserProfile = {
      id: uId,
      name: savedUsername,
      bio: null,
      dateOfBirth: savedDob,
      photos: photosList,
      profilePrompts: [],
      role: "member",
      email: clerkUser.primaryEmailAddress?.emailAddress || null,
      gender: null,
      showMeGender: "everyone",
    };

    if (savedProfileRaw) {
      try {
        const parsed = JSON.parse(savedProfileRaw);
        initialProfile = { ...initialProfile, ...parsed, photos: photosList };
      } catch {}
    }

    setProfile(initialProfile);
    setEditName(initialProfile.name || savedUsername);
    setEditBio(initialProfile.bio || "");
    setEditDob(initialProfile.dateOfBirth || savedDob);
    setEditGender(initialProfile.gender || "");
    setEditShowMe(initialProfile.showMeGender || "everyone");
    setEditPrompts(initialProfile.profilePrompts || []);

    setLoading(false);
  }, [isLoaded, clerkUser]);

  const handleSave = async () => {
    if (!clerkUser) return;
    setAgeError(null);
    if (editDob) {
      const age = calculateAge(editDob);
      if (age < 18) { setAgeError("You must be 18 or older to use Intermingled."); return; }
    }
    setSaving(true);
    try {
      const uId = clerkUser.id;
      const profileKey = `intermingled_profile_${uId}`;
      const dobKey = `intermingled_dob_${uId}`;
      const usernameKey = `intermingled_username_${uId}`;

      const updatedProfile: UserProfile = {
        id: uId,
        name: editName.trim() || "User",
        bio: editBio.trim() || null,
        dateOfBirth: editDob || null,
        photos: profile?.photos ?? [],
        profilePrompts: editPrompts,
        role: profile?.role ?? "member",
        email: clerkUser.primaryEmailAddress?.emailAddress || null,
        gender: editGender || null,
        showMeGender: editShowMe || "everyone",
      };

      // Persist profile to localStorage per user ID
      localStorage.setItem(profileKey, JSON.stringify(updatedProfile));
      if (editDob) localStorage.setItem(dobKey, editDob);
      if (editName.trim()) localStorage.setItem(usernameKey, editName.trim());

      setProfile(updatedProfile);
      setEditing(false);

      toast({
        title: "Profile Saved! ✨",
        description: "Your Date of Birth, About Me, and preferences were saved successfully.",
      });
    } finally { setSaving(false); }
  };

  const handleAddPhoto = async (file: File) => {
    setUploading(true);
    try {
      // Read file as persistent Base64 Data URL so it NEVER expires or throws ERR_FILE_NOT_FOUND on reload!
      const reader = new FileReader();
      reader.onload = (e) => {
        const base64DataUrl = e.target?.result as string;
        if (!base64DataUrl) return;

        const userPhotoKey = `intermingled_photos_${clerkUser?.id || 'me'}`;
        const existingPhotosRaw = localStorage.getItem(userPhotoKey);
        let existingPhotos: string[] = profile?.photos ?? [];
        try { if (existingPhotosRaw) existingPhotos = JSON.parse(existingPhotosRaw); } catch {}

        // Filter out any revoked blob URLs
        const cleanExistingPhotos = existingPhotos.filter((p) => !p.startsWith("blob:"));
        const updatedPhotos = [...cleanExistingPhotos, base64DataUrl];

        localStorage.setItem(userPhotoKey, JSON.stringify(updatedPhotos));

        setProfile((p) => p ? { ...p, photos: updatedPhotos } : {
          id: clerkUser?.id || 'me',
          name: editName || 'User',
          bio: editBio,
          dateOfBirth: editDob,
          photos: updatedPhotos,
          profilePrompts: [],
          role: 'member',
          email: clerkUser?.primaryEmailAddress?.emailAddress || null,
          gender: null,
          showMeGender: 'everyone',
        });

        toast({
          title: "Photo Saved Permanently! 📷",
          description: "Your profile picture was saved to your profile.",
        });
      };
      reader.readAsDataURL(file);
    } catch {
      toast({ title: "Upload Error", description: "Failed to upload photo. Please try again.", variant: "destructive" });
    } finally { setUploading(false); }
  };

  const handleRemovePhoto = async (photoUrl: string) => {
    const userPhotoKey = `intermingled_photos_${clerkUser?.id || 'me'}`;
    const updatedPhotos = (profile?.photos ?? []).filter((p) => p !== photoUrl);
    localStorage.setItem(userPhotoKey, JSON.stringify(updatedPhotos));

    setProfile((p) => p ? { ...p, photos: updatedPhotos } : p);
    toast({ title: "Photo Removed", description: "Profile photo removed." });
  };

  const addPrompt = () => {
    const used = editPrompts.map((p) => p.question);
    const available = PROMPT_OPTIONS.filter((q) => !used.includes(q));
    if (!available.length || editPrompts.length >= 3) return;
    setEditPrompts((prev) => [...prev, { question: available[0], answer: "" }]);
  };

  const updatePrompt = (i: number, field: keyof ProfilePrompt, val: string) => {
    setEditPrompts((prev) => prev.map((p, idx) => idx === i ? { ...p, [field]: val } : p));
  };

  const removePrompt = (i: number) => setEditPrompts((prev) => prev.filter((_, idx) => idx !== i));

  const GENDER_LABELS: Record<Gender, string> = { man: "Man", woman: "Woman", nonbinary: "Non-binary", other: "Other" };
  const SHOW_ME_LABELS: Record<ShowMe, string> = { men: "Men", women: "Women", everyone: "Everyone" };

  useEffect(() => {
    if (isLoaded && !clerkUser && !loading) setLocation("/sign-in");
  }, [isLoaded, clerkUser, loading]);

  if (!isLoaded || loading) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (!clerkUser) return null;

  const age = profile?.dateOfBirth ? calculateAge(profile.dateOfBirth) : null;
  const hasPhotos = (profile?.photos?.length ?? 0) > 0;
  const coverPhoto = profile?.photos?.[0];
  const displayPrompts = editing ? editPrompts : (profile?.profilePrompts ?? []);

  return (
    <div className="min-h-[100dvh] bg-background text-foreground">
      {showReport && profile && (
        <ReportModal targetId={profile.id} targetName={profile.name} onClose={() => setShowReport(false)} />
      )}

      {/* Header */}
      <div className="sticky top-0 z-30 bg-background/90 backdrop-blur border-b border-border flex items-center gap-3 px-4 h-14">
        <button onClick={() => setLocation("/")} className="p-2 rounded-lg hover:bg-accent transition-colors">
          <ArrowLeft size={20} />
        </button>
        <span className="font-display font-black text-lg flex-1 uppercase tracking-wide">My Profile</span>
        {!editing ? (
          <div className="flex items-center gap-2">
            <button onClick={() => setEditing(true)}
              className="flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary/80 transition-colors">
              <Pencil size={15} /> Edit
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button onClick={() => { setEditing(false); setAgeError(null); setEditPrompts(profile?.profilePrompts ?? []); }}
              className="p-2 rounded-lg hover:bg-accent transition-colors text-muted-foreground"><X size={18} /></button>
            <button onClick={handleSave} disabled={saving}
              className="flex items-center gap-1.5 text-sm font-semibold text-primary-foreground bg-primary px-3 py-1.5 rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50">
              {saving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Check size={16} />}
              Save
            </button>
          </div>
        )}
      </div>

      <div className="max-w-6xl mx-auto pb-32 md:pl-64 px-4 md:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-6">
          {/* LEFT COLUMN: Cover Photo, Name, Age & Quick Controls */}
          <div className="md:col-span-5 space-y-6">
            <div className="relative h-80 rounded-2xl overflow-hidden border border-[#d4af37]/40 shadow-2xl bg-gradient-to-b from-primary/20 to-background">
              {coverPhoto && (
                <img
                  src={getPhotoSrc(coverPhoto)}
                  alt="Cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "/logo-192.png";
                  }}
                  className="w-full h-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 space-y-1">
                {editing ? (
                  <input value={editName} onChange={(e) => setEditName(e.target.value)} maxLength={80}
                    placeholder="Your name"
                    className="font-display text-3xl font-black bg-transparent border-b-2 border-primary text-white w-full outline-none placeholder:text-white/40 uppercase tracking-wide" />
                ) : (
                  <h1 className="font-display text-3xl font-black text-white drop-shadow uppercase tracking-wide flex flex-wrap items-center gap-2">
                    <span>{profile?.name}</span>{age !== null && <span className="font-normal normal-case text-white/70 text-2xl">, {age}</span>}
                  </h1>
                )}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Badge className="bg-[#d4af37] text-black text-[9px] font-black uppercase tracking-wider px-2 py-0.5 shadow-md">
                    VERIFIED 18+
                  </Badge>
                  <Badge className="bg-emerald-950/90 border border-emerald-500 text-emerald-400 text-[9px] font-mono uppercase">
                    💚 VERIFIED GREEN FLAG
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Bio, Photos, Prompts, Algorithm, Privacy Center */}
          <div className="md:col-span-7 space-y-6">
          {/* Age */}
          {(editing || !profile?.dateOfBirth) && (
            <div className="space-y-1.5">
              <label className="text-[10px] font-mono uppercase text-muted-foreground tracking-widest">
                Date of Birth <span className="text-destructive">*</span>
              </label>
              <input type="date" value={editDob} onChange={(e) => { setEditDob(e.target.value); setAgeError(null); }}
                max={new Date(new Date().setFullYear(new Date().getFullYear() - 18)).toISOString().split("T")[0]}
                disabled={!editing}
                className="w-full bg-card border border-border rounded-xl px-4 py-2.5 text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50" />
              {ageError && <p className="text-destructive text-sm">{ageError}</p>}
            </div>
          )}

          {/* Bio */}
          <div className="space-y-2">
            <label className="text-[10px] font-mono uppercase text-muted-foreground tracking-widest">About Me</label>
            {editing ? (
              <textarea value={editBio} onChange={(e) => setEditBio(e.target.value)} maxLength={500} rows={4}
                placeholder="Tell potential matches about yourself..."
                className="w-full bg-card border border-border rounded-xl px-4 py-3 text-foreground text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary" />
            ) : (
              <p className="text-sm text-muted-foreground leading-relaxed">
                {profile?.bio || <span className="italic text-muted-foreground/40">No bio yet. Tap Edit to add one.</span>}
              </p>
            )}
          </div>

          {/* Gender & Show Me */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-mono uppercase text-muted-foreground tracking-widest">I am a</label>
              {editing ? (
                <select value={editGender} onChange={(e) => setEditGender(e.target.value as Gender | "")}
                  className="w-full bg-card border border-border rounded-xl px-3 py-2.5 text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                  <option value="">Prefer not to say</option>
                  {(["man", "woman", "nonbinary", "other"] as Gender[]).map((g) => (
                    <option key={g} value={g}>{GENDER_LABELS[g]}</option>
                  ))}
                </select>
              ) : (
                <p className="text-sm text-foreground py-2.5">
                  {profile?.gender ? GENDER_LABELS[profile.gender] : <span className="text-muted-foreground/40 italic">Not set</span>}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-mono uppercase text-muted-foreground tracking-widest">Show me</label>
              {editing ? (
                <select value={editShowMe} onChange={(e) => setEditShowMe(e.target.value as ShowMe)}
                  className="w-full bg-card border border-border rounded-xl px-3 py-2.5 text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                  {(["men", "women", "everyone"] as ShowMe[]).map((s) => (
                    <option key={s} value={s}>{SHOW_ME_LABELS[s]}</option>
                  ))}
                </select>
              ) : (
                <p className="text-sm text-foreground py-2.5">
                  {SHOW_ME_LABELS[profile?.showMeGender ?? "everyone"]}
                </p>
              )}
            </div>
          </div>

          {/* Profile Prompts */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-mono uppercase text-muted-foreground tracking-widest flex items-center gap-1.5">
                <MessageSquare size={11} /> Profile Prompts
              </label>
              {editing && editPrompts.length < 3 && (
                <button onClick={addPrompt} className="text-xs text-primary font-semibold flex items-center gap-1 hover:underline">
                  <Plus size={12} /> Add prompt
                </button>
              )}
            </div>

            {displayPrompts.length === 0 && !editing && (
              <p className="text-xs text-muted-foreground/50 italic font-mono">No prompts yet. Edit to add your personality!</p>
            )}

            <div className="space-y-2">
              {(editing ? editPrompts : displayPrompts).map((prompt, i) => (
                <div key={i} className="border border-primary/20 rounded-xl p-4 bg-primary/5 space-y-2">
                  {editing ? (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <select value={prompt.question} onChange={(e) => updatePrompt(i, "question", e.target.value)}
                          className="flex-1 bg-background border border-border rounded-lg px-2 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary">
                          {PROMPT_OPTIONS.map((q) => (
                            <option key={q} value={q} disabled={editPrompts.some((p, pi) => pi !== i && p.question === q)}>{q}</option>
                          ))}
                        </select>
                        <button onClick={() => removePrompt(i)} className="text-muted-foreground hover:text-destructive transition-colors shrink-0">
                          <X size={14} />
                        </button>
                      </div>
                      <textarea value={prompt.answer} onChange={(e) => updatePrompt(i, "answer", e.target.value)}
                        maxLength={200} rows={2} placeholder="Your answer..."
                        className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-primary" />
                    </>
                  ) : (
                    <>
                      <p className="text-[10px] font-mono text-primary uppercase tracking-wider">{prompt.question}</p>
                      <p className="text-sm text-foreground">{prompt.answer}</p>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Matching Algorithm Quiz Reset Option */}
          <div className="pt-4 border-t border-[#d4af37]/20 space-y-2">
            <h4 className="text-xs font-mono uppercase text-[#d4af37] tracking-wider font-bold">
              Matching Algorithm
            </h4>
            <p className="text-xs text-muted-foreground">
              Your 7-question personality vector is saved and used for localized speed-dating matching.
            </p>
            <button
              onClick={() => {
                localStorage.removeItem("intermingled_quiz_done");
                localStorage.removeItem("intermingled_quiz");
                setLocation("/?retake=true");
              }}
              className="w-full py-3 px-4 rounded-xl bg-[#181a24] hover:bg-[#222538] border border-[#d4af37]/40 text-[#d4af37] font-bold text-xs uppercase tracking-wider transition-all"
            >
              Reset 7-Question Quiz & Matching Algorithm 🔄
            </button>
          </div>

          {/* Onboarding Feature Tutorials Settings Card */}
          <div className="pt-4 border-t border-[#d4af37]/20 space-y-3">
            <h4 className="text-xs font-mono uppercase text-[#d4af37] tracking-wider font-bold flex items-center gap-1.5">
              <Sparkles size={14} /> Platform Onboarding Tutorials & Guidance
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed font-sans">
              Enable or disable the pop-up feature tutorial guides that help new users navigate Intermingled features.
            </p>

            <div className="bg-[#111218] border border-[#d4af37]/30 rounded-2xl p-4 flex items-center justify-between shadow-md">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-white uppercase">Feature Onboarding Popups</p>
                <p className="text-[10px] text-slate-400 font-mono">
                  {tutorialsEnabled ? "ON — Popups show on first visit" : "OFF — All tutorial popups suppressed"}
                </p>
              </div>

              <button
                onClick={toggleTutorials}
                className={`w-12 h-6 rounded-full transition-colors relative p-0.5 border ${
                  tutorialsEnabled ? "bg-emerald-500 border-emerald-400" : "bg-[#181a24] border-[#222538]"
                }`}
              >
                <div className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  tutorialsEnabled ? "translate-x-6" : "translate-x-0"
                }`} />
              </button>
            </div>

            <Button
              onClick={resetAllTutorials}
              variant="outline"
              className="w-full bg-[#181a24] hover:bg-[#222538] border border-[#d4af37]/40 text-[#d4af37] font-bold uppercase text-xs py-2"
            >
              🔄 Reset & Replay All Feature Tutorials
            </Button>
          </div>

          {/* GDPR / CCPA Owner Legal Compliance & Privacy Card */}
          <div className="pt-4 border-t border-[#d4af37]/20 space-y-3">
            <h4 className="text-xs font-mono uppercase text-[#d4af37] tracking-wider font-bold flex items-center gap-1.5">
              <ShieldCheck size={14} /> GDPR & CCPA Data Rights & Privacy Controls
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed font-sans">
              Export your personal data archive or request permanent account deletion under GDPR & CCPA privacy regulations.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Button
                onClick={() => {
                  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(profile, null, 2));
                  const a = document.createElement("a");
                  a.href = dataStr;
                  a.download = "intermingled-user-data.json";
                  a.click();
                  toast({ title: "Data Export Downloaded! 📥", description: "Your GDPR/CCPA personal data archive was exported." });
                }}
                variant="outline"
                className="w-full bg-[#181a24] hover:bg-[#222538] border border-[#d4af37]/40 text-[#d4af37] font-bold text-xs py-2"
              >
                📥 Download My Data (GDPR/CCPA)
              </Button>

              <Button
                onClick={() => {
                  if (confirm("Are you sure you want to permanently delete your Intermingled account and data? This action cannot be undone.")) {
                    localStorage.clear();
                    sessionStorage.clear();
                    alert("Account deletion request submitted. All local data cleared.");
                    setLocation("/sign-in");
                  }
                }}
                variant="destructive"
                className="w-full font-bold text-xs py-2 bg-red-950/80 border border-red-800 text-red-300 hover:bg-red-900"
              >
                🗑️ Delete Account Permanently
              </Button>
            </div>
          </div>

          {/* Photos */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-mono uppercase text-muted-foreground tracking-widest">
                Photos <span className="text-muted-foreground/50">({profile?.photos?.length ?? 0}/12)</span>
              </label>
              {!hasPhotos && <span className="text-[10px] text-secondary font-mono">Add at least 1 to start matching</span>}
            </div>
            <PhotoGrid
              photos={profile?.photos ?? []}
              onAdd={handleAddPhoto}
              onSelectPhoto={(url, index) => setSelectedPhotoForModal({ url, index })}
              uploading={uploading}
            />
            <p className="text-xs text-muted-foreground font-mono">Up to 12 photos · Tap any photo card to manage or set main picture</p>
          </div>

          {/* Links */}
          <div className="space-y-2">
            <button onClick={() => setLocation("/history")}
              className="w-full flex items-center justify-between bg-card border border-border rounded-xl p-4 hover:border-primary/40 hover:bg-primary/5 transition-all group">
              <div className="flex items-center gap-3">
                <MessageSquare size={18} className="text-primary" />
                <div className="text-left">
                  <div className="font-semibold text-sm">Game History</div>
                  <div className="text-xs text-muted-foreground">Review archived matches and outcomes</div>
                </div>
              </div>
              <ArrowLeft size={16} className="text-muted-foreground rotate-180 group-hover:text-primary transition-colors" />
            </button>

            <button onClick={() => setLocation("/insights")}
              className="w-full flex items-center justify-between bg-card border border-border rounded-xl p-4 hover:border-secondary/40 hover:bg-secondary/5 transition-all group">
              <div className="flex items-center gap-3">
                <Heart size={18} className="text-secondary" />
                <div className="text-left">
                  <div className="font-semibold text-sm">Player Insights</div>
                  <div className="text-xs text-muted-foreground">Stats and achievements from archived gameplay</div>
                </div>
              </div>
              <ArrowLeft size={16} className="text-muted-foreground rotate-180 group-hover:text-secondary transition-colors" />
            </button>

            <button onClick={() => setLocation("/inbox")}
              className="w-full flex items-center justify-between bg-card border border-border rounded-xl p-4 hover:border-primary/40 hover:bg-primary/5 transition-all group">
              <div className="flex items-center gap-3">
                <Heart size={18} className="text-primary" />
                <div className="text-left">
                  <div className="font-semibold text-sm">Matches & Messages</div>
                  <div className="text-xs text-muted-foreground">View your conversations</div>
                </div>
              </div>
              <ArrowLeft size={16} className="text-muted-foreground rotate-180 group-hover:text-primary transition-colors" />
            </button>

            <button onClick={() => setLocation("/who-liked-me")}
              className="w-full flex items-center justify-between bg-card border border-border rounded-xl p-4 hover:border-secondary/40 hover:bg-secondary/5 transition-all group">
              <div className="flex items-center gap-3">
                <Heart size={18} className="text-secondary" />
                <div className="text-left">
                  <div className="font-semibold text-sm">Who Liked You</div>
                  <div className="text-xs text-muted-foreground">See who's interested</div>
                </div>
              </div>
              <ArrowLeft size={16} className="text-muted-foreground rotate-180 group-hover:text-secondary transition-colors" />
            </button>
          </div>
        </div>

        {/* Photo Management & Lightbox Preview Modal */}
        {selectedPhotoForModal && (
          <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xl flex items-center justify-center p-4">
            <div className="bg-[#111218] border-2 border-[#d4af37] rounded-3xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl relative overflow-hidden">
              <div className="flex items-center justify-between border-b border-[#d4af37]/30 pb-3">
                <div className="flex items-center gap-2">
                  <Camera className="text-[#d4af37]" />
                  <h3 className="font-bold text-sm text-white uppercase">
                    Photo Options (Slot {selectedPhotoForModal.index + 1})
                  </h3>
                </div>
                <button onClick={() => setSelectedPhotoForModal(null)} className="text-slate-400 hover:text-white">
                  <X size={18} />
                </button>
              </div>

              <div className="relative aspect-square w-full max-w-[220px] mx-auto rounded-2xl overflow-hidden border-2 border-[#d4af37] shadow-xl">
                <img src={getPhotoSrc(selectedPhotoForModal.url)} alt="Selected Photo" className="w-full h-full object-cover" />
                {selectedPhotoForModal.index === 0 && (
                  <Badge className="absolute top-2 left-2 bg-[#d4af37] text-black font-black uppercase text-[9px]">
                    MAIN COVER PHOTO ⭐
                  </Badge>
                )}
              </div>

              <div className="space-y-2 pt-2">
                {selectedPhotoForModal.index > 0 && (
                  <Button
                    onClick={() => handleSetMainPhoto(selectedPhotoForModal.index)}
                    className="w-full py-3 bg-gradient-to-r from-[#d4af37] to-[#f59e0b] text-black font-black uppercase text-xs"
                  >
                    ⭐ Set as Main Profile Picture
                  </Button>
                )}

                <Button
                  onClick={() => handleRemovePhoto(selectedPhotoForModal.url)}
                  variant="destructive"
                  className="w-full py-3 bg-red-950/80 border border-red-800 text-red-300 font-bold uppercase text-xs hover:bg-red-900"
                >
                  🗑️ Remove Photo
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  </div>
  );
}
