import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  Camera,
  Image as ImageIcon,
  RefreshCw,
  MapPin,
  Sparkles,
  Building2,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  X,
  Loader2,
  User,
  Package,
  Tag,
} from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  IssueType,
  DepartmentType,
  LocationSource,
  WasteCategory,
  EstimatedVolume,
  SeverityLevel,
  ISSUE_CATEGORIES,
  DEPARTMENT_ROUTING,
  computePriority,
} from '../types';
import { complaintsService } from '../services/complaintsService';
import { authService, UserProfile } from '../services/authService';
import {
  GpsSessionTracker,
  reverseGeocode,
  extractPhotoGps,
  formatCoordinates,
} from '../services/geoService';
import { analyzeWasteImage, WasteAnalysisResult } from '../services/aiService';
import {
  compressImageToUnder300KB,
  uploadPhotoToCloudinary,
} from '../services/imageUploadService';
import { LocationPickerMap } from '../components/LocationPickerMap';
import { WasteCategoryModal } from '../components/WasteCategoryModal';
import { CitizenSignInModal } from '../components/CitizenSignInModal';
import { ClayCard } from '../components/clay/ClayCard';
import { ClayIconBlob } from '../components/clay/ClayIconBlob';
import { ClayWasteIconBlob } from '../components/clay/ClayWasteIconBlob';
import { ConfidenceRing } from '../components/clay/ConfidenceRing';
import { SeverityBadge } from '../components/clay/SeverityBadge';
import { ClayConfetti } from '../components/clay/ClayConfetti';
import { getDefaultSeverityForIssue } from '../styles/clayTheme';

export const ReportPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const prefersReduced = useReducedMotion();

  const paramType = searchParams.get('type') as IssueType | null;
  const initialIssueType: IssueType = paramType || 'garbage_overflow';

  const [issueType, setIssueType] = useState<IssueType>(initialIssueType);
  const [wasteCategory, setWasteCategory] = useState<WasteCategory>('Mixed / Unsegregated');
  const [secondaryCategories, setSecondaryCategories] = useState<string[]>([]);
  const [aiConfidence, setAiConfidence] = useState<number>(0); // 0 to 1
  const [severity, setSeverity] = useState<SeverityLevel>(
    getDefaultSeverityForIssue(initialIssueType)
  );
  const [estimatedVolume, setEstimatedVolume] = useState<EstimatedVolume>('medium (pile)');
  const [itemsDetected, setItemsDetected] = useState<string[]>([]);
  const [aiDescription, setAiDescription] = useState<string>('');
  const [isValidWasteImage, setIsValidWasteImage] = useState<boolean>(true);
  const [rejectionReason, setRejectionReason] = useState<string | null>(null);
  const [aiUnavailable, setAiUnavailable] = useState<boolean>(false);
  const [aiPredictedCategory, setAiPredictedCategory] = useState<string | null>(null);
  const [userCorrectedCategory, setUserCorrectedCategory] = useState<boolean>(false);

  const [isAiAnalyzing, setIsAiAnalyzing] = useState<boolean>(false);
  const [hasAnalyzedPhoto, setHasAnalyzedPhoto] = useState<boolean>(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState<boolean>(false);

  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  // Location & GPS state
  const gpsTrackerRef = useRef<GpsSessionTracker | null>(null);
  const hasUserLockedLocationRef = useRef<boolean>(false);
  const locationRevisionRef = useRef<number>(0);
  const [lat, setLat] = useState<number>(28.6139);
  const [lng, setLng] = useState<number>(77.2090);
  const [accuracyMeters, setAccuracyMeters] = useState<number | null>(null);
  const [locationSource, setLocationSource] = useState<LocationSource>('gps');
  const [capturedAt, setCapturedAt] = useState<number>(Date.now());
  const [address, setAddress] = useState<string>('Warming up GPS…');
  const [isLockingLocation, setIsLockingLocation] = useState<boolean>(false);
  const [improvingMeters, setImprovingMeters] = useState<number | null>(null);
  const [locationLockedBanner, setLocationLockedBanner] = useState<string | null>(null);
  const [locationWarning, setLocationWarning] = useState<string | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [currentUser, setCurrentUser] = useState<UserProfile>(authService.getUser());
  const [description, setDescription] = useState<string>('');
  const [citizenName, setCitizenName] = useState<string>(
    currentUser.isSignedIn ? currentUser.name : ''
  );
  const [citizenContact, setCitizenContact] = useState<string>(
    currentUser.phone || currentUser.email || ''
  );
  const [isSignInModalOpen, setIsSignInModalOpen] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submittedComplaintId, setSubmittedComplaintId] = useState<string | null>(null);

  useEffect(() => {
    return authService.subscribe((updatedUser) => {
      setCurrentUser(updatedUser);
      if (updatedUser.isSignedIn) {
        setCitizenName(updatedUser.name);
        setCitizenContact(updatedUser.phone || updatedUser.email || '');
      }
    });
  }, []);

  // Reset /report cleanly whenever the middle Register button is tapped
  useEffect(() => {
    const resetToken = (location.state as { registerReset?: number } | null)?.registerReset;
    if (!resetToken) return;

    setSubmittedComplaintId(null);
    setPhotoPreview(null);
    setHasAnalyzedPhoto(false);
    setIsValidWasteImage(true);
    setRejectionReason(null);
    setAiUnavailable(false);
    setAiConfidence(0);
    setAiPredictedCategory(null);
    setUserCorrectedCategory(false);
    setItemsDetected([]);
    setAiDescription('');
    setValidationError(null);
    setLocationLockedBanner(null);
    setLocationWarning(null);
    setDescription('');
    setIssueType(paramType || 'garbage_overflow');
    gpsTrackerRef.current?.startWarmup();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [(location.state as { registerReset?: number } | null)?.registerReset, paramType]);

  // Warm up GPS with watchPosition as soon as /report screen opens
  useEffect(() => {
    const tracker = new GpsSessionTracker();
    gpsTrackerRef.current = tracker;
    tracker.startWarmup();

    const previewTimer = setTimeout(async () => {
      if (hasUserLockedLocationRef.current) return;
      const warmed = tracker.getBestFreshReading();
      if (warmed && !hasUserLockedLocationRef.current) {
        setLat(warmed.lat);
        setLng(warmed.lng);
        setAccuracyMeters(Math.round(warmed.accuracyMeters));
        setLocationSource('gps');
        const resolved = await reverseGeocode(warmed.lat, warmed.lng);
        if (!hasUserLockedLocationRef.current) {
          setAddress(resolved);
        }
      } else if (!hasUserLockedLocationRef.current) {
        setAddress('Take a photo or tap "Use my current location"');
      }
    }, 2500);

    return () => {
      clearTimeout(previewTimer);
      tracker.stopWarmup();
    };
  }, []);

  // Compress camera/gallery image to max 1024 px & < 300 KB JPEG before AI & Cloudinary upload
  const compressImageFile = (file: File): Promise<string> => compressImageToUnder300KB(file);

  const lockDeviceLocation = async (customBannerPrefix?: string) => {
    hasUserLockedLocationRef.current = true;
    const currentRevision = ++locationRevisionRef.current;
    const tracker = gpsTrackerRef.current || new GpsSessionTracker();
    gpsTrackerRef.current = tracker;
    tracker.cancelPendingLocks();

    setIsLockingLocation(true);
    setImprovingMeters(null);
    setLocationError(null);
    setLocationLockedBanner(null);

    try {
      const locked = await tracker.lockBestReading((accMeters) => {
        if (locationRevisionRef.current !== currentRevision) return;
        setImprovingMeters(accMeters);
      });

      if (locationRevisionRef.current !== currentRevision) return;

      setLat(locked.lat);
      setLng(locked.lng);
      setAccuracyMeters(locked.accuracyMeters);
      setLocationSource('gps');
      setCapturedAt(locked.capturedAt);
      setAddress(formatCoordinates(locked.lat, locked.lng));

      const resolvedAddr = await reverseGeocode(locked.lat, locked.lng);
      if (locationRevisionRef.current !== currentRevision) return;

      setAddress(resolvedAddr);
      setLocationLockedBanner(
        customBannerPrefix
          ? `${customBannerPrefix}: ${resolvedAddr}`
          : `GPS Locked (±${locked.accuracyMeters ?? '?'} m): ${resolvedAddr}`
      );
    } catch (err: any) {
      if (err?.code === 'CANCELLED' || locationRevisionRef.current !== currentRevision) {
        return;
      }
      setLocationError(
        err.message ||
          'Unable to detect GPS location. Make sure device GPS is turned on, or drag the clay pin manually on the map.'
      );
      setAddress((prev) =>
        prev.includes('Warming') || prev.includes('Take a photo')
          ? formatCoordinates(lat, lng)
          : prev
      );
    } finally {
      if (locationRevisionRef.current === currentRevision) {
        setIsLockingLocation(false);
        setImprovingMeters(null);
      }
    }
  };

  const handlePhotoSelected = async (file: File, fromGallery: boolean) => {
    hasUserLockedLocationRef.current = true;
    setValidationError(null);
    setLocationError(null);
    setLocationWarning(null);
    setLocationLockedBanner(null);
    setIsValidWasteImage(true);
    setRejectionReason(null);

    try {
      const compressedDataUrl = await compressImageFile(file);
      setPhotoPreview(compressedDataUrl);
      performAiClassification(compressedDataUrl);

      if (fromGallery) {
        const exifGps = await extractPhotoGps(file);
        if (exifGps) {
          gpsTrackerRef.current?.stopWarmup();
          const now = Date.now();
          setLat(exifGps.lat);
          setLng(exifGps.lng);
          setAccuracyMeters(15);
          setLocationSource('photo');
          setCapturedAt(now);
          setAddress(formatCoordinates(exifGps.lat, exifGps.lng));

          const resolvedAddr = await reverseGeocode(exifGps.lat, exifGps.lng);
          setAddress(resolvedAddr);
          setLocationLockedBanner(`Photo EXIF Location: ${resolvedAddr}`);
        } else {
          setLocationWarning('This photo has no location. Please confirm on the map.');
          await lockDeviceLocation('Device GPS Fallback');
        }
      } else {
        await lockDeviceLocation();
      }
    } catch (err: any) {
      setValidationError(err.message || 'Could not process the selected photograph.');
    }
  };

  const performAiClassification = async (dataUrl: string) => {
    setIsAiAnalyzing(true);
    setHasAnalyzedPhoto(false);
    setUserCorrectedCategory(false);
    setAiUnavailable(false);

    try {
      const result: WasteAnalysisResult = await analyzeWasteImage(dataUrl);
      setHasAnalyzedPhoto(true);
      setIsValidWasteImage(result.is_valid_waste_image);
      setRejectionReason(result.rejection_reason);

      if (!result.is_valid_waste_image) {
        setAiConfidence(0);
        setItemsDetected([]);
        setAiDescription('');
        return;
      }

      setAiUnavailable(Boolean(result.aiUnavailable));
      setWasteCategory(result.primary_category);
      setAiPredictedCategory(result.aiUnavailable ? null : result.primary_category);
      setSecondaryCategories(result.secondary_categories);
      setAiConfidence(result.confidence);
      setSeverity(result.severity);
      setEstimatedVolume(result.estimated_volume);
      setItemsDetected(result.items_detected);
      setAiDescription(result.description);

      // If AI is confident or classified waste, route waste complaints to Solid Waste Management Dept
      if (!paramType || paramType === 'garbage_overflow') {
        setIssueType('garbage_overflow');
      }

      // If confidence < 0.75 or AI failed/offline, open category picker for confirmation
      if (result.confidence < 0.75 || result.aiUnavailable) {
        setIsCategoryModalOpen(true);
      }
    } catch (e) {
      console.warn('AI waste analysis error:', e);
      setHasAnalyzedPhoto(true);
      setAiUnavailable(true);
      setIsCategoryModalOpen(true);
    } finally {
      setIsAiAnalyzing(false);
    }
  };

  const isWasteComplaint = issueType === 'garbage_overflow';
  const department: DepartmentType = isWasteComplaint
    ? 'Solid Waste Management Dept'
    : DEPARTMENT_ROUTING[issueType];
  const confidencePercent = Math.round(aiConfidence * 100);
  const priority = computePriority(
    severity,
    isWasteComplaint ? wasteCategory : undefined
  );

  const handleResetPhoto = () => {
    setPhotoPreview(null);
    setHasAnalyzedPhoto(false);
    setIsValidWasteImage(true);
    setRejectionReason(null);
    setLocationLockedBanner(null);
    setLocationWarning(null);
    setItemsDetected([]);
    setAiDescription('');
    gpsTrackerRef.current?.startWarmup();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!photoPreview) {
      setValidationError('Please capture or upload a photograph of the civic issue.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (!isValidWasteImage) {
      setValidationError(
        rejectionReason ||
          'This photo was rejected because it does not show waste. Please retake a clear photo.'
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setIsSubmitting(true);

    try {
      let activeProfile = currentUser;

      if (!activeProfile.isSignedIn && (citizenName.trim() || citizenContact.trim())) {
        activeProfile = await authService.loginAsCitizen(
          citizenName.trim() || 'Citizen',
          citizenContact.trim() || activeProfile.uid
        );
      }

      const activeUid = await authService.ensureFirebaseCitizenSession();
      const uploadedPhoto = await uploadPhotoToCloudinary(
        photoPreview,
        'citizen-grievance-portal/before'
      );

      const finalCapturedAt = capturedAt || Date.now();
      const finalCategoryLabel = isWasteComplaint
        ? wasteCategory
        : ISSUE_CATEGORIES[issueType].label;

      const newComplaint = complaintsService.addComplaint({
        userId: activeUid || activeProfile.uid,
        citizenName: activeProfile.name || citizenName.trim() || 'Guest Citizen',
        citizenPhone: activeProfile.phone || activeProfile.email || undefined,
        type: issueType,
        department,
        description: description.trim() || aiDescription,
        photoUrl: uploadedPhoto.url,
        lat,
        lng,
        latitude: lat,
        longitude: lng,
        accuracyMeters,
        locationSource,
        capturedAt: finalCapturedAt,
        address,
        status: 'Assigned',
        confidence: confidencePercent,
        wasteCategory: finalCategoryLabel,
        secondaryCategories,
        aiConfidence,
        severity,
        estimatedVolume: isWasteComplaint ? estimatedVolume : undefined,
        itemsDetected,
        aiDescription,
        userCorrectedCategory,
        priority,
      });

      setSubmittedComplaintId(newComplaint.id);
    } catch (err: any) {
      setValidationError(err.message || 'Failed to submit complaint. Please retry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Screen 5: Complaint Submitted
  if (submittedComplaintId) {
    return (
      <div className="flex-1 pb-36 px-4 pt-6 space-y-5 text-center relative overflow-hidden">
        <div className="relative pt-4">
          <ClayConfetti />
          <motion.div
            initial={prefersReduced ? false : { scale: 0.4, y: 20 }}
            animate={{ scale: [0.4, 1.14, 0.94, 1], y: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="w-20 h-20 rounded-[26px] bg-[#86EFAC] text-[#14532D] mx-auto flex items-center justify-center shadow-clay-blob relative z-10"
          >
            <CheckCircle2 className="w-11 h-11" strokeWidth={2.5} />
          </motion.div>
        </div>

        <div className="space-y-1.5">
          <span className="clay-badge inline-block bg-[#BAE6FD] text-[#0369A1] text-[11px] font-extrabold uppercase tracking-wider px-3 py-1">
            Complaint Registered
          </span>
          <h1 className="text-2xl font-black text-[#173B57] pt-1">
            Thank You, {currentUser.isSignedIn ? currentUser.name : 'Citizen'}!
          </h1>
          <p className="text-xs font-semibold text-[#4F7592] max-w-xs mx-auto">
            Your grievance has been auto-routed to the designated municipal department.
          </p>
        </div>

        <ClayCard index={0} className="p-4 text-left space-y-3">
          <div className="flex items-center justify-between pb-2">
            <span className="text-xs font-bold text-[#4F7592]">Complaint Reference ID</span>
            <span className="clay-badge bg-[#38BDF8] text-white font-mono text-sm font-black px-3.5 py-1">
              {submittedComplaintId}
            </span>
          </div>

          <div className="clay-pressed p-3 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-[#4F7592] font-semibold">Registered By:</span>
              <span className="font-extrabold text-[#173B57]">{currentUser.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#4F7592] font-semibold">Category:</span>
              <span className="font-extrabold text-[#173B57]">
                {isWasteComplaint ? wasteCategory : ISSUE_CATEGORIES[issueType].label}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#4F7592] font-semibold">Routed Department:</span>
              <span className="font-extrabold text-[#0369A1]">{department}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#4F7592] font-semibold">Priority:</span>
              <span className="font-extrabold uppercase text-[#173B57]">{priority}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#4F7592] font-semibold">Location Source:</span>
              <span className="font-extrabold text-[#173B57] uppercase">
                {locationSource} {accuracyMeters != null ? `(±${accuracyMeters} m)` : ''}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#4F7592] font-semibold">Location:</span>
              <span className="font-bold text-[#173B57] max-w-[180px] text-right truncate">
                {address}
              </span>
            </div>
          </div>
        </ClayCard>

        <div className="space-y-2.5 pt-1">
          <Link
            to="/complaints"
            className="clay-button w-full min-h-[50px] text-white font-extrabold text-sm flex items-center justify-center gap-2"
          >
            Track Status in My Complaints
          </Link>
          <button
            onClick={() => {
              setSubmittedComplaintId(null);
              handleResetPhoto();
              setDescription('');
            }}
            className="clay-button-secondary w-full min-h-[48px] font-extrabold text-xs text-[#173B57]"
          >
            File Another Grievance
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 pb-36 px-4 pt-3 space-y-5">
      {/* Top Title & Back button */}
      <div className="flex items-center gap-3 pb-1">
        <button
          onClick={() => navigate(-1)}
          className="clay-button-secondary w-10 h-10 rounded-[14px] flex items-center justify-center text-[#173B57]"
          aria-label="Go back"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-xl font-black text-[#173B57]">Register a Complaint</h1>
          <p className="text-xs font-semibold text-[#4F7592]">
            AI waste identification &amp; high-accuracy GPS geotagging
          </p>
        </div>
      </div>

      {validationError && (
        <div className="p-3 bg-[#FCA5A5] text-[#7F1D1D] rounded-2xl text-xs font-bold flex items-start gap-2 shadow-clay-badge">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{validationError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* 1. Camera / Gallery inside Clay Card */}
        <ClayCard index={0} className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#4F7592]">
              1. Issue Photograph
            </span>
            <span className="clay-badge bg-[#BAE6FD] text-[#0369A1] text-[10px] font-extrabold px-2.5 py-0.5">
              Max 1024px · AI Scan
            </span>
          </div>

          <input
            id="report-camera-input"
            type="file"
            accept="image/*"
            capture="environment"
            ref={cameraInputRef}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handlePhotoSelected(file, false);
              e.target.value = '';
            }}
            className="sr-only"
          />

          <input
            id="report-gallery-input"
            type="file"
            accept="image/*"
            ref={galleryInputRef}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handlePhotoSelected(file, true);
              e.target.value = '';
            }}
            className="sr-only"
          />

          {!photoPreview ? (
            <div className="clay-pressed p-5 text-center space-y-3">
              <label
                htmlFor="report-camera-input"
                className="block cursor-pointer group"
              >
                <div className="w-16 h-16 rounded-[20px] bg-[#38BDF8] text-white mx-auto flex items-center justify-center shadow-clay-button mb-3 group-hover:scale-105 transition-transform">
                  <Camera className="w-7 h-7" />
                </div>
                <h3 className="text-sm font-extrabold text-[#173B57]">
                  Take Photo or Upload from Gallery
                </h3>
                <p className="text-[11px] font-semibold text-[#4F7592] mt-1">
                  Gemini AI checks validity &amp; classifies SWM waste categories
                </p>
              </label>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <label
                  htmlFor="report-camera-input"
                  role="button"
                  tabIndex={0}
                  className="clay-button min-h-[48px] text-white font-extrabold text-xs flex items-center justify-center gap-1.5 px-3 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>Open Camera</span>
                </label>
                <label
                  htmlFor="report-gallery-input"
                  role="button"
                  tabIndex={0}
                  className="clay-button-secondary min-h-[48px] text-[#0369A1] font-extrabold text-xs flex items-center justify-center gap-1.5 px-3 cursor-pointer"
                >
                  <ImageIcon className="w-4 h-4" />
                  <span>Gallery Photo</span>
                </label>
              </div>
            </div>
          ) : (
            <div className="relative rounded-[18px] overflow-hidden shadow-clay-pressed bg-slate-900">
              <img
                src={photoPreview}
                alt="Complaint preview"
                className="w-full h-52 object-cover"
              />
              <div className="absolute top-2.5 right-2.5 flex items-center gap-2 z-20">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="clay-badge px-3 py-1.5 bg-white/95 text-[#173B57] text-xs font-extrabold flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#0369A1]" />
                  <span>Retake</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetPhoto}
                  className="clay-badge w-8 h-8 bg-[#FCA5A5] text-[#7F1D1D] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Clay Scanning Animation: Rounded scanner line + pulsing clay ring */}
              {isAiAnalyzing && (
                <div className="absolute inset-0 bg-[#173B57]/55 backdrop-blur-xs flex flex-col items-center justify-center text-white px-4 text-center z-10 overflow-hidden">
                  {!prefersReduced && (
                    <motion.div
                      initial={{ top: '8%' }}
                      animate={{ top: ['8%', '86%', '8%'] }}
                      transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute left-3 right-3 h-2 rounded-full bg-gradient-to-r from-[#BAE6FD] via-[#38BDF8] to-[#BAE6FD] shadow-[0_0_16px_rgba(56,189,248,0.95)]"
                    />
                  )}

                  <motion.div
                    animate={
                      prefersReduced
                        ? undefined
                        : { scale: [1, 1.12, 1], opacity: [0.9, 1, 0.9] }
                    }
                    transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                    className="w-16 h-16 rounded-full bg-[#38BDF8]/30 flex items-center justify-center shadow-clay-button mb-2"
                  >
                    <div className="w-11 h-11 rounded-full bg-[#38BDF8] flex items-center justify-center shadow-clay-blob">
                      <Sparkles className="w-5 h-5 text-white" />
                    </div>
                  </motion.div>

                  <span className="text-sm font-extrabold tracking-wide">
                    Scanning Waste Image…
                  </span>
                  <span className="text-[11px] text-[#BAE6FD] mt-0.5 font-semibold">
                    Checking SWM 2016 categories &amp; severity
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Invalid waste photo rejection banner + Retake photo */}
          {hasAnalyzedPhoto && !isValidWasteImage && (
            <div className="p-3.5 bg-[#FCA5A5] text-[#7F1D1D] rounded-2xl text-xs space-y-2.5 shadow-clay-badge">
              <div className="flex items-start gap-2 font-bold">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-extrabold block">Photo Not Accepted</span>
                  <p className="text-[11px] font-semibold mt-0.5 leading-snug">
                    {rejectionReason ||
                      'This photo does not appear to show waste or garbage. Please take a clear picture of the issue.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="clay-button w-full min-h-[44px] text-white font-extrabold text-xs flex items-center justify-center gap-1.5"
              >
                <Camera className="w-4 h-4" />
                <span>Retake photo</span>
              </button>
            </div>
          )}

          {/* Location improvement progress */}
          {isLockingLocation && (
            <div className="p-2.5 bg-[#BAE6FD] text-[#0C4A6E] rounded-2xl text-xs flex items-center gap-2 font-bold shadow-clay-badge">
              <Loader2 className="w-4 h-4 animate-spin flex-shrink-0" />
              <span>
                {improvingMeters != null
                  ? `Improving location accuracy… ±${improvingMeters} m`
                  : 'Improving location accuracy… acquiring GPS lock'}
              </span>
            </div>
          )}

          {locationWarning && (
            <div className="p-2.5 bg-[#FCD34D] text-[#78350F] rounded-2xl text-xs flex items-start gap-2 font-bold shadow-clay-badge">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{locationWarning}</span>
            </div>
          )}

          {locationLockedBanner && !isLockingLocation && (
            <div className="p-2.5 bg-[#86EFAC] text-[#14532D] rounded-2xl text-xs flex items-center justify-between font-bold shadow-clay-badge">
              <div className="flex items-center gap-2 min-w-0 pr-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">{locationLockedBanner}</span>
              </div>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-white/60 flex-shrink-0">
                {locationSource === 'photo' ? 'EXIF' : 'Locked'}
              </span>
            </div>
          )}

          {locationError && !isLockingLocation && (
            <div className="p-3 bg-[#FCA5A5] text-[#7F1D1D] rounded-2xl text-xs flex items-start gap-2 font-bold shadow-clay-badge">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{locationError}</span>
            </div>
          )}
        </ClayCard>

        {/* 2. AI Waste Identification Result Chip with Confidence Ring, Severity & Item Tags */}
        <ClayCard index={1} className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              {hasAnalyzedPhoto && !aiUnavailable && isValidWasteImage ? (
                <ConfidenceRing confidence={confidencePercent} />
              ) : (
                <div className="w-11 h-11 rounded-full bg-[#EAF6FF] flex items-center justify-center shadow-clay-pressed flex-shrink-0">
                  <Sparkles className="w-5 h-5 text-[#0369A1]" />
                </div>
              )}

              <div className="min-w-0">
                <span className="text-[10px] text-[#4F7592] font-extrabold uppercase tracking-wider block">
                  {hasAnalyzedPhoto && aiConfidence >= 0.75 && isValidWasteImage
                    ? 'Confirmed Waste Category'
                    : 'Waste / Issue Category'}
                </span>
                <span className="text-sm font-extrabold text-[#173B57] block truncate">
                  {isWasteComplaint ? wasteCategory : ISSUE_CATEGORIES[issueType].label}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsCategoryModalOpen(true)}
              className="clay-button-secondary px-3.5 py-2 text-xs font-extrabold text-[#0369A1] flex-shrink-0"
            >
              Change
            </button>
          </div>

          {/* Confirmed category chip with icon / Low confidence prompt / AI offline notice */}
          {hasAnalyzedPhoto && isValidWasteImage && aiUnavailable && (
            <div className="p-2.5 bg-[#FCD34D] text-[#78350F] rounded-2xl text-xs font-bold flex items-start gap-2 shadow-clay-badge">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>
                AI offline or unavailable — select the category manually using <strong>"Change"</strong> and continue normally.
              </span>
            </div>
          )}

          {hasAnalyzedPhoto && isValidWasteImage && !aiUnavailable && aiConfidence < 0.75 && (
            <div className="p-2.5 bg-[#FCD34D] text-[#78350F] rounded-2xl text-xs font-bold flex items-start gap-2 shadow-clay-badge">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>
                We're not sure ({confidencePercent}%) — please confirm or change the category.
              </span>
            </div>
          )}

          {hasAnalyzedPhoto && isValidWasteImage && !aiUnavailable && aiConfidence >= 0.75 && (
            <div className="p-2.5 bg-[#86EFAC] text-[#14532D] rounded-2xl text-xs font-extrabold flex items-center gap-2 shadow-clay-badge">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>
                Confirmed: {isWasteComplaint ? wasteCategory : ISSUE_CATEGORIES[issueType].label} ({confidencePercent}%)
              </span>
            </div>
          )}

          {/* Category Blob, Department & Severity Badge */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2.5 min-w-0">
              {isWasteComplaint ? (
                <ClayWasteIconBlob category={wasteCategory} size="sm" />
              ) : (
                <ClayIconBlob type={issueType} size="sm" />
              )}
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-[#4F7592] block">Routed Dept</span>
                <span className="text-xs font-extrabold text-[#0369A1] flex items-center gap-1 truncate">
                  <Building2 className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="truncate">{department}</span>
                </span>
              </div>
            </div>
            <SeverityBadge severity={severity} size="md" />
          </div>

          {/* Estimated Volume & AI Description */}
          {hasAnalyzedPhoto && isValidWasteImage && !aiUnavailable && (
            <div className="space-y-2">
              {isWasteComplaint && (
                <div className="flex items-center gap-2 text-[11px] font-bold text-[#4F7592]">
                  <Package className="w-3.5 h-3.5 text-[#0369A1]" />
                  <span>Estimated Volume:</span>
                  <span className="clay-badge bg-[#EAF6FF] text-[#173B57] px-2.5 py-0.5">
                    {estimatedVolume}
                  </span>
                </div>
              )}

              {aiDescription && (
                <p className="clay-pressed text-[11px] font-semibold text-[#173B57] p-2.5 leading-snug">
                  💡 {aiDescription}
                </p>
              )}

              {/* Detected Items as Small Clay Tags */}
              {itemsDetected.length > 0 && (
                <div className="space-y-1">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#4F7592] flex items-center gap-1">
                    <Tag className="w-3 h-3 text-[#0369A1]" /> Items Detected
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {itemsDetected.map((item, i) => (
                      <span
                        key={i}
                        className="clay-badge bg-[#EAF6FF] text-[#173B57] text-[10px] font-extrabold px-2.5 py-1"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </ClayCard>

        {/* 3. Map inside Clay Card */}
        <ClayCard index={2} className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#4F7592]">
              2. Location Pinpoint
            </span>
            <span className="text-[11px] text-[#4F7592] font-mono font-bold">
              {lat.toFixed(5)}°, {lng.toFixed(5)}°
            </span>
          </div>

          <div className="clay-pressed p-3 flex items-start gap-2.5 text-xs">
            <MapPin className="w-4 h-4 text-[#0369A1] flex-shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-bold text-[#4F7592] block">
                Detected Address (Nominatim)
              </span>
              <p className="font-extrabold text-[#173B57] leading-snug">{address}</p>
            </div>
          </div>

          <LocationPickerMap
            lat={lat}
            lng={lng}
            accuracyMeters={accuracyMeters}
            locationSource={locationSource}
            height="215px"
            onChange={(newLat, newLng, newAddr, newSource, newAcc) => {
              hasUserLockedLocationRef.current = true;
              locationRevisionRef.current += 1;
              gpsTrackerRef.current?.cancelPendingLocks();
              setIsLockingLocation(false);
              setImprovingMeters(null);
              setLat(newLat);
              setLng(newLng);
              setAddress(newAddr);
              setLocationSource(newSource);
              setAccuracyMeters(newAcc);
              if (newSource === 'manual') {
                setCapturedAt(Date.now());
                setLocationWarning(null);
                setLocationLockedBanner(null);
              }
            }}
          />
        </ClayCard>

        {/* 4. Additional Notes & Reporter */}
        <ClayCard index={3} className="p-4 space-y-3.5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-extrabold uppercase tracking-wider text-[#4F7592]">
                3. Additional Notes (Optional)
              </label>
              <span className="text-[11px] font-bold text-[#4F7592]">Max 300</span>
            </div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value.slice(0, 300))}
              rows={3}
              placeholder="Landmarks, severity, or nearest pole/house number..."
              className="clay-input w-full p-3.5 text-xs font-semibold resize-none"
            />
          </div>

          <div className="space-y-2 pt-1">
            <label className="text-xs font-extrabold uppercase tracking-wider text-[#4F7592] block">
              4. Your Details (Reporter)
            </label>
            {currentUser.isSignedIn ? (
              <div className="clay-pressed p-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="clay-icon-blob w-9 h-9 rounded-full bg-[#BAE6FD] text-[#0369A1]">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="font-extrabold text-[#173B57] block truncate">
                      {currentUser.name}
                    </span>
                    <span className="text-[11px] font-semibold text-[#4F7592] block truncate">
                      {currentUser.phone || currentUser.email}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSignInModalOpen(true)}
                  className="clay-button-secondary px-3 py-1.5 text-xs font-extrabold text-[#0369A1]"
                >
                  Change
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <input
                  type="text"
                  value={citizenName}
                  onChange={(e) => setCitizenName(e.target.value)}
                  placeholder="Your full name (optional)"
                  className="clay-input w-full min-h-[48px] px-4 text-xs font-semibold"
                />
                <input
                  type="text"
                  value={citizenContact}
                  onChange={(e) => setCitizenContact(e.target.value)}
                  placeholder="Mobile number or email (to track in My Complaints)"
                  className="clay-input w-full min-h-[48px] px-4 text-xs font-semibold"
                />
              </div>
            )}
          </div>
        </ClayCard>

        {validationError && (
          <div className="p-3 bg-[#FCA5A5] text-[#7F1D1D] rounded-2xl text-xs font-bold flex items-start gap-2 shadow-clay-badge">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{validationError}</span>
          </div>
        )}

        {/* 5. Clay Submit Button */}
        <button
          type="submit"
          disabled={isSubmitting || isAiAnalyzing || !isValidWasteImage}
          className="clay-button w-full min-h-[54px] text-white font-black text-sm flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Routing Complaint...</span>
            </>
          ) : isAiAnalyzing ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Scanning Waste Photo...</span>
            </>
          ) : !isValidWasteImage ? (
            <>
              <AlertCircle className="w-5 h-5" />
              <span>Retake Waste Photo Above</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-5 h-5" />
              <span>Submit Complaint</span>
            </>
          )}
        </button>
      </form>

      <WasteCategoryModal
        isOpen={isCategoryModalOpen}
        selectedWasteCategory={wasteCategory}
        selectedIssueType={issueType}
        onSelectWaste={(cat) => {
          setIssueType('garbage_overflow');
          setWasteCategory(cat);
          if (aiPredictedCategory && cat !== aiPredictedCategory) {
            setUserCorrectedCategory(true);
          } else if (!aiPredictedCategory) {
            setUserCorrectedCategory(true);
          }
          if (cat === 'Domestic Hazardous' || cat === 'E-waste') {
            setSeverity('high');
          }
        }}
        onSelectCivicIssue={(newType) => {
          setIssueType(newType);
          setSeverity(getDefaultSeverityForIssue(newType));
          setUserCorrectedCategory(true);
        }}
        onClose={() => setIsCategoryModalOpen(false)}
      />

      <CitizenSignInModal
        isOpen={isSignInModalOpen}
        onClose={() => setIsSignInModalOpen(false)}
      />
    </div>
  );
};
