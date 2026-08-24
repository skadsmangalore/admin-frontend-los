import { useEffect, useRef, useState } from "react";
import type { Customer } from "../../types";
import {
  docFor,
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

export default function EKYCTab({ customer, onUpdateCustomer }: EKYCTabProps) {

  const [otpStep, setOtpStep] = useState<"idle" | "sent" | "checking">("idle");
  const [aadhaarNumber, setAadhaarNumber] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [otpError, setOtpError] = useState("");

  const [cameraOpen, setCameraOpen] = useState(false);
  const [facePhoto, setFacePhoto] = useState<string | null>(null);
  const [faceStep, setFaceStep] = useState<"idle" | "checking">("idle");
  const [faceError, setFaceError] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);

  // ---------------------------------------------------------------------------
  // eKYC: Aadhaar OTP demo
  // ---------------------------------------------------------------------------

  function sendAadhaarOtp() {
    setOtpError("");

    if (!/^\d{12}$/.test(aadhaarNumber)) {
      setOtpError("Enter a valid 12-digit Aadhaar number.");
      return;
    }

    setOtpStep("checking");

    requestAadhaarOtpApi().then(() => {
      setOtpStep("sent");
    });
  }

  function verifyAadhaarOtp() {
    setOtpError("");

    if (!/^\d{6}$/.test(otpInput)) {
      setOtpError("Enter the 6-digit OTP.");
      return;
    }

    setOtpStep("checking");

    checkAadhaarOtpApi(otpInput).then((result) => {
      if (!result.success) {
        setOtpError(result.error ?? "Incorrect OTP. Demo code is 123456.");
        setOtpStep("sent");
        return;
      }

      const existing = docFor(customer, "Aadhaar Card");
      const updatedDoc = buildAadhaarVerifiedDoc(
        customer.id,
        existing,
        aadhaarNumber,
      );

      const nextDocs = existing
        ? customer.documents.map((d) =>
            d.type === "Aadhaar Card" ? updatedDoc : d,
          )
        : [...customer.documents, updatedDoc];

      onUpdateCustomer(
        { documents: nextDocs },
        "Aadhaar verified via OTP eKYC",
      );

      setOtpStep("idle");
      setAadhaarNumber("");
      setOtpInput("");
    });
  }

  // ---------------------------------------------------------------------------
  // eKYC: Face capture
  // ---------------------------------------------------------------------------

  async function startCamera() {
    setFaceError("");

    if (!navigator.mediaDevices?.getUserMedia) {
      setFaceError("Camera access is not supported by this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });

      cameraStreamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setFacePhoto(null);
      setCameraOpen(true);
    } catch {
      setFaceError(
        "Unable to access the camera. Please allow camera permission and try again.",
      );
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

    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const context = canvas.getContext("2d");
    if (!context) return;

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const image = canvas.toDataURL("image/jpeg", 0.9);

    setFacePhoto(image);
    stopCamera();
  }

  function retakeFacePhoto() {
    setFacePhoto(null);
    setFaceError("");
    void startCamera();
  }

  function submitFaceVerification() {
    if (!facePhoto) return;

    setFaceError("");
    setFaceStep("checking");

    submitFaceVerificationApi().then(() => {
      const existing = docFor(customer, "Photo");
      const updatedDoc = buildFaceVerifiedDoc(customer.id, existing);

      const nextDocs = existing
        ? customer.documents.map((d) => (d.type === "Photo" ? updatedDoc : d))
        : [...customer.documents, updatedDoc];

      onUpdateCustomer(
        { documents: nextDocs },
        "Face photo captured and verified via eKYC",
      );

      setFaceStep("idle");
    });
  }

  useEffect(() => {
    return () => {
      cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return (
    <>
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
          Electronic KYC
        </div>
        <div className="text-[10px] font-mono" style={{ color: "#698199" }}>
          Perform Aadhaar OTP verification and face verification for the
          selected customer.
        </div>
      </div>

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
            Aadhaar OTP eKYC
          </div>
        </div>

        <div className="p-4">
          {otpStep === "idle" && (
            <>
              <div className="text-[9px] font-mono mb-2" style={{ color: "#698199" }}>
                Enter the customer's Aadhaar number to start electronic
                verification.
              </div>

              <input
                placeholder="12-digit Aadhaar number"
                value={aadhaarNumber}
                maxLength={12}
                onChange={(e) =>
                  setAadhaarNumber(e.target.value.replace(/\D/g, ""))
                }
                className="w-full px-2 py-1.5 text-[10px] font-mono rounded mb-2 outline-none"
                style={{
                  background: "#121620",
                  border: "1px solid #1a2030",
                  color: "#c8d8e8",
                }}
              />

              <button
                onClick={sendAadhaarOtp}
                className="w-3/4 py-1.5 text-[9px] font-mono rounded"
                style={{
                  background: "#5ba3ff22",
                  color: "#5ba3ff",
                  border: "1px solid #5ba3ff44",
                }}
              >
                Send OTP
              </button>
            </>
          )}

          {otpStep === "checking" && (
            <div className="text-[9px] font-mono" style={{ color: "#5ba3ff" }}>
              Processing…
            </div>
          )}

          {otpStep === "sent" && (
            <>
              <div className="text-[9px] font-mono mb-2" style={{ color: "#22c55e" }}>
                OTP sent successfully. Enter the OTP to continue.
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

              <button
                onClick={verifyAadhaarOtp}
                className="w-full py-1.5 text-[9px] font-mono rounded"
                style={{
                  background: "#22c55e22",
                  color: "#22c55e",
                  border: "1px solid #22c55e44",
                }}
              >
                Verify OTP
              </button>

              <div className="text-[8px] font-mono mt-1" style={{ color: "#3a5060" }}>
                Demo code: 123456
              </div>
            </>
          )}

          {otpError && (
            <div className="text-[9px] font-mono mt-1.5" style={{ color: "#f0455f" }}>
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
            Face Verification
          </div>
        </div>

        <div className="p-4">
          <div className="text-[9px] font-mono mb-3" style={{ color: "#698199" }}>
            Capture a live customer photo. The captured image can later be
            sent to the backend/AI face-verification service.
          </div>

          <canvas ref={canvasRef} className="hidden" />

          {cameraOpen && (
            <div
              className="rounded-lg overflow-hidden mb-3"
              style={{
                border: "1px solid #1a2030",
                background: "#05080d",
              }}
            >
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full max-h-80 object-contain"
              />
            </div>
          )}

          {facePhoto && !cameraOpen && (
            <div
              className="rounded-lg overflow-hidden mb-3"
              style={{
                border: "1px solid #1a2030",
                background: "#05080d",
              }}
            >
              <img
                src={facePhoto}
                alt="Captured customer"
                className="w-full max-h-80 object-contain"
              />
            </div>
          )}

          <div className="flex gap-2">
            {!cameraOpen && !facePhoto && (
              <button
                onClick={() => void startCamera()}
                className="flex-1 py-1.5 text-[9px] font-mono rounded"
                style={{
                  background: "#8b5cf622",
                  color: "#8b5cf6",
                  border: "1px solid #8b5cf644",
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
                    background: "#8b5cf622",
                    color: "#8b5cf6",
                    border: "1px solid #8b5cf644",
                  }}
                >
                  Capture Photo
                </button>

                <button
                  onClick={stopCamera}
                  className="px-3 py-1.5 text-[9px] font-mono rounded"
                  style={{
                    background: "#1a2030",
                    color: "#698199",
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
                    background: faceStep === "checking" ? "#1a2030" : "#22c55e22",
                    color: faceStep === "checking" ? "#3a5060" : "#22c55e",
                    border: "1px solid #22c55e44",
                  }}
                >
                  {faceStep === "checking" ? "Verifying…" : "Submit for Verification"}
                </button>
              </>
            )}
          </div>

          {faceError && (
            <div className="text-[9px] font-mono mt-2" style={{ color: "#f0455f" }}>
              {faceError}
            </div>
          )}

          {facePhoto && faceStep === "idle" && (
            <div className="text-[8px] font-mono mt-2" style={{ color: "#3a5060" }}>
              Photo captured successfully. Submit it for the demo
              verification response.
            </div>
          )}
        </div>
      </div>
    </>
  );
}