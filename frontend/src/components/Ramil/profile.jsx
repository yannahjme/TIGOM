import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Camera, Trash2, ZoomIn, ZoomOut, RotateCw, Check, X } from "lucide-react";
import { api, notifyDataChanged, onDataChanged } from "../../lib/api";
import { loadSavedAvatar, saveAvatarForUser } from "../../utils/avatarStorage";

const API_BASE = "http://localhost:3001";
const MAX_FILE_BYTES = 4 * 1024 * 1024; // 4 MB raw file cap before cropping
const OUTPUT_AVATAR_SIZE = 320; // px square output
const CROP_VIEWPORT_SIZE = 260; // px interactive crop box

function getStoredUser() {
  try {
    const raw =
      sessionStorage.getItem("tigomUser") ||
      localStorage.getItem("tigomUser") ||
      localStorage.getItem("profile");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function resolveUserAvatar(userObj) {
  if (!userObj) return "";
  const backendOrObjAvatar = userObj.avatar || userObj.avatar_url || "";
  if (backendOrObjAvatar) return backendOrObjAvatar;
  return loadSavedAvatar(userObj);
}

function readImageElement(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image format."));
      img.onload = () => resolve(img);
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function getBaseScale(imgWidth, imgHeight, rotationDeg, viewportSize) {
  const isSwapped = Math.abs(rotationDeg % 180) === 90;
  const effW = isSwapped ? imgHeight : imgWidth;
  const effH = isSwapped ? imgWidth : imgHeight;
  return Math.max(viewportSize / effW, viewportSize / effH);
}

function clampOffset(offsetX, offsetY, imgWidth, imgHeight, rotationDeg, zoom, viewportSize) {
  const isSwapped = Math.abs(rotationDeg % 180) === 90;
  const effW = isSwapped ? imgHeight : imgWidth;
  const effH = isSwapped ? imgWidth : imgHeight;
  const baseScale = getBaseScale(imgWidth, imgHeight, rotationDeg, viewportSize);
  const totalScale = baseScale * zoom;

  const renderedW = effW * totalScale;
  const renderedH = effH * totalScale;

  const maxX = Math.max(0, (renderedW - viewportSize) / 2);
  const maxY = Math.max(0, (renderedH - viewportSize) / 2);

  return {
    x: Math.min(maxX, Math.max(-maxX, offsetX)),
    y: Math.min(maxY, Math.max(-maxY, offsetY)),
  };
}

function renderCroppedAvatar({
  image,
  zoom,
  offset,
  rotation,
  viewportSize = CROP_VIEWPORT_SIZE,
  outputSize = OUTPUT_AVATAR_SIZE,
}) {
  const canvas = document.createElement("canvas");
  canvas.width = outputSize;
  canvas.height = outputSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas is not supported in this browser.");
  }

  const ratio = outputSize / viewportSize;
  const baseScale = getBaseScale(
    image.naturalWidth || image.width,
    image.naturalHeight || image.height,
    rotation,
    viewportSize
  );
  const totalScale = baseScale * zoom * ratio;

  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, outputSize, outputSize);

  ctx.translate(
    outputSize / 2 + offset.x * ratio,
    outputSize / 2 + offset.y * ratio
  );
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.scale(totalScale, totalScale);
  ctx.drawImage(
    image,
    -(image.naturalWidth || image.width) / 2,
    -(image.naturalHeight || image.height) / 2
  );
  ctx.restore();

  return canvas.toDataURL("image/jpeg", 0.88);
}

export default function ProfileInformation({ onOpenNotifications }) {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const dragStartRef = useRef(null);

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Cropper modal state
  const [cropModal, setCropModal] = useState({
    open: false,
    image: null,
    src: "",
    zoom: 1,
    rotation: 0,
    offset: { x: 0, y: 0 },
    isDragging: false,
  });

  const [profile, setProfile] = useState(() => {
    const saved = getStoredUser();
    return {
      id: saved?.id || saved?.user_id || null,
      name: saved?.full_name || saved?.fullname || saved?.name || "",
      email: saved?.email || "",
      school: saved?.school || "",
      joined: saved?.joined || saved?.created_at || "",
      avatar: resolveUserAvatar(saved),
    };
  });

  // Live figures for the four boxes (all from the backend)
  const [stats, setStats] = useState(null);

  // SQLite saves UTC like "2026-12-15 12:50:33"; show it as a local date
  const formatJoined = (value) => {
    if (!value) return "—";
    const date = new Date(
      /^\d{4}-\d{2}-\d{2} \d/.test(value) ? `${value.replace(" ", "T")}Z` : value
    );
    return Number.isNaN(date.getTime())
      ? String(value)
      : date.toLocaleDateString("en-PH", {
          year: "numeric",
          month: "long",
          day: "numeric",
        });
  };

  useEffect(() => {
    const saved = getStoredUser();
    if (!saved) return;

    const userId = saved.id || saved.user_id;
    const localAvatar = resolveUserAvatar(saved);

    setProfile((prev) => ({
      ...prev,
      id: userId || prev.id,
      name: saved.full_name || saved.fullname || saved.name || prev.name,
      email: saved.email || prev.email,
      school: saved.school || prev.school,
      joined: saved.joined || saved.created_at || prev.joined,
      avatar: localAvatar || prev.avatar,
    }));

    if (!userId) return;

    fetch(`${API_BASE}/api/profile/${userId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const user = data?.user || data;
        if (!user) return;

        const mergedUser = { ...saved, ...user };
        const serverAvatar = user.avatar || user.avatar_url || "";
        const perAccountAvatar = loadSavedAvatar(mergedUser);
        const finalAvatar = serverAvatar || perAccountAvatar || localAvatar || "";

        if (finalAvatar) {
          saveAvatarForUser(mergedUser, finalAvatar);
        }

        setProfile((prev) => ({
          ...prev,
          id: user.id || user.user_id || prev.id,
          name: user.full_name || user.fullname || user.name || prev.name,
          email: user.email || prev.email,
          school: user.school || prev.school,
          joined: user.joined || user.created_at || prev.joined,
          avatar: finalAvatar,
        }));
      })
      .catch(() => {
        // Keep per-account stored avatar if backend profile endpoint is offline
      });
  }, []);

  const userIdForStats = profile.id;

  const loadStats = useCallback(async () => {
    if (!userIdForStats) return;
    try {
      const data = await api(`/api/profile/${userIdForStats}`);
      setStats(data.stats);
      const settings = await api(`/api/settings/${userIdForStats}`);
      setProfile((prev) => ({
        ...prev,
        school: settings.school || prev.school,
      }));
    } catch {
      // Keep what is shown if the backend is offline
    }
  }, [userIdForStats]);

  useEffect(() => {
    loadStats();
    return onDataChanged(loadStats);
  }, [loadStats]);

  const handleChange = (e) => {
    setErrorMessage("");
    setStatusMessage("");
    setProfile((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const persistLocalUser = (updated) => {
    const existing = getStoredUser() || {};
    const merged = {
      ...existing,
      ...updated,
      full_name: updated.name,
      fullname: updated.name,
      avatar: updated.avatar || "",
      avatar_url: updated.avatar || "",
    };

    saveAvatarForUser(merged, updated.avatar || "");

    try {
      localStorage.setItem("tigomUser", JSON.stringify(merged));
      localStorage.setItem("profile", JSON.stringify(merged));
      if (sessionStorage.getItem("tigomUser")) {
        sessionStorage.setItem("tigomUser", JSON.stringify(merged));
      }
    } catch {
      // Ignore storage errors if already saved per-account
    }
  };

  const handleAvatarFileSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setErrorMessage("");
    setStatusMessage("");

    if (!file.type.startsWith("image/")) {
      setErrorMessage("Please choose a valid image file (PNG, JPG, or WEBP).");
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setErrorMessage("Please choose an image smaller than 4 MB.");
      return;
    }

    try {
      const img = await readImageElement(file);
      setCropModal({
        open: true,
        image: img,
        src: img.src,
        zoom: 1,
        rotation: 0,
        offset: { x: 0, y: 0 },
        isDragging: false,
      });
    } catch (err) {
      setErrorMessage(err.message || "Could not load selected image.");
    }
  };

  const handleCropZoomChange = (nextZoom) => {
    const clampedZoom = Math.min(3, Math.max(1, Number(nextZoom) || 1));
    setCropModal((prev) => {
      if (!prev.image) return { ...prev, zoom: clampedZoom };
      const w = prev.image.naturalWidth || prev.image.width;
      const h = prev.image.naturalHeight || prev.image.height;
      return {
        ...prev,
        zoom: clampedZoom,
        offset: clampOffset(
          prev.offset.x,
          prev.offset.y,
          w,
          h,
          prev.rotation,
          clampedZoom,
          CROP_VIEWPORT_SIZE
        ),
      };
    });
  };

  const handleCropRotate = () => {
    setCropModal((prev) => {
      const nextRotation = (prev.rotation + 90) % 360;
      if (!prev.image) return { ...prev, rotation: nextRotation };
      const w = prev.image.naturalWidth || prev.image.width;
      const h = prev.image.naturalHeight || prev.image.height;
      return {
        ...prev,
        rotation: nextRotation,
        offset: clampOffset(
          prev.offset.x,
          prev.offset.y,
          w,
          h,
          nextRotation,
          prev.zoom,
          CROP_VIEWPORT_SIZE
        ),
      };
    });
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      originX: cropModal.offset.x,
      originY: cropModal.offset.y,
    };
    setCropModal((prev) => ({ ...prev, isDragging: true }));
  };

  const handlePointerMove = (e) => {
    if (!cropModal.isDragging || !dragStartRef.current || !cropModal.image) {
      return;
    }
    const dx = e.clientX - dragStartRef.current.clientX;
    const dy = e.clientY - dragStartRef.current.clientY;
    const w = cropModal.image.naturalWidth || cropModal.image.width;
    const h = cropModal.image.naturalHeight || cropModal.image.height;

    setCropModal((prev) => ({
      ...prev,
      offset: clampOffset(
        dragStartRef.current.originX + dx,
        dragStartRef.current.originY + dy,
        w,
        h,
        prev.rotation,
        prev.zoom,
        CROP_VIEWPORT_SIZE
      ),
    }));
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
    setCropModal((prev) => (prev.isDragging ? { ...prev, isDragging: false } : prev));
  };

  const handleCancelCrop = () => {
    dragStartRef.current = null;
    setCropModal({
      open: false,
      image: null,
      src: "",
      zoom: 1,
      rotation: 0,
      offset: { x: 0, y: 0 },
      isDragging: false,
    });
  };

  const handleApplyCrop = async () => {
    if (!cropModal.image) return;

    try {
      const croppedDataUrl = renderCroppedAvatar({
        image: cropModal.image,
        zoom: cropModal.zoom,
        offset: cropModal.offset,
        rotation: cropModal.rotation,
      });

      const nextProfile = { ...profile, avatar: croppedDataUrl };
      setProfile(nextProfile);
      persistLocalUser(nextProfile);

      if (profile.id) {
        try {
          await api(`/api/profile/${profile.id}`, {
            method: "PUT",
            body: {
              full_name: profile.name,
              email: profile.email,
              currency: getStoredUser()?.currency || "PHP",
              avatar: croppedDataUrl,
            },
          });
        } catch {
          // Photo stays saved per-account locally if backend doesn't store avatar yet
        }
      }

      notifyDataChanged();
      handleCancelCrop();
      setStatusMessage("Profile photo saved for your account.");
    } catch (err) {
      setErrorMessage(err.message || "Could not crop image.");
    }
  };

  const handleRemoveAvatar = async () => {
    setErrorMessage("");
    setStatusMessage("");

    const nextProfile = { ...profile, avatar: "" };
    setProfile(nextProfile);
    persistLocalUser(nextProfile);

    if (profile.id) {
      try {
        await api(`/api/profile/${profile.id}`, {
          method: "PUT",
          body: {
            full_name: profile.name,
            email: profile.email,
            currency: getStoredUser()?.currency || "PHP",
            avatar: "",
          },
        });
      } catch {
        // Ignore backend error if offline
      }
    }

    notifyDataChanged();
    setStatusMessage("Profile photo removed.");
  };

  const handleSave = async () => {
    setSaving(true);
    setErrorMessage("");
    setStatusMessage("");

    try {
      if (!profile.id) throw new Error("Please log in again.");

      const payload = {
        full_name: profile.name,
        email: profile.email,
        currency: getStoredUser()?.currency || "PHP",
        avatar: profile.avatar || "",
      };

      const { user: updatedUser } = await api(`/api/profile/${profile.id}`, {
        method: "PUT",
        body: payload,
      });
      await api(`/api/settings/${profile.id}`, {
        method: "PUT",
        body: { school: profile.school },
      });

      const nextProfile = {
        ...profile,
        name: updatedUser?.full_name || profile.name,
        email: updatedUser?.email || profile.email,
        avatar: updatedUser?.avatar || updatedUser?.avatar_url || profile.avatar,
      };
      setProfile(nextProfile);
      persistLocalUser(nextProfile);
      setStatusMessage("Profile saved.");
      setEditing(false);
      notifyDataChanged();
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    const saved = getStoredUser();
    if (saved) {
      setProfile((prev) => ({
        ...prev,
        name: saved.full_name || saved.fullname || saved.name || prev.name,
        email: saved.email || prev.email,
        school: saved.school || prev.school,
        avatar: resolveUserAvatar(saved) || prev.avatar,
      }));
    }
    setErrorMessage("");
    setEditing(false);
  };

  const isProfileComplete = Boolean(
    profile.name.trim() && profile.email.trim() && profile.school.trim()
  );

  const peso = (n) =>
    `₱${Number(n || 0).toLocaleString("en-PH", { maximumFractionDigits: 2 })}`;
  const days = stats?.noSpendStreakDays ?? 0;
  const dash = (value) => (stats ? value : "—");
  const initialLetter = profile.name.trim().charAt(0).toUpperCase() || "U";

  const previewStyle = cropModal.image
    ? (() => {
        const w = cropModal.image.naturalWidth || cropModal.image.width;
        const h = cropModal.image.naturalHeight || cropModal.image.height;
        const baseScale = getBaseScale(w, h, cropModal.rotation, CROP_VIEWPORT_SIZE);
        const totalScale = baseScale * cropModal.zoom;
        return {
          width: `${w}px`,
          height: `${h}px`,
          maxWidth: "none",
          position: "absolute",
          left: "50%",
          top: "50%",
          transform: `translate(-50%, -50%) translate(${cropModal.offset.x}px, ${cropModal.offset.y}px) rotate(${cropModal.rotation}deg) scale(${totalScale})`,
          transformOrigin: "center center",
          userSelect: "none",
          pointerEvents: "none",
        };
      })()
    : undefined;

  return (
    <main className="p-6 sm:p-10">
      {/* HEADER */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <p className="uppercase tracking-[4px] text-green-700 font-semibold text-sm">
            My Account
          </p>

          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mt-1">
            Profile
          </h1>

          <p className="text-gray-500 mt-2">
            Update your personal information to personalize your TIGOM experience.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="bg-green-700 text-white px-6 py-3.5 rounded-2xl font-semibold hover:bg-green-800 cursor-pointer"
        >
          Go to Dashboard →
        </button>
      </div>

      {statusMessage && (
        <div className="mb-6 rounded-2xl bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800">
          {statusMessage}
        </div>
      )}

      {errorMessage && (
        <div className="mb-6 rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {errorMessage}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* PROFILE CARD */}
        <div className="lg:col-span-2 bg-white rounded-3xl border p-6 sm:p-8">
          <div className="flex flex-wrap justify-between items-start gap-4 mb-8">
            <div className="flex gap-5 items-start">
              <div className="flex flex-col items-center gap-2.5 shrink-0">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-green-100 border border-green-200 flex items-center justify-center text-3xl sm:text-4xl font-bold text-green-700 overflow-hidden">
                  {profile.avatar ? (
                    <img
                      src={profile.avatar}
                      alt={`${profile.name || "User"} profile`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    initialLetter
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleAvatarFileSelect}
                  className="hidden"
                />

                {editing && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-300 bg-white text-xs font-semibold text-gray-800 hover:bg-green-50 hover:border-green-600 hover:text-green-800 transition cursor-pointer"
                    >
                      <Camera size={13} />
                      {profile.avatar ? "Change Photo" : "Upload Photo"}
                    </button>

                    {profile.avatar && (
                      <button
                        type="button"
                        onClick={handleRemoveAvatar}
                        title="Remove photo"
                        aria-label="Remove profile photo"
                        className="inline-flex items-center justify-center p-1.5 rounded-xl border border-gray-200 bg-white text-gray-500 hover:bg-red-50 hover:border-red-300 hover:text-red-600 transition cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                {editing ? (
                  <>
                    <input
                      type="text"
                      name="name"
                      value={profile.name}
                      onChange={handleChange}
                      placeholder="Full Name"
                      className="border p-2 rounded-lg mb-2 w-full"
                    />

                    <input
                      type="email"
                      name="email"
                      value={profile.email}
                      onChange={handleChange}
                      placeholder="Email Address"
                      className="border p-2 rounded-lg mb-2 w-full"
                    />

                    <input
                      type="text"
                      name="school"
                      value={profile.school}
                      onChange={handleChange}
                      placeholder="School / University"
                      className="border p-2 rounded-lg w-full"
                    />
                  </>
                ) : (
                  <>
                    <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
                      {profile.name}
                    </h2>

                    <p className="text-gray-500">{profile.email}</p>

                    <p className="text-gray-500">
                      {profile.school || "No school added yet"}
                    </p>

                    <p className="text-gray-500 text-sm">
                      Joined {formatJoined(profile.joined)}
                    </p>
                  </>
                )}
              </div>
            </div>

            {editing ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={saving}
                  className="border px-4 py-2 rounded-xl text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="bg-green-700 text-white px-5 py-2 rounded-xl hover:bg-green-800 disabled:opacity-60 cursor-pointer"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="border px-5 py-2 rounded-xl hover:bg-gray-50 cursor-pointer"
              >
                Edit Profile
              </button>
            )}
          </div>

          {/* STATS */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-gray-100 p-5 rounded-2xl flex flex-col justify-between">
              <p className="text-sm text-gray-500 leading-snug min-h-[2.5rem] flex items-start">
                Spending This Month
              </p>
              <h3 className="text-3xl font-bold mt-2 text-gray-900 tabular-nums leading-none">
                {dash(peso(stats?.spentThisMonth))}
              </h3>
            </div>

            <div className="bg-gray-100 p-5 rounded-2xl flex flex-col justify-between">
              <p className="text-sm text-gray-500 leading-snug min-h-[2.5rem] flex items-start">
                Current Balance
              </p>
              <h3 className="text-3xl font-bold mt-2 text-gray-900 tabular-nums leading-none">
                {dash(peso(stats?.totalBalance))}
              </h3>
            </div>

            <div className="bg-gray-100 p-5 rounded-2xl flex flex-col justify-between">
              <p className="text-sm text-gray-500 leading-snug min-h-[2.5rem] flex items-start">
                No-Spend Streak
              </p>
              <h3 className="text-3xl font-bold mt-2 text-gray-900 tabular-nums leading-none">
                {dash(`${days} ${days === 1 ? "Day" : "Days"}`)}
              </h3>
            </div>

            <div className="bg-gray-100 p-5 rounded-2xl flex flex-col justify-between">
              <p className="text-sm text-gray-500 leading-snug min-h-[2.5rem] flex items-start">
                Savings Goals
              </p>
              <h3 className="text-3xl font-bold mt-2 text-gray-900 tabular-nums leading-none">
                {dash(stats?.savingsGoalsCount)}
              </h3>
            </div>
          </div>
        </div>

        {/* CHECKLIST */}
        <div className="bg-white border rounded-3xl p-6 sm:p-8">
          <h2 className="text-2xl font-bold mb-3 text-gray-900">
            Setup Checklist
          </h2>

          <p className="text-gray-500 mb-6">
            Complete these steps to finish your account.
          </p>

          <div className="space-y-4 text-gray-800">
            <div>✅ Account Created</div>
            <div>{isProfileComplete ? "✅" : "⭕"} Complete Profile</div>
            <div>{stats?.accountsCount > 0 ? "✅" : "⭕"} Add a Wallet</div>
            <div>{stats?.transactionsCount > 0 ? "✅" : "⭕"} Add First Entry</div>
            <div>{stats?.savingsGoalsCount > 0 ? "✅" : "⭕"} Add a Savings Goal</div>
          </div>
        </div>
      </div>

      {/* QUICK ACTIONS */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-8">
        <button
          type="button"
          onClick={() => navigate("/account-overview")}
          className="bg-white border rounded-2xl p-6 hover:shadow text-left cursor-pointer"
        >
          <h3 className="font-bold text-xl text-gray-900">Account Overview</h3>
          <p className="text-gray-500 mt-1">View accounts and status</p>
        </button>

        <button
          type="button"
          onClick={() => navigate("/budget-management")}
          className="bg-white border rounded-2xl p-6 hover:shadow text-left cursor-pointer"
        >
          <h3 className="font-bold text-xl text-gray-900">Budget & Allowance</h3>
          <p className="text-gray-500 mt-1">Daily allowance planning</p>
        </button>

        <button
          type="button"
          onClick={() => navigate("/savings")}
          className="bg-white border rounded-2xl p-6 hover:shadow text-left cursor-pointer"
        >
          <h3 className="font-bold text-xl text-gray-900">Savings Goals</h3>
          <p className="text-gray-500 mt-1">Track progress</p>
        </button>

        <button
          type="button"
          onClick={() =>
            onOpenNotifications
              ? onOpenNotifications()
              : navigate("/notifications")
          }
          className="bg-white border rounded-2xl p-6 hover:shadow text-left cursor-pointer"
        >
          <h3 className="font-bold text-xl text-gray-900">Notifications</h3>
          <p className="text-gray-500 mt-1">Alerts and preferences</p>
        </button>
      </div>

      {/* PHOTO CROP & ADJUST MODAL OVER THE PROFILE PAGE */}
      {cropModal.open && (
        <div
          style={{ position: "fixed", inset: 0, zIndex: 10002 }}
          className="flex items-center justify-center p-4"
          onClick={handleCancelCrop}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white border border-gray-200 p-6 shadow-[0_24px_64px_rgba(0,0,0,0.45)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Adjust Profile Photo
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Drag to reposition and use the slider to zoom in or out.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCancelCrop}
                aria-label="Close photo adjuster"
                className="p-2 rounded-xl text-gray-500 hover:bg-gray-100 hover:text-gray-800 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex justify-center my-4">
              <div
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                style={{
                  width: `${CROP_VIEWPORT_SIZE}px`,
                  height: `${CROP_VIEWPORT_SIZE}px`,
                  touchAction: "none",
                }}
                className={`relative rounded-3xl overflow-hidden bg-gray-900 border-2 border-green-600 shadow-inner ${
                  cropModal.isDragging ? "cursor-grabbing" : "cursor-grab"
                }`}
              >
                {cropModal.src && (
                  <img
                    src={cropModal.src}
                    alt="Crop preview"
                    style={previewStyle}
                    draggable={false}
                  />
                )}
                <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 border border-white/20">
                  <div className="border-r border-b border-white/15" />
                  <div className="border-r border-b border-white/15" />
                  <div className="border-b border-white/15" />
                  <div className="border-r border-b border-white/15" />
                  <div className="border-r border-b border-white/15" />
                  <div className="border-b border-white/15" />
                  <div className="border-r border-white/15" />
                  <div className="border-r border-white/15" />
                  <div />
                </div>
              </div>
            </div>

            <div className="space-y-4 mt-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleCropZoomChange(cropModal.zoom - 0.15)}
                  aria-label="Zoom out"
                  className="p-2 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  <ZoomOut size={16} />
                </button>
                <input
                  type="range"
                  min="1"
                  max="3"
                  step="0.05"
                  value={cropModal.zoom}
                  onChange={(e) => handleCropZoomChange(e.target.value)}
                  aria-label="Zoom level"
                  className="flex-1 accent-green-700 cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => handleCropZoomChange(cropModal.zoom + 0.15)}
                  aria-label="Zoom in"
                  className="p-2 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  <ZoomIn size={16} />
                </button>
                <span className="w-11 text-right text-xs font-semibold text-gray-600 tabular-nums">
                  {Math.round(cropModal.zoom * 100)}%
                </span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={handleCropRotate}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  <RotateCw size={14} />
                  Rotate 90°
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCancelCrop}
                    className="px-4 py-2 rounded-xl border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyCrop}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-green-700 text-xs font-semibold text-white hover:bg-green-800 cursor-pointer"
                  >
                    <Check size={14} />
                    Apply Photo
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}