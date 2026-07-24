<script lang="ts">
	import Camera from '$lib/components/Camera.svelte';
	import Countdown from '$lib/components/Countdown.svelte';
	import PhotoStrip from '$lib/components/PhotoStrip.svelte';
	import Gallery from '$lib/components/Gallery.svelte';
	import LayoutSelector from '$lib/components/LayoutSelector.svelte';
	import FrameSelector from '$lib/components/FrameSelector.svelte';
	import { photoStore } from '$lib/stores/photos.svelte';
	import { createPhotoStrip, downloadImage, generateDemoPhoto, downloadDoubleStripPDF } from '$lib/utils/canvas';
	import type { Photo, PhotoStrip as PhotoStripType } from '$lib/types/photo';
	import {
		Camera as CameraIcon,
		Images as GalleryIcon,
		Download as DownloadIcon,
		RotateCcw as ResetIcon,
		FlaskConical as DemoIcon,
		Sparkles,
		Github,
		Aperture,
		Printer as PrintIcon
	} from 'lucide-svelte';

	let cameraCapture: (() => Promise<string | null>) | null = null;
	let showCountdown = $state(false);
	let capturing = $state(false);
	let activeTab = $state<'camera' | 'gallery'>('camera');
	let demoMode = $state(false);
	let downloadingStrip = $state(false);
	let downloadingPDF = $state(false);
	let currentStripIndex = $state(0); // 0 untuk Strip 1, 1 untuk Strip 2
	let strip1Saved = $state<PhotoStripType | null>(null);
	let strip2Saved = $state<PhotoStripType | null>(null);

	function addDemoPhoto() {
		if (!photoStore.canCapture) return;
		const photo: Photo = {
			id: crypto.randomUUID(),
			dataUrl: generateDemoPhoto(photoStore.captureCount),
			timestamp: Date.now(),
			filter: 'none',
			stickers: []
		};
		photoStore.addPhoto(photo);
	}

	async function startCapture() {
		if (!photoStore.canCapture || capturing) return;

		capturing = true;
		showCountdown = true;
	}

	async function onCountdownComplete() {
		const dataUrl = cameraCapture ? await cameraCapture() : null;
		if (dataUrl) {
			const photo: Photo = {
				id: crypto.randomUUID(),
				dataUrl,
				timestamp: Date.now(),
				filter: 'none',
				stickers: []
			};
			photoStore.addPhoto(photo);
		}
		capturing = false;
		showCountdown = false;
	}

	function goToNextStrip() {
		if (currentStripIndex === 0 && photoStore.photos.length > 0) {
			if (!strip1Saved) {
				strip1Saved = photoStore.createPhotoStrip();
			} else {
				strip1Saved.layout = photoStore.currentLayout;
				strip1Saved.frame = photoStore.selectedFrame;
				strip1Saved.background = photoStore.selectedBackground;
				strip1Saved.customTemplate = photoStore.activeCustomTemplate || undefined;
			}
			
			currentStripIndex = 1;
			
			if (strip2Saved) {
				photoStore.photos = [...strip2Saved.photos];
				photoStore.captureCount = strip2Saved.photos.length;
			} else {
				photoStore.clearPhotos();
			}
		}
	}

	function goToPreviousStrip() {
		if (currentStripIndex === 1) {
			if (photoStore.photos.length > 0) {
				if (!strip2Saved) {
					strip2Saved = photoStore.createPhotoStrip();
				} else {
					strip2Saved.layout = photoStore.currentLayout;
					strip2Saved.frame = photoStore.selectedFrame;
					strip2Saved.background = photoStore.selectedBackground;
					strip2Saved.customTemplate = photoStore.activeCustomTemplate || undefined;
				}
			}
			
			currentStripIndex = 0;
			
			if (strip1Saved) {
				photoStore.photos = [...strip1Saved.photos];
				photoStore.captureCount = strip1Saved.photos.length;
			}
		}
	}

	function clearCurrentStrip() {
		photoStore.clearPhotos();
		if (currentStripIndex === 0) {
			if (strip1Saved) {
				photoStore.removePhotoStrip(strip1Saved.id);
				strip1Saved = null;
			}
		} else {
			if (strip2Saved) {
				photoStore.removePhotoStrip(strip2Saved.id);
				strip2Saved = null;
			}
		}
	}

	function handleReset() {
		if (strip1Saved && strip2Saved) {
			resetPhotos();
		} else {
			clearCurrentStrip();
		}
	}

	async function createAndDownloadStrip() {
		if (photoStore.photos.length === 0 || downloadingStrip || downloadingPDF) return;

		downloadingStrip = true;
		try {
			let strip: PhotoStripType;
			if (currentStripIndex === 0) {
				if (!strip1Saved) {
					strip1Saved = photoStore.createPhotoStrip();
				} else {
					strip1Saved.layout = photoStore.currentLayout;
					strip1Saved.frame = photoStore.selectedFrame;
					strip1Saved.background = photoStore.selectedBackground;
					strip1Saved.customTemplate = photoStore.activeCustomTemplate || undefined;
				}
				strip = strip1Saved;
			} else {
				if (!strip2Saved) {
					strip2Saved = photoStore.createPhotoStrip();
				} else {
					strip2Saved.layout = photoStore.currentLayout;
					strip2Saved.frame = photoStore.selectedFrame;
					strip2Saved.background = photoStore.selectedBackground;
					strip2Saved.customTemplate = photoStore.activeCustomTemplate || undefined;
				}
				strip = strip2Saved;
			}

			const stripDataUrl = await createPhotoStrip(
				strip.photos,
				strip.layout,
				strip.frame,
				strip.background,
				strip.customTemplate
			);
			downloadImage(stripDataUrl, `photobooth-${Date.now()}.png`);
		} finally {
			downloadingStrip = false;
		}
	}

	async function createAndDownloadPDF() {
		if (photoStore.photos.length === 0 || !strip1Saved || downloadingStrip || downloadingPDF) return;

		downloadingPDF = true;
		try {
			if (!strip2Saved) {
				strip2Saved = photoStore.createPhotoStrip();
			} else {
				strip2Saved.layout = photoStore.currentLayout;
				strip2Saved.frame = photoStore.selectedFrame;
				strip2Saved.background = photoStore.selectedBackground;
				strip2Saved.customTemplate = photoStore.activeCustomTemplate || undefined;
			}

			const strip1DataUrl = await createPhotoStrip(
				strip1Saved.photos,
				strip1Saved.layout,
				strip1Saved.frame,
				strip1Saved.background,
				strip1Saved.customTemplate
			);

			const strip2DataUrl = await createPhotoStrip(
				strip2Saved.photos,
				strip2Saved.layout,
				strip2Saved.frame,
				strip2Saved.background,
				strip2Saved.customTemplate
			);

			await downloadDoubleStripPDF(strip1DataUrl, strip2DataUrl, `photobooth-4R-${Date.now()}.pdf`);
		} finally {
			downloadingPDF = false;
		}
	}

	function resetPhotos() {
		photoStore.clearPhotos();
		strip1Saved = null;
		strip2Saved = null;
		currentStripIndex = 0;
	}
</script>

<svelte:head>
	<title>Photo Booth Studio — Capture Memories</title>
	<meta
		name="description"
		content="A clean, modern web-based photo booth with custom PNG layout templates and instant downloads"
	/>
</svelte:head>

<div class="app">
	<header class="header">
		<div class="header-container">
			<div class="brand">
				<div class="brand-logo">
					<Aperture size={20} class="brand-icon" />
				</div>
				<div class="brand-info">
					<div class="title-row">
						<h1 class="app-title">Photo Booth</h1>
						<span class="version-badge">Studio</span>
					</div>
				</div>
			</div>

			<!-- shadcn Segmented Control Nav -->
			<nav class="nav-tabs">
				<button
					class="nav-tab"
					class:active={demoMode}
					onclick={() => (demoMode = !demoMode)}
					type="button"
					title="Toggle demo mode with generated photos"
				>
					<DemoIcon size={15} />
					<span>Demo</span>
				</button>
				<div class="tab-separator"></div>
				<button
					class="nav-tab"
					class:active={activeTab === 'camera'}
					onclick={() => (activeTab = 'camera')}
					type="button"
				>
					<CameraIcon size={15} />
					<span>Booth</span>
				</button>
				<button
					class="nav-tab"
					class:active={activeTab === 'gallery'}
					onclick={() => (activeTab = 'gallery')}
					type="button"
				>
					<GalleryIcon size={15} />
					<span>Gallery</span>
					{#if photoStore.photoStrips.length > 0}
						<span class="count-pill">{photoStore.photoStrips.length}</span>
					{/if}
				</button>
			</nav>
		</div>
	</header>

	<main class="main-content">
		{#if activeTab === 'camera'}
			<div class="booth-layout">
				<div class="booth-viewport">
					{#if demoMode}
						<div class="demo-card">
							<div class="demo-icon-ring">
								<Sparkles size={36} />
							</div>
							<h2>Demo Mode Active</h2>
							<p>Generate colorful demo photos instantly without accessing camera</p>
							<div class="demo-badge">
								<span>Tap the shutter button below</span>
							</div>
						</div>
					{:else}
						<Camera
							count={photoStore.captureCount}
							max={photoStore.maxPhotos}
							exposeCapture={(fn: () => Promise<string | null>) => (cameraCapture = fn)}
						/>
					{/if}

					{#if showCountdown}
						<Countdown onComplete={onCountdownComplete} />
					{/if}
				</div>

				<div class="booth-sidebar">
					<div class="controls-grid">
						<LayoutSelector />
						<FrameSelector />
					</div>

					<PhotoStrip />
				</div>
			</div>
		{:else}
			<div class="gallery-view">
				<Gallery />
			</div>
		{/if}
	</main>

	<!-- shadcn Floating Shutter Action Bar -->
	<div class="action-bar-container">
		<!-- Session Indicator Pill -->
		<div class="session-badge">
			<span class="badge-dot"></span>
			<span>Strip {currentStripIndex + 1} dari 2</span>
		</div>

		{#if photoStore.canCapture}
			<div class="capture-actions">
				{#if currentStripIndex === 1}
					<button
						class="btn-back-capture"
						onclick={goToPreviousStrip}
						disabled={capturing}
						type="button"
						title="Kembali ke Strip 1"
					>
						<span>← Strip 1</span>
					</button>
				{/if}

				{#if demoMode}
					<button
						class="shutter-btn shutter-demo"
						onclick={addDemoPhoto}
						type="button"
						aria-label="Add demo photo {photoStore.captureCount + 1} of {photoStore.maxPhotos}"
					>
						<div class="shutter-ring"></div>
						<div class="shutter-core">
							<DemoIcon size={26} />
						</div>
					</button>
				{:else}
					<button
						class="shutter-btn shutter-capture"
						onclick={startCapture}
						disabled={capturing}
						type="button"
						aria-label="Take photo {photoStore.captureCount + 1} of {photoStore.maxPhotos}"
					>
						<div class="shutter-ring"></div>
						<div class="shutter-core">
							<CameraIcon size={26} />
						</div>
					</button>
				{/if}
			</div>
			
			<div class="shutter-status">
				<span class="status-dot"></span>
				<span>{photoStore.captureCount} of {photoStore.maxPhotos} Captured</span>
			</div>
		{:else}
			<div class="action-group">
				{#if currentStripIndex === 1}
					<button
						class="btn-download btn-pdf"
						onclick={goToPreviousStrip}
						disabled={downloadingStrip || downloadingPDF}
						type="button"
						title="Kembali ke Strip 1"
					>
						<span>← Strip 1</span>
					</button>
				{/if}

				<button
					class="btn-download"
					class:loading={downloadingStrip}
					onclick={createAndDownloadStrip}
					disabled={downloadingStrip || downloadingPDF}
					type="button"
					aria-label="Download photo strip"
				>
					{#if downloadingStrip}
						<span class="btn-spinner"></span>
						<span>Generating...</span>
					{:else}
						<DownloadIcon size={18} />
						<span>Download PNG</span>
					{/if}
				</button>

				{#if currentStripIndex === 0}
					<button
						class="btn-download btn-next"
						onclick={goToNextStrip}
						disabled={downloadingStrip || downloadingPDF}
						type="button"
						aria-label="Lanjut ke Strip 2"
					>
						<span>Strip 2 →</span>
					</button>
				{:else}
					<button
						class="btn-download btn-pdf-primary"
						class:loading={downloadingPDF}
						onclick={createAndDownloadPDF}
						disabled={downloadingStrip || downloadingPDF || !strip1Saved}
						type="button"
						aria-label="Print PDF (4R)"
					>
						{#if downloadingPDF}
							<span class="btn-spinner"></span>
							<span>Generating...</span>
						{:else}
							<PrintIcon size={18} />
							<span>PDF (10x15cm)</span>
						{/if}
					</button>
				{/if}

				<button
					class="btn-reset"
					onclick={handleReset}
					disabled={downloadingStrip || downloadingPDF}
					type="button"
					title={strip1Saved && strip2Saved ? "Mulai Sesi Baru (Reset Semua)" : "Ambil Ulang Strip Ini"}
					aria-label="Reset"
				>
					<ResetIcon size={18} />
				</button>
			</div>
			
			{#if currentStripIndex === 1 && !strip1Saved}
				<span class="pdf-hint">Selesaikan Strip 1 terlebih dahulu</span>
			{:else}
				{#if !strip1Saved}
					<span class="pdf-hint">Ambil Strip 2 untuk mengunduh PDF (4R)</span>
				{/if}
			{/if}
		{/if}
	</div>

	<footer class="footer">
		<div class="footer-container">
			<p>
				Photo Booth Studio • Built with <a href="https://svelte.dev" target="_blank" rel="noopener">Svelte 5</a> & <a href="https://tailwindcss.com" target="_blank" rel="noopener">Tailwind</a>
			</p>
			<a href="https://github.com/AungMyoKyaw/photo-booth" target="_blank" rel="noopener" class="footer-github">
				<Github size={14} />
				<span>GitHub</span>
			</a>
		</div>
	</footer>
</div>


<style>
	.app {
		min-height: 100vh;
		display: flex;
		flex-direction: column;
		background-color: hsl(var(--background));
		color: hsl(var(--foreground));
	}

	/* Header Navbar */
	.header {
		position: sticky;
		top: 0;
		z-index: 50;
		background: hsl(var(--background) / 0.8);
		backdrop-filter: blur(12px);
		-webkit-backdrop-filter: blur(12px);
		border-bottom: 1px solid hsl(var(--border));
	}

	.header-container {
		max-width: 1280px;
		margin: 0 auto;
		padding: 0.75rem 1.25rem;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}

	.brand {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.brand-logo {
		width: 36px;
		height: 36px;
		border-radius: hsl(var(--radius));
		background: hsl(var(--primary));
		color: hsl(var(--primary-foreground));
		display: flex;
		align-items: center;
		justify-content: center;
		box-shadow: var(--shadow-sm);
	}

	.brand-info {
		display: flex;
		flex-direction: column;
	}

	.title-row {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.app-title {
		font-size: 1.05rem;
		font-weight: 700;
		letter-spacing: -0.025em;
		margin: 0;
	}

	.version-badge {
		font-size: 0.65rem;
		font-weight: 600;
		padding: 0.15rem 0.45rem;
		border-radius: 9999px;
		background: hsl(var(--muted));
		color: hsl(var(--muted-foreground));
		border: 1px solid hsl(var(--border));
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	/* shadcn Segmented Control Tabs */
	.nav-tabs {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		padding: 0.25rem;
		background: hsl(var(--muted));
		border-radius: calc(var(--radius) + 2px);
		border: 1px solid hsl(var(--border) / 0.6);
	}

	.tab-separator {
		width: 1px;
		height: 16px;
		background: hsl(var(--border));
		margin: 0 2px;
	}

	.nav-tab {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.4rem 0.75rem;
		border-radius: var(--radius);
		border: none;
		background: transparent;
		color: hsl(var(--muted-foreground));
		font-family: var(--font-sans);
		font-size: 0.8125rem;
		font-weight: 600;
		cursor: pointer;
		transition: all 0.15s ease;
	}

	.nav-tab:hover {
		color: hsl(var(--foreground));
	}

	.nav-tab.active {
		background: hsl(var(--card));
		color: hsl(var(--foreground));
		box-shadow: var(--shadow-xs);
	}

	.count-pill {
		font-size: 0.65rem;
		font-weight: 700;
		padding: 0.1/0.4rem;
		border-radius: 9999px;
		background: hsl(var(--primary));
		color: hsl(var(--primary-foreground));
	}

	/* Main Section */
	.main-content {
		flex: 1;
		max-width: 1280px;
		margin: 0 auto;
		width: 100%;
		padding: 1.5rem 1.25rem;
		padding-bottom: calc(8rem + var(--safe-area-inset-bottom));
	}

	.booth-layout {
		display: grid;
		grid-template-columns: 1fr;
		gap: 1.5rem;
	}

	@media (min-width: 1024px) {
		.booth-layout {
			grid-template-columns: 1.1fr 0.9fr;
			align-items: start;
		}
	}

	.booth-viewport {
		width: 100%;
		position: relative;
	}

	.demo-card {
		background: hsl(var(--card));
		border: 1px solid hsl(var(--border));
		border-radius: calc(var(--radius) * 1.5);
		padding: 4rem 2rem;
		text-align: center;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1rem;
		box-shadow: var(--shadow-sm);
	}

	.demo-icon-ring {
		width: 64px;
		height: 64px;
		border-radius: 9999px;
		background: hsl(var(--brand) / 0.12);
		color: hsl(var(--brand));
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.demo-card h2 {
		font-size: 1.35rem;
		margin: 0;
	}

	.demo-card p {
		font-size: 0.875rem;
		color: hsl(var(--muted-foreground));
		margin: 0;
		max-width: 340px;
	}

	.demo-badge {
		font-size: 0.75rem;
		font-weight: 600;
		padding: 0.35rem 0.85rem;
		border-radius: 9999px;
		background: hsl(var(--muted));
		color: hsl(var(--muted-foreground));
	}

	.booth-sidebar {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.controls-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
	}

	@media (max-width: 640px) {
		.controls-grid {
			grid-template-columns: 1fr;
		}
	}

	/* Shutter Action Bar */
	.action-bar-container {
		position: fixed;
		bottom: calc(1.75rem + var(--safe-area-inset-bottom));
		left: 50%;
		transform: translateX(-50%);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
		z-index: 80;
	}

	.shutter-btn {
		position: relative;
		width: 68px;
		height: 68px;
		border-radius: 9999px;
		border: none;
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
		transition: all 0.2s var(--ease-out-expo);
		background: transparent;
	}

	.shutter-ring {
		position: absolute;
		inset: 0;
		border-radius: 9999px;
		border: 2px solid hsl(var(--foreground) / 0.25);
		transition: all 0.2s;
	}

	.shutter-btn:hover .shutter-ring {
		inset: -4px;
		border-color: hsl(var(--brand));
	}

	.shutter-core {
		width: 56px;
		height: 56px;
		border-radius: 9999px;
		background: hsl(var(--primary));
		color: hsl(var(--primary-foreground));
		display: flex;
		align-items: center;
		justify-content: center;
		box-shadow: var(--shadow-md);
		transition: transform 0.2s var(--ease-out-back);
	}

	.shutter-btn:hover .shutter-core {
		transform: scale(1.06);
	}

	.shutter-btn:active .shutter-core {
		transform: scale(0.95);
	}

	.shutter-demo .shutter-core {
		background: hsl(var(--brand));
		color: hsl(var(--brand-foreground));
	}

	.shutter-status {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		font-family: var(--font-mono);
		font-size: 0.725rem;
		font-weight: 600;
		color: hsl(var(--foreground));
		background: hsl(var(--card) / 0.9);
		backdrop-filter: blur(8px);
		padding: 0.3rem 0.75rem;
		border-radius: 9999px;
		border: 1px solid hsl(var(--border));
		box-shadow: var(--shadow-xs);
	}

	.status-dot {
		width: 6px;
		height: 6px;
		border-radius: 9999px;
		background: hsl(var(--brand));
	}

	.action-group {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.btn-download {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.65rem 1.25rem;
		border-radius: 9999px;
		background: hsl(var(--primary));
		color: hsl(var(--primary-foreground));
		font-family: var(--font-sans);
		font-size: 0.875rem;
		font-weight: 600;
		border: none;
		cursor: pointer;
		box-shadow: var(--shadow-md);
		transition: all 0.2s var(--ease-out-expo);
	}

	.btn-download:hover:not(:disabled) {
		transform: translateY(-2px);
		box-shadow: var(--shadow-lg);
	}

	.btn-download:disabled {
		opacity: 0.7;
		cursor: not-allowed;
	}

	.btn-pdf {
		background: hsl(var(--secondary));
		color: hsl(var(--secondary-foreground));
		border: 1px solid hsl(var(--border));
	}

	.btn-pdf:hover:not(:disabled) {
		background: hsl(var(--accent));
		color: hsl(var(--accent-foreground));
	}

	.btn-reset {
		width: 40px;
		height: 40px;
		border-radius: 9999px;
		background: hsl(var(--card));
		color: hsl(var(--foreground));
		border: 1px solid hsl(var(--border));
		display: flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
		box-shadow: var(--shadow-sm);
		transition: all 0.2s;
	}

	.btn-reset:hover {
		background: hsl(var(--accent));
	}

	.capture-actions {
		display: flex;
		align-items: center;
		gap: 1.25rem;
		justify-content: center;
	}

	.btn-back-capture {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.5rem 1rem;
		border-radius: 9999px;
		background: hsl(var(--card) / 0.95);
		color: hsl(var(--foreground));
		border: 1px solid hsl(var(--border));
		font-family: var(--font-sans);
		font-size: 0.8rem;
		font-weight: 600;
		cursor: pointer;
		box-shadow: var(--shadow-sm);
		backdrop-filter: blur(8px);
		transition: all 0.2s;
	}

	.btn-back-capture:hover:not(:disabled) {
		background: hsl(var(--accent));
	}

	.session-badge {
		font-size: 0.725rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: hsl(var(--brand));
		background: hsl(var(--brand) / 0.1);
		padding: 0.25rem 0.75rem;
		border-radius: 9999px;
		margin-bottom: 0.25rem;
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		border: 1px solid hsl(var(--brand) / 0.25);
		box-shadow: var(--shadow-xs);
	}

	.badge-dot {
		width: 6px;
		height: 6px;
		border-radius: 9999px;
		background: hsl(var(--brand));
		animation: pulse 1.5s infinite ease-in-out;
	}

	.btn-next {
		background: hsl(var(--brand));
		color: hsl(var(--brand-foreground));
	}

	.btn-next:hover:not(:disabled) {
		opacity: 0.9;
	}

	.btn-pdf-primary {
		background: hsl(var(--brand));
		color: hsl(var(--brand-foreground));
		box-shadow: 0 0 12px hsl(var(--brand) / 0.4);
	}

	.btn-pdf-primary:hover:not(:disabled) {
		opacity: 0.9;
		box-shadow: 0 0 16px hsl(var(--brand) / 0.6);
	}

	.pdf-hint {
		font-size: 0.725rem;
		font-weight: 500;
		color: hsl(var(--muted-foreground));
		background: hsl(var(--card) / 0.95);
		border: 1px solid hsl(var(--border) / 0.8);
		padding: 0.35rem 0.75rem;
		border-radius: 9999px;
		box-shadow: var(--shadow-sm);
		backdrop-filter: blur(8px);
		text-align: center;
		animation: pulse 2s infinite ease-in-out;
	}

	@keyframes pulse {
		0%, 100% { opacity: 0.9; }
		50% { opacity: 0.65; }
	}

	.btn-spinner {
		width: 16px;
		height: 16px;
		border: 2px solid hsl(var(--primary-foreground) / 0.3);
		border-top-color: hsl(var(--primary-foreground));
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}

	@keyframes spin {
		to { transform: rotate(360deg); }
	}

	/* Footer */
	.footer {
		border-top: 1px solid hsl(var(--border));
		padding: 1.25rem;
		background: hsl(var(--card) / 0.5);
	}

	.footer-container {
		max-width: 1280px;
		margin: 0 auto;
		display: flex;
		align-items: center;
		justify-content: space-between;
		font-size: 0.8rem;
		color: hsl(var(--muted-foreground));
	}

	.footer-container a {
		color: hsl(var(--foreground));
		text-decoration: none;
		font-weight: 600;
	}

	.footer-container a:hover {
		text-decoration: underline;
	}

	.footer-github {
		display: flex;
		align-items: center;
		gap: 0.35rem;
	}

	@media (max-width: 640px) {
		.header-container {
			flex-direction: column;
			gap: 0.75rem;
		}

		.footer-container {
			flex-direction: column;
			gap: 0.5rem;
			text-align: center;
		}
	}
</style>
