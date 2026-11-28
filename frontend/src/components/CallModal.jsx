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
  const [facingMode, setFacingMode] = useState("user");
  const [isFlipping, setIsFlipping] = useState(false);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const remoteAudioRef = useRef(null);

  // Attach Local Stream whenever localStream or video element changes
  useEffect(() => {
    const videoEl = localVideoRef.current;
    if (videoEl && localStream) {
      if (videoEl.srcObject !== localStream) {
        videoEl.srcObject = localStream;
      }
      videoEl.muted = true;
      videoEl.play().catch(() => {});
    }
  }, [localStream, isCamOff, activeCall]);

  // Attach Remote Stream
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

  const handleToggleMute = () => {
    if (!localStream) return;
    const nextMute = !isMuted;
    localStream.getAudioTracks().forEach((track) => {
      track.enabled = !nextMute;
    });
    setIsMuted(nextMute);
  };

  const handleToggleCamera = () => {
    if (!localStream) return;
    const nextCamOff = !isCamOff;
    localStream.getVideoTracks().forEach((track) => {
      track.enabled = !nextCamOff;
    });
    setIsCamOff(nextCamOff);
  };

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
              : audioOutputs.find(
                  (d) =>
                    d.label.toLowerCase().includes("earpiece") ||
                    d.label.toLowerCase().includes("head")
                ) || audioOutputs[1];
            if (targetDevice) await mediaEl.setSinkId(targetDevice.deviceId);
          }
        } catch {}
      }
    }
  };

  const handleFlipCamera = async () => {
    if (isFlipping || !onToggleCameraFacing) return;
    setIsFlipping(true);
    const nextFacing = facingMode === "user" ? "environment" : "user";
    const switched = await onToggleCameraFacing(nextFacing);
    if (switched) {
      setFacingMode(nextFacing);
      setIsCamOff(false);
    }
    setIsFlipping(false);
  };

  if (!activeCall) return null;
  const isVideoCall = activeCall.call_type === "video";

  const btnCircleStyle = (active) => ({
    width: "46px",
    height: "46px",
    borderRadius: "50%",
    border: "none",
    background: active ? "#ffffff" : "rgba(255,255,255,0.18)",
    color: active ? "#000000" : "#ffffff",
    fontSize: "19px",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  });

  const btnLabelStyle = {
    fontSize: "10px",
    color: "#ddd",
    marginTop: "4px",
    textAlign: "center",
  };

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
        padding: "20px 14px 26px",
        color: "#ffffff",
      }}
    >
      {!isVideoCall && <audio ref={remoteAudioRef} autoPlay playsInline />}

      {/* TOP HEADER */}
      <div style={{ textAlign: "center", zIndex: 5 }}>
        <h3 style={{ fontSize: "20px", fontWeight: "700" }}>{activeCall.peer}</h3>
        <p style={{ fontSize: "13px", color: "#1ed760", marginTop: "3px" }}>{callStatusText}</p>
      </div>

      {/* CENTER VIDEO OR AUDIO AVATAR */}
      <div
        style={{
          position: "relative",
          width: "100%",
          maxWidth: "460px",
          flex: 1,
          margin: "14px 0",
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

            {/* Self Picture-in-Picture Box (Callback ref ensures instant display) */}
            <div
              style={{
                position: "absolute",
                bottom: "14px",
                right: "14px",
                width: "104px",
                height: "142px",
                borderRadius: "12px",
                border: "2px solid rgba(255,255,255,0.85)",
                boxShadow: "0 4px 14px rgba(0,0,0,0.65)",
                overflow: "hidden",
                background: "#1c1c1e",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {isCamOff ? (
                <span style={{ fontSize: "11px", color: "#aaa", textAlign: "center", padding: "4px" }}>
                  Camera Off
                </span>
              ) : (
                <video
                  ref={(el) => {
                    localVideoRef.current = el;
                    if (el && localStream && el.srcObject !== localStream) {
                      el.srcObject = localStream;
                      el.muted = true;
                      el.play().catch(() => {});
                    }
                  }}
                  autoPlay
                  muted
                  playsInline
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    transform: facingMode === "user" ? "scaleX(-1)" : "none",
                  }}
                />
              )}
            </div>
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

      {/* BOTTOM CALL CONTROLS BAR WITH LABELS */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "14px",
          background: "rgba(32, 32, 38, 0.92)",
          backdropFilter: "blur(12px)",
          padding: "12px 18px",
          borderRadius: "32px",
          border: "1px solid rgba(255,255,255,0.14)",
        }}
      >
        {/* 1. Mute / Unmute */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <button onClick={handleToggleMute} style={btnCircleStyle(isMuted)}>
            {isMuted ? "🔇" : "🎙️"}
          </button>
          <span style={btnLabelStyle}>{isMuted ? "Unmute" : "Mute"}</span>
        </div>

        {/* 2. Speaker / Earphone */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <button onClick={handleToggleSpeaker} style={btnCircleStyle(isSpeakerOn)}>
            {isSpeakerOn ? "🔊" : "🎧"}
          </button>
          <span style={btnLabelStyle}>{isSpeakerOn ? "Speaker" : "Earphone"}</span>
        </div>

        {/* 3. Camera Off / On (Video Call Only) */}
        {isVideoCall && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <button onClick={handleToggleCamera} style={btnCircleStyle(isCamOff)}>
              {isCamOff ? "🚫" : "📹"}
            </button>
            <span style={btnLabelStyle}>{isCamOff ? "Cam On" : "Cam Off"}</span>
          </div>
        )}

        {/* 4. Flip Front / Back Camera (Video Call Only) */}
        {isVideoCall && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <button onClick={handleFlipCamera} style={btnCircleStyle(facingMode === "environment")}>
              🔄
            </button>
            <span style={btnLabelStyle}>{facingMode === "user" ? "Back Cam" : "Front Cam"}</span>
          </div>
        )}

        {/* 5. End Call */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <button
            onClick={onEndCall}
            style={{
              width: "52px",
              height: "46px",
              borderRadius: "24px",
              border: "none",
              background: "#ff3040",
              color: "#ffffff",
              fontSize: "19px",
              fontWeight: "700",
              cursor: "pointer",
            }}
          >
            📞
          </button>
          <span style={btnLabelStyle}>End</span>
        </div>
      </div>
    </div>
  );
}