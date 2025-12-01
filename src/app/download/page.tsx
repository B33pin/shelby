"use client";

import { useState, useRef } from "react";
import Link from "next/link";

interface DownloadStats {
    bytesDownloaded: number;
    totalBytes: number;
    currentSpeed: number;
    avgSpeed: number;
    progress: number;
}

export default function DownloadPage() {
    const [blobId, setBlobId] = useState("");
    const [downloading, setDownloading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [stats, setStats] = useState<DownloadStats | null>(null);

    const speedReadings = useRef<number[]>([]);
    const startTimeRef = useRef<number>(0);
    const lastUpdateRef = useRef<number>(0);
    const lastBytesRef = useRef<number>(0);

    const formatSpeed = (bytesPerSecond: number) => {
        const mbps = (bytesPerSecond * 8) / (1024 * 1024);
        return mbps < 1 ? `${(mbps * 1024).toFixed(0)} Kbps` : `${mbps.toFixed(1)} Mbps`;
    };

    const formatSize = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
        return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
    };

    const buildDownloadUrl = (input: string): string => {
        // If it's already a full URL, use it directly
        if (input.startsWith("http")) {
            return input.trim();
        }
        // Otherwise treat as blob path and construct URL
        return `https://api.shelbynet.shelby.xyz/shelby/v1/blobs/${input.trim()}`;
    };

    const handleDownload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!blobId.trim()) return;

        setDownloading(true);
        setError(null);
        setSuccess(null);
        speedReadings.current = [];
        startTimeRef.current = Date.now();
        lastUpdateRef.current = Date.now();
        lastBytesRef.current = 0;

        setStats({ bytesDownloaded: 0, totalBytes: 0, currentSpeed: 0, avgSpeed: 0, progress: 0 });

        try {
            const downloadUrl = buildDownloadUrl(blobId);
            console.log("Downloading from:", downloadUrl);

            const response = await fetch(downloadUrl);
            if (!response.ok) throw new Error(`Failed: ${response.status}`);

            const contentLength = response.headers.get("content-length");
            const totalBytes = contentLength ? parseInt(contentLength, 10) : 0;

            if (!response.body) throw new Error("No response body");

            const reader = response.body.getReader();
            const chunks: Uint8Array[] = [];
            let bytesDownloaded = 0;

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                chunks.push(value);
                bytesDownloaded += value.length;

                const now = Date.now();
                const timeSinceLastUpdate = (now - lastUpdateRef.current) / 1000;
                const bytesThisInterval = bytesDownloaded - lastBytesRef.current;
                const currentSpeed = timeSinceLastUpdate > 0 ? bytesThisInterval / timeSinceLastUpdate : 0;

                lastUpdateRef.current = now;
                lastBytesRef.current = bytesDownloaded;

                speedReadings.current.push(currentSpeed);
                if (speedReadings.current.length > 10) speedReadings.current.shift();
                const smoothedSpeed = speedReadings.current.reduce((a, b) => a + b, 0) / speedReadings.current.length;

                const timeElapsed = (now - startTimeRef.current) / 1000;
                const avgSpeed = timeElapsed > 0 ? bytesDownloaded / timeElapsed : 0;
                const progress = totalBytes > 0 ? (bytesDownloaded / totalBytes) * 100 : 0;

                setStats({ bytesDownloaded, totalBytes, currentSpeed: smoothedSpeed, avgSpeed, progress });
            }

            const blob = new Blob(chunks as BlobPart[]);
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            // Extract filename from URL or use default
            const urlParts = downloadUrl.split("/");
            const filename = urlParts[urlParts.length - 1] || `shelby-download-${Date.now()}`;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            setSuccess(`Downloaded ${formatSize(bytesDownloaded)}`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Download failed");
        } finally {
            setDownloading(false);
        }
    };

    return (
        <main>
            <div className="page-container">
                {/* Navigation */}
                <nav className="nav-container">
                    <Link href="/" className="nav-link">
                        📤 Upload
                    </Link>
                    <Link href="/player" className="nav-link">
                        🎬 Player
                    </Link>
                    <Link href="/download" className="nav-link nav-link-active">
                        📥 Download
                    </Link>
                </nav>

                {/* Header */}
                <h1 className="page-title">Download from Shelby</h1>

                {/* Download Form */}
                <form onSubmit={handleDownload} style={{ marginBottom: '40px' }}>
                    <input
                        type="text"
                        value={blobId}
                        onChange={(e) => setBlobId(e.target.value)}
                        placeholder="Enter blob ID or URL..."
                        className="input-field"
                        disabled={downloading}
                    />
                    <button
                        type="submit"
                        disabled={downloading || !blobId.trim()}
                        className="btn-primary"
                        style={{ marginBottom: 0 }}
                    >
                        {downloading ? "Downloading..." : "Download"}
                    </button>
                </form>

                {error && <p className="error-message">❌ {error}</p>}
                {success && <p className="success-message">✓ {success}</p>}

                {/* Download Stats */}
                {stats && (downloading || stats.bytesDownloaded > 0) && (
                    <div className="card" style={{ marginBottom: '40px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '16px' }}>
                            <span style={{ fontWeight: 500 }}>Progress</span>
                            <span style={{ color: '#c084fc', fontWeight: 700 }}>{stats.progress.toFixed(0)}%</span>
                        </div>
                        <div className="progress-bar-container" style={{ marginBottom: '32px' }}>
                            <div
                                className="progress-bar"
                                style={{ width: `${Math.min(stats.progress, 100)}%`, animation: 'none' }}
                            />
                        </div>
                        <div className="stats-grid-4">
                            <div className="stat-card">
                                <div className="stat-value stat-value-green">{formatSpeed(stats.currentSpeed)}</div>
                                <div className="stat-label">Speed</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-value stat-value-blue">{formatSpeed(stats.avgSpeed)}</div>
                                <div className="stat-label">Avg</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-value stat-value-purple">{formatSize(stats.bytesDownloaded)}</div>
                                <div className="stat-label">Downloaded</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-value stat-value-orange">{formatSize(stats.totalBytes)}</div>
                                <div className="stat-label">Total</div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Tips */}
                <div className="card">
                    <h2 className="tips-title">Tips</h2>
                    <ul className="tips-list">
                        <li className="tips-item">
                            <span className="tips-bullet">•</span>
                            <span>Paste full URL or just the blob ID</span>
                        </li>
                        <li className="tips-item">
                            <span className="tips-bullet">•</span>
                            <span>Example: <code className="tips-code">0x1234abcd...</code></span>
                        </li>
                        <li className="tips-item">
                            <span className="tips-bullet">•</span>
                            <span>File saves to your downloads folder</span>
                        </li>
                    </ul>
                </div>
            </div>
        </main>
    );
}
