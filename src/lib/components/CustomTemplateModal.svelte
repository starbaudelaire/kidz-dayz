<script lang="ts">
	import { photoStore } from '$lib/stores/photos.svelte';
	import type { CustomTemplate, LayoutType } from '$lib/types/photo';
	import { Upload, X, Check, Image as ImageIcon, Sparkles } from 'lucide-svelte';

	interface Props {
		isOpen: boolean;
		onClose: () => void;
	}

	let { isOpen = $bindable(false), onClose }: Props = $props();

	let fileInput = $state<HTMLInputElement | undefined>();
	let templateName = $state('');
	let dataUrl = $state<string | null>(null);
	let width = 600;
	let height = 1800;
	let layout = $state<LayoutType>('strip-3x1');
	let overlayOnTop = $state(true);
	let isDragging = $state(false);
	let error = $state<string | null>(null);

	function processFile(file: File) {
		// Validasi hanya PNG dan WEBP (karena harus transparan untuk frame overlay)
		if (!file.type.includes('image/png') && !file.type.includes('image/webp')) {
			error = 'Format file harus berupa PNG atau WEBP transparan.';
			return;
		}
		
		// Validasi ukuran file (maks 1.2MB untuk menjaga localStorage browser tidak penuh)
		const maxSizeBytes = 1200000;
		if (file.size > maxSizeBytes) {
			error = `File terlalu besar (${(file.size / 1024 / 1024).toFixed(2)} MB). Maksimal ukuran file adalah 1.2 MB agar performa lancar.`;
			return;
		}

		error = null;
		if (!templateName) {
			templateName = file.name.replace(/\.[^/.]+$/, '');
		}

		const reader = new FileReader();
		reader.onload = (e) => {
			dataUrl = e.target?.result as string;
		};
		reader.readAsDataURL(file);
	}

	function handleFileSelect(e: Event) {
		const target = e.target as HTMLInputElement;
		if (target.files && target.files[0]) {
			processFile(target.files[0]);
		}
	}

	function handleDrop(e: DragEvent) {
		e.preventDefault();
		isDragging = false;
		if (e.dataTransfer?.files && e.dataTransfer.files[0]) {
			processFile(e.dataTransfer.files[0]);
		}
	}

	function handleSave() {
		if (!dataUrl) {
			error = 'Silakan pilih file template PNG/WEBP terlebih dahulu.';
			return;
		}

		const newTemplate: CustomTemplate = {
			id: crypto.randomUUID(),
			name: templateName.trim() || 'Custom Frame',
			dataUrl,
			width,
			height,
			layout,
			overlayOnTop,
			createdAt: Date.now()
		};

		const success = photoStore.addCustomTemplate(newTemplate);
		if (!success) {
			error = 'Gagal menyimpan template. Memori browser penuh! Silakan hapus template kustom lain terlebih dahulu.';
			return;
		}

		resetForm();
		onClose();
	}

	function resetForm() {
		dataUrl = null;
		templateName = '';
		layout = 'strip-3x1';
		overlayOnTop = true;
		error = null;
	}

	function handleBackdropKeyDown(e: KeyboardEvent) {
		if (e.key === 'Escape') onClose();
	}

	function handleDropzoneKeyDown(e: KeyboardEvent) {
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			fileInput?.click();
		}
	}
</script>

{#if isOpen}
	<div
		class="dialog-backdrop"
		onclick={onClose}
		onkeydown={handleBackdropKeyDown}
		role="button"
		tabindex="-1"
		aria-label="Close dialog backdrop"
	>
		<div
			class="dialog-content"
			onclick={(e) => e.stopPropagation()}
			onkeydown={(e) => e.stopPropagation()}
			role="dialog"
			aria-modal="true"
			tabindex="0"
		>
			<div class="dialog-header">
				<div class="header-info">
					<div class="header-icon">
						<Upload size={18} />
					</div>
					<div>
						<h3 class="dialog-title">Import Custom PNG Frame</h3>
						<p class="dialog-subtitle">Configure frame template dimensions & photo layout</p>
					</div>
				</div>
				<button class="btn-close" onclick={onClose} type="button" aria-label="Close modal">
					<X size={16} />
				</button>
			</div>

			<div class="dialog-body">
				{#if error}
					<div class="error-callout">
						<span>{error}</span>
					</div>
				{/if}

				<!-- Dropzone area -->
				<div
					class="dropzone"
					class:dragging={isDragging}
					class:has-file={!!dataUrl}
					ondragover={(e) => {
						e.preventDefault();
						isDragging = true;
					}}
					ondragleave={() => (isDragging = false)}
					ondrop={handleDrop}
					onclick={() => fileInput?.click()}
					onkeydown={handleDropzoneKeyDown}
					role="button"
					tabindex="0"
				>
					<input
						type="file"
						accept="image/png,image/*"
						bind:this={fileInput}
						onchange={handleFileSelect}
						style="display: none"
					/>

					{#if dataUrl}
						<div class="preview-box">
							<img src={dataUrl} alt="Template preview" class="preview-img" />
							<div class="replace-overlay">
								<Upload size={20} />
								<span>Click or drop to replace</span>
							</div>
						</div>
					{:else}
						<div class="dropzone-text">
							<div class="drop-circle">
								<ImageIcon size={28} />
							</div>
							<h4>Upload PNG Frame Overlay</h4>
							<p>Drag & drop transparent PNG frame here, or click to browse</p>
							<span class="file-chip">PNG, WEBP (Transparent)</span>
						</div>
					{/if}
				</div>

				<!-- Config Form -->
				{#if dataUrl}
					<div class="form-grid">
						<div class="form-field">
							<label for="template-name" class="field-label">Template Name</label>
							<input
								id="template-name"
								type="text"
								bind:value={templateName}
								placeholder="e.g., Birthday Frame 2026"
								class="shadcn-input"
							/>
						</div>

						<div class="form-field">
							<span class="field-label">Template Dimensions</span>
							<div class="locked-badge">
								<span>Fixed 600 × 1800 px (Standard Strip)</span>
							</div>
						</div>

						<div class="form-field">
							<span class="field-label">Photo Slot Layout</span>
							<div class="segmented-toggle">
								<button
									type="button"
									class="toggle-opt"
									class:active={layout === 'strip-3x1'}
									onclick={() => (layout = 'strip-3x1')}
								>
									<span>3×1 Strip (3 Photos)</span>
								</button>
								<button
									type="button"
									class="toggle-opt"
									class:active={layout === 'strip-4x1'}
									onclick={() => (layout = 'strip-4x1')}
								>
									<span>4×1 Strip (4 Photos)</span>
								</button>
							</div>
						</div>

						<div class="checkbox-row">
							<label class="shadcn-checkbox">
								<input type="checkbox" bind:checked={overlayOnTop} />
								<span class="checkbox-box"></span>
								<div class="checkbox-desc">
									<strong>Render PNG frame on top of photos</strong>
									<span>Photos will appear behind transparent cutout slots</span>
								</div>
							</label>
						</div>
					</div>
				{/if}
			</div>

			<div class="dialog-footer">
				<button class="btn btn-secondary" onclick={onClose} type="button"> Cancel </button>
				<button
					class="btn btn-primary"
					onclick={handleSave}
					disabled={!dataUrl}
					type="button"
				>
					<Check size={16} />
					<span>Save & Apply Template</span>
				</button>
			</div>
		</div>
	</div>
{/if}

<style>
	.dialog-backdrop {
		position: fixed;
		inset: 0;
		background: rgba(0, 0, 0, 0.7);
		backdrop-filter: blur(8px);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 1000;
		padding: 1rem;
		animation: fadeIn 0.15s ease-out;
	}

	.dialog-content {
		background: hsl(var(--card));
		border: 1px solid hsl(var(--border));
		border-radius: calc(var(--radius) * 1.5);
		width: 100%;
		max-width: 520px;
		max-height: 90vh;
		display: flex;
		flex-direction: column;
		box-shadow: var(--shadow-xl);
		overflow: hidden;
		animation: scaleUp 0.2s var(--ease-out-expo);
		color: hsl(var(--foreground));
	}

	.dialog-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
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
		width: 34px;
		height: 34px;
		border-radius: var(--radius);
		background: hsl(var(--primary));
		color: hsl(var(--primary-foreground));
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.dialog-title {
		margin: 0;
		font-size: 1rem;
		font-weight: 700;
	}

	.dialog-subtitle {
		margin: 0;
		font-size: 0.75rem;
		color: hsl(var(--muted-foreground));
	}

	.btn-close {
		background: transparent;
		border: none;
		color: hsl(var(--muted-foreground));
		width: 28px;
		height: 28px;
		border-radius: var(--radius);
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
		transition: all 0.15s;
	}

	.btn-close:hover {
		background: hsl(var(--muted));
		color: hsl(var(--foreground));
	}

	.dialog-body {
		padding: 1.25rem;
		overflow-y: auto;
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.error-callout {
		padding: 0.625rem 0.875rem;
		background: hsl(var(--destructive) / 0.1);
		border: 1px solid hsl(var(--destructive) / 0.3);
		color: hsl(var(--destructive));
		border-radius: var(--radius);
		font-size: 0.8rem;
	}

	/* Dropzone */
	.dropzone {
		border: 1px dashed hsl(var(--border));
		border-radius: var(--radius);
		padding: 1.25rem;
		text-align: center;
		background: hsl(var(--muted) / 0.3);
		cursor: pointer;
		transition: all 0.15s;
		position: relative;
		overflow: hidden;
	}

	.dropzone:hover,
	.dropzone.dragging {
		border-color: hsl(var(--ring));
		background: hsl(var(--muted) / 0.6);
	}

	.dropzone-text {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.4rem;
	}

	.drop-circle {
		width: 44px;
		height: 44px;
		border-radius: 9999px;
		background: hsl(var(--muted));
		color: hsl(var(--muted-foreground));
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.dropzone-text h4 {
		margin: 0;
		font-size: 0.9rem;
		font-weight: 600;
	}

	.dropzone-text p {
		margin: 0;
		font-size: 0.775rem;
		color: hsl(var(--muted-foreground));
	}

	.file-chip {
		font-size: 0.675rem;
		padding: 0.2rem 0.5rem;
		background: hsl(var(--card));
		border: 1px solid hsl(var(--border));
		border-radius: 9999px;
		color: hsl(var(--muted-foreground));
		margin-top: 0.25rem;
	}

	.preview-box {
		position: relative;
		max-height: 180px;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: calc(var(--radius) - 2px);
		overflow: hidden;
		background: repeating-conic-gradient(#222 0% 25%, #111 0% 50%) 50% / 12px 12px;
	}

	.preview-img {
		max-height: 180px;
		max-width: 100%;
		object-fit: contain;
	}

	.replace-overlay {
		position: absolute;
		inset: 0;
		background: rgba(0, 0, 0, 0.7);
		color: white;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		font-size: 0.775rem;
		opacity: 0;
		transition: opacity 0.15s;
	}

	.preview-box:hover .replace-overlay {
		opacity: 1;
	}

	/* Form */
	.form-grid {
		display: flex;
		flex-direction: column;
		gap: 0.875rem;
	}

	.form-field {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}

	.field-label {
		font-size: 0.775rem;
		font-weight: 600;
		color: hsl(var(--muted-foreground));
	}

	.shadcn-input {
		width: 100%;
		padding: 0.5rem 0.75rem;
		background: hsl(var(--background));
		border: 1px solid hsl(var(--input));
		border-radius: var(--radius);
		color: hsl(var(--foreground));
		font-family: var(--font-sans);
		font-size: 0.85rem;
		transition: all 0.15s;
	}

	.locked-badge {
		padding: 0.5rem 0.75rem;
		background: hsl(var(--muted) / 0.5);
		border: 1px dashed hsl(var(--border));
		border-radius: var(--radius);
		color: hsl(var(--muted-foreground));
		font-size: 0.8125rem;
		font-weight: 500;
		display: flex;
		align-items: center;
	}

	.shadcn-input:focus {
		outline: none;
		border-color: hsl(var(--ring));
		box-shadow: 0 0 0 2px hsl(var(--ring) / 0.2);
	}


	.segmented-toggle {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.25rem;
		padding: 0.25rem;
		background: hsl(var(--muted));
		border-radius: var(--radius);
	}

	.toggle-opt {
		padding: 0.45rem;
		border-radius: calc(var(--radius) - 3px);
		border: none;
		background: transparent;
		color: hsl(var(--muted-foreground));
		font-size: 0.775rem;
		font-weight: 600;
		cursor: pointer;
		transition: all 0.15s;
	}

	.toggle-opt.active {
		background: hsl(var(--card));
		color: hsl(var(--foreground));
		box-shadow: var(--shadow-xs);
	}

	.checkbox-row {
		margin-top: 0.2rem;
	}

	.shadcn-checkbox {
		display: flex;
		align-items: flex-start;
		gap: 0.625rem;
		cursor: pointer;
		user-select: none;
	}

	.shadcn-checkbox input {
		display: none;
	}

	.checkbox-box {
		width: 18px;
		height: 18px;
		border: 1px solid hsl(var(--border));
		border-radius: 4px;
		background: hsl(var(--background));
		display: flex;
		align-items: center;
		justify-content: center;
		margin-top: 2px;
		flex-shrink: 0;
		transition: all 0.15s;
	}

	.shadcn-checkbox input:checked + .checkbox-box {
		background: hsl(var(--primary));
		border-color: hsl(var(--primary));
	}

	.shadcn-checkbox input:checked + .checkbox-box::after {
		content: '✓';
		color: hsl(var(--primary-foreground));
		font-weight: bold;
		font-size: 11px;
	}

	.checkbox-desc {
		display: flex;
		flex-direction: column;
		gap: 1px;
	}

	.checkbox-desc strong {
		font-size: 0.8rem;
		color: hsl(var(--foreground));
	}

	.checkbox-desc span {
		font-size: 0.725rem;
		color: hsl(var(--muted-foreground));
	}

	/* Dialog Footer */
	.dialog-footer {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 0.5rem;
		padding: 0.875rem 1.25rem;
		border-top: 1px solid hsl(var(--border));
		background: hsl(var(--muted) / 0.4);
	}

	.btn {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.5rem 1rem;
		border-radius: var(--radius);
		font-family: var(--font-sans);
		font-size: 0.825rem;
		font-weight: 600;
		cursor: pointer;
		transition: all 0.15s;
		border: none;
	}

	.btn-secondary {
		background: transparent;
		color: hsl(var(--muted-foreground));
	}

	.btn-secondary:hover {
		background: hsl(var(--muted));
		color: hsl(var(--foreground));
	}

	.btn-primary {
		background: hsl(var(--primary));
		color: hsl(var(--primary-foreground));
		box-shadow: var(--shadow-xs);
	}

	.btn-primary:hover:not(:disabled) {
		opacity: 0.9;
	}

	.btn-primary:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
</style>
