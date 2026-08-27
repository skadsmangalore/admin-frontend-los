import { useEffect, useRef, useState } from "react";
import type { Customer, Signatory } from "../../types";
import {
  docFor,
  signatoryDocFor,
  requestAadhaarOtpApi,
  checkAadhaarOtpApi,
  buildAadhaarVerifiedDoc,
  submitFaceVerificationApi,
  buildFaceVerifiedDoc,
} from "./KycApi";

interface EKYCTabProps {
  customer: Customer;
  onUpdateCustomer: (
    patch: Partial<Customer>,
    activityDescription: string,
  ) => void;
}

function SummaryRow({
  label,
  status,
  emphasized,
}: {
  label: string;
  status: "Verified" | "Pending";
  emphasized?: boolean;
}) {
  const color = status === "Verified" ? "#22c55e" : "#f0a63a";

  return (
    <div className="flex items-center justify-between">
      <span
        className="text-[10px] font-mono"
        style={{ color: emphasized ? "#c8d8e8" : "#698199" }}
      >
        {label}
      </span>
      <span
        className="text-[9px] font-mono px-2 py-0.5 rounded"
        style={{
          color,
          background: color + "18",
          border: `1px solid ${color}44`,
          fontWeight: emphasized ? 600 : 400,
        }}
      >
        {status}
      </span>
    </div>
  );
}

export default function EKYCTab({ customer, onUpdateCustomer }: EKYCTabProps) {
  const isOrganisation = customer.type === "Organisation";

  const signatory: Signatory | undefined = isOrganisation
    ? customer.signatories?.[0]
    : undefined;

  const [otpSent, setOtpSent] = useState(false);
  const [otpSendLoading, setOtpSendLoading] = useState(false);
  const [otpVerifyLoading, setOtpVerifyLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [otpInput, setOtpInput] = useState("");
  const [otpError, setOtpError] = useState("");

  const [cameraOpen, setCameraOpen] = useState(false);
  const [facePhoto, setFacePhoto] = useState<string | null>(null);
  const [faceStep, setFaceStep] = useState<"idle" | "checking">("idle");
  const [faceError, setFaceError] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);

  const verifyingId = isOrganisation ? signatory?.id : customer.id;
  const verifyingAadhaar = isOrganisation
    ? signatory?.aadhaar
    : customer.aadhaar;

  const existingAadhaarDoc = isOrganisation
    ? signatory
      ? signatoryDocFor(signatory, "Aadhaar Card")
      : undefined
    : docFor(customer, "Aadhaar Card");

  const existingFaceDoc = isOrganisation
    ? signatory
      ? signatoryDocFor(signatory, "Photo")
      : undefined
    : docFor(customer, "Photo");

  const aadhaarStatus: "Verified" | "Pending" =
    existingAadhaarDoc?.status === "Verified" ? "Verified" : "Pending";
  const faceStatus: "Verified" | "Pending" =
    existingFaceDoc?.status === "Verified" ? "Verified" : "Pending";
  const overallOrgStatus: "Verified" | "Pending" =
    aadhaarStatus === "Verified" && faceStatus === "Verified"
      ? "Verified"
      : "Pending";

  useEffect(() => {
    setOtpSent(false);
    setOtpInput("");
    setOtpError("");
    setFacePhoto(null);
    setFaceError("");
    setFaceStep("idle");
    stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customer.id]);

  // ---------------------------------------------------------------------------
  // Aadhaar OTP eKYC
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (resendTimer <= 0) return;

    const timer = setInterval(() => {
      setResendTimer((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [resendTimer]);

  function sendAadhaarOtp() {
    setOtpError("");

    if (!verifyingAadhaar) {
      setOtpError(
        isOrganisation
          ? "Aadhaar number not available for this signatory."
          : "Aadhaar number not available.",
      );
      return;
    }

    setOtpSendLoading(true);

    requestAadhaarOtpApi().then(() => {
      setOtpSent(true);
      setOtpSendLoading(false);
      setResendTimer(30);
    });
  }

  function verifyAadhaarOtp() {
    setOtpError("");

    if (!/^\d{6}$/.test(otpInput)) {
      setOtpError("Enter the 6-digit OTP.");
      return;
    }

    if (!verifyingId) return;

    setOtpVerifyLoading(true);

    checkAadhaarOtpApi(otpInput).then((result) => {
      if (!result.success) {
        setOtpError(result.error ?? "Incorrect OTP. Demo code is 123456.");
        setOtpVerifyLoading(false);
        return;
      }

      const updatedDoc = buildAadhaarVerifiedDoc(
        verifyingId,
        existingAadhaarDoc,
        verifyingAadhaar ?? "",
      );

      if (isOrganisation && signatory) {
        const nextSignatories = (customer.signatories ?? []).map((s) => {
          if (s.id !== signatory.id) return s;
          const nextDocs = existingAadhaarDoc
            ? s.documents.map((d) =>
                d.type === "Aadhaar Card" ? updatedDoc : d,
              )
            : [...s.documents, updatedDoc];
          return { ...s, documents: nextDocs };
        });

        onUpdateCustomer(
          { signatories: nextSignatories },
          `Authorised signatory (${signatory.name}) Aadhaar verified via OTP eKYC`,
        );
      } else {
        const nextDocs = existingAadhaarDoc
          ? customer.documents.map((d) =>
              d.type === "Aadhaar Card" ? updatedDoc : d,
            )
          : [...customer.documents, updatedDoc];

        onUpdateCustomer(
          { documents: nextDocs },
          "Aadhaar verified via OTP eKYC",
        );
      }

      setOtpVerifyLoading(false);
      setOtpInput("");
    });
  }

  // ---------------------------------------------------------------------------
  // Face capture — same camera flow for both Individual and Organisation
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (!cameraOpen) return;

    const timer = setTimeout(() => {
      if (videoRef.current && cameraStreamRef.current) {
        videoRef.current.srcObject = cameraStreamRef.current;

        videoRef.current.play().catch((err) => {
          console.error("Video play error:", err);
        });
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [cameraOpen]);

  async function startCamera() {
    setFaceError("");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });

      cameraStreamRef.current = stream;
      setFacePhoto(null);
      setCameraOpen(true);
    } catch (error) {
      console.error(error);
      setFaceError("Unable to access camera.");
    }
  }

  function stopCamera() {
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
    cameraStreamRef.current = null;
    setCameraOpen(false);
  }

  function captureFacePhoto() {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const imageData = canvas.toDataURL("image/jpeg", 0.9);

    setFacePhoto(imageData);

    stopCamera();
  }

  function retakeFacePhoto() {
    setFacePhoto(null);
    setFaceError("");
    void startCamera();
  }

  function submitFaceVerification() {
    if (!facePhoto) return;
    if (isOrganisation && !signatory) return;
    if (!verifyingId) return;

    setFaceError("");
    setFaceStep("checking");

    submitFaceVerificationApi().then(() => {
      const updatedDoc = buildFaceVerifiedDoc(verifyingId, existingFaceDoc);

      if (isOrganisation && signatory) {
        const nextSignatories = (customer.signatories ?? []).map((s) => {
          if (s.id !== signatory.id) return s;
          const nextDocs = existingFaceDoc
            ? s.documents.map((d) => (d.type === "Photo" ? updatedDoc : d))
            : [...s.documents, updatedDoc];
          return { ...s, documents: nextDocs };
        });

        onUpdateCustomer(
          { signatories: nextSignatories },
          `Authorised signatory (${signatory.name}) face photo captured and verified via eKYC`,
        );
      } else {
        const nextDocs = existingFaceDoc
          ? customer.documents.map((d) => (d.type === "Photo" ? updatedDoc : d))
          : [...customer.documents, updatedDoc];

        onUpdateCustomer(
          { documents: nextDocs },
          "Face photo captured and verified via eKYC",
        );
      }

      setFaceStep("idle");
    });
  }

  useEffect(() => {
    return () => {
      cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  // ---------------------------------------------------------------------------
  // Organisation with no authorised signatory on record yet
  // ---------------------------------------------------------------------------
  if (isOrganisation && !signatory) {
    return (
      <div
        className="rounded-lg p-4"
        style={{
          background: "#0e1520",
          border: "1px solid #1a2030",
        }}
      >
        <div className="text-[10px] font-mono" style={{ color: "#698199" }}>
          No authorised signatory has been added for this organisation yet. Add
          a signatory in the Organisation KYC section before starting
          Organisation eKYC.
        </div>
      </div>
    );
  }

  const aadhaarNumberDisplay = verifyingAadhaar
    ? `XXXX-XXXX-${verifyingAadhaar.slice(-4)}`
    : "Not available";

  const aadhaarSectionTitle = isOrganisation
    ? "Authorised Signatory Aadhaar OTP Verification"
    : "Aadhaar OTP eKYC";

  const faceSectionTitle = isOrganisation
    ? "Authorised Signatory Face Verification"
    : "Face Verification";

  const aadhaarVerifiedLabel = isOrganisation
    ? "✓ Authorised Signatory Aadhaar Verified"
    : "✓ Aadhaar Verified";

  const faceVerifiedLabel = isOrganisation
    ? "✓ Authorised Signatory Face Verified"
    : "✓ Face Verified";

  return (
    <>
      {/* Info banner */}
      <div
        className="rounded-lg p-4"
        style={{
          background: "#0e1520",
          border: "1px solid #1a2030",
        }}
      >
        <div
          className="text-[9px] font-mono uppercase tracking-wider mb-1"
          style={{ color: "#3a5060" }}
        >
          {isOrganisation ? "Organisation eKYC" : "Electronic KYC"}
        </div>
        <div className="text-[10px] font-mono" style={{ color: "#698199" }}>
          {isOrganisation
            ? "Electronic verification is performed on the organisation's authorised signatory."
            : "Perform Aadhaar OTP verification and face verification for the selected customer."}
        </div>
      </div>

      {/* Authorised signatory identity — Organisation only */}
      {isOrganisation && signatory && (
        <div
          className="rounded-lg p-4 flex items-center justify-between"
          style={{
            background: "#0a0f1a",
            border: "1px solid #1a2030",
          }}
        >
          <div>
            <div
              className="text-[9px] font-mono uppercase tracking-wider"
              style={{ color: "#3a5060" }}
            >
              Authorised Signatory
            </div>
            <div
              className="text-[11px] font-medium mt-1"
              style={{ color: "#c8d8e8" }}
            >
              {signatory.name}
            </div>
            <div
              className="text-[9px] font-mono mt-0.5"
              style={{ color: "#3a5060" }}
            >
              {signatory.designation}
            </div>
          </div>
          {/* <span
            className="text-[8px] font-mono px-1.5 py-0.5 rounded"
            style={{
              color: overallOrgStatus === "Verified" ? "#22c55e" : "#f0a63a",
              background:
                overallOrgStatus === "Verified" ? "#22c55e18" : "#f0a63a18",
              border: `1px solid ${
                overallOrgStatus === "Verified" ? "#22c55e44" : "#f0a63a44"
              }`,
            }}
          >
            {overallOrgStatus}
          </span> */}
        </div>
      )}

      {/* Aadhaar OTP */}
      <div
        className="rounded-lg overflow-hidden"
        style={{ border: "1px solid #1a2030" }}
      >
        <div
          className="px-4 py-3"
          style={{
            background: "#0a0f1a",
            borderBottom: "1px solid #1a2030",
          }}
        >
          <div
            className="text-[9px] font-mono uppercase tracking-wider"
            style={{ color: "#3a5060" }}
          >
            {aadhaarSectionTitle}
          </div>
        </div>

        <div className="p-4">
          <div
            className="text-[9px] font-mono mb-2"
            style={{ color: "#698199" }}
          >
            Aadhaar Number
          </div>

          <div
            className="mb-3 px-3 py-2 rounded text-[10px] font-mono"
            style={{
              background: "#121620",
              border: "1px solid #1a2030",
              color: "#c8d8e8",
            }}
          >
            {aadhaarNumberDisplay}
          </div>

          {aadhaarStatus !== "Verified" && (
            <button
              onClick={sendAadhaarOtp}
              disabled={otpSendLoading || otpSent}
              className="w-full py-1.5 text-[9px] font-mono rounded mb-3 cursor-pointer"
              style={{
                background: "#5ba3ff22",
                color: "#5ba3ff",
                border: "1px solid #5ba3ff44",
              }}
            >
              {otpSendLoading
                ? "Sending..."
                : otpSent
                  ? "OTP Sent"
                  : "Send OTP"}
            </button>
          )}

          {otpSent && aadhaarStatus !== "Verified" && (
            <>
              <div
                className="text-[9px] font-mono mb-2"
                style={{ color: "#698199" }}
              >
                Enter OTP
              </div>

              <input
                placeholder="6-digit OTP"
                value={otpInput}
                maxLength={6}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ""))}
                className="w-full px-2 py-1.5 text-[10px] font-mono rounded mb-2 outline-none"
                style={{
                  background: "#121620",
                  border: "1px solid #1a2030",
                  color: "#c8d8e8",
                }}
              />

              <div
                className="text-[9px] font-mono mb-3"
                style={{ color: "#698199" }}
              >
                {resendTimer > 0 ? (
                  `Resend OTP: ${resendTimer}s`
                ) : (
                  <button
                    onClick={sendAadhaarOtp}
                    disabled={otpSendLoading}
                    className="underline cursor-pointer"
                    style={{
                      color: "#5ba3ff",
                      background: "none",
                      border: "none",
                    }}
                  >
                    Resend OTP
                  </button>
                )}
              </div>

              <button
                onClick={verifyAadhaarOtp}
                disabled={otpVerifyLoading}
                className="w-full py-1.5 text-[9px] font-mono rounded cursor-pointer"
                style={{
                  background: "#22c55e22",
                  color: "#22c55e",
                  border: "1px solid #22c55e44",
                }}
              >
                {otpVerifyLoading ? "Verifying..." : "Verify OTP"}
              </button>
            </>
          )}

          {aadhaarStatus === "Verified" && (
            <div
              className="w-full py-1.5 text-[9px] font-mono rounded text-center"
              style={{
                background: "#22c55e22",
                color: "#22c55e",
                border: "1px solid #22c55e44",
              }}
            >
              {aadhaarVerifiedLabel}
            </div>
          )}

          <div
            className="text-[8px] font-mono mt-2"
            style={{ color: "#3a5060" }}
          >
            Demo OTP: 123456
          </div>

          {otpError && (
            <div
              className="text-[9px] font-mono mt-2"
              style={{ color: "#f0455f" }}
            >
              {otpError}
            </div>
          )}
        </div>
      </div>

      {/* Face capture */}
      <div
        className="rounded-lg overflow-hidden"
        style={{ border: "1px solid #1a2030" }}
      >
        <div
          className="px-4 py-3"
          style={{
            background: "#0a0f1a",
            borderBottom: "1px solid #1a2030",
          }}
        >
          <div
            className="text-[9px] font-mono uppercase tracking-wider"
            style={{ color: "#3a5060" }}
          >
            {faceSectionTitle}
          </div>
        </div>

        <div className="p-4">
          <div
            className="text-[9px] font-mono mb-3"
            style={{ color: "#698199" }}
          >
            {isOrganisation
              ? "Capture a live photograph of the authorised signatory."
              : "Capture a live customer photo."}
          </div>

          <canvas ref={canvasRef} className="hidden" />

          {cameraOpen && (
            <div className="mb-3">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                width={50}
                height={50}
                className="w-1/2 rounded-lg border bg-black"
              />
            </div>
          )}

          {facePhoto && !cameraOpen && (
            <div className="mb-3">
              <img
                src={facePhoto}
                alt="Captured"
                className="w-1/2 rounded-lg border"
              />
            </div>
          )}

          {faceStatus !== "Verified" && (
            <div className="flex gap-2">
              {!cameraOpen && !facePhoto && (
                <button
                  onClick={startCamera}
                  className="flex-1 py-1.5 text-[9px] font-mono rounded"
                  style={{
                    background: "#1a2030",
                    color: "#c8d8e8",
                    border: "1px solid #1a2030",
                  }}
                >
                  Open Camera
                </button>
              )}

              {cameraOpen && (
                <>
                  <button
                    onClick={captureFacePhoto}
                    className="flex-1 py-1.5 text-[9px] font-mono rounded"
                    style={{
                      background: "#1a2030",
                      color: "#c8d8e8",
                      border: "1px solid #1a2030",
                    }}
                  >
                    Capture Photo
                  </button>

                  <button
                    onClick={stopCamera}
                    className="flex-1 py-1.5 text-[9px] font-mono rounded"
                    style={{
                      background: "#1a2030",
                      color: "#c8d8e8",
                      border: "1px solid #1a2030",
                    }}
                  >
                    Cancel
                  </button>
                </>
              )}

              {facePhoto && !cameraOpen && (
                <>
                  <button
                    onClick={retakeFacePhoto}
                    disabled={faceStep === "checking"}
                    className="flex-1 py-1.5 text-[9px] font-mono rounded"
                    style={{
                      background: "#1a2030",
                      color: "#c8d8e8",
                      border: "1px solid #1a2030",
                    }}
                  >
                    Retake
                  </button>

                  <button
                    onClick={submitFaceVerification}
                    disabled={faceStep === "checking"}
                    className="flex-1 py-1.5 text-[9px] font-mono rounded"
                    style={{
                      background:
                        faceStep === "checking" ? "#1a2030" : "#22c55e22",
                      color: faceStep === "checking" ? "#3a5060" : "#22c55e",
                      border: "1px solid #22c55e44",
                    }}
                  >
                    {faceStep === "checking"
                      ? "Verifying…"
                      : "Submit for Verification"}
                  </button>
                </>
              )}
            </div>
          )}

          {faceStatus === "Verified" && (
            <div
              className="w-full py-1.5 text-[9px] font-mono rounded text-center"
              style={{
                background: "#22c55e22",
                color: "#22c55e",
                border: "1px solid #22c55e44",
              }}
            >
              {faceVerifiedLabel}
            </div>
          )}

          {faceError && (
            <div
              className="text-[9px] font-mono mt-2"
              style={{ color: "#f0455f" }}
            >
              {faceError}
            </div>
          )}

          {facePhoto && faceStep === "idle" && faceStatus !== "Verified" && (
            <div
              className="text-[8px] font-mono mt-2"
              style={{ color: "#3a5060" }}
            >
              Photo captured successfully. Submit it for the demo verification
              response.
            </div>
          )}
        </div>
      </div>
    </>
  );
}
