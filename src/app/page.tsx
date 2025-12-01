"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import Link from "next/link";

interface UploadMetrics {
    fileName: string;
    fileSize: number;
    duration: number;
    speedMbps: number;
    blobUrl: string;
}

interface RealTimeStats {
    bytesUploaded: number;
    currentSpeed: number;
    avgSpeed: number;
    timeElapsed: number;
    estimatedTimeRemaining: number;
    phase: "sending" | "processing";
}

export default function HomePage() {
    const [file, setFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [displayProgress, setDisplayProgress] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const [metrics, setMetrics] = useState<UploadMetrics | null>(null);
    const [realTimeStats, setRealTimeStats] = useState<RealTimeStats | null>(null);
    const [dragActive, setDragActive] = useState(false);

    const lastProgressRef = useRef<{ time: number; bytes: number } | null>(null);
    const speedHistoryRef = useRef<number[]>([]);
    const processingIntervalRef = useRef<NodeJS.Timeout | null>(null);

    const formatSize = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
        return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
    };

    const formatDuration = (ms: number) => {
        if (ms < 1000) return `${ms.toFixed(0)}ms`;
        if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
        return `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`;
    };

    const formatSpeed = (mbps: number) => {
        return mbps < 1 ? `${(mbps * 1024).toFixed(0)} Kbps` : `${mbps.toFixed(1)} Mbps`;
    };

    const stopProcessingProgress = useCallback(() => {
        if (processingIntervalRef.current) {
            clearInterval(processingIntervalRef.current);
            processingIntervalRef.current = null;
        }
    }, []);

    const startProcessingProgress = useCallback(() => {
        stopProcessingProgress();
        processingIntervalRef.current = setInterval(() => {
            setDisplayProgress((prev) => {
                if (prev >= 99) {
                    stopProcessingProgress();
                    return 99;
                }
                return prev + 0.5;
            });
        }, 200);
    }, [stopProcessingProgress]);

    useEffect(() => {
        return () => {
            stopProcessingProgress();
        };
    }, [stopProcessingProgress]);

    const handleDrag = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(e.type === "dragenter" || e.type === "dragover");
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files?.[0]) {
            setFile(e.dataTransfer.files[0]);
            setError(null);
            setMetrics(null);
        }
    }, []);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0]) {
            setFile(e.target.files[0]);
            setError(null);
            setMetrics(null);
        }
    };

    const handleUpload = async () => {
        if (!file) return;

        setUploading(true);
        setError(null);
        setDisplayProgress(0);
        setRealTimeStats(null);
        lastProgressRef.current = null;
        speedHistoryRef.current = [];
        stopProcessingProgress();
        const startTime = Date.now();

        try {
            const formData = new FormData();
            formData.append("file", file);

            const xhr = new XMLHttpRequest();

            const uploadPromise = new Promise<{ blobUrl: string }>((resolve, reject) => {
                xhr.upload.addEventListener("progress", (e) => {
                    if (e.lengthComputable) {
                        const now = Date.now();
                        const percentComplete = (e.loaded / e.total) * 100;
                        setDisplayProgress((prev) => {
                            const target = Math.min(percentComplete * 0.9, 90);
                            return target > prev ? target : prev;
                        });

                        const timeElapsed = now - startTime;
                        let currentSpeed = 0;

                        if (lastProgressRef.current) {
                            const timeDiff = now - lastProgressRef.current.time;
                            const bytesDiff = e.loaded - lastProgressRef.current.bytes;
                            if (timeDiff > 0) {
                                currentSpeed = (bytesDiff / timeDiff) * 1000 * 8 / (1024 * 1024);
                                speedHistoryRef.current.push(currentSpeed);
                                if (speedHistoryRef.current.length > 10) speedHistoryRef.current.shift();
                            }
                        }

                        lastProgressRef.current = { time: now, bytes: e.loaded };

                        const avgSpeed = speedHistoryRef.current.length > 0
                            ? speedHistoryRef.current.reduce((a, b) => a + b, 0) / speedHistoryRef.current.length
                            : (e.loaded / timeElapsed) * 1000 * 8 / (1024 * 1024);

                        const remainingBytes = e.total - e.loaded;
                        const bytesPerMs = e.loaded / timeElapsed;
                        const estimatedTimeRemaining = bytesPerMs > 0 ? remainingBytes / bytesPerMs : 0;

                        setRealTimeStats({
                            bytesUploaded: e.loaded,
                            currentSpeed: currentSpeed || avgSpeed,
                            avgSpeed,
                            timeElapsed,
                            estimatedTimeRemaining,
                            phase: "sending",
                        });
                    }
                });

                xhr.addEventListener("load", () => {
                    // File sent to server, now server is uploading to Shelby
                    setRealTimeStats(prev => prev ? { ...prev, phase: "processing" } : null);
                    startProcessingProgress();

                    if (xhr.status >= 200 && xhr.status < 300) {
                        try {
                            resolve(JSON.parse(xhr.responseText));
                        } catch {
                            reject(new Error("Invalid response"));
                        }
                    } else {
                        reject(new Error(`Upload failed: ${xhr.status}`));
                    }
                });

                xhr.addEventListener("error", () => reject(new Error("Network error")));
                xhr.open("POST", "/api/upload");
                xhr.send(formData);
            });

            const result = await uploadPromise;
            const endTime = Date.now();
            const duration = endTime - startTime;
            const speedMbps = (file.size / duration) * 1000 * 8 / (1024 * 1024);
            stopProcessingProgress();
            setDisplayProgress(100);

            setMetrics({
                fileName: file.name,
                fileSize: file.size,
                duration,
                speedMbps,
                blobUrl: result.blobUrl,
            });
        } catch (err) {
            setError(err instanceof Error ? err.message : "Upload failed");
        } finally {
            setUploading(false);
            setRealTimeStats(null);
            stopProcessingProgress();
        }
    };

    return (
        <main>
            <div className="page-container">
                {/* Navigation */}
                <nav className="nav-container">
                    <Link href="/" className="nav-link nav-link-active">
                        📤 Upload
                    </Link>
                    <Link href="/player" className="nav-link">
                        🎬 Player
                    </Link>
                    <Link href="/download" className="nav-link">
                        📥 Download
                    </Link>
                </nav>

                {/* Header */}
                <h1 className="page-title">Upload to Shelby</h1>

                {/* Upload Zone */}
                <div
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                    className={`upload-zone ${dragActive ? "upload-zone-active" : ""}`}
                >
                    <input
                        type="file"
                        accept="video/*,image/*,audio/*,application/*"
                        onChange={handleFileChange}
                        disabled={uploading}
                        className="hidden-input"
                    />
                    <div className="upload-zone-icon">{file ? "📁" : "☁️"}</div>
                    <p className="upload-zone-text">{file ? file.name : "Drop file or click to browse"}</p>
                    {file && <p className="upload-zone-hint">{formatSize(file.size)}</p>}
                    {!file && <p className="upload-zone-hint">Supports video, audio, images, and more</p>}
                </div>

                {/* Upload Progress */}
                {uploading && (
                    <div className="progress-container">
                        <div className="progress-bar-container">
                            <div className="progress-bar animate-loading-bar" />
                        </div>
                        <p className="progress-text">
                            {realTimeStats?.phase === "processing"
                                ? "Uploading to Shelby network..."
                                : "Sending file to server..."}
                        </p>
                    </div>
                )}

                {error && <p className="error-message">❌ {error}</p>}

                <button
                    onClick={handleUpload}
                    disabled={!file || uploading}
                    className="btn-primary"
                >
                    {uploading ? "Uploading..." : "Upload to Shelby"}
                </button>

                {/* Result */}
                {metrics && (
                    <div className="card">
                        <div className="success-header">
                            <span className="success-icon">✓</span>
                            <span className="success-text">Upload Complete</span>
                        </div>
                        <div className="stats-grid">
                            <div className="stat-card">
                                <div className="stat-value">{formatSize(metrics.fileSize)}</div>
                                <div className="stat-label">File Size</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-value">{formatDuration(metrics.duration)}</div>
                                <div className="stat-label">Total Time</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-value stat-value-green">{formatSpeed(metrics.speedMbps)}</div>
                                <div className="stat-label">Avg Speed</div>
                            </div>
                        </div>
                        <div className="url-box">
                            <p className="url-label">Blob URL</p>
                            <a
                                href={metrics.blobUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="url-link"
                            >
                                {metrics.blobUrl}
                            </a>
                        </div>
                    </div>
                )}
            </div>
        </main>
    );
}
