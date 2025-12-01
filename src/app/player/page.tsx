"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";

interface BlobInfo {
    name: string;
    url: string;
    owner: string;
    size: number;
}

export default function PlayerPage() {
    const [videoUrl, setVideoUrl] = useState("");
    const [blobs, setBlobs] = useState<BlobInfo[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        fetchBlobs();
    }, []);

    // Use native video player - works great for Shelby blob URLs
    useEffect(() => {
        if (!selectedVideo || !videoRef.current) return;
        videoRef.current.src = selectedVideo;
        videoRef.current.load();
    }, [selectedVideo]);

    const fetchBlobs = async () => {
        try {
            const response = await fetch("/api/blobs");
            if (!response.ok) throw new Error("Failed to fetch blobs");
            const data = await response.json();
            setBlobs(data.blobs || []);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load videos");
        } finally {
            setLoading(false);
        }
    };

    const formatSize = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
        return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
    };

    const handlePlayVideo = (url: string) => {
        setSelectedVideo(url);
        setVideoUrl(url);
        setIsPlaying(false);
    };

    const handleCustomUrl = (e: React.FormEvent) => {
        e.preventDefault();
        if (videoUrl.trim()) {
            setSelectedVideo(videoUrl.trim());
            setIsPlaying(false);
        }
    };

    return (
        <main>
            <div className="page-container-lg">
                {/* Navigation */}
                <nav className="nav-container">
                    <Link href="/" className="nav-link">
                        📤 Upload
                    </Link>
                    <Link href="/player" className="nav-link nav-link-active">
                        🎬 Player
                    </Link>
                    <Link href="/download" className="nav-link">
                        📥 Download
                    </Link>
                </nav>

                {/* Header */}
                <h1 className="page-title">Media Player</h1>

                {/* URL Input */}
                <form onSubmit={handleCustomUrl} className="form-row">
                    <input
                        type="text"
                        value={videoUrl}
                        onChange={(e) => setVideoUrl(e.target.value)}
                        placeholder="Enter video URL..."
                        className="input-field"
                    />
                    <button type="submit" className="btn-play">
                        Play
                    </button>
                </form>

                {/* Video Player */}
                {selectedVideo && (
                    <div className="video-container">
                        <div className="video-header">
                            <span className="video-status">
                                <span className={`status-dot ${isPlaying ? "status-dot-playing" : "status-dot-paused"}`}></span>
                                {isPlaying ? "Playing" : "Paused"}
                            </span>
                            <button
                                onClick={() => { setSelectedVideo(null); setIsPlaying(false); }}
                                className="btn-close"
                            >
                                ✕
                            </button>
                        </div>
                        <video
                            ref={videoRef}
                            controls
                            autoPlay
                            className="video-player"
                            onPlay={() => setIsPlaying(true)}
                            onPause={() => setIsPlaying(false)}
                            onError={() => setError("Failed to load video")}
                        />
                        <p className="video-url">{selectedVideo}</p>
                    </div>
                )}

                {/* Library */}
                <div className="card">
                    <div className="library-header">
                        <h2 className="library-title">Your Library</h2>
                        <button
                            onClick={fetchBlobs}
                            disabled={loading}
                            className="btn-refresh"
                        >
                            {loading ? "Loading..." : "🔄 Refresh"}
                        </button>
                    </div>

                    {error && (
                        <p className="error-message">❌ {error}</p>
                    )}

                    {loading ? (
                        <p className="empty-state-text">Loading...</p>
                    ) : blobs.length === 0 ? (
                        <div className="empty-state">
                            <p className="empty-state-text">No videos yet</p>
                            <Link href="/" className="empty-state-link">
                                Upload your first video →
                            </Link>
                        </div>
                    ) : (
                        <div className="video-grid">
                            {blobs.map((blob, i) => (
                                <button
                                    key={`${blob.name}-${i}`}
                                    onClick={() => handlePlayVideo(blob.url)}
                                    className="video-card"
                                >
                                    <p className="video-card-name">{blob.name}</p>
                                    <p className="video-card-size">{formatSize(blob.size)}</p>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </main>
    );
}
