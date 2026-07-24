<script lang="ts">
	import { photoStore } from '$lib/stores/photos.svelte';
	import CustomTemplateModal from './CustomTemplateModal.svelte';
	import { Check, Plus, Trash2, Image as ImageIcon, Palette } from 'lucide-svelte';
	import type { CustomTemplate } from '$lib/types/photo';

	const frames = [
		{ id: 'none', name: 'None', color: 'transparent', borderColor: 'hsl(var(--border))' },
		{ id: 'white', name: 'White', color: '#ffffff', borderColor: '#e4e4e7' },
		{ id: 'black', name: 'Black', color: '#09090b', borderColor: '#27272a' },
		{ id: 'gold', name: 'Gold', color: '#fbbf24', borderColor: '#f59e0b' },
		{ id: 'silver', name: 'Silver', color: '#9ca3af', borderColor: '#6b7280' },
		{ id: 'rose', name: 'Rose', color: '#fb7185', borderColor: '#f43f5e' },
		{ id: 'blue', name: 'Ocean', color: '#60a5fa', borderColor: '#3b82f6' },
		{ id: 'green', name: 'Mint', color: '#34d399', borderColor: '#10b981' },
		{ id: 'purple', name: 'Violet', color: '#a78bfa', borderColor: '#8b5cf6' }
	];

	let activeSubTab = $state<'color' | 'custom'>('color');
	let isModalOpen = $state(false);

	let selectedFrameId = $derived(photoStore.selectedFrame || 'none');
	let activeCustomTemplate = $derived(photoStore.activeCustomTemplate);

	function selectFrame(id: string) {
		photoStore.setFrame(id === 'none' ? undefined : id);
	}

	function selectCustomTemplate(tpl: CustomTemplate) {
		photoStore.selectCustomTemplate(tpl);
	}

	function removeCustomTemplate(id: string, e: MouseEvent) {
		e.stopPropagation();
		photoStore.removeCustomTemplate(id);
	}

	function handleTemplateCardKeyDown(e: KeyboardEvent, tpl: CustomTemplate) {
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			selectCustomTemplate(tpl);
		}
	}
</script>

<div class="shadcn-card">
	<div class="card-header">
		<div class="tab-pills">
			<button
				class="pill-btn"
				class:active={activeSubTab === 'color'}
				onclick={() => (activeSubTab = 'color')}
				type="button"
			>
				<Palette size={13} />
				<span>Colors</span>
			</button>
			<button
				class="pill-btn"
				class:active={activeSubTab === 'custom'}
				onclick={() => (activeSubTab = 'custom')}
				type="button"
			>
				<ImageIcon size={13} />
				<span>Custom PNG</span>
				{#if photoStore.customTemplates.length > 0}
					<span class="badge-count">{photoStore.customTemplates.length}</span>
				{/if}
			</button>
		</div>

		{#if activeSubTab === 'color'}
			<span class="value-badge"
				>{frames.find((f) => f.id === selectedFrameId)?.name || 'None'}</span
			>
		{:else if activeCustomTemplate}
			<span class="value-badge">{activeCustomTemplate.name}</span>
		{/if}
	</div>

	{#if activeSubTab === 'color'}
		<div class="swatches-grid">
			{#each frames as frame (frame.id)}
				<button
					class="swatch-btn"
					class:selected={frame.id === selectedFrameId && !activeCustomTemplate}
					onclick={() => selectFrame(frame.id)}
					type="button"
					title={frame.name}
					aria-label="Select {frame.name} frame"
				>
					<span
						class="swatch-circle"
						class:none={frame.id === 'none'}
						style="--swatch-color: {frame.color}; --swatch-border: {frame.borderColor}"
					>
						{#if frame.id === selectedFrameId && !activeCustomTemplate}
							<span class="check-icon">
								<Check size={11} strokeWidth={3} />
							</span>
						{/if}
					</span>
				</button>
			{/each}
		</div>
	{:else}
		<div class="templates-row">
			<button
				class="add-card"
				onclick={() => (isModalOpen = true)}
				type="button"
			>
				<div class="add-circle">
					<Plus size={16} />
				</div>
				<span>Import PNG</span>
			</button>

			{#each photoStore.customTemplates as tpl (tpl.id)}
				<div
					class="template-card"
					class:selected={activeCustomTemplate?.id === tpl.id}
					onclick={() => selectCustomTemplate(tpl)}
					onkeydown={(e) => handleTemplateCardKeyDown(e, tpl)}
					role="button"
					tabindex="0"
				>
					<div class="thumb-box">
						<img src={tpl.dataUrl} alt={tpl.name} />
						{#if activeCustomTemplate?.id === tpl.id}
							<div class="active-check">
								<Check size={12} strokeWidth={3} />
							</div>
						{/if}
					</div>
					<div class="card-info">
						<span class="tpl-title">{tpl.name}</span>
						<span class="tpl-dim">{tpl.width}×{tpl.height}</span>
					</div>
					<button
						class="btn-delete"
						onclick={(e) => removeCustomTemplate(tpl.id, e)}
						title="Delete template"
						type="button"
						aria-label="Delete template"
					>
						<Trash2 size={11} />
					</button>
				</div>
			{/each}
		</div>
	{/if}
</div>

<CustomTemplateModal bind:isOpen={isModalOpen} onClose={() => (isModalOpen = false)} />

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
		padding: 0.625rem 0.875rem;
		border-bottom: 1px solid hsl(var(--border));
		background: hsl(var(--muted) / 0.4);
		gap: 0.5rem;
	}

	.tab-pills {
		display: flex;
		gap: 0.2rem;
		background: hsl(var(--muted));
		padding: 0.2rem;
		border-radius: calc(var(--radius) - 2px);
	}

	.pill-btn {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.3rem 0.6rem;
		border-radius: calc(var(--radius) - 4px);
		border: none;
		background: transparent;
		color: hsl(var(--muted-foreground));
		font-family: var(--font-sans);
		font-size: 0.725rem;
		font-weight: 600;
		cursor: pointer;
		transition: all 0.15s ease;
	}

	.pill-btn.active {
		background: hsl(var(--card));
		color: hsl(var(--foreground));
		box-shadow: var(--shadow-xs);
	}

	.badge-count {
		font-size: 0.6rem;
		padding: 0 4px;
		background: hsl(var(--primary));
		color: hsl(var(--primary-foreground));
		border-radius: 9999px;
		font-weight: 700;
	}

	.value-badge {
		font-size: 0.7rem;
		font-weight: 600;
		padding: 0.15rem 0.5rem;
		border-radius: 9999px;
		background: hsl(var(--muted));
		color: hsl(var(--foreground));
		border: 1px solid hsl(var(--border));
		max-width: 130px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.swatches-grid {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		padding: 0.875rem;
		justify-content: center;
	}

	.swatch-btn {
		width: 36px;
		height: 36px;
		padding: 0;
		background: transparent;
		border: none;
		cursor: pointer;
		position: relative;
		transition: transform 0.15s ease;
	}

	.swatch-btn:hover {
		transform: scale(1.1);
	}

	.swatch-circle {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 100%;
		border-radius: 9999px;
		background: var(--swatch-color);
		border: 2px solid var(--swatch-border);
		position: relative;
	}

	.swatch-circle.none {
		background: linear-gradient(
			135deg,
			hsl(var(--muted)) 0%,
			hsl(var(--muted)) 45%,
			hsl(var(--destructive)) 45%,
			hsl(var(--destructive)) 55%,
			hsl(var(--muted)) 55%
		);
	}

	.swatch-btn.selected .swatch-circle {
		outline: 2px solid hsl(var(--primary));
		outline-offset: 2px;
	}

	.check-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 16px;
		height: 16px;
		background: hsl(var(--primary));
		color: hsl(var(--primary-foreground));
		border-radius: 9999px;
	}

	/* Templates Row */
	.templates-row {
		display: flex;
		gap: 0.5rem;
		padding: 0.75rem;
		overflow-x: auto;
	}

	.add-card {
		flex-shrink: 0;
		width: 76px;
		height: 76px;
		border: 1px dashed hsl(var(--border));
		border-radius: calc(var(--radius) - 2px);
		background: hsl(var(--muted) / 0.5);
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.35rem;
		cursor: pointer;
		color: hsl(var(--foreground));
		font-family: var(--font-sans);
		font-size: 0.6875rem;
		font-weight: 600;
		transition: all 0.15s ease;
	}

	.add-card:hover {
		border-color: hsl(var(--ring));
		background: hsl(var(--muted));
	}

	.add-circle {
		width: 26px;
		height: 26px;
		border-radius: 9999px;
		background: hsl(var(--card));
		border: 1px solid hsl(var(--border));
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.template-card {
		flex-shrink: 0;
		width: 76px;
		height: 76px;
		border-radius: calc(var(--radius) - 2px);
		border: 1px solid hsl(var(--border));
		background: hsl(var(--card));
		padding: 3px;
		position: relative;
		cursor: pointer;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		transition: all 0.15s ease;
	}

	.template-card.selected {
		border-color: hsl(var(--primary));
		box-shadow: 0 0 0 2px hsl(var(--primary));
	}

	.thumb-box {
		width: 100%;
		height: 44px;
		border-radius: 4px;
		overflow: hidden;
		position: relative;
		background: repeating-conic-gradient(#222 0% 25%, #111 0% 50%) 50% / 8px 8px;
	}

	.thumb-box img {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}

	.active-check {
		position: absolute;
		top: 2px;
		right: 2px;
		width: 14px;
		height: 14px;
		background: hsl(var(--primary));
		color: hsl(var(--primary-foreground));
		border-radius: 9999px;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.card-info {
		display: flex;
		flex-direction: column;
		padding: 0 2px;
	}

	.tpl-title {
		font-size: 0.625rem;
		font-weight: 600;
		color: hsl(var(--foreground));
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.tpl-dim {
		font-size: 0.55rem;
		color: hsl(var(--muted-foreground));
		font-family: var(--font-mono);
	}

	.btn-delete {
		position: absolute;
		top: 2px;
		left: 2px;
		width: 16px;
		height: 16px;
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

	.template-card:hover .btn-delete {
		opacity: 1;
	}
</style>
