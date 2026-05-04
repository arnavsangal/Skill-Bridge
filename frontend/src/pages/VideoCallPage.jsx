import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { io } from "socket.io-client";
import useReveal from "../hooks/useReveal";
import { API_BASE_URL, useAuth } from "../context/AuthContext";

const RTC_CONFIG = {
  iceServers: [{ urls: ["stun:stun.l.google.com:19302"] }],
};

function formatDuration(totalSeconds) {
  const seconds = Math.max(0, Number(totalSeconds || 0));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return [hours, minutes, secs]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

function VideoCallPage() {
  useReveal();
  const navigate = useNavigate();
  const { swapId } = useParams();
  const { user, authorizedRequest } = useAuth();
  const [swap, setSwap] = useState(null);
  const [summary, setSummary] = useState({
    totalCredits: 0,
    totalSeconds: 0,
    latestSession: null,
    myCallRating: null,
  });
  const [participants, setParticipants] = useState([]);
  const [session, setSession] = useState(null);
  const [latestInvite, setLatestInvite] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [mediaReady, setMediaReady] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [callRating, setCallRating] = useState(5);
  const [callComment, setCallComment] = useState("");
  const [showCallRating, setShowCallRating] = useState(false);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const displayStreamRef = useRef(null);
  const peerRef = useRef(null);
  const socketRef = useRef(null);
  const offerMadeRef = useRef(false);

  const socketBaseUrl = API_BASE_URL.replace(/\/api\/?$/, "");
  const teachingYou =
    swap && user
      ? swap.fromUserId === user.id
        ? swap.wantSkill
        : swap.offerSkill
      : "";

  useEffect(() => {
    let active = true;

    const loadInitial = async () => {
      setLoading(true);
      const [swapResult, summaryResult] = await Promise.all([
        authorizedRequest(`/swaps/${swapId}`, { method: "GET" }),
        authorizedRequest(`/swaps/${swapId}/video-summary`, { method: "GET" }),
      ]);

      if (!active) {
        return;
      }

      if (!swapResult.ok) {
        setError(swapResult.error || "Unable to load swap.");
      } else {
        setSwap(swapResult.data || null);
      }

      if (summaryResult.ok) {
        setSummary({
          totalCredits: summaryResult.data?.totalCredits || 0,
          totalSeconds: summaryResult.data?.totalSeconds || 0,
          latestSession: summaryResult.data?.latestSession || null,
          myCallRating: summaryResult.data?.myCallRating || null,
        });
        setLatestInvite(summaryResult.data?.latestInvite || null);
        if (summaryResult.data?.latestSession?.endedAt && !summaryResult.data?.myCallRating) {
          setShowCallRating(true);
        }
      }

      setLoading(false);
    };

    loadInitial();
    return () => {
      active = false;
    };
  }, [authorizedRequest, swapId]);

  useEffect(() => {
    if (!session?.active || !session.startedAt) {
      setElapsedSeconds(0);
      return () => {};
    }

    const tick = () => {
      const started = new Date(session.startedAt).getTime();
      const now = Date.now();
      setElapsedSeconds(Math.max(0, Math.floor((now - started) / 1000)));
    };

    tick();
    const intervalId = window.setInterval(tick, 1000);
    return () => window.clearInterval(intervalId);
  }, [session]);

  useEffect(() => {
    let cancelled = false;

    const startMedia = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        localStreamRef.current = stream;
        setMediaReady(true);
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      } catch (_err) {
        if (!cancelled) {
          setError("Camera or microphone access was denied.");
        }
      }
    };

    startMedia();
    return () => {
      cancelled = true;
    };
  }, []);

  const closePeer = () => {
    if (peerRef.current) {
      peerRef.current.ontrack = null;
      peerRef.current.onicecandidate = null;
      peerRef.current.close();
      peerRef.current = null;
    }
    offerMadeRef.current = false;
    remoteStreamRef.current = null;
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
  };

  const syncVideoSenderTrack = (nextTrack) => {
    const peer = peerRef.current;
    if (!peer) {
      return;
    }
    const sender = peer
      .getSenders()
      .find((item) => item.track && item.track.kind === "video");
    if (sender) {
      sender.replaceTrack(nextTrack || null).catch(() => {});
    }
  };

  const ensurePeerConnection = () => {
    if (peerRef.current) {
      return peerRef.current;
    }

    const peer = new RTCPeerConnection(RTC_CONFIG);
    peerRef.current = peer;

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        peer.addTrack(track, localStreamRef.current);
      });
    }

    peer.ontrack = (event) => {
      if (!remoteStreamRef.current) {
        remoteStreamRef.current = new MediaStream();
      }
      const [incomingStream] = event.streams;
      if (incomingStream) {
        incomingStream.getTracks().forEach((track) => {
          const alreadyExists = remoteStreamRef.current
            .getTracks()
            .some((currentTrack) => currentTrack.id === track.id);
          if (!alreadyExists) {
            remoteStreamRef.current.addTrack(track);
          }
        });
      }
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStreamRef.current;
      }
    };

    peer.onicecandidate = (event) => {
      if (event.candidate && socketRef.current) {
        socketRef.current.emit("video:ice-candidate", {
          swapId,
          candidate: event.candidate,
        });
      }
    };

    peer.onconnectionstatechange = () => {
      if (["failed", "disconnected", "closed"].includes(peer.connectionState)) {
        closePeer();
      }
    };

    return peer;
  };

  const toggleAudio = () => {
    if (!localStreamRef.current) {
      return;
    }
    const nextEnabled = !audioEnabled;
    localStreamRef.current.getAudioTracks().forEach((track) => {
      track.enabled = nextEnabled;
    });
    setAudioEnabled(nextEnabled);
  };

  const toggleVideo = () => {
    if (!localStreamRef.current) {
      return;
    }
    const nextEnabled = !videoEnabled;
    const activeStream = displayStreamRef.current || localStreamRef.current;
    activeStream.getVideoTracks().forEach((track) => {
      track.enabled = nextEnabled;
    });
    setVideoEnabled(nextEnabled);
  };

  const stopScreenShare = () => {
    const displayStream = displayStreamRef.current;
    if (!displayStream) {
      return;
    }

    displayStream.getTracks().forEach((track) => track.stop());
    displayStreamRef.current = null;
    setScreenSharing(false);

    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }

    const cameraTrack = localStreamRef.current?.getVideoTracks()?.[0] || null;
    if (cameraTrack) {
      cameraTrack.enabled = videoEnabled;
    }
    syncVideoSenderTrack(cameraTrack);
  };

  const toggleScreenShare = async () => {
    if (screenSharing) {
      stopScreenShare();
      return;
    }

    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      displayStreamRef.current = displayStream;
      setScreenSharing(true);

      const [screenTrack] = displayStream.getVideoTracks();
      if (screenTrack) {
        screenTrack.enabled = videoEnabled;
        screenTrack.onended = () => {
          stopScreenShare();
        };
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = displayStream;
        }
        syncVideoSenderTrack(screenTrack);
      }
    } catch (_err) {
      setError("Unable to start screen sharing.");
    }
  };

  useEffect(() => {
    if (!swapId) {
      return () => {};
    }

    const token = localStorage.getItem("skillswap_auth_token");
    const socket = io(socketBaseUrl, {
      auth: { token },
      transports: ["polling"],
      upgrade: false,
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("video:join", { swapId });
    });

    socket.on("video:state", (payload) => {
      if (payload?.swapId === swapId) {
        setParticipants(payload.participants || []);
      }
    });

    socket.on("video:session-status", async (payload) => {
      if (payload?.active) {
        setSession(payload);
      } else {
        setSession(null);
        const summaryResult = await authorizedRequest(`/swaps/${swapId}/video-summary`, {
          method: "GET",
        });
        if (summaryResult.ok) {
          setSummary({
            totalCredits: summaryResult.data?.totalCredits || 0,
            totalSeconds: summaryResult.data?.totalSeconds || 0,
            latestSession: summaryResult.data?.latestSession || null,
            myCallRating: summaryResult.data?.myCallRating || null,
          });
          setLatestInvite(summaryResult.data?.latestInvite || null);
          if (summaryResult.data?.latestSession?.endedAt && !summaryResult.data?.myCallRating) {
            setShowCallRating(true);
          }
        }
      }
    });

    socket.on("video:invite-status", (payload) => {
      if (payload?.status === "rejected") {
        setError("The other user rejected the call.");
      }
    });

    socket.on("video:offer", async ({ offer }) => {
      try {
        const peer = ensurePeerConnection();
        await peer.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);
        socket.emit("video:answer", { swapId, answer });
      } catch (_err) {
        setError("Unable to answer the video call.");
      }
    });

    socket.on("video:answer", async ({ answer }) => {
      try {
        if (!peerRef.current) {
          return;
        }
        await peerRef.current.setRemoteDescription(new RTCSessionDescription(answer));
      } catch (_err) {
        setError("Unable to connect the video call.");
      }
    });

    socket.on("video:ice-candidate", async ({ candidate }) => {
      try {
        if (!peerRef.current) {
          return;
        }
        await peerRef.current.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (_err) {
        setError("Network issue while setting up the video call.");
      }
    });

    socket.on("error", (payload) => {
      if (payload?.message) {
        setError(payload.message);
      }
    });

    return () => {
      socket.emit("video:leave", { swapId });
      socket.disconnect();
      socketRef.current = null;
      closePeer();
      stopScreenShare();
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
        localStreamRef.current = null;
      }
    };
  }, [authorizedRequest, socketBaseUrl, swapId]);

  const endCall = () => {
    socketRef.current?.emit("video:end", { swapId });
  };

  const rejectCall = () => {
    socketRef.current?.emit("video:reject", { swapId });
  };

  const submitCallRating = async () => {
    const sessionId = session?.sessionId || summary.latestSession?.id;
    if (!sessionId) {
      setShowCallRating(false);
      socketRef.current?.emit("video:leave", { swapId });
      navigate("/chats");
      return;
    }
    const result = await authorizedRequest(`/swaps/${swapId}/call-rating`, {
      method: "POST",
      body: JSON.stringify({
        sessionId,
        stars: callRating,
        comment: callComment,
      }),
    });
    if (result.ok) {
      setShowCallRating(false);
      socketRef.current?.emit("video:leave", { swapId });
      navigate("/chats");
    }
  };

  useEffect(() => {
    if (!user || !mediaReady || !localStreamRef.current) {
      return;
    }

    const remoteParticipant = participants.find((participant) => participant.userId !== user.id);
    if (!remoteParticipant) {
      closePeer();
      return;
    }

    const maybeOffer = async () => {
      if (!socketRef.current || offerMadeRef.current || user.id > remoteParticipant.userId) {
        return;
      }

      try {
        const peer = ensurePeerConnection();
        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);
        socketRef.current?.emit("video:offer", { swapId, offer });
        offerMadeRef.current = true;
      } catch (_err) {
        setError("Unable to start the video call.");
      }
    };

    maybeOffer();
  }, [mediaReady, participants, swapId, user]);

  return (
    <section className="video-call-page reveal">
      <div className="video-call-header">
        <div>
          <p className="eyebrow">Live lesson</p>
          <h1>Video call classroom</h1>
          <p className="video-call-subtitle">
            Topic being taught: <strong>{teachingYou || "Loading topic..."}</strong>
          </p>
        </div>
        <div className="video-call-actions">
          {session?.active ? (
            <button type="button" className="btn btn-primary" onClick={endCall}>
              End Call
            </button>
          ) : latestInvite?.status === "waiting" && latestInvite?.toUserId === user?.id ? (
            <button type="button" className="btn btn-primary" onClick={rejectCall}>
              Reject Call
            </button>
          ) : null}
          <Link className="btn btn-ghost" to={`/chat/${swapId}`}>
            Back to chat
          </Link>
        </div>
      </div>

      {loading ? <p className="page-status">Preparing video room...</p> : null}
      {error ? <p className="error-text">{error}</p> : null}

      <section className="video-call-stats">
        <article>
          <h3>Participants</h3>
          <p>{participants.length}/2 joined</p>
        </article>
        <article>
          <h3>Current session</h3>
          <p>{session?.active ? formatDuration(elapsedSeconds) : "Waiting to start"}</p>
        </article>
        <article>
          <h3>Credits this call</h3>
          <p>{session?.active ? Math.floor(elapsedSeconds / 300) : 0}</p>
        </article>
        <article>
          <h3>Total video credits</h3>
          <p>{summary.totalCredits}</p>
        </article>
      </section>

      <section className="video-stage">
        <div className="video-tile local">
          <video ref={localVideoRef} autoPlay muted playsInline />
          <div className="video-tile-label">You</div>
        </div>
        <div className="video-tile remote">
          <video ref={remoteVideoRef} autoPlay playsInline />
          <div className="video-tile-label">
            {participants.find((participant) => participant.userId !== user?.id)?.name ||
              "Waiting for partner"}
          </div>
        </div>
      </section>

      <section className="video-controls">
        <button type="button" className="btn btn-ghost" onClick={toggleAudio}>
          {audioEnabled ? "Mute" : "Unmute"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={toggleVideo}>
          {videoEnabled ? "Video Off" : "Video On"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={toggleScreenShare}>
          {screenSharing ? "Stop Share" : "Share Screen"}
        </button>
      </section>

      <section className="video-call-note">
        <p>
          Credits are awarded at <strong>1 credit for every 5 minutes</strong> of shared
          call time while both users are connected.
        </p>
      </section>

      {showCallRating ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <h3>Rate the call</h3>
            <p>How was this lesson call overall?</p>
            <select value={callRating} onChange={(event) => setCallRating(Number(event.target.value))}>
              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value} value={value}>
                  {value} Star
                </option>
              ))}
            </select>
            <textarea
              rows="3"
              value={callComment}
              onChange={(event) => setCallComment(event.target.value)}
              placeholder="Optional feedback"
            />
            <div className="modal-actions">
              <button type="button" className="btn btn-primary" onClick={submitCallRating}>
                Submit rating
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

export default VideoCallPage;
