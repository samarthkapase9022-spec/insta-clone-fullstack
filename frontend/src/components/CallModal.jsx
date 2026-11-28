import React, { useState, useEffect, useRef } from "react";
import Avatar from "./Avatar";

export default function CallModal({
  activeCall,
  callStatusText,
  localStream,
  remoteStream,
  peerUserObj,
  onToggleCameraFacing,
  onEndCall,
}) {
  const [isMuted, setIsMuted] = useState(false);
  const [isCamOff, setIsCamOff] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [facingMode, setFacingMode] = useState("user"); // "user" = front, "environment" = back

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const remoteAudioRef = useRef(null);

  // Attach Local Stream
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream, isCamOff]);

  // Attach Remote Stream (Audio tag for audio calls, Video tag for video calls)
  useEffect(() => {
    if (!remoteStream) return;

    if (activeCall?.call_type === "video") {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStream;
        remoteVideoRef.current.muted = false;
        remoteVideoRef.current.play().catch(() => {});
      }
    } else {
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = remoteStream;
        remoteAudioRef.current.muted = false;
        remoteAudioRef.current.play().catch(() => {});
      }
    }
  }, [remoteStream, activeCall?.call_type]);

  // Toggle Mic Mute / Unmute
  const handleToggleMute = () => {
    if (!localStream) return;
    const nextMute = !isMuted;
    localStream.getAudioTracks().forEach((track) => {
      track.enabled = !nextMute;
    });
    setIsMuted(nextMute);
  };

  // Toggle Camera On / Off
  const handleToggleCamera = () => {
    if (!localStream) return;
    const nextCamOff = !isCamOff;
    localStream.getVideoTracks().forEach((track) => {
      track.enabled = !nextCamOff;
    });
    setIsCamOff(nextCamOff);
  };

  // Toggle Speaker / Earphone (Volume + Audio Output Sink if supported)
  const handleToggleSpeaker = async () => {
    const nextSpeaker = !isSpeakerOn;
    setIsSpeakerOn(nextSpeaker);

    const mediaEl = remoteAudioRef.current || remoteVideoRef.current;
    if (mediaEl) {
      mediaEl.volume = nextSpeaker ? 1.0 : 0.35;
      if (typeof mediaEl.setSinkId === "function" && navigator.mediaDevices?.enumerateDevices) {
        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const audioOutputs = devices.filter((d) => d.kind === "audiooutput");
          if (audioOutputs.length > 1) {
            const targetDevice = nextSpeaker
              ? audioOutputs.find((d) => d.label.toLowerCase().includes("speaker")) || audioOutputs[0]
              : audioOutputs.find((d) => d.label.toLowerCase().includes("earpiece") || d.label.toLowerCase().includes("head")) || audioOutputs[1];
            if (targetDevice) await mediaEl.setSinkId(targetDevice.deviceId);
          }
        } catch {}
      }
    }
  };

  // Flip Front / Back Camera
  const handleFlipCamera = async () => {
    const nextFacing = facingMode === "user" ? "environment" : "user";
    setFacingMode(nextFacing);
    if (onToggleCameraFacing) {
      await onToggleCameraFacing(nextFacing);
    }
  };

  if (!activeCall) return null;
  const isVideoCall = activeCall.call_type === "video";

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "linear-gradient(180deg, #141417 0%, #000000 100%)",
        zIndex: 1300,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "24px 16px 32px",
        color: "#ffffff",
      }}
    >
      {/* Hidden dedicated audio tag so audio works reliably in both Audio & Video calls */}
      {!isVideoCall && <audio ref={remoteAudioRef} autoPlay playsInline />}

      {/* TOP HEADER */}
      <div style={{ textAlign: "center", zIndex: 5 }}>
        <h3 style={{ fontSize: "20px", fontWeight: "700" }}>{activeCall.peer}</h3>
        <p style={{ fontSize: "13px", color: "#1ed760", marginTop: "4px" }}>{callStatusText}</p>
      </div>

      {/* CENTER VIDEO OR AUDIO AVATAR */}
      <div
        style={{
          position: "relative",
          width: "100%",
          maxWidth: "460px",
          flex: 1,
          margin: "16px 0",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "18px",
          overflow: "hidden",
          background: isVideoCall ? "#0d0d0f" : "transparent",
        }}
      >
        {isVideoCall ? (
          <>
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              style={{
                width: "100%",
                height: "100%",
                maxHeight: "68vh",
                objectFit: "cover",
                background: "#111",
              }}
            />
            {!remoteStream && (
              <div style={{ position: "absolute", textAlign: "center", color: "#aaa" }}>
                <Avatar user={peerUserObj} username={activeCall.peer} size={84} style={{ margin: "0 auto 10px" }} />
                <div style={{ fontSize: "13px" }}>Waiting for {activeCall.peer}'s video...</div>
              </div>
            )}

            {/* Self Picture-in-Picture Video */}
            {!isCamOff && (
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                style={{
                  position: "absolute",
                  bottom: "14px",
                  right: "14px",
                  width: "105px",
                  height: "145px",
                  objectFit: "cover",
                  borderRadius: "12px",
                  border: "2px solid rgba(255,255,255,0.8)",
                  boxShadow: "0 4px 14px rgba(0,0,0,0.6)",
                  transform: facingMode === "user" ? "scaleX(-1)" : "none",
                }}
              />
            )}
          </>
        ) : (
          <div style={{ textAlign: "center" }}>
            <Avatar user={peerUserObj} username={activeCall.peer} size={115} style={{ margin: "0 auto 16px" }} />
            <div style={{ fontSize: "15px", color: "#ccc" }}>
              {isSpeakerOn ? "🔊 Speaker Mode" : "🎧 Earphone Mode"}
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM CALL CONTROLS BAR */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "14px",
          flexWrap: "wrap",
          background: "rgba(35, 35, 40, 0.85)",
          backdropFilter: "blur(12px)",
          padding: "12px 18px",
          borderRadius: "36px",
          border: "1px solid rgba(255,255,255,0.12)",
        }}
      >
        {/* 1. Mute / Unmute Mic */}
        <button
          onClick={handleToggleMute}
          title={isMuted ? "Unmute Mic" : "Mute Mic"}
          style={{
            width: "48px",
            height: "48px",
            borderRadius: "50%",
            border: "none",
            background: isMuted ? "#ffffff" : "rgba(255,255,255,0.16)",
            color: isMuted ? "#000000" : "#ffffff",
            fontSize: "20px",
            cursor: "pointer",
          }}
        >
          {isMuted ? "🔇" : "🎙️"}
        </button>

        {/* 2. Speaker / Earphone */}
        <button
          onClick={handleToggleSpeaker}
          title={isSpeakerOn ? "Switch to Earphone" : "Switch to Speaker"}
          style={{
            width: "48px",
            height: "48px",
            borderRadius: "50%",
            border: "none",
            background: isSpeakerOn ? "#ffffff" : "rgba(255,255,255,0.16)",
            color: isSpeakerOn ? "#000000" : "#ffffff",
            fontSize: "20px",
            cursor: "pointer",
          }}
        >
          {isSpeakerOn ? "🔊" : "🎧"}
        </button>

        {/* 3. Camera On / Off (Video Call Only) */}
        {isVideoCall && (
          <button
            onClick={handleToggleCamera}
            title={isCamOff ? "Turn Camera On" : "Turn Camera Off"}
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "50%",
              border: "none",
              background: isCamOff ? "#ffffff" : "rgba(255,255,255,0.16)",
              color: isCamOff ? "#000000" : "#ffffff",
              fontSize: "20px",
              cursor: "pointer",
            }}
          >
            {isCamOff ? "🚫" : "📹"}
          </button>
        )}

        {/* 4. Flip Front / Back Camera (Video Call Only) */}
        {isVideoCall && (
          <button
            onClick={handleFlipCamera}
            title="Switch Front / Back Camera"
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "50%",
              border: "none",
              background: "rgba(255,255,255,0.16)",
              color: "#ffffff",
              fontSize: "20px",
              cursor: "pointer",
            }}
          >
            🔄
          </button>
        )}

        {/* 5. End Call */}
        <button
          onClick={onEndCall}
          title="End Call"
          style={{
            width: "54px",
            height: "48px",
            borderRadius: "24px",
            border: "none",
            background: "#ff3040",
            color: "#ffffff",
            fontSize: "20px",
            fontWeight: "700",
            cursor: "pointer",
          }}
        >
          📞
        </button>
      </div>
    </div>
  );
}