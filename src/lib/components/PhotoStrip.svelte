<script lang="ts">
	import { photoStore } from '$lib/stores/photos.svelte';
	import { Camera, X, ImageIcon, Sparkles } from 'lucide-svelte';

	const FRAME_COLORS: Record<string, string> = {
		white: '#ffffff',
		black: '#09090b',
		gold: '#fbbf24',
		silver: '#9ca3af',
		rose: '#fb7185',
		blue: '#60a5fa',
		green: '#34d399',
		purple: '#a78bfa'
	};

	function removePhoto(id: string) {
		photoStore.removePhoto(id);
	}

	let frameColor = $derived.by(() => {
		const f = photoStore.selectedFrame;
		if (!f || f === 'none') return null;
		return FRAME_COLORS[f] || f;
	});

	let customGridStyle = $derived.by(() => {
		const tpl = photoStore.activeCustomTemplate;
		if (!tpl) return '';
		const w = tpl.width || 1200;
		const h = tpl.height || 1800;
		const r = h / w;

		const topPct = (0.08 * r + 0.05) * 100;
		const botPct = (0.06 * r + 0.05) * 100;
		const sidePct = 5;
		const gapPct = 2.5;

		return `padding: ${topPct.toFixed(2)}% ${sidePct}% ${botPct.toFixed(2)}% ${sidePct}%; gap: ${gapPct}%;`;
	});
</script>

<div class="shadcn-card">
	<div class="card-header">
		<div class="title-group">
			<ImageIcon size={15} class="header-icon" />
			<h3>Strip Preview</h3>
		</div>

		{#if photoStore.activeCustomTemplate}
			<span class="custom-badge" title="Active Custom PNG Template">
				<Sparkles size={10} />
				<span>{photoStore.activeCustomTemplate.name}</span>
			</span>
		{/if}

		<span class="count-badge">{photoStore.photos.length} / 4</span>
	</div>

	<div class="card-content">
		{#if photoStore.activeCustomTemplate}
			<!-- Custom PNG Frame Overlay Live Preview -->
			<div
				class="custom-overlay-preview"
				style="aspect-ratio: {photoStore.activeCustomTemplate.width} / {photoStore.activeCustomTemplate.height}; background: {photoStore.selectedBackground || '#ffffff'};"
			>
				{#if !photoStore.activeCustomTemplate.overlayOnTop}
					<img
						src={photoStore.activeCustomTemplate.dataUrl}
						alt="Custom background"
						class="overlay-layer under"
					/>
				{/if}

				<div
					class="custom-slots-grid"
					class:layout-strip-4x1={photoStore.currentLayout === 'strip-4x1'}
					class:layout-strip-3x1={photoStore.currentLayout === 'strip-3x1'}
					style={customGridStyle}
				>
					{#each Array(photoStore.maxPhotos) as _slot, index (index)}
						<div class="slot-box">
							{#if photoStore.photos[index]}
								<img
									src={photoStore.photos[index].dataUrl}
									alt="Photo {index + 1}"
									class="slot-img"
								/>
								<button
									class="btn-remove"
									onclick={() => removePhoto(photoStore.photos[index].id)}
									title="Remove photo"
									type="button"
									aria-label="Remove photo"
								>
									<X size={11} strokeWidth={3} />
								</button>
								<span class="photo-idx">{index + 1}</span>
							{:else}
								<div class="empty-slot">
									<span>{index + 1}</span>
								</div>
							{/if}
						</div>
					{/each}
				</div>

				{#if photoStore.activeCustomTemplate.overlayOnTop !== false}
					<img
						src={photoStore.activeCustomTemplate.dataUrl}
						alt="Custom frame"
						class="overlay-layer top"
					/>
				{/if}
			</div>
		{:else if photoStore.photos.length === 0}
			<div class="empty-state">
				<div class="empty-icon-circle">
					<Camera size={24} />
				</div>
				<p class="empty-title">No photos captured yet</p>
				<p class="empty-sub">Captured photos will appear here in your strip preview</p>
			</div>
		{:else if photoStore.currentLayout === 'strip-4x1'}
			<div
				class="strip-vertical-4x1"
				style="background: {photoStore.selectedBackground || '#ffffff'}; border-color: {frameColor || 'transparent'};"
				class:has-frame={!!frameColor}
			>
				<div class="strip-header-text">📸 Photo Booth</div>
				<div class="strip-photos-4x1">
					{#each photoStore.photos as photo, index (photo.id)}
						<div class="photo-card">
							<img src={photo.dataUrl} alt="Photo {index + 1}" />
							<button
								class="btn-remove"
								onclick={() => removePhoto(photo.id)}
								title="Remove photo"
								type="button"
								aria-label="Remove photo"
							>
								<X size={11} strokeWidth={3} />
							</button>
							<span class="photo-idx">{index + 1}</span>
						</div>
					{/each}
					{#each Array(4 - photoStore.photos.length) as _empty, i (`empty-${i}`)}
						<div class="photo-card empty">
							<span>{photoStore.photos.length + i + 1}</span>
						</div>
					{/each}
				</div>
				<div class="strip-footer-text">{new Date().toLocaleDateString()}</div>
			</div>
		{:else}
			<div
				class="strip-vertical-3x1"
				style="background: {photoStore.selectedBackground || '#ffffff'}; border-color: {frameColor || 'transparent'};"
				class:has-frame={!!frameColor}
			>
				<div class="strip-header-text">📸 Photo Booth</div>
				<div class="strip-photos-3x1">
					{#each photoStore.photos as photo, index (photo.id)}
						<div class="photo-card">
							<img src={photo.dataUrl} alt="Photo {index + 1}" />
							<button
								class="btn-remove"
								onclick={() => removePhoto(photo.id)}
								title="Remove photo"
								type="button"
								aria-label="Remove photo"
							>
								<X size={11} strokeWidth={3} />
							</button>
							<span class="photo-idx">{index + 1}</span>
						</div>
					{/each}
					{#each Array(3 - photoStore.photos.length) as _empty, i (`empty-${i}`)}
						<div class="photo-card empty">
							<span>{photoStore.photos.length + i + 1}</span>
						</div>
					{/each}
				</div>
				<div class="strip-footer-text">{new Date().toLocaleDateString()}</div>
			</div>
		{/if}
	</div>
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
		align-items: center;
		justify-content: space-between;
		padding: 0.75rem 0.875rem;
		border-bottom: 1px solid hsl(var(--border));
		background: hsl(var(--muted) / 0.4);
		gap: 0.5rem;
	}

	.title-group {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}

	.title-group :global(svg) {
		color: hsl(var(--muted-foreground));
	}

	.card-header h3 {
		font-size: 0.8125rem;
		font-weight: 600;
		margin: 0;
		color: hsl(var(--foreground));
	}

	.custom-badge {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		font-size: 0.65rem;
		font-weight: 600;
		color: hsl(var(--brand));
		background: hsl(var(--brand) / 0.1);
		border: 1px solid hsl(var(--brand) / 0.2);
		padding: 0.15rem 0.45rem;
		border-radius: 9999px;
		max-width: 140px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.count-badge {
		font-family: var(--font-mono);
		font-size: 0.7rem;
		font-weight: 600;
		padding: 0.15rem 0.5rem;
		border-radius: 9999px;
		background: hsl(var(--muted));
		color: hsl(var(--muted-foreground));
		border: 1px solid hsl(var(--border));
	}

	.card-content {
		padding: 0.875rem;
	}

	/* Empty state */
	.empty-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 2.5rem 1rem;
		text-align: center;
	}

	.empty-icon-circle {
		width: 44px;
		height: 44px;
		border-radius: 9999px;
		background: hsl(var(--muted));
		color: hsl(var(--muted-foreground));
		display: flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 0.75rem;
	}

	.empty-title {
		font-size: 0.85rem;
		font-weight: 600;
		color: hsl(var(--foreground));
		margin: 0 0 0.2rem 0;
	}

	.empty-sub {
		font-size: 0.75rem;
		color: hsl(var(--muted-foreground));
		margin: 0;
	}

	/* 4x1 and 3x1 Vertical Strip */
	.strip-vertical-4x1,
	.strip-vertical-3x1 {
		width: 100%;
		max-width: 220px;
		margin: 0 auto;
		aspect-ratio: 600 / 1800;
		border-radius: var(--radius);
		padding: 5%;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		box-shadow: var(--shadow-sm);
		box-sizing: border-box;
		border: 1px solid hsl(var(--border));
		transition: all 0.2s ease;
	}

	.strip-vertical-4x1.has-frame,
	.strip-vertical-3x1.has-frame {
		border-width: 6px;
		border-style: solid;
	}

	.strip-header-text {
		text-align: center;
		font-weight: 700;
		font-size: 0.8rem;
		color: #1a1a1a;
		font-family: serif;
		padding: 0.15rem 0;
	}

	.strip-footer-text {
		text-align: center;
		font-size: 0.65rem;
		color: #666666;
		padding: 0.15rem 0;
	}

	.strip-photos-4x1 {
		display: flex;
		flex-direction: column;
		gap: 3.33%;
		flex: 1;
		justify-content: center;
	}

	.strip-vertical-4x1 .photo-card {
		width: 100%;
		aspect-ratio: 540 / 385;
	}

	.strip-photos-3x1 {
		display: flex;
		flex-direction: column;
		gap: 5%;
		flex: 1;
		justify-content: center;
	}

	.strip-vertical-3x1 .photo-card {
		width: 100%;
		aspect-ratio: 540 / 513;
	}

	.photo-card {
		position: relative;
		border-radius: calc(var(--radius) - 2px);
		overflow: hidden;
		background: hsl(var(--muted));
		border: 1px solid hsl(var(--border));
	}

	.photo-card img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.photo-card.empty {
		border-style: dashed;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.photo-card.empty span {
		font-family: var(--font-mono);
		font-size: 0.75rem;
		font-weight: 700;
		color: hsl(var(--muted-foreground) / 0.5);
	}

	.photo-idx {
		position: absolute;
		bottom: 0.25rem;
		left: 0.25rem;
		width: 18px;
		height: 18px;
		border-radius: 4px;
		background: rgba(0, 0, 0, 0.7);
		color: white;
		font-family: var(--font-mono);
		font-size: 0.6rem;
		font-weight: 700;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.btn-remove {
		position: absolute;
		top: 0.25rem;
		right: 0.25rem;
		width: 20px;
		height: 20px;
		border-radius: 9999px;
		background: hsl(var(--destructive));
		color: hsl(var(--destructive-foreground));
		border: none;
		display: flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
		opacity: 0;
		transition: opacity 0.15s;
	}

	.photo-card:hover .btn-remove,
	.slot-box:hover .btn-remove {
		opacity: 1;
	}

	/* Custom PNG Frame Live Layer */
	.custom-overlay-preview {
		position: relative;
		width: 100%;
		max-width: 320px;
		margin: 0 auto;
		border-radius: calc(var(--radius) - 2px);
		overflow: hidden;
		box-shadow: var(--shadow-xs);
	}

	.overlay-layer {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		pointer-events: none;
	}

	.overlay-layer.top {
		z-index: 10;
	}

	.overlay-layer.under {
		z-index: 1;
	}

	.custom-slots-grid {
		position: relative;
		z-index: 5;
		width: 100%;
		height: 100%;
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		box-sizing: border-box;
	}

	.custom-slots-grid.layout-strip-4x1 {
		grid-template-columns: 1fr;
		grid-template-rows: repeat(4, 1fr);
	}

	.custom-slots-grid.layout-strip-3x1 {
		grid-template-columns: 1fr;
		grid-template-rows: repeat(3, 1fr);
	}

	.slot-box {
		position: relative;
		width: 100%;
		height: 100%;
		border-radius: 4px;
		overflow: hidden;
		background: rgba(0, 0, 0, 0.2);
	}

	.slot-img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.empty-slot {
		width: 100%;
		height: 100%;
		display: flex;
		align-items: center;
		justify-content: center;
		border: 1px dashed rgba(255, 255, 255, 0.3);
		border-radius: 4px;
	}

	.empty-slot span {
		font-family: var(--font-mono);
		font-size: 0.7rem;
		font-weight: 700;
		color: rgba(255, 255, 255, 0.5);
	}
</style>
