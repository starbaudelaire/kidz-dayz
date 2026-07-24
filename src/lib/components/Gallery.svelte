<script lang="ts">
	import { photoStore } from '$lib/stores/photos.svelte';
	import { createPhotoStrip, downloadImage } from '$lib/utils/canvas';
	import type { PhotoStrip } from '$lib/types/photo';
	import { Download, Trash2, Image as ImageIcon, Layers, ArrowDownToLine } from 'lucide-svelte';

	let strips = $derived(photoStore.photoStrips);
	let downloading = $state<string | null>(null);

	async function downloadStrip(strip: PhotoStrip) {
		downloading = strip.id;
		try {
			const stripDataUrl = await createPhotoStrip(
				strip.photos,
				strip.layout,
				strip.frame,
				strip.background,
				strip.customTemplate
			);
			downloadImage(stripDataUrl, `photobooth-${strip.id}.png`);
		} finally {
			downloading = null;
		}
	}

	function deleteStrip(id: string) {
		photoStore.removePhotoStrip(id);
	}

	async function downloadAll() {
		for (let i = 0; i < strips.length; i++) {
			await downloadStrip(strips[i]);
			await new Promise((r) => setTimeout(r, 300));
		}
	}
</script>

<div class="shadcn-card">
	<div class="card-header">
		<div class="header-info">
			<div class="header-icon">
				<Layers size={18} />
			</div>
			<div class="header-text">
				<h2>Saved Gallery</h2>
				<span class="count-pill">{strips.length} {strips.length === 1 ? 'strip' : 'strips'}</span>
			</div>
		</div>

		{#if strips.length > 0}
			<button
				class="btn-download-all"
				onclick={downloadAll}
				disabled={downloading !== null}
				type="button"
			>
				<ArrowDownToLine size={15} />
				<span>Download All</span>
			</button>
		{/if}
	</div>

	{#if strips.length === 0}
		<div class="empty-gallery">
			<div class="empty-icon-circle">
				<ImageIcon size={28} />
			</div>
			<h3>No photo strips in gallery</h3>
			<p>Take some photos in the booth to create your first strip!</p>
		</div>
	{:else}
		<div class="gallery-grid">
			{#each strips as strip, index (strip.id)}
				<div
					class="gallery-card"
					class:downloading={downloading === strip.id}
				>
					<div class="card-thumb">
						<div class="stack-preview">
							{#each strip.photos.slice(0, 3) as photo, i (photo.id)}
								<img
									src={photo.dataUrl}
									alt=""
									class="stack-img"
								/>
							{/each}
						</div>
						<div class="badge-count">
							<ImageIcon size={11} />
							<span>{strip.photos.length}</span>
						</div>
						<div class="card-overlay">
							<button
								class="action-btn download"
								onclick={() => downloadStrip(strip)}
								disabled={downloading !== null}
								title="Download strip"
								type="button"
								aria-label="Download strip"
							>
								{#if downloading === strip.id}
									<span class="spinner"></span>
								{:else}
									<Download size={15} />
								{/if}
							</button>
							<button
								class="action-btn delete"
								onclick={() => deleteStrip(strip.id)}
								title="Delete strip"
								type="button"
								aria-label="Delete strip"
							>
								<Trash2 size={15} />
							</button>
						</div>
					</div>
					<div class="card-footer">
						<span class="layout-tag">{strip.layout === 'strip-3x1' ? '3×1' : '4×1'}</span>
						<span class="date-tag">Just now</span>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>

<style>
	.shadcn-card {
		background: hsl(var(--card));
		border: 1px solid hsl(var(--border));
		border-radius: var(--radius);
		overflow: hidden;
		box-shadow: var(--shadow-xs);
	}

	.card-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 1rem 1.25rem;
		border-bottom: 1px solid hsl(var(--border));
		background: hsl(var(--muted) / 0.4);
	}

	.header-info {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.header-icon {
		width: 36px;
		height: 36px;
		border-radius: var(--radius);
		background: hsl(var(--muted));
		color: hsl(var(--foreground));
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.header-text h2 {
		font-size: 1rem;
		font-weight: 700;
		margin: 0;
	}

	.count-pill {
		font-size: 0.725rem;
		color: hsl(var(--muted-foreground));
	}

	.btn-download-all {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.5rem 0.875rem;
		background: hsl(var(--primary));
		color: hsl(var(--primary-foreground));
		border: none;
		border-radius: var(--radius);
		font-family: var(--font-sans);
		font-size: 0.8rem;
		font-weight: 600;
		cursor: pointer;
		transition: all 0.15s;
	}

	.btn-download-all:hover:not(:disabled) {
		opacity: 0.9;
	}

	.btn-download-all:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	/* Empty state */
	.empty-gallery {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 4rem 2rem;
		text-align: center;
	}

	.empty-icon-circle {
		width: 52px;
		height: 52px;
		border-radius: 9999px;
		background: hsl(var(--muted));
		color: hsl(var(--muted-foreground));
		display: flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 1rem;
	}

	.empty-gallery h3 {
		font-size: 1rem;
		font-weight: 700;
		margin: 0 0 0.25rem 0;
	}

	.empty-gallery p {
		font-size: 0.85rem;
		color: hsl(var(--muted-foreground));
		margin: 0;
	}

	/* Gallery Grid */
	.gallery-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
		gap: 1rem;
		padding: 1.25rem;
	}

	.gallery-card {
		background: hsl(var(--background));
		border-radius: var(--radius);
		overflow: hidden;
		border: 1px solid hsl(var(--border));
		transition: all 0.15s ease;
	}

	.gallery-card:hover {
		box-shadow: var(--shadow-md);
		border-color: hsl(var(--ring) / 0.5);
	}

	.gallery-card.downloading {
		opacity: 0.6;
		pointer-events: none;
	}

	.card-thumb {
		position: relative;
		aspect-ratio: 4/3;
		overflow: hidden;
		background: hsl(var(--muted));
	}

	.stack-preview {
		position: relative;
		width: 100%;
		height: 100%;
	}

	.stack-img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.badge-count {
		position: absolute;
		top: 0.5rem;
		left: 0.5rem;
		display: flex;
		align-items: center;
		gap: 0.2rem;
		background: rgba(0, 0, 0, 0.75);
		color: white;
		padding: 0.2rem 0.5rem;
		border-radius: 9999px;
		font-family: var(--font-mono);
		font-size: 0.675rem;
		font-weight: 700;
		z-index: 5;
	}

	.card-overlay {
		position: absolute;
		inset: 0;
		background: rgba(0, 0, 0, 0.5);
		backdrop-filter: blur(4px);
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		opacity: 0;
		transition: opacity 0.15s ease;
		z-index: 10;
	}

	.gallery-card:hover .card-overlay {
		opacity: 1;
	}

	.action-btn {
		width: 38px;
		height: 38px;
		border-radius: 9999px;
		border: none;
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
		transition: transform 0.15s ease;
	}

	.action-btn.download {
		background: hsl(var(--primary));
		color: hsl(var(--primary-foreground));
	}

	.action-btn.delete {
		background: hsl(var(--destructive));
		color: hsl(var(--destructive-foreground));
	}

	.action-btn:hover {
		transform: scale(1.1);
	}

	.card-footer {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 0.625rem 0.875rem;
		background: hsl(var(--card));
	}

	.layout-tag {
		font-family: var(--font-mono);
		font-size: 0.675rem;
		font-weight: 700;
		color: hsl(var(--brand));
		padding: 0.15rem 0.45rem;
		background: hsl(var(--brand) / 0.1);
		border-radius: 4px;
	}

	.date-tag {
		font-size: 0.725rem;
		color: hsl(var(--muted-foreground));
	}

	.spinner {
		width: 14px;
		height: 14px;
		border: 2px solid hsl(var(--primary-foreground) / 0.3);
		border-top-color: hsl(var(--primary-foreground));
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}

	@keyframes spin {
		to { transform: rotate(360deg); }
	}
</style>
