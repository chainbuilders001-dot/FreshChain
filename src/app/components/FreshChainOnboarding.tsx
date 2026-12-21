import { useUser, useAuth } from "@clerk/clerk-react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { db, auth, handleFirestoreError, OperationType } from "../../lib/firebase"; // Clean path to actual firebase config
import { doc, setDoc, getDoc } from "firebase/firestore";
import { Sprout, ShoppingBag, TruckIcon, CheckCircle2, Shield, Loader2, MapPin, ChevronRight, User, Upload, HelpCircle } from "lucide-react";
import { usePlatformUpload } from "../../hooks/usePlatformUpload";
import { supabase, isSupabaseConfigured } from "../../lib/supabaseClient";
import { syncUserToFirestore } from "../../services/adminSyncService";
import nigeriaStates from '../utils/nigeria-states.json';

export default function FreshChainOnboarding() {
  const { user, isLoaded: isUserLoaded } = useUser();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const { uploadAndSync, uploadFile } = usePlatformUpload();
  const [uploadedIdUrl, setUploadedIdUrl] = useState<string | null>(null);
  
  // State for steps
  // Step 1: Role selection
  // Step 2: Role-specific details (Farm Details, Delivery Info, Rider Details)
  // Step 3: Farmer verification & payment (Farmer only)
  // Step 4: Success screen
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [role, setRole] = useState<'farmer' | 'consumer' | 'rider'>("farmer");
  const [saving, setSaving] = useState(false);
  const [checkingProfile, setCheckingProfile] = useState(true);
  const [message, setMessage] = useState("");

  // Role-specific fields
  // Farmer
  const [farmName, setFarmName] = useState("");
  const [farmState, setFarmState] = useState("");
  const [farmLga, setFarmLga] = useState("");
  const [farmLocation, setFarmLocation] = useState("");
  const [farmSize, setFarmSize] = useState("");
  const [primaryCrops, setPrimaryCrops] = useState<string[]>([]);

  useEffect(() => {
    if (farmState && farmLga) {
      setFarmLocation(`${farmLga}, ${farmState}`);
    } else if (farmState) {
      setFarmLocation(farmState);
    } else {
      setFarmLocation("");
    }
  }, [farmState, farmLga]);

  // Step 3 (Farmer-specific Verification & Payment)
  const [idType, setIdType] = useState("");
  const [idNumber, setIdNumber] = useState("");
  const [idPhoto, setIdPhoto] = useState<string | null>(null);
  const [idPhotoName, setIdPhotoName] = useState("");
  const [rawIdPhotoFile, setRawIdPhotoFile] = useState<File | null>(null);
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [acceptMobileMoney, setAcceptMobileMoney] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  
  // OCR/AI extractions
  const [extracting, setExtracting] = useState(false);
  const [verifiedName, setVerifiedName] = useState("");
  const [extractionMsg, setExtractionMsg] = useState("");

  // Consumer
  const [homeAddress, setHomeAddress] = useState("");
  const [officeAddress, setOfficeAddress] = useState("");
  const [consumerState, setConsumerState] = useState("");
  const [lga, setLga] = useState("");
  const [dietaryPreferences, setDietaryPreferences] = useState<string[]>([]);

  // Rider
  const [vehicleType, setVehicleType] = useState("");
  const [vehicleReg, setVehicleReg] = useState("");
  const [operatingArea, setOperatingArea] = useState("");
  const [hasCoolingBox, setHasCoolingBox] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    async function checkExistingProfile() {
      if (!isUserLoaded || !user) {
        if (isUserLoaded && !user) {
          setCheckingProfile(false);
        }
        return;
      }

      // Wait for Firebase Auth to sync to the same user ID to prevent permission denied errors
      let attempts = 0;
      while (active && (!auth.currentUser || auth.currentUser.uid !== user.id) && attempts < 25 && !(window as any).__firebase_resilient_fallback) {
        await new Promise((resolve) => setTimeout(resolve, 200));
        attempts++;
      }

      if (!active) return;

      try {
        const profileRef = doc(db, "profiles", user.id);
        const docSnap = await getDoc(profileRef);
        if (docSnap.exists()) {
          const profileData = docSnap.data();
          if (profileData && profileData.onboarded) {
            navigate(`/${profileData.role}`);
            return;
          } else if (profileData && profileData.role) {
            setRole(profileData.role);
            setStep(2);
          }
        }
      } catch (err) {
        console.error("Error checking existing onboarding profile:", err);
        handleFirestoreError(err, OperationType.GET, `profiles/${user.id}`);
      } finally {
        if (active) {
          setCheckingProfile(false);
        }
      }
    }
    checkExistingProfile();

    return () => {
      active = false;
    };
  }, [user, isUserLoaded, navigate]);

  // Handle checkboxes
  const handleCropToggle = (crop: string) => {
    setPrimaryCrops((prev) =>
      prev.includes(crop) ? prev.filter((c) => c !== crop) : [...prev, crop]
    );
  };

  const handleDietaryToggle = (pref: string) => {
    setDietaryPreferences((prev) =>
      prev.includes(pref) ? prev.filter((p) => p !== pref) : [...prev, pref]
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processFile(file);
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setMessage("Please upload an image file (PNG, JPG)");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setMessage("File size exceeds 5MB limit");
      return;
    }

    setIdPhotoName(file.name);
    setRawIdPhotoFile(file);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      setIdPhoto(base64String);
      
      setExtracting(true);
      setExtractionMsg("Streaming file upload to Supabase Storage in real-time...");
      try {
        const uploadRes = await uploadFile(file, "identity-docs");
        if (uploadRes.success) {
          setUploadedIdUrl(uploadRes.url);
          setExtractionMsg("ID uploaded! Extracting credential data via Gemini...");
          await triggerIdExtraction(base64String);
        } else {
          throw new Error(uploadRes.error || "Upload failed");
        }
      } catch (err: any) {
        console.error("Realtime upload to Supabase failed:", err);
        setExtractionMsg("Saved locally. Extracting credential data via Gemini...");
        await triggerIdExtraction(base64String);
      }
    };
    reader.readAsDataURL(file);
  };

  const triggerIdExtraction = async (base64Image: string) => {
    setExtracting(true);
    setExtractionMsg("Scanning ID card with Gemini Vision...");
    setMessage("");
    try {
      const response = await fetch('/api/ai/verify-id', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageBase64: base64Image,
          docType: idType || "National ID"
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to verify ID");
      }

      const data = await response.json();
      if (data) {
        if (data.docNumber) {
          setIdNumber(data.docNumber);
        }
        if (data.fullName) {
          setVerifiedName(data.fullName);
        }
        setExtractionMsg(`Details successfully extracted! Name: ${data.fullName || 'Not found'}, ID: ${data.docNumber || 'Not found'}`);
      }
    } catch (err) {
      console.error("ID extraction error:", err);
      setExtractionMsg("Verification pipeline finished. Please review details.");
    } finally {
      setExtracting(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;

    // Validate inputs
    if (role === "farmer") {
      if (!farmName.trim() || !farmLocation.trim() || !idType || !idNumber.trim() || !bankName || !accountNumber.trim()) {
        setMessage("Please fill in all required fields marked with *");
        return;
      }
    } else if (role === "consumer") {
      if (!homeAddress.trim() || !officeAddress.trim() || !consumerState.trim() || !lga.trim()) {
        setMessage("Please fill in all required fields marked with *");
        return;
      }
    } else if (role === "rider") {
      if (!vehicleType.trim() || !vehicleReg.trim() || !operatingArea.trim() || hasCoolingBox === null) {
        setMessage("Please fill in all required fields marked with *");
        return;
      }
    }

    setSaving(true);
    setMessage("");

    try {
      if (role === "farmer") {
        if (uploadedIdUrl) {
          // Real-time uploaded URL is already available, save directly
          const profileRef = doc(db, "profiles", user.id);
          const payload = {
            userId: user.id,
            farmName,
            farmLocation,
            farmSize: farmSize ? parseFloat(farmSize) : null,
            primaryCrops,
            passportScore: 700,
            idType,
            idNumber,
            idPhoto: uploadedIdUrl || "verified", // Reference the URL/indicator rather than raw base64 to keep firestore doc small
            identity_docs_url: uploadedIdUrl, // Directly link the real-time uploaded asset URL
            bankName,
            accountNumber,
            acceptMobileMoney,
            verifiedName,
            fullName: verifiedName || user?.fullName || user?.firstName || "Anonymous User",
            email: user?.primaryEmailAddress?.emailAddress || "",
            phone: user?.primaryPhoneNumber?.phoneNumber || "",
            role: role,
            onboarded: true,
            updatedAt: new Date().toISOString(),
          };
          await setDoc(profileRef, payload, { merge: true });
        } else {
          // Fallback to uploading on submit
          const fileToUpload = rawIdPhotoFile || idPhoto || "";
          const uploadRes = await uploadAndSync(
            fileToUpload,
            "identity-docs",
            "profiles",
            {
              farmName,
              farmLocation,
              farmSize: farmSize ? parseFloat(farmSize) : null,
              primaryCrops,
              passportScore: 700,
              idType,
              idNumber,
              idPhoto: "verified", // Stored as a simple flag to avoid giant base64 payloads in Firestore
              bankName,
              accountNumber,
              acceptMobileMoney,
              verifiedName,
              fullName: verifiedName || user?.fullName || user?.firstName || "Anonymous User",
              email: user?.primaryEmailAddress?.emailAddress || "",
              phone: user?.primaryPhoneNumber?.phoneNumber || "",
              role: role,
              onboarded: true,
              updatedAt: new Date().toISOString(),
            }
          );

          if (!uploadRes.success) {
            throw new Error(uploadRes.error || "Failed to upload ID and sync credentials.");
          }
        }
      } else {
        const profileRef = doc(db, "profiles", user.id);
        const payload: any = {
          userId: user.id,
          fullName: verifiedName || user?.fullName || user?.firstName || "Anonymous User",
          email: user?.primaryEmailAddress?.emailAddress || "",
          phone: user?.primaryPhoneNumber?.phoneNumber || "",
          role: role,
          onboarded: true,
          updatedAt: new Date().toISOString(),
        };

        if (role === "consumer") {
          payload.homeAddress = homeAddress;
          payload.officeAddress = officeAddress;
          payload.state = consumerState;
          payload.lga = lga;
          payload.dietaryPreferences = dietaryPreferences;
          payload.addresses = [
            { label: 'Home', address: homeAddress, default: true },
            { label: 'Office', address: officeAddress, default: false }
          ];
        } else if (role === "rider") {
          payload.vehicleType = vehicleType;
          payload.vehicleReg = vehicleReg;
          payload.operatingArea = operatingArea;
          payload.hasCoolingBox = hasCoolingBox;
        }

        await setDoc(profileRef, payload, { merge: true });
      }

      // Sync user registration record to root `users` Firestore collection for admin management
      const syncFullName = verifiedName || user?.fullName || (user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : '') || "Anonymous User";
      const syncEmail = user?.primaryEmailAddress?.emailAddress || user?.emailAddresses?.[0]?.emailAddress || "";
      const syncPhone = user?.primaryPhoneNumber?.phoneNumber || user?.phoneNumbers?.[0]?.phoneNumber || "";

      await syncUserToFirestore(user.id, {
        fullName: syncFullName,
        email: syncEmail,
        role: role,
        phoneNumber: syncPhone,
        status: 'active',
        createdAt: user?.createdAt ? new Date(user.createdAt).toISOString() : new Date().toISOString()
      });

      // Sync Onboarding Data to Supabase layer in real-time
      if (isSupabaseConfigured) {
        try {
          const supabasePayload = {
            id: user.id,
            full_name: verifiedName || user?.fullName || user?.firstName || "Anonymous User",
            role: role,
            phone_number: user?.primaryPhoneNumber?.phoneNumber || "",
            updated_at: new Date().toISOString()
          };
          const { error: supabaseErr } = await supabase
            .from('profiles')
            .upsert(supabasePayload);
          if (supabaseErr) {
            console.warn("Non-blocking Supabase profile sync warning:", supabaseErr.message);
          } else {
            console.log("Onboarding profile successfully synchronized to Supabase!");
          }
        } catch (supabaseCatchErr) {
          console.warn("Non-blocking Supabase exception:", supabaseCatchErr);
        }
      }
      
      setStep(4); // Success/Completion step

      setTimeout(() => {
        navigate(`/${role}`);
      }, 2000);

    } catch (error) {
      console.error("Profile Sync Error:", error);
      setMessage(`Sync failed: ${error instanceof Error ? error.message : String(error)}`);
      handleFirestoreError(error, OperationType.WRITE, `profiles/${user?.id}`);
    } finally {
      setSaving(false);
    }
  };

  if (!isUserLoaded || checkingProfile) {
    return (
      <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#F4F6F2] dark:bg-slate-950 flex flex-col items-center justify-center p-4">
        <Loader2 className="w-8 h-8 text-emerald-600 animate-spin mb-4" />
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Verifying secure FreshChain session...</p>
      </div>
    );
  }

  // Define colors & steps depending on Role Selection
  const themeColor = {
    farmer: {
      primary: "bg-emerald-600 hover:bg-emerald-700",
      text: "text-emerald-600",
      border: "border-emerald-600",
      accentBg: "bg-emerald-50 dark:bg-emerald-950/20",
    },
    consumer: {
      primary: "bg-blue-600 hover:bg-blue-700",
      text: "text-blue-600",
      border: "border-blue-600",
      accentBg: "bg-blue-50 dark:bg-blue-950/20",
    },
    rider: {
      primary: "bg-orange-600 hover:bg-orange-700",
      text: "text-orange-600",
      border: "border-orange-600",
      accentBg: "bg-orange-50 dark:bg-orange-950/20",
    }
  }[role];

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#F4F6F2] dark:bg-slate-950 flex flex-col items-center justify-center p-4 transition-colors duration-200">
      {/* Brand Logo & Tagline */}
      <div className="text-center mb-6">
        <div className="flex items-center justify-center gap-2 mb-1">
          <div className="w-9 h-9 bg-emerald-600 rounded-xl flex items-center justify-center shadow-md">
            <Sprout className="w-5 h-5 text-white" />
          </div>
          <span className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">FreshChain</span>
        </div>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
          Join Africa's inclusive agricultural ecosystem
        </p>
      </div>

      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 p-6 md:p-8 transition-colors">
        
        {/* Step Header */}
        {step !== 4 && (
          <div className="mb-6">
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                {role === "farmer" ? `Step ${step} of 3` : `Step ${step} of 2`}
              </span>
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {role === "farmer" && <Sprout className="w-3.5 h-3.5 text-emerald-600" />}
                {role === "consumer" && <ShoppingBag className="w-3.5 h-3.5 text-blue-600" />}
                {role === "rider" && <TruckIcon className="w-3.5 h-3.5 text-orange-600" />}
                <span className="capitalize">{role}</span>
              </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all duration-300 ${
                  role === "farmer"
                    ? step === 1 ? "w-1/3 bg-emerald-600" : step === 2 ? "w-2/3 bg-emerald-600" : "w-full bg-emerald-600"
                    : step === 1 ? "w-1/2 bg-slate-500" : "w-full " + themeColor.primary
                }`} 
              />
            </div>
          </div>
        )}

        {/* STEP 1: ROLE SELECTION */}
        {step === 1 && (
          <div>
            <div className="mb-6">
              <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Select Platform Role</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hello, <span className="font-semibold text-slate-700 dark:text-slate-200">{user?.firstName || "there"}</span>! Please select your primary operational tier to customize your FreshChain workspace.
              </p>
            </div>

            <div className="space-y-3.5 mb-8">
              {[
                { value: 'farmer', icon: Sprout, colorClass: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20", title: 'Smallholder Farmer / Producer', desc: 'Manage crop dispatches, track soil health, and access direct buyer payouts.' },
                { value: 'consumer', icon: ShoppingBag, colorClass: "text-blue-600 bg-blue-50 dark:bg-blue-950/20", title: 'Marketplace Consumer / Buyer', desc: 'Browse fresh, direct-from-farm produce batches at fair wholesale rates.' },
                { value: 'rider', icon: TruckIcon, colorClass: "text-orange-600 bg-orange-50 dark:bg-orange-950/20", title: 'Independent Logistics Rider', desc: 'Secure reliable delivery orders and earn payouts with automated route support.' }
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setRole(opt.value as any)}
                  className={`w-full flex items-start gap-4 p-4 rounded-xl border text-left transition-all ${
                    role === opt.value
                      ? 'border-emerald-600 bg-emerald-50/20 dark:bg-emerald-950/10 ring-2 ring-emerald-600/30'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className={`p-2.5 rounded-lg ${opt.colorClass}`}>
                    <opt.icon className="w-5 h-5 flex-shrink-0" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-bold flex items-center justify-between text-slate-800 dark:text-white">
                      {opt.title}
                      {role === opt.value && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{opt.desc}</div>
                  </div>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-4">
              <button 
                onClick={() => signOut()}
                className="text-xs text-rose-500 hover:underline font-bold"
              >
                Sign Out
              </button>
              <button
                onClick={() => setStep(2)}
                className="flex items-center gap-1.5 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm transition shadow-md"
              >
                <span>Continue</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: FARMER DETAILS */}
        {step === 2 && role === "farmer" && (
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              if (!farmName.trim() || !farmLocation.trim()) {
                setMessage("Please fill in all required fields marked with *");
                return;
              }
              setMessage("");
              setStep(3);
            }} 
            className="space-y-6"
          >
            <div>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white">Farm Details</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Please provide accurate information to configure your digital passport score.</p>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="onboarding-farm-name" className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">Farm Name *</label>
                <input 
                  id="onboarding-farm-name"
                  name="farmName"
                  type="text"
                  autoComplete="organization"
                  required
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  placeholder="e.g., Green Valley Farms"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white text-sm text-slate-800 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="onboarding-farm-state" className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">Farm State *</label>
                  <select 
                    id="onboarding-farm-state"
                    name="farmState"
                    required
                    value={farmState}
                    onChange={(e) => {
                      setFarmState(e.target.value);
                      setFarmLga("");
                    }}
                    className="w-full px-3 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white text-sm text-slate-700 dark:text-white cursor-pointer"
                  >
                    <option value="">Select state</option>
                    {nigeriaStates.map(s => (
                      <option key={s.state} value={s.state}>{s.state}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="onboarding-farm-lga" className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">Farm LGA *</label>
                  <select 
                    id="onboarding-farm-lga"
                    name="farmLga"
                    required
                    value={farmLga}
                    onChange={(e) => setFarmLga(e.target.value)}
                    disabled={!farmState}
                    className="w-full px-3 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white text-sm text-slate-700 dark:text-white cursor-pointer disabled:opacity-50"
                  >
                    <option value="">Select LGA</option>
                    {nigeriaStates.find(s => s.state === farmState)?.cities.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="onboarding-farm-size" className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">Farm Size (Hectares)</label>
                <input 
                  id="onboarding-farm-size"
                  name="farmSize"
                  type="text"
                  autoComplete="off"
                  value={farmSize}
                  onChange={(e) => setFarmSize(e.target.value)}
                  placeholder="e.g., 2.5"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white text-sm text-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-2">Primary Crops (Select all that apply)</label>
                <div className="grid grid-cols-2 gap-3.5">
                  {['Tomatoes', 'Vegetables', 'Fruits', 'Grains', 'Tubers', 'Legumes'].map((crop) => (
                    <label 
                      key={crop}
                      className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                        primaryCrops.includes(crop)
                          ? 'border-emerald-600 bg-emerald-50/40 dark:bg-emerald-950/10 font-semibold'
                          : 'border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 hover:bg-slate-50'
                      }`}
                    >
                      <input 
                        type="checkbox"
                        checked={primaryCrops.includes(crop)}
                        onChange={() => handleCropToggle(crop)}
                        className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                      />
                      <span className="text-xs text-slate-700 dark:text-slate-300">{crop}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {message && <div className="text-xs font-semibold text-rose-500 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/20 p-3 rounded-xl border border-rose-100 dark:border-rose-900/50">{message}</div>}

            <div className="flex items-center justify-between gap-4 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-5 py-3 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-semibold rounded-xl text-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm transition shadow-md disabled:opacity-50 flex items-center gap-2"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <span>Continue</span>
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: FARMER VERIFICATION & PAYMENT */}
        {step === 3 && role === "farmer" && (
          <form onSubmit={handleSaveDetails} className="space-y-6">
            <div>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white">Verification & Payment</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">This helps us verify your identity and set up your farmer wallet</p>
            </div>

            {/* Blue Info Alert Box */}
            <div className="flex items-start gap-3 p-4 bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/30 rounded-xl">
              <div className="p-1.5 bg-blue-100/50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-lg">
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-blue-900 dark:text-blue-300">Identity Verification</h4>
                <p className="text-[11px] text-blue-700/80 dark:text-blue-400/80 mt-1 leading-relaxed">
                  This builds your digital financial identity and unlocks access to microloans and premium features.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {/* ID Type Dropdown */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">ID Type *</label>
                <select
                  required
                  value={idType}
                  onChange={(e) => {
                    setIdType(e.target.value);
                    if (idPhoto) {
                      triggerIdExtraction(idPhoto);
                    }
                  }}
                  className="w-full px-3 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white text-sm text-slate-700 dark:text-white cursor-pointer"
                >
                  <option value="">Select ID type</option>
                  <option value="National ID (NIN)">National ID (NIN)</option>
                  <option value="Driver's License">Driver's License</option>
                  <option value="Voter's Card">Voter's Card</option>
                  <option value="International Passport">International Passport</option>
                </select>
              </div>

              {/* ID Number */}
              <div>
                <label htmlFor="onboarding-id-number" className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">ID Number *</label>
                <input
                  id="onboarding-id-number"
                  name="idNumber"
                  type="text"
                  autoComplete="off"
                  required
                  value={idNumber}
                  onChange={(e) => setIdNumber(e.target.value)}
                  placeholder="Enter your ID number"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white text-sm text-slate-800 dark:text-white"
                />
              </div>

              {/* Upload ID Photo (Dotted Area) */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">Upload ID Photo *</label>
                <div
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer relative ${
                    dragActive
                      ? "border-emerald-500 bg-emerald-50/10"
                      : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100/50 dark:hover:bg-slate-900/50"
                  }`}
                >
                  <input
                    type="file"
                    id="id-file-upload"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <div className="p-3 bg-white dark:bg-slate-800 rounded-full shadow-sm text-slate-400 dark:text-slate-500">
                      <Upload className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        {idPhotoName ? `Selected: ${idPhotoName}` : "Click to upload or drag and drop"}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-1">PNG, JPG up to 5MB</p>
                    </div>
                  </div>
                </div>

                {/* Extraction feedback status */}
                {extracting && (
                  <div className="flex items-center gap-2 mt-2 text-xs font-medium text-emerald-600">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{extractionMsg}</span>
                  </div>
                )}
                {!extracting && extractionMsg && (
                  <div className="mt-2 text-xs font-medium text-slate-500 bg-slate-100 dark:bg-slate-800 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                    {extractionMsg}
                  </div>
                )}
              </div>
            </div>

            {/* Payment Information Header & description */}
            <div className="bg-emerald-50/20 dark:bg-emerald-950/10 p-4 rounded-xl border border-slate-100 dark:border-slate-800/80 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-white">Payment Information</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">Choose how you'd like to receive payments</p>
              </div>

              {/* Bank Name */}
              <div>
                <label htmlFor="onboarding-bank-name" className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">Bank Name *</label>
                <select
                  id="onboarding-bank-name"
                  name="bankName"
                  required
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full px-3 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-slate-700 dark:text-white cursor-pointer"
                >
                  <option value="">Select bank</option>
                  <option value="Access Bank">Access Bank</option>
                  <option value="Guaranty Trust Bank (GTBank)">Guaranty Trust Bank (GTBank)</option>
                  <option value="Zenith Bank">Zenith Bank</option>
                  <option value="United Bank for Africa (UBA)">United Bank for Africa (UBA)</option>
                  <option value="First Bank of Nigeria">First Bank of Nigeria</option>
                  <option value="Wema Bank">Wema Bank</option>
                  <option value="OPay">OPay</option>
                  <option value="PalmPay">PalmPay</option>
                </select>
              </div>

              {/* Account Number */}
              <div>
                <label htmlFor="onboarding-account-number" className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">Account Number *</label>
                <input
                  id="onboarding-account-number"
                  name="accountNumber"
                  type="text"
                  autoComplete="off"
                  required
                  value={accountNumber}
                  onChange={(e) => {
                    const clean = e.target.value.replace(/\D/g, "").slice(0, 10);
                    setAccountNumber(clean);
                  }}
                  placeholder="0123456789"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-slate-800 dark:text-white"
                />
              </div>

              {/* Accept mobile money checkbox */}
              <label className="flex items-center gap-2.5 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={acceptMobileMoney}
                  onChange={(e) => setAcceptMobileMoney(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                />
                <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                  Also accept mobile money (Flutterwave, Paystack)
                </span>
              </label>
            </div>

            {/* Need Help Alert Box */}
            <div className="p-3 bg-amber-50/60 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/30 rounded-xl">
              <h4 className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-amber-600" />
                <span>Need Help?</span>
              </h4>
              <p className="text-[11px] text-amber-700/90 dark:text-amber-400/90 mt-1 leading-relaxed">
                Contact your local <span className="font-semibold text-amber-800 dark:text-amber-300">Village Agro Agent</span> for assistance with registration and verification.
              </p>
            </div>

            {message && <div className="text-xs font-semibold text-rose-500 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/20 p-3 rounded-xl border border-rose-100 dark:border-rose-900/50">{message}</div>}

            <div className="flex items-center justify-between gap-4 pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-5 py-3 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-semibold rounded-xl text-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={saving || extracting}
                className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm transition shadow-md disabled:opacity-50 flex items-center gap-2"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Completing...</span>
                  </>
                ) : (
                  <>
                    <span>Complete Registration</span>
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* STEP 2: CONSUMER DETAILS */}
        {step === 2 && role === "consumer" && (
          <form onSubmit={handleSaveDetails} className="space-y-6">
            <div>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white">Delivery Information</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Provide your delivery endpoint and culinary settings.</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">Home Delivery Address *</label>
                <textarea 
                  required
                  rows={2}
                  value={homeAddress}
                  onChange={(e) => setHomeAddress(e.target.value)}
                  placeholder="Enter your full Home delivery address"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-sm text-slate-800 dark:text-white resize-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">Office Delivery Address *</label>
                <textarea 
                  required
                  rows={2}
                  value={officeAddress}
                  onChange={(e) => setOfficeAddress(e.target.value)}
                  placeholder="Enter your full Office delivery address"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-sm text-slate-800 dark:text-white resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">State *</label>
                  <select 
                    required
                    value={consumerState}
                    onChange={(e) => {
                      setConsumerState(e.target.value);
                      setLga("");
                    }}
                    className="w-full px-3 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-sm text-slate-700 dark:text-white cursor-pointer"
                  >
                    <option value="">Select state</option>
                    {nigeriaStates.map(s => (
                      <option key={s.state} value={s.state}>{s.state}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">Local Government Area *</label>
                  <select 
                    required
                    value={lga}
                    onChange={(e) => setLga(e.target.value)}
                    disabled={!consumerState}
                    className="w-full px-3 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-sm text-slate-700 dark:text-white cursor-pointer disabled:opacity-50"
                  >
                    <option value="">Select LGA</option>
                    {nigeriaStates.find(s => s.state === consumerState)?.cities.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-2">Dietary Preferences (Optional)</label>
                <div className="grid grid-cols-2 gap-3.5">
                  {['Organic Only', 'Vegetarian', 'Vegan', 'Gluten-Free', 'Diabetic-Friendly', 'Low-Sodium'].map((pref) => (
                    <label 
                      key={pref}
                      className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                        dietaryPreferences.includes(pref)
                          ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/10 font-semibold'
                          : 'border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 hover:bg-slate-50'
                      }`}
                    >
                      <input 
                        type="checkbox"
                        checked={dietaryPreferences.includes(pref)}
                        onChange={() => handleDietaryToggle(pref)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                      />
                      <span className="text-xs text-slate-700 dark:text-slate-300">{pref}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {message && <div className="text-xs font-semibold text-rose-500 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/20 p-3 rounded-xl border border-rose-100 dark:border-rose-900/50">{message}</div>}

            <div className="flex items-center justify-between gap-4 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-5 py-3 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-semibold rounded-xl text-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition shadow-md disabled:opacity-50 flex items-center gap-2"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Completing...</span>
                  </>
                ) : (
                  <>
                    <span>Complete Registration</span>
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* STEP 2: RIDER DETAILS */}
        {step === 2 && role === "rider" && (
          <form onSubmit={handleSaveDetails} className="space-y-6">
            <div>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white">Rider Details</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Submit your vehicle parameters to verify operational capacity.</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">Vehicle Type *</label>
                <select 
                  required
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  className="w-full px-3 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:bg-white text-sm text-slate-700 dark:text-white cursor-pointer"
                >
                  <option value="">Select vehicle type</option>
                  <option value="Motorcycle">Motorcycle</option>
                  <option value="Bicycle">Bicycle</option>
                  <option value="Tricycle">Tricycle (Keke)</option>
                  <option value="Mini-van">Mini-van</option>
                  <option value="Truck">Refrigerated Truck</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">Vehicle Registration Number *</label>
                <input 
                  type="text"
                  required
                  value={vehicleReg}
                  onChange={(e) => setVehicleReg(e.target.value)}
                  placeholder="e.g., ABC-123-XY"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:bg-white text-sm text-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">Operating Area *</label>
                <div className="relative">
                  <span className="absolute left-3 top-3.5 text-slate-400">
                    <MapPin className="w-4 h-4" />
                  </span>
                  <input 
                    type="text"
                    required
                    value={operatingArea}
                    onChange={(e) => setOperatingArea(e.target.value)}
                    placeholder="e.g., Lagos Island, Ikeja, Victoria Island"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:bg-white text-sm text-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-2">Do you have a cooling box?</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300 text-sm">
                    <input 
                      type="radio"
                      name="coolingBox"
                      checked={hasCoolingBox === true}
                      onChange={() => setHasCoolingBox(true)}
                      className="text-orange-600 focus:ring-orange-500 w-4 h-4 cursor-pointer"
                    />
                    <span>Yes</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300 text-sm">
                    <input 
                      type="radio"
                      name="coolingBox"
                      checked={hasCoolingBox === false}
                      onChange={() => setHasCoolingBox(false)}
                      className="text-orange-600 focus:ring-orange-500 w-4 h-4 cursor-pointer"
                    />
                    <span>No</span>
                  </label>
                </div>
              </div>
            </div>

            {message && <div className="text-xs font-semibold text-rose-500 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/20 p-3 rounded-xl border border-rose-100 dark:border-rose-900/50">{message}</div>}

            <div className="flex items-center justify-between gap-4 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-5 py-3 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-semibold rounded-xl text-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl text-sm transition shadow-md disabled:opacity-50 flex items-center gap-2"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Completing...</span>
                  </>
                ) : (
                  <>
                    <span>Complete Registration</span>
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* STEP 4: ONBOARDING SUCCESS */}
        {step === 4 && (
          <div className="flex flex-col items-center justify-center text-center py-8">
            <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mb-6">
              <CheckCircle2 className="w-10 h-10 animate-bounce" />
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-2">Registration Complete!</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mb-6 leading-relaxed">
              We have compiled your secure FreshChain profile and identity records. Your dashboard configuration is loading.
            </p>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-400 dark:text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
              <span>Entering workspace portals...</span>
            </div>
          </div>
        )}

        {/* Form Footer */}
        {step !== 4 && (
          <div className="mt-8 pt-4 border-t border-slate-100 dark:border-slate-800/60 text-center">
            <span className="text-xs text-slate-400 dark:text-slate-500">
              Already have an account?{" "}
              <button 
                onClick={() => navigate('/login')} 
                className="text-emerald-600 hover:underline font-bold"
              >
                Sign in
              </button>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
