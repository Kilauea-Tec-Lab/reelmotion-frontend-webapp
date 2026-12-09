import { useState, useRef, useEffect } from "react";
import { useI18n } from "../i18n/i18n-context";
import {
  Camera,
  Settings,
  User,
  Mail,
  MapPin,
  Calendar,
  Tag,
  Edit3,
  Save,
  X,
  Wallet,
  Eye,
  EyeOff,
  Lock,
  Copy,
  Gift,
} from "lucide-react";
import { useLoaderData } from "react-router-dom";
import { updateUserProfile } from "./functions";
import Field from "../ui/field";
import { BTN_GHOST, BTN_GLOW, CARD_GLASS, SPOTLIGHT, SURFACE, trackSpotlight } from "../ui/tokens";

function Profile() {
  const { t } = useI18n();
  const initialUser = useLoaderData();
  const [user, setUser] = useState(initialUser);
  const [profileImage, setProfileImage] = useState(user?.data?.image || null);
  const [previewImage, setPreviewImage] = useState(null); // Nueva imagen seleccionada (vista previa)
  const [selectedImageFile, setSelectedImageFile] = useState(null); // Archivo de imagen para envío
  const [isUploading, setIsUploading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    name: user?.data?.name || "",
    email: user?.data?.email || "",
    solana_wallet_address: user?.data?.solana_wallet_address || "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [validationErrors, setValidationErrors] = useState({
    name: "",
    email: "",
    profile_image: "",
  });
  const fileInputRef = useRef(null);

  // Limpiar URL del objeto cuando el componente se desmonte
  useEffect(() => {
    return () => {
      if (previewImage) {
        URL.revokeObjectURL(previewImage);
      }
    };
  }, [previewImage]);

  // Validation functions based on backend rules
  const validateName = (name) => {
    if (name && name.length > 255) {
      return "Name cannot exceed 255 characters";
    }
    return "";
  };

  const validateEmail = (email) => {
    if (email) {
      if (email.length > 255) {
        return "Email cannot exceed 255 characters";
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return "Please enter a valid email address";
      }
    }
    return "";
  };

  const validateProfileImage = (file) => {
    if (file) {
      // Check file type
      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/jpg",
        "image/gif",
      ];
      if (!allowedTypes.includes(file.type)) {
        return "Please select a valid image file (JPEG, PNG, JPG, or GIF)";
      }

      // Check file size (10MB = 10240KB)
      const maxSize = 10240 * 1024; // 10MB in bytes
      if (file.size > maxSize) {
        return "Image size cannot exceed 10MB";
      }
    }
    return "";
  };

  const clearValidationError = (field) => {
    setValidationErrors((prev) => ({
      ...prev,
      [field]: "",
    }));
  };

  const setValidationError = (field, error) => {
    setValidationErrors((prev) => ({
      ...prev,
      [field]: error,
    }));
  };

  // Validate entire form based on backend rules
  const validateForm = () => {
    const errors = {
      name: validateName(editForm.name),
      email: validateEmail(editForm.email),
      profile_image: selectedImageFile
        ? validateProfileImage(selectedImageFile)
        : "",
    };

    // Check if any validation errors exist
    const hasErrors = Object.values(errors).some((error) => error !== "");

    // Update validation errors state
    setValidationErrors(errors);

    return !hasErrors;
  };

  // Check if form is valid (for button state)
  const isFormValid = () => {
    const nameError = validateName(editForm.name);
    const emailError = validateEmail(editForm.email);
    const imageError = selectedImageFile
      ? validateProfileImage(selectedImageFile)
      : "";

    return !nameError && !emailError && !imageError;
  };

  const handleImageUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Validate image using backend rules
    const imageError = validateProfileImage(file);
    if (imageError) {
      setValidationError("profile_image", imageError);
      return;
    }

    // Clear any previous image validation errors
    clearValidationError("profile_image");

    // Solo crear vista previa, no subir al backend aún
    const imageUrl = URL.createObjectURL(file);
    setPreviewImage(imageUrl);
    setSelectedImageFile(file);
  };

  const handleEditToggle = () => {
    if (isEditing) {
      // Cancelar edición
      setIsEditing(false);
      setPreviewImage(null);
      setSelectedImageFile(null);
      setPasswordError("");
      setShowPassword(false);
      setShowConfirmPassword(false);
      setEditForm({
        name: user?.data?.name || "",
        email: user?.data?.email || "",
        solana_wallet_address: user?.data?.solana_wallet_address || "",
        password: "",
        confirmPassword: "",
      });
    } else {
      // Activar edición
      setIsEditing(true);
    }
  };

  const handleSaveProfile = async () => {
    // First validate all form fields
    if (!validateForm()) {
      // If validation fails, don't proceed
      return;
    }

    // Validar contraseñas si se proporcionaron
    if (editForm.password || editForm.confirmPassword) {
      if (editForm.password !== editForm.confirmPassword) {
        setPasswordError("Passwords do not match");
        return;
      }
      if (editForm.password.length < 6) {
        setPasswordError("Password must be at least 6 characters long");
        return;
      }
    }

    setPasswordError("");
    setIsUploading(true);

    try {
      const profileData = {
        name: editForm.name,
        email: editForm.email,
        solana_wallet_address: editForm.solana_wallet_address,
      };

      // Agregar contraseña solo si se proporcionó
      if (editForm.password) {
        profileData.password = editForm.password;
      }

      // Agregar imagen solo si hay una nueva seleccionada
      if (selectedImageFile) {
        profileData.profile_image = selectedImageFile;
      }

      const result = await updateUserProfile(profileData);

      if (result.success) {
        // Actualizar el estado del usuario con la nueva información del backend
        setUser(result);

        // Actualizar la imagen de perfil si cambió
        if (result?.data?.image) {
          setProfileImage(result?.data?.image);
        }

        // Actualizar el formulario con los nuevos datos (sin contraseñas)
        setEditForm({
          name: result?.data?.name || "",
          email: result?.data?.email || "",
          solana_wallet_address: result?.data?.solana_wallet_address || "",
          password: "",
          confirmPassword: "",
        });

        // Limpiar vista previa y estados de edición
        setPreviewImage(null);
        setSelectedImageFile(null);
        setIsEditing(false);
        setPasswordError("");
        setShowPassword(false);
        setShowConfirmPassword(false);
      }
    } catch (error) {
      console.error("Error saving profile:", error);
      alert("Error updating profile. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setEditForm((prev) => ({
      ...prev,
      [field]: value,
    }));

    // Real-time validation
    let error = "";
    switch (field) {
      case "name":
        error = validateName(value);
        break;
      case "email":
        error = validateEmail(value);
        break;
    }

    if (error) {
      setValidationError(field, error);
    } else {
      clearValidationError(field);
    }

    // Limpiar error de contraseña cuando el usuario escriba
    if (
      (field === "password" || field === "confirmPassword") &&
      passwordError
    ) {
      setPasswordError("");
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const joined = user?.data?.created_at
    ? new Date(user.data.created_at).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })
    : t("profile.not-available");
  const INFO = [
    { icon: <Mail size={18} />, label: t("profile.email"), value: user?.data?.email || t("profile.not-provided") },
    { icon: <User size={18} />, label: t("profile.username"), value: user?.data?.username ? `@${user.data.username}` : t("profile.not-provided") },
    { icon: <Calendar size={18} />, label: t("profile.member-since"), value: joined },
  ];
  const STATS = [
    { label: t("profile.total-projects"), value: user?.projects || 0 },
    { label: t("profile.completed"), value: user?.projects_complete || 0 },
  ];

  return (
    <div className="flex-1 overflow-y-auto w-full custom-scrollbar">
      <div className="max-w-3xl mx-auto px-4 md:px-8 py-6 md:py-10 space-y-6">
        <h1 className="text-[28px] md:text-[34px] font-semibold tracking-tight text-white">{t("profile.title")}</h1>

        {/* Tarjeta principal */}
        <section className={`${CARD_GLASS} overflow-hidden`}>
          <div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-56 rounded-full bg-[#DC569D]/20 blur-[90px]" />
          <div className="relative flex flex-col sm:flex-row items-center gap-5 sm:gap-6 p-6 sm:p-8">
            <div className="relative shrink-0">
              <div className="w-28 h-28 rounded-full p-[3px] bg-gradient-to-br from-[#DC569D] via-[#DC569D]/40 to-white/10 shadow-[0_10px_40px_-10px_rgba(220,86,157,0.6)]">
                <div className="w-full h-full rounded-full overflow-hidden bg-[#141416] flex items-center justify-center">
                  {previewImage || profileImage ? (
                    <img src={previewImage || profileImage} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <User size={44} className="text-gray-500" />
                  )}
                </div>
              </div>
              {isEditing && (
                <button
                  onClick={triggerFileInput}
                  disabled={isUploading}
                  aria-label={t("profile.upload-photo")}
                  className="absolute bottom-0 right-0 w-9 h-9 rounded-full flex items-center justify-center bg-[#DC569D] text-white ring-4 ring-[#141416] hover:bg-[#e2659f] active:scale-95 transition-all disabled:opacity-50"
                >
                  <Camera size={16} />
                </button>
              )}
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </div>

            <div className="flex-1 min-w-0 text-center sm:text-left">
              <h2 className="text-[24px] font-semibold tracking-tight text-white truncate">
                {user?.data?.name || t("profile.user-name")}
              </h2>
              <p className="text-gray-400 text-[14px] truncate">{user?.data?.email}</p>
              <span className="mt-3 inline-flex items-center h-7 px-3 rounded-full text-[12px] font-medium bg-[#DC569D]/15 text-[#f0a6cb] ring-1 ring-[#DC569D]/30">
                {t("profile.role.content-creator")}
              </span>
              {validationErrors.profile_image && <p className="text-red-400 text-xs mt-2">{validationErrors.profile_image}</p>}
              {previewImage && !isUploading && <p className="text-[#f0a6cb] text-xs mt-2">{t("profile.new-image-selected")}</p>}
            </div>

            {!isEditing && (
              <button onClick={handleEditToggle} className={`${BTN_GHOST} shrink-0`}>
                <Edit3 size={16} />
                {t("profile.edit")}
              </button>
            )}
          </div>
        </section>

        {isEditing ? (
          /* Formulario de edición */
          <section className={`${CARD_GLASS} p-6 sm:p-8 space-y-4`}>
            <Field label={t("profile.name")} value={editForm.name} onChange={(e) => handleInputChange("name", e.target.value)} error={validationErrors.name} />
            <Field label={t("profile.email")} type="email" value={editForm.email} onChange={(e) => handleInputChange("email", e.target.value)} error={validationErrors.email} />
            <div className="grid sm:grid-cols-2 gap-4">
              <Field
                label={t("profile.password")}
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={editForm.password}
                onChange={(e) => handleInputChange("password", e.target.value)}
                trailing={<button type="button" onClick={() => setShowPassword(!showPassword)} aria-label="Toggle password" className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/[0.08] transition-colors">{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button>}
              />
              <Field
                label={t("profile.confirm-password")}
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                value={editForm.confirmPassword}
                onChange={(e) => handleInputChange("confirmPassword", e.target.value)}
                trailing={<button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} aria-label="Toggle password" className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/[0.08] transition-colors">{showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button>}
              />
            </div>
            <p className="text-gray-500 text-[12px] ml-1 -mt-1">{t("profile.enter-new-password")}</p>
            {passwordError && (
              <div className="ui-fade px-4 py-3 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300 text-[13px]">{passwordError}</div>
            )}
            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
              <button onClick={handleEditToggle} disabled={isUploading} className={`${BTN_GHOST} h-[52px] sm:flex-1`}>
                <X size={16} />
                {t("profile.cancel")}
              </button>
              <button
                onClick={handleSaveProfile}
                disabled={isUploading || !isFormValid()}
                className={`${BTN_GLOW} sm:flex-[2] flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                <Save size={16} />
                {isUploading ? t("profile.saving") : t("profile.save")}
              </button>
            </div>
          </section>
        ) : (
          <>
            {/* Datos de la cuenta, estilo lista de Ajustes */}
            <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl divide-y divide-white/[0.06] overflow-hidden">
              {INFO.map(({ icon, label, value }) => (
                <div key={label} className="flex items-center gap-4 px-5 py-4">
                  <div className="w-10 h-10 rounded-xl bg-[#DC569D]/10 text-[#DC569D] flex items-center justify-center shrink-0">
                    {icon}
                  </div>
                  <span className="text-gray-400 text-[14px]">{label}</span>
                  <span className="ml-auto text-white text-[15px] font-medium truncate text-right">{value}</span>
                </div>
              ))}
            </section>

            {/* Estadísticas */}
            <section>
              <h3 className="text-[13px] uppercase tracking-[0.12em] text-gray-500 font-medium mb-3 ml-1">{t("profile.activity-stats")}</h3>
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                {STATS.map(({ label, value }) => (
                  <div key={label} onMouseMove={trackSpotlight} className={`group/card ${SURFACE} p-5 sm:p-6`}>
                    <div aria-hidden className={SPOTLIGHT} />
                    <div className="relative text-[36px] sm:text-[44px] leading-none font-semibold tracking-tight text-white tabular-nums">{value}</div>
                    <div className="relative mt-2 text-[13px] text-gray-400">{label}</div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

export default Profile;
