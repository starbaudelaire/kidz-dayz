<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { RotateCw, AlertCircle, Camera as CameraIcon } from 'lucide-svelte';

	interface Props {
		count?: number;
		max?: number;
		exposeCapture?: (fn: () => Promise<string | null>) => void;
	}

	let { count = 0, max = 4, exposeCapture }: Props = $props();

	let videoElement = $state<HTMLVideoElement | undefined>();
	let error = $state<string | null>(null);
	let facingMode = $state<'user' | 'environment'>('user');
	let stream: MediaStream | null = null;
	let isLoading = $state(true);

	async function startCamera() {
		isLoading = true;
		try {
			if (stream) {
				stream.getTracks().forEach((track) => track.stop());
			}

			const mediaStream = await navigator.mediaDevices.getUserMedia({
				video: {
					facingMode,
					width: { ideal: 1920 },
					height: { ideal: 1080 }
				},
				audio: false
			});

			stream = mediaStream;
			if (videoElement) {
				videoElement.srcObject = mediaStream;
			}
			error = null;
		} catch (e) {
			error = 'Could not access camera. Please grant permission in browser settings.';
			console.error('Camera error:', e);
		} finally {
			isLoading = false;
		}
	}

	async function switchCamera() {
		facingMode = facingMode === 'user' ? 'environment' : 'user';
		await startCamera();
	}

	let resizeTimeout: ReturnType<typeof setTimeout> | undefined;
	function handleResize() {
		if (typeof window === 'undefined') return;
		clearTimeout(resizeTimeout);
		resizeTimeout = setTimeout(async () => {
			if (stream && !isLoading) {
				await startCamera();
			}
		}, 500);
	}

	onMount(() => {
		startCamera();
		if (exposeCapture) {
			exposeCapture(capture);
		}
	});

	onDestroy(() => {
		clearTimeout(resizeTimeout);
		if (stream) {
			stream.getTracks().forEach((track) => track.stop());
		}
	});

	async function capture(): Promise<string | null> {
		if (!videoElement?.videoWidth || !stream) return null;

		const canvas = document.createElement('canvas');
		canvas.width = videoElement.videoWidth;
		canvas.height = videoElement.videoHeight;
		const ctx = canvas.getContext('2d');

		if (!ctx) return null;

		if (facingMode === 'user') {
			ctx.translate(canvas.width, 0);
			ctx.scale(-1, 1);
		}

		ctx.drawImage(videoElement, 0, 0);

		return canvas.toDataURL('image/png', 0.95);
	}
</script>

<svelte:window onresize={handleResize} />

<div class="camera-container">
	{#if error}
		<div class="camera-error-card">
			<div class="error-icon-box">
				<AlertCircle size={32} />
			</div>
			<div class="error-text">
				<h3>Camera Access Required</h3>
				<p>{error}</p>
			</div>
			<button onclick={startCamera} class="btn-retry" type="button">
				<RotateCw size={15} />
				<span>Retry Access</span>
			</button>
		</div>
	{:else}
		<div class="viewport-box">
			{#if isLoading}
				<div class="viewport-loading">
					<div class="loading-spinner"></div>
					<span>Initializing Studio Camera...</span>
				</div>
			{/if}

			<video
				bind:this={videoElement}
				autoplay
				playsinline
				muted
				class:mirrored={facingMode === 'user'}
				class:loaded={!isLoading}
			></video>

			<!-- Studio Corner Guides -->
			<div class="corner-guides">
				<div class="corner top-left"></div>
				<div class="corner top-right"></div>
				<div class="corner bottom-left"></div>
				<div class="corner bottom-right"></div>
			</div>

			<!-- Studio Progress Steps -->
			<div class="viewport-overlay-bottom">
				<div class="progress-steps">
					{#each Array(max) as _dot, i (i)}
						<div class="step-dot" class:completed={i < count} class:active={i === count}>
							{#if i < count}
								<CameraIcon size={11} />
							{:else}
								<span>{i + 1}</span>
							{/if}
						</div>
					{/each}
				</div>
			</div>

			<button
				onclick={switchCamera}
				class="btn-switch-cam"
				title="Switch camera"
				type="button"
				aria-label="Switch camera"
			>
				<RotateCw size={16} />
			</button>
		</div>
	{/if}
</div>

<style>
	.camera-container {
		width: 100%;
	}

	.viewport-box {
		position: relative;
		width: 100%;
		aspect-ratio: 4/3;
		border-radius: calc(var(--radius) * 1.5);
		overflow: hidden;
		background: hsl(var(--card));
		border: 1px solid hsl(var(--border));
		box-shadow: var(--shadow-sm);
	}

	.viewport-loading {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.75rem;
		background: hsl(var(--card));
		color: hsl(var(--muted-foreground));
		font-size: 0.85rem;
		font-weight: 500;
		z-index: 5;
	}

	.loading-spinner {
		width: 32px;
		height: 32px;
		border: 2px solid hsl(var(--border));
		border-top-color: hsl(var(--primary));
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}

	@keyframes spin {
		to { transform: rotate(360deg); }
	}

	video {
		width: 100%;
		height: 100%;
		object-fit: cover;
		opacity: 0;
		transition: opacity 0.3s ease;
	}

	video.mirrored {
		transform: scaleX(-1);
	}

	video.loaded {
		opacity: 1;
	}

	/* Corner Overlay Guides */
	.corner-guides {
		position: absolute;
		inset: 1.25rem;
		pointer-events: none;
		z-index: 2;
	}

	.corner {
		position: absolute;
		width: 20px;
		height: 20px;
		border-color: rgba(255, 255, 255, 0.4);
		border-style: solid;
		border-width: 0;
	}

	.corner.top-left {
		top: 0;
		left: 0;
		border-top-width: 2px;
		border-left-width: 2px;
		border-top-left-radius: 4px;
	}

	.corner.top-right {
		top: 0;
		right: 0;
		border-top-width: 2px;
		border-right-width: 2px;
		border-top-right-radius: 4px;
	}

	.corner.bottom-left {
		bottom: 0;
		left: 0;
		border-bottom-width: 2px;
		border-left-width: 2px;
		border-bottom-left-radius: 4px;
	}

	.corner.bottom-right {
		bottom: 0;
		right: 0;
		border-bottom-width: 2px;
		border-right-width: 2px;
		border-bottom-right-radius: 4px;
	}

	.viewport-overlay-bottom {
		position: absolute;
		bottom: 1rem;
		left: 0;
		right: 0;
		display: flex;
		justify-content: center;
		z-index: 3;
	}

	/* Steps Pills */
	.progress-steps {
		display: flex;
		gap: 0.375rem;
		padding: 0.35rem 0.625rem;
		background: rgba(0, 0, 0, 0.65);
		border-radius: 9999px;
		backdrop-filter: blur(12px);
		border: 1px solid rgba(255, 255, 255, 0.15);
	}

	.step-dot {
		width: 24px;
		height: 24px;
		border-radius: 9999px;
		background: rgba(255, 255, 255, 0.2);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 0.7rem;
		font-weight: 700;
		color: rgba(255, 255, 255, 0.6);
		font-family: var(--font-mono);
		transition: all 0.2s ease;
	}

	.step-dot.completed {
		background: #22c55e;
		color: white;
	}

	.step-dot.active {
		background: white;
		color: black;
		transform: scale(1.1);
	}

	.btn-switch-cam {
		position: absolute;
		top: 1rem;
		right: 1rem;
		width: 36px;
		height: 36px;
		border-radius: 9999px;
		background: rgba(0, 0, 0, 0.5);
		border: 1px solid rgba(255, 255, 255, 0.2);
		color: white;
		cursor: pointer;
		backdrop-filter: blur(8px);
		display: flex;
		align-items: center;
		justify-content: center;
		transition: all 0.2s;
		z-index: 4;
	}

	.btn-switch-cam:hover {
		background: rgba(0, 0, 0, 0.75);
		transform: scale(1.08);
	}

	/* Error Card */
	.camera-error-card {
		aspect-ratio: 4/3;
		border-radius: calc(var(--radius) * 1.5);
		background: hsl(var(--card));
		border: 1px border-dashed hsl(var(--destructive) / 0.4);
		padding: 2rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		text-align: center;
		gap: 1rem;
	}

	.error-icon-box {
		width: 56px;
		height: 56px;
		border-radius: 9999px;
		background: hsl(var(--destructive) / 0.1);
		color: hsl(var(--destructive));
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.error-text h3 {
		font-size: 1.1rem;
		margin: 0 0 0.25rem 0;
	}

	.error-text p {
		font-size: 0.85rem;
		color: hsl(var(--muted-foreground));
		margin: 0;
		max-width: 300px;
	}

	.btn-retry {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.5rem 1rem;
		background: hsl(var(--primary));
		color: hsl(var(--primary-foreground));
		border: none;
		border-radius: var(--radius);
		font-size: 0.85rem;
		font-weight: 600;
		cursor: pointer;
		transition: all 0.2s;
	}

	.btn-retry:hover {
		opacity: 0.9;
	}
</style>
