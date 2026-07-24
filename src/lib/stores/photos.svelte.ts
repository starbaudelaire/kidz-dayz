import type { CustomTemplate, Photo, PhotoStrip } from '$lib/types/photo';

class PhotoStore {
	photos = $state<Photo[]>([]);
	photoStrips = $state<PhotoStrip[]>([]);
	currentLayout = $state<'strip-3x1' | 'strip-4x1'>('strip-4x1');
	selectedFrame = $state<string | undefined>(undefined);
	selectedBackground = $state<string>('#ffffff');
	customTemplates = $state<CustomTemplate[]>([]);
	activeCustomTemplate = $state<CustomTemplate | null>(null);
	captureCount = $state(0);

	get maxPhotos() {
		return this.currentLayout === 'strip-3x1' ? 3 : 4;
	}

	constructor() {
		if (typeof window !== 'undefined') {
			this.loadCustomTemplates();
		}
	}

	loadCustomTemplates() {
		try {
			const saved = localStorage.getItem('photobooth_custom_templates');
			if (saved) {
				this.customTemplates = JSON.parse(saved);
			}
		} catch (e) {
			console.error('Failed to load custom templates from localStorage', e);
		}
	}

	saveCustomTemplates(): boolean {
		if (typeof window === 'undefined') return true;
		try {
			localStorage.setItem('photobooth_custom_templates', JSON.stringify(this.customTemplates));
			return true;
		} catch (e) {
			console.error('Failed to save custom templates to localStorage', e);
			return false;
		}
	}

	addCustomTemplate(template: CustomTemplate): boolean {
		this.customTemplates.push(template);
		this.activeCustomTemplate = template;
		this.currentLayout = template.layout;
		const success = this.saveCustomTemplates();
		if (!success) {
			// Rollback
			this.customTemplates.pop();
			this.activeCustomTemplate = null;
			return false;
		}
		return true;
	}

	removeCustomTemplate(id: string) {
		const index = this.customTemplates.findIndex((t) => t.id === id);
		if (index !== -1) {
			this.customTemplates.splice(index, 1);
			if (this.activeCustomTemplate?.id === id) {
				this.activeCustomTemplate = null;
			}
			this.saveCustomTemplates();
		}
	}

	selectCustomTemplate(template: CustomTemplate | null) {
		this.activeCustomTemplate = template;
		if (template) {
			this.currentLayout = template.layout;
		}
	}

	addPhoto(photo: Photo) {
		this.photos.push(photo);
		this.captureCount = this.photos.length;
	}

	removePhoto(id: string) {
		const index = this.photos.findIndex((p) => p.id === id);
		if (index !== -1) {
			this.photos.splice(index, 1);
			this.captureCount = this.photos.length;
		}
	}

	clearPhotos() {
		this.photos = [];
		this.captureCount = 0;
	}

	setLayout(layout: 'strip-3x1' | 'strip-4x1') {
		this.currentLayout = layout;
		if (this.activeCustomTemplate && this.activeCustomTemplate.layout !== layout) {
			// If layout changed manually, detach template if layout doesn't match
			this.activeCustomTemplate = null;
		}
	}

	setFrame(frame: string | undefined) {
		this.selectedFrame = frame;
		if (frame) {
			// Clear custom template if color frame chosen
			this.activeCustomTemplate = null;
		}
	}

	setBackground(color: string) {
		this.selectedBackground = color;
	}

	createPhotoStrip(): PhotoStrip {
		const strip: PhotoStrip = {
			id: crypto.randomUUID(),
			photos: [...this.photos],
			layout: this.currentLayout,
			frame: this.selectedFrame,
			background: this.selectedBackground,
			customTemplate: this.activeCustomTemplate || undefined
		};
		this.photoStrips.push(strip);
		return strip;
	}

	removePhotoStrip(id: string) {
		const index = this.photoStrips.findIndex((s) => s.id === id);
		if (index !== -1) {
			this.photoStrips.splice(index, 1);
		}
	}

	get canCapture() {
		return this.captureCount < this.maxPhotos;
	}

	get progress() {
		return (this.captureCount / this.maxPhotos) * 100;
	}

	reset() {
		this.clearPhotos();
		this.selectedFrame = undefined;
		this.activeCustomTemplate = null;
		this.selectedBackground = '#ffffff';
	}
}

export const photoStore = new PhotoStore();
